/**
 * Comprehensive error handling and retry logic for weather services
 * Implements circuit breaker, exponential backoff, and error recovery patterns
 */

import type { 
  WeatherServiceError, 
  WeatherApiError 
} from '../types/weather'
import type { LocationServiceError } from '../types/location'

// =============================================================================
// ERROR CATEGORIZATION AND TYPES
// =============================================================================

export enum ErrorSeverity {
  LOW = 'low',           // Recoverable, can retry immediately
  MEDIUM = 'medium',     // Recoverable with backoff
  HIGH = 'high',         // Requires user intervention
  CRITICAL = 'critical'  // System failure, no recovery
}

export enum ErrorCategory {
  NETWORK = 'network',
  API = 'api',
  RATE_LIMIT = 'rate_limit',
  AUTH = 'auth',
  VALIDATION = 'validation',
  TIMEOUT = 'timeout',
  UNKNOWN = 'unknown'
}

export interface ErrorContext {
  endpoint?: string
  method?: string
  params?: Record<string, unknown>
  timestamp: Date
  userAgent?: string
  sessionId?: string
}

export interface RetryConfig {
  maxAttempts: number
  baseDelay: number      // milliseconds
  maxDelay: number       // milliseconds
  backoffMultiplier: number
  jitterRange: number    // 0-1, adds randomness to prevent thundering herd
  retryableErrors: ErrorCategory[]
}

export interface CircuitBreakerConfig {
  failureThreshold: number     // Number of failures before opening circuit
  recoveryTimeout: number      // Time to wait before attempting recovery (ms)
  monitoringWindow: number     // Time window for failure counting (ms)
  minimumRequests: number      // Minimum requests before circuit can open
}

// =============================================================================
// DEFAULT CONFIGURATIONS
// =============================================================================

export const DEFAULT_RETRY_CONFIG: RetryConfig = {
  maxAttempts: 3,
  baseDelay: 1000,
  maxDelay: 30000,
  backoffMultiplier: 2,
  jitterRange: 0.1,
  retryableErrors: [
    ErrorCategory.NETWORK,
    ErrorCategory.TIMEOUT,
    ErrorCategory.API // Only for 5xx errors
  ]
}

export const DEFAULT_CIRCUIT_BREAKER_CONFIG: CircuitBreakerConfig = {
  failureThreshold: 5,
  recoveryTimeout: 60000,    // 1 minute
  monitoringWindow: 300000,  // 5 minutes
  minimumRequests: 10
}

// =============================================================================
// ERROR CLASSIFICATION FUNCTIONS
// =============================================================================

/**
 * Classify error by category and severity
 */
export function classifyError(error: Error): {
  category: ErrorCategory
  severity: ErrorSeverity
  isRetryable: boolean
  userMessage: string
  technicalMessage: string
} {
  // Handle WeatherServiceError
  if ('isNetworkError' in error) {
    const weatherError = error as WeatherServiceError
    
    if (weatherError.isAuthError) {
      return {
        category: ErrorCategory.AUTH,
        severity: ErrorSeverity.HIGH,
        isRetryable: false,
        userMessage: 'Authentication failed. Please check your API configuration.',
        technicalMessage: weatherError.message
      }
    }
    
    if (weatherError.isRateLimited) {
      return {
        category: ErrorCategory.RATE_LIMIT,
        severity: ErrorSeverity.MEDIUM,
        isRetryable: true,
        userMessage: `Rate limit exceeded. Please try again in ${weatherError.retryAfter || 60} seconds.`,
        technicalMessage: weatherError.message
      }
    }
    
    if (weatherError.isNetworkError) {
      return {
        category: ErrorCategory.NETWORK,
        severity: ErrorSeverity.MEDIUM,
        isRetryable: true,
        userMessage: 'Network connection issue. Please check your internet connection.',
        technicalMessage: weatherError.message
      }
    }
    
    if (weatherError.apiError) {
      const apiError = weatherError.apiError
      
      if (apiError.code >= 500) {
        return {
          category: ErrorCategory.API,
          severity: ErrorSeverity.MEDIUM,
          isRetryable: true,
          userMessage: 'Weather service is temporarily unavailable.',
          technicalMessage: weatherError.message
        }
      }
      
      if (apiError.code === 404) {
        return {
          category: ErrorCategory.VALIDATION,
          severity: ErrorSeverity.LOW,
          isRetryable: false,
          userMessage: 'Location not found. Please try a different search term.',
          technicalMessage: weatherError.message
        }
      }
      
      if (apiError.code >= 400 && apiError.code < 500) {
        return {
          category: ErrorCategory.VALIDATION,
          severity: ErrorSeverity.LOW,
          isRetryable: false,
          userMessage: 'Invalid request. Please check your input.',
          technicalMessage: weatherError.message
        }
      }
    }
  }
  
  // Handle LocationServiceError
  if ('code' in error) {
    const locationError = error as LocationServiceError
    
    switch (locationError.code) {
      case 'NETWORK_ERROR':
        return {
          category: ErrorCategory.NETWORK,
          severity: ErrorSeverity.MEDIUM,
          isRetryable: true,
          userMessage: 'Network connection issue.',
          technicalMessage: locationError.message
        }
      
      case 'TIMEOUT':
        return {
          category: ErrorCategory.TIMEOUT,
          severity: ErrorSeverity.MEDIUM,
          isRetryable: true,
          userMessage: 'Request timed out. Please try again.',
          technicalMessage: locationError.message
        }
      
      case 'RATE_LIMITED':
        return {
          category: ErrorCategory.RATE_LIMIT,
          severity: ErrorSeverity.MEDIUM,
          isRetryable: true,
          userMessage: 'Too many requests. Please wait a moment.',
          technicalMessage: locationError.message
        }
      
      case 'NO_RESULTS':
        return {
          category: ErrorCategory.VALIDATION,
          severity: ErrorSeverity.LOW,
          isRetryable: false,
          userMessage: 'No locations found for your search.',
          technicalMessage: locationError.message
        }
      
      case 'INVALID_COORDINATES':
        return {
          category: ErrorCategory.VALIDATION,
          severity: ErrorSeverity.LOW,
          isRetryable: false,
          userMessage: 'Invalid location coordinates.',
          technicalMessage: locationError.message
        }
    }
  }
  
  // Handle timeout errors
  if (error.name === 'TimeoutError' || error.message.includes('timeout')) {
    return {
      category: ErrorCategory.TIMEOUT,
      severity: ErrorSeverity.MEDIUM,
      isRetryable: true,
      userMessage: 'Request timed out. Please try again.',
      technicalMessage: error.message
    }
  }
  
  // Handle network errors
  if (error.message.includes('network') || error.message.includes('connection')) {
    return {
      category: ErrorCategory.NETWORK,
      severity: ErrorSeverity.MEDIUM,
      isRetryable: true,
      userMessage: 'Network connection issue.',
      technicalMessage: error.message
    }
  }
  
  // Default unknown error
  return {
    category: ErrorCategory.UNKNOWN,
    severity: ErrorSeverity.HIGH,
    isRetryable: false,
    userMessage: 'An unexpected error occurred. Please try again later.',
    technicalMessage: error.message
  }
}

// =============================================================================
// RETRY LOGIC WITH EXPONENTIAL BACKOFF
// =============================================================================

/**
 * Calculate delay for retry attempt with exponential backoff and jitter
 */
export function calculateRetryDelay(
  attempt: number,
  config: RetryConfig = DEFAULT_RETRY_CONFIG
): number {
  const exponentialDelay = config.baseDelay * Math.pow(config.backoffMultiplier, attempt - 1)
  const cappedDelay = Math.min(exponentialDelay, config.maxDelay)
  
  // Add jitter to prevent thundering herd
  const jitter = cappedDelay * config.jitterRange * (Math.random() - 0.5)
  
  return Math.max(cappedDelay + jitter, config.baseDelay)
}

/**
 * Retry function with exponential backoff
 */
export async function retryWithBackoff<T>(
  operation: () => Promise<T>,
  config: RetryConfig = DEFAULT_RETRY_CONFIG,
  context?: ErrorContext
): Promise<T> {
  let lastError: Error
  
  for (let attempt = 1; attempt <= config.maxAttempts; attempt++) {
    try {
      const result = await operation()
      
      // Log successful retry if not first attempt
      if (attempt > 1) {
        console.log(`Operation succeeded on attempt ${attempt}`, context)
      }
      
      return result
      
    } catch (error) {
      lastError = error as Error
      const classification = classifyError(lastError)
      
      // Don't retry if error is not retryable
      if (!classification.isRetryable || !config.retryableErrors.includes(classification.category)) {
        console.error('Non-retryable error:', classification, context)
        throw lastError
      }
      
      // Don't retry if this is the last attempt
      if (attempt === config.maxAttempts) {
        console.error(`Max retry attempts (${config.maxAttempts}) exceeded:`, classification, context)
        break
      }
      
      // Calculate delay and wait
      const delay = calculateRetryDelay(attempt, config)
      console.warn(`Attempt ${attempt} failed, retrying in ${delay}ms:`, classification.technicalMessage, context)
      
      await new Promise(resolve => setTimeout(resolve, delay))
    }
  }
  
  throw lastError
}

// =============================================================================
// CIRCUIT BREAKER PATTERN
// =============================================================================

enum CircuitState {
  CLOSED = 'closed',     // Normal operation
  OPEN = 'open',         // Failing, rejecting requests
  HALF_OPEN = 'half_open' // Testing if service recovered
}

interface CircuitBreakerState {
  state: CircuitState
  failureCount: number
  successCount: number
  lastFailureTime: number
  requestCount: number
  windowStartTime: number
}

/**
 * Circuit breaker for preventing cascading failures
 */
export class CircuitBreaker {
  private state: CircuitBreakerState
  
  constructor(
    private config: CircuitBreakerConfig = DEFAULT_CIRCUIT_BREAKER_CONFIG
  ) {
    this.state = {
      state: CircuitState.CLOSED,
      failureCount: 0,
      successCount: 0,
      lastFailureTime: 0,
      requestCount: 0,
      windowStartTime: Date.now()
    }
  }
  
  async execute<T>(operation: () => Promise<T>): Promise<T> {
    // Check if circuit should be opened or reset window
    this.checkCircuitState()
    
    // Reject requests if circuit is open
    if (this.state.state === CircuitState.OPEN) {
      const error = new Error('Circuit breaker is open - service unavailable') as WeatherServiceError
      error.isNetworkError = false
      error.isRateLimited = false
      error.isAuthError = false
      throw error
    }
    
    try {
      this.state.requestCount++
      const result = await operation()
      
      this.onSuccess()
      return result
      
    } catch (error) {
      this.onFailure()
      throw error
    }
  }
  
  private checkCircuitState(): void {
    const now = Date.now()
    
    // Reset monitoring window if needed
    if (now - this.state.windowStartTime > this.config.monitoringWindow) {
      this.resetWindow()
    }
    
    // Check if we can transition from OPEN to HALF_OPEN
    if (this.state.state === CircuitState.OPEN) {
      if (now - this.state.lastFailureTime > this.config.recoveryTimeout) {
        this.state.state = CircuitState.HALF_OPEN
        console.log('Circuit breaker transitioning to HALF_OPEN state')
      }
    }
  }
  
  private onSuccess(): void {
    this.state.successCount++
    
    if (this.state.state === CircuitState.HALF_OPEN) {
      // If we're in half-open and got a success, close the circuit
      this.state.state = CircuitState.CLOSED
      this.state.failureCount = 0
      console.log('Circuit breaker closed after successful test')
    }
  }
  
  private onFailure(): void {
    this.state.failureCount++
    this.state.lastFailureTime = Date.now()
    
    // Open circuit if failure threshold exceeded
    if (this.state.state === CircuitState.CLOSED || this.state.state === CircuitState.HALF_OPEN) {
      if (this.state.requestCount >= this.config.minimumRequests &&
          this.state.failureCount >= this.config.failureThreshold) {
        this.state.state = CircuitState.OPEN
        console.error('Circuit breaker opened due to failures:', {
          failureCount: this.state.failureCount,
          requestCount: this.state.requestCount,
          threshold: this.config.failureThreshold
        })
      }
    }
  }
  
  private resetWindow(): void {
    this.state.windowStartTime = Date.now()
    this.state.failureCount = 0
    this.state.successCount = 0
    this.state.requestCount = 0
  }
  
  getState(): {
    state: CircuitState
    failureCount: number
    successCount: number
    requestCount: number
    isHealthy: boolean
  } {
    return {
      state: this.state.state,
      failureCount: this.state.failureCount,
      successCount: this.state.successCount,
      requestCount: this.state.requestCount,
      isHealthy: this.state.state === CircuitState.CLOSED
    }
  }
}

// =============================================================================
// ERROR RECOVERY STRATEGIES
// =============================================================================

/**
 * Fallback data provider for when APIs fail
 */
export interface FallbackStrategy<T> {
  canHandle: (error: Error) => boolean
  execute: (error: Error, originalParams?: any) => Promise<T> | T
  priority: number // Lower number = higher priority
}

/**
 * Execute operation with fallback strategies
 */
export async function executeWithFallback<T>(
  primaryOperation: () => Promise<T>,
  fallbackStrategies: FallbackStrategy<T>[] = [],
  context?: ErrorContext
): Promise<T> {
  try {
    return await primaryOperation()
  } catch (primaryError) {
    console.warn('Primary operation failed:', primaryError, context)
    
    // Sort fallback strategies by priority
    const sortedStrategies = fallbackStrategies.sort((a, b) => a.priority - b.priority)
    
    for (const strategy of sortedStrategies) {
      if (strategy.canHandle(primaryError)) {
        try {
          console.log('Attempting fallback strategy:', strategy.constructor.name)
          const result = await strategy.execute(primaryError, context)
          console.log('Fallback strategy succeeded:', strategy.constructor.name)
          return result
        } catch (fallbackError) {
          console.warn('Fallback strategy failed:', strategy.constructor.name, fallbackError)
          continue
        }
      }
    }
    
    // No fallback strategies worked, throw original error
    throw primaryError
  }
}

// =============================================================================
// ERROR REPORTING AND LOGGING
// =============================================================================

export interface ErrorReport {
  id: string
  timestamp: Date
  error: Error
  classification: ReturnType<typeof classifyError>
  context?: ErrorContext
  stackTrace?: string
  userAgent?: string
  url?: string
  retryAttempts?: number
}

/**
 * Create comprehensive error report
 */
export function createErrorReport(
  error: Error,
  context?: ErrorContext,
  retryAttempts = 0
): ErrorReport {
  const classification = classifyError(error)
  
  return {
    id: generateErrorId(),
    timestamp: new Date(),
    error,
    classification,
    context,
    stackTrace: error.stack,
    userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : undefined,
    url: typeof window !== 'undefined' ? window.location.href : undefined,
    retryAttempts
  }
}

/**
 * Log error report to console and external services
 */
export function logError(report: ErrorReport): void {
  // Console logging
  const logLevel = report.classification.severity === ErrorSeverity.CRITICAL ? 'error' : 'warn'
  console[logLevel]('Error Report:', {
    id: report.id,
    category: report.classification.category,
    severity: report.classification.severity,
    userMessage: report.classification.userMessage,
    technicalMessage: report.classification.technicalMessage,
    context: report.context,
    retryAttempts: report.retryAttempts
  })
  
  // In production, send to error tracking service
  if (typeof window !== 'undefined' && process.env.NODE_ENV === 'production') {
    // Example: Send to external error tracking service
    // sendToErrorTrackingService(report)
  }
}

/**
 * Generate unique error ID
 */
function generateErrorId(): string {
  return `err_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
}

// =============================================================================
// GLOBAL ERROR HANDLERS
// =============================================================================

// Global circuit breakers for different services
export const weatherApiCircuitBreaker = new CircuitBreaker()
export const geocodingApiCircuitBreaker = new CircuitBreaker()

/**
 * Global error handler for weather API operations
 */
export async function handleWeatherApiOperation<T>(
  operation: () => Promise<T>,
  context?: ErrorContext,
  retryConfig?: RetryConfig
): Promise<T> {
  return weatherApiCircuitBreaker.execute(async () => {
    return retryWithBackoff(operation, retryConfig, context)
  })
}

/**
 * Global error handler for geocoding operations
 */
export async function handleGeocodingOperation<T>(
  operation: () => Promise<T>,
  context?: ErrorContext,
  retryConfig?: RetryConfig
): Promise<T> {
  return geocodingApiCircuitBreaker.execute(async () => {
    return retryWithBackoff(operation, retryConfig, context)
  })
}

/**
 * Get health status of all circuit breakers
 */
export function getServiceHealthStatus(): {
  weatherApi: ReturnType<CircuitBreaker['getState']>
  geocodingApi: ReturnType<CircuitBreaker['getState']>
  overall: 'healthy' | 'degraded' | 'unhealthy'
} {
  const weatherStatus = weatherApiCircuitBreaker.getState()
  const geocodingStatus = geocodingApiCircuitBreaker.getState()
  
  let overall: 'healthy' | 'degraded' | 'unhealthy' = 'healthy'
  
  if (!weatherStatus.isHealthy && !geocodingStatus.isHealthy) {
    overall = 'unhealthy'
  } else if (!weatherStatus.isHealthy || !geocodingStatus.isHealthy) {
    overall = 'degraded'
  }
  
  return {
    weatherApi: weatherStatus,
    geocodingApi: geocodingStatus,
    overall
  }
}