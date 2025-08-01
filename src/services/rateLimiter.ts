/**
 * Advanced rate limiting protection system for weather API
 * Features: Token bucket algorithm, persistent storage, adaptive limits, request queuing
 */

import React from 'react'
import { OPENWEATHER_CONFIG } from './weatherApiConfig'

// =============================================================================
// TYPES AND INTERFACES
// =============================================================================

export interface RateLimitConfig {
  /** Calls per minute limit */
  callsPerMinute: number
  /** Calls per day limit */
  callsPerDay: number
  /** Calls per month limit */
  callsPerMonth: number
  /** Burst capacity (tokens that can be consumed at once) */
  burstCapacity: number
  /** Token refill rate (tokens per second) */
  refillRate: number
  /** Storage key for persistence */
  storageKey: string
  /** Enable persistent storage */
  enablePersistence: boolean
}

export interface RateLimitState {
  /** Current token count for burst protection */
  tokens: number
  /** Last token refill timestamp */
  lastRefill: number
  /** Calls made this minute */
  callsThisMinute: number
  /** Calls made today */
  callsToday: number
  /** Calls made this month */
  callsThisMonth: number
  /** Minute window start time */
  minuteWindowStart: number
  /** Day window start time */
  dayWindowStart: number
  /** Month window start time */
  monthWindowStart: number
  /** Total API calls made (lifetime) */
  totalCalls: number
  /** Last API call timestamp */
  lastCallTime: number
}

export interface RateLimitStatus {
  /** Can make request immediately */
  canRequest: boolean
  /** Remaining calls this minute */
  remainingMinute: number
  /** Remaining calls today */
  remainingDay: number
  /** Remaining calls this month */
  remainingMonth: number
  /** Current token count */
  availableTokens: number
  /** Time until next token (ms) */
  nextTokenIn: number
  /** Estimated wait time for next request (ms) */
  waitTime: number
  /** Rate limit that would be violated */
  limitedBy: 'minute' | 'day' | 'month' | 'tokens' | null
}

export interface QueuedRequest {
  /** Unique request ID */
  id: string
  /** Request promise resolver */
  resolve: (value: boolean) => void
  /** Request promise rejector */
  reject: (error: Error) => void
  /** Priority level (higher = more priority) */
  priority: number
  /** Request queued timestamp */
  queuedAt: number
  /** Request timeout (ms) */
  timeout: number
}

export interface AdaptiveRateLimitConfig {
  /** Enable adaptive rate limiting based on API responses */
  enabled: boolean
  /** Adjustment factor for 429 responses (multiply current limits) */
  backoffFactor: number
  /** Recovery factor when no rate limit errors (multiply current limits) */
  recoveryFactor: number
  /** Minimum rate limit (percentage of configured limits) */
  minLimitPercent: number
  /** Maximum rate limit (percentage of configured limits) */
  maxLimitPercent: number
  /** Time to wait before recovering from backoff (ms) */
  recoveryDelay: number
}

// =============================================================================
// DEFAULT CONFIGURATIONS
// =============================================================================

const DEFAULT_CONFIG: RateLimitConfig = {
  callsPerMinute: OPENWEATHER_CONFIG.RATE_LIMITS.CALLS_PER_MINUTE,
  callsPerDay: OPENWEATHER_CONFIG.RATE_LIMITS.CALLS_PER_DAY,
  callsPerMonth: OPENWEATHER_CONFIG.RATE_LIMITS.CALLS_PER_MONTH,
  burstCapacity: 10, // Allow 10 rapid requests
  refillRate: 1, // 1 token per second
  storageKey: 'weather_api_rate_limit_state',
  enablePersistence: true,
}

const DEFAULT_ADAPTIVE_CONFIG: AdaptiveRateLimitConfig = {
  enabled: true,
  backoffFactor: 0.5, // Reduce limits by 50% on rate limit
  recoveryFactor: 1.1, // Increase limits by 10% during recovery
  minLimitPercent: 0.2, // Never go below 20% of configured limits
  maxLimitPercent: 1.0, // Never exceed configured limits
  recoveryDelay: 5 * 60 * 1000, // 5 minutes
}

// =============================================================================
// ENHANCED RATE LIMITER CLASS
// =============================================================================

export class EnhancedRateLimiter {
  private state: RateLimitState
  private config: RateLimitConfig
  private adaptiveConfig: AdaptiveRateLimitConfig
  private requestQueue: QueuedRequest[] = []
  private isProcessingQueue = false
  private adaptiveMultiplier = 1.0
  private lastBackoffTime = 0

  constructor(
    config: Partial<RateLimitConfig> = {},
    adaptiveConfig: Partial<AdaptiveRateLimitConfig> = {}
  ) {
    this.config = { ...DEFAULT_CONFIG, ...config }
    this.adaptiveConfig = { ...DEFAULT_ADAPTIVE_CONFIG, ...adaptiveConfig }
    this.state = this.loadState()
  }

  // ===========================================================================
  // PUBLIC METHODS
  // ===========================================================================

  /**
   * Check if a request can be made immediately
   */
  canMakeRequest(): boolean {
    this.updateTokens()
    this.resetWindowsIfNeeded()
    const status = this.getDetailedStatus()
    return status.canRequest
  }

  /**
   * Request permission to make an API call
   * Returns immediately if allowed, or queues the request
   */
  async requestPermission(priority = 0, timeout = 30000): Promise<boolean> {
    if (this.canMakeRequest()) {
      this.consumeRequest()
      return true
    }

    // Queue the request
    return new Promise((resolve, reject) => {
      const request: QueuedRequest = {
        id: generateRequestId(),
        resolve,
        reject,
        priority,
        queuedAt: Date.now(),
        timeout,
      }

      this.requestQueue.push(request)
      this.requestQueue.sort((a, b) => b.priority - a.priority) // Higher priority first

      // Start processing queue if not already running
      if (!this.isProcessingQueue) {
        this.processQueue()
      }

      // Set timeout for the request
      setTimeout(() => {
        const index = this.requestQueue.findIndex(req => req.id === request.id)
        if (index !== -1) {
          this.requestQueue.splice(index, 1)
          reject(new Error('Rate limit request timeout'))
        }
      }, timeout)
    })
  }

  /**
   * Record a successful API call
   */
  recordCall(): void {
    this.state.lastCallTime = Date.now()
    this.state.totalCalls++
    this.saveState()
  }

  /**
   * Handle rate limit response from API
   */
  handleRateLimitResponse(retryAfter?: number): void {
    if (this.adaptiveConfig.enabled) {
      this.adaptiveMultiplier = Math.max(
        this.adaptiveMultiplier * this.adaptiveConfig.backoffFactor,
        this.adaptiveConfig.minLimitPercent
      )
      this.lastBackoffTime = Date.now()
    }

    // Clear some tokens to prevent immediate retries
    this.state.tokens = Math.min(this.state.tokens, 1)
    this.saveState()
  }

  /**
   * Get current rate limit status
   */
  getStatus(): RateLimitStatus {
    this.updateTokens()
    this.resetWindowsIfNeeded()
    this.updateAdaptiveMultiplier()
    return this.getDetailedStatus()
  }

  /**
   * Clear all queued requests
   */
  clearQueue(): void {
    this.requestQueue.forEach(req => {
      req.reject(new Error('Request queue cleared'))
    })
    this.requestQueue = []
  }

  /**
   * Get queue statistics
   */
  getQueueStats(): {
    queueLength: number
    oldestRequestAge: number
    averageWaitTime: number
  } {
    const now = Date.now()
    const ages = this.requestQueue.map(req => now - req.queuedAt)
    
    return {
      queueLength: this.requestQueue.length,
      oldestRequestAge: ages.length > 0 ? Math.max(...ages) : 0,
      averageWaitTime: ages.length > 0 ? ages.reduce((sum, age) => sum + age, 0) / ages.length : 0,
    }
  }

  /**
   * Reset rate limit state (for testing/debugging)
   */
  reset(): void {
    this.state = this.createInitialState()
    this.adaptiveMultiplier = 1.0
    this.lastBackoffTime = 0
    this.clearQueue()
    this.saveState()
  }

  // ===========================================================================
  // PRIVATE METHODS
  // ===========================================================================

  private consumeRequest(): void {
    this.updateTokens()
    this.resetWindowsIfNeeded()
    
    // Consume a token
    this.state.tokens = Math.max(0, this.state.tokens - 1)
    
    // Increment counters
    this.state.callsThisMinute++
    this.state.callsToday++
    this.state.callsThisMonth++
    
    this.recordCall()
  }

  private updateTokens(): void {
    const now = Date.now()
    const timePassed = (now - this.state.lastRefill) / 1000 // seconds
    
    if (timePassed > 0) {
      const tokensToAdd = timePassed * this.config.refillRate
      this.state.tokens = Math.min(
        this.config.burstCapacity,
        this.state.tokens + tokensToAdd
      )
      this.state.lastRefill = now
    }
  }

  private resetWindowsIfNeeded(): void {
    const now = Date.now()
    
    // Reset minute window (60 seconds)
    if (now - this.state.minuteWindowStart >= 60000) {
      this.state.callsThisMinute = 0
      this.state.minuteWindowStart = now
    }
    
    // Reset day window (24 hours)
    if (now - this.state.dayWindowStart >= 86400000) {
      this.state.callsToday = 0
      this.state.dayWindowStart = now
    }
    
    // Reset month window (30 days)
    if (now - this.state.monthWindowStart >= 2592000000) {
      this.state.callsThisMonth = 0
      this.state.monthWindowStart = now
    }
  }

  private updateAdaptiveMultiplier(): void {
    if (!this.adaptiveConfig.enabled) return
    
    const now = Date.now()
    const timeSinceBackoff = now - this.lastBackoffTime
    
    // Gradually recover rate limits if no recent backoffs
    if (timeSinceBackoff > this.adaptiveConfig.recoveryDelay && this.adaptiveMultiplier < 1.0) {
      this.adaptiveMultiplier = Math.min(
        this.adaptiveMultiplier * this.adaptiveConfig.recoveryFactor,
        this.adaptiveConfig.maxLimitPercent
      )
    }
  }

  private getDetailedStatus(): RateLimitStatus {
    const effectiveCallsPerMinute = Math.floor(this.config.callsPerMinute * this.adaptiveMultiplier)
    const effectiveCallsPerDay = Math.floor(this.config.callsPerDay * this.adaptiveMultiplier)
    const effectiveCallsPerMonth = Math.floor(this.config.callsPerMonth * this.adaptiveMultiplier)
    
    const remainingMinute = Math.max(0, effectiveCallsPerMinute - this.state.callsThisMinute)
    const remainingDay = Math.max(0, effectiveCallsPerDay - this.state.callsToday)
    const remainingMonth = Math.max(0, effectiveCallsPerMonth - this.state.callsThisMonth)
    
    const hasTokens = this.state.tokens >= 1
    const withinMinuteLimit = this.state.callsThisMinute < effectiveCallsPerMinute
    const withinDayLimit = this.state.callsToday < effectiveCallsPerDay
    const withinMonthLimit = this.state.callsThisMonth < effectiveCallsPerMonth
    
    const canRequest = hasTokens && withinMinuteLimit && withinDayLimit && withinMonthLimit
    
    let limitedBy: RateLimitStatus['limitedBy'] = null
    if (!canRequest) {
      if (!hasTokens) {
        limitedBy = 'tokens'
      } else if (!withinMinuteLimit) {
        limitedBy = 'minute'
      } else if (!withinDayLimit) {
        limitedBy = 'day'
      } else if (!withinMonthLimit) {
        limitedBy = 'month'
      }
    }
    
    const nextTokenIn = hasTokens ? 0 : Math.ceil((1 - this.state.tokens) / this.config.refillRate * 1000)
    const waitTime = this.calculateWaitTime(limitedBy, nextTokenIn)
    
    return {
      canRequest,
      remainingMinute,
      remainingDay,
      remainingMonth,
      availableTokens: Math.floor(this.state.tokens),
      nextTokenIn,
      waitTime,
      limitedBy,
    }
  }

  private calculateWaitTime(limitedBy: RateLimitStatus['limitedBy'], nextTokenIn: number): number {
    const now = Date.now()
    
    switch (limitedBy) {
      case 'tokens':
        return nextTokenIn
      
      case 'minute':
        return Math.max(0, 60000 - (now - this.state.minuteWindowStart))
      
      case 'day':
        return Math.max(0, 86400000 - (now - this.state.dayWindowStart))
      
      case 'month':
        return Math.max(0, 2592000000 - (now - this.state.monthWindowStart))
      
      default:
        return 0
    }
  }

  private async processQueue(): Promise<void> {
    if (this.isProcessingQueue) return
    this.isProcessingQueue = true
    
    while (this.requestQueue.length > 0) {
      const status = this.getStatus()
      
      if (!status.canRequest) {
        // Wait for the next available slot
        await this.sleep(Math.min(status.waitTime, 1000)) // Max 1 second wait
        continue
      }
      
      // Process the highest priority request
      const request = this.requestQueue.shift()
      if (request) {
        this.consumeRequest()
        request.resolve(true)
      }
    }
    
    this.isProcessingQueue = false
  }

  private createInitialState(): RateLimitState {
    const now = Date.now()
    return {
      tokens: this.config.burstCapacity,
      lastRefill: now,
      callsThisMinute: 0,
      callsToday: 0,
      callsThisMonth: 0,
      minuteWindowStart: now,
      dayWindowStart: now,
      monthWindowStart: now,
      totalCalls: 0,
      lastCallTime: 0,
    }
  }

  private loadState(): RateLimitState {
    if (!this.config.enablePersistence || typeof localStorage === 'undefined') {
      return this.createInitialState()
    }
    
    try {
      const stored = localStorage.getItem(this.config.storageKey)
      if (stored) {
        const parsed = JSON.parse(stored)
        // Validate the loaded state
        if (this.isValidState(parsed)) {
          return parsed
        }
      }
    } catch (error) {
      console.warn('Failed to load rate limit state from storage:', error)
    }
    
    return this.createInitialState()
  }

  private saveState(): void {
    if (!this.config.enablePersistence || typeof localStorage === 'undefined') {
      return
    }
    
    try {
      localStorage.setItem(this.config.storageKey, JSON.stringify(this.state))
    } catch (error) {
      console.warn('Failed to save rate limit state to storage:', error)
    }
  }

  private isValidState(state: any): state is RateLimitState {
    return (
      typeof state === 'object' &&
      typeof state.tokens === 'number' &&
      typeof state.lastRefill === 'number' &&
      typeof state.callsThisMinute === 'number' &&
      typeof state.callsToday === 'number' &&
      typeof state.callsThisMonth === 'number' &&
      typeof state.minuteWindowStart === 'number' &&
      typeof state.dayWindowStart === 'number' &&
      typeof state.monthWindowStart === 'number' &&
      typeof state.totalCalls === 'number' &&
      typeof state.lastCallTime === 'number'
    )
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms))
  }
}

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

/**
 * Generate unique request ID
 */
function generateRequestId(): string {
  return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
}

// =============================================================================
// GLOBAL INSTANCES
// =============================================================================

// Enhanced rate limiter for weather API
export const weatherRateLimiter = new EnhancedRateLimiter()

// Enhanced rate limiter for geocoding API (with different limits)
export const geocodingRateLimiter = new EnhancedRateLimiter({
  callsPerMinute: 60,
  callsPerDay: 1000,
  callsPerMonth: 30000,
  burstCapacity: 5,
  refillRate: 0.5,
  storageKey: 'geocoding_api_rate_limit_state',
})

// =============================================================================
// RATE LIMIT MONITORING HOOK
// =============================================================================

/**
 * React hook for monitoring rate limit status
 */
export function useRateLimitMonitor(rateLimiter: EnhancedRateLimiter) {
  const [status, setStatus] = React.useState(() => rateLimiter.getStatus())
  const [queueStats, setQueueStats] = React.useState(() => rateLimiter.getQueueStats())

  React.useEffect(() => {
    const interval = setInterval(() => {
      setStatus(rateLimiter.getStatus())
      setQueueStats(rateLimiter.getQueueStats())
    }, 1000)

    return () => clearInterval(interval)
  }, [rateLimiter])

  return { status, queueStats }
}

