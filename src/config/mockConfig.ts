/**
 * Mock data configuration for development environment
 * Controls when and how mock data is used instead of real API calls
 */

// =============================================================================
// MOCK CONFIGURATION
// =============================================================================

export interface MockConfig {
  /** Enable mock data globally */
  enabled: boolean
  /** Use mock data for weather API calls */
  mockWeatherApi: boolean
  /** Use mock data for geocoding API calls */
  mockGeocodingApi: boolean
  /** Simulate API delays */
  simulateDelay: boolean
  /** Base delay for mock API calls (ms) */
  baseDelay: number
  /** Add random variance to delays */
  delayVariance: number
  /** Simulate API errors occasionally */
  simulateErrors: boolean
  /** Error rate (0-1, where 0.1 = 10% error rate) */
  errorRate: number
  /** Force specific weather scenarios for testing */
  forcedScenario?: 'heatWave' | 'blizzard' | 'hurricane' | null
  /** Mock specific locations */
  mockLocations: string[]
  /** Log all mock API calls */
  logMockCalls: boolean
}

// =============================================================================
// DEFAULT CONFIGURATION
// =============================================================================

const DEFAULT_MOCK_CONFIG: MockConfig = {
  enabled: false,
  mockWeatherApi: false,
  mockGeocodingApi: false,
  simulateDelay: true,
  baseDelay: 500,
  delayVariance: 300,
  simulateErrors: false,
  errorRate: 0.05, // 5% error rate
  forcedScenario: null,
  mockLocations: [],
  logMockCalls: true,
}

// =============================================================================
// ENVIRONMENT-BASED CONFIGURATION
// =============================================================================

function createMockConfigFromEnv(): MockConfig {
  const config = { ...DEFAULT_MOCK_CONFIG }
  
  // Enable mocks in development by default if no API key
  if (import.meta.env.DEV && !import.meta.env.VITE_OPENWEATHER_API_KEY) {
    config.enabled = true
    config.mockWeatherApi = true
    config.mockGeocodingApi = true
  }
  
  // Override with environment variables
  if (import.meta.env.VITE_MOCK_ENABLED !== undefined) {
    config.enabled = import.meta.env.VITE_MOCK_ENABLED === 'true'
  }
  
  if (import.meta.env.VITE_MOCK_WEATHER_API !== undefined) {
    config.mockWeatherApi = import.meta.env.VITE_MOCK_WEATHER_API === 'true'
  }
  
  if (import.meta.env.VITE_MOCK_GEOCODING_API !== undefined) {
    config.mockGeocodingApi = import.meta.env.VITE_MOCK_GEOCODING_API === 'true'
  }
  
  if (import.meta.env.VITE_MOCK_SIMULATE_DELAY !== undefined) {
    config.simulateDelay = import.meta.env.VITE_MOCK_SIMULATE_DELAY === 'true'
  }
  
  if (import.meta.env.VITE_MOCK_BASE_DELAY) {
    config.baseDelay = parseInt(import.meta.env.VITE_MOCK_BASE_DELAY, 10)
  }
  
  if (import.meta.env.VITE_MOCK_SIMULATE_ERRORS !== undefined) {
    config.simulateErrors = import.meta.env.VITE_MOCK_SIMULATE_ERRORS === 'true'
  }
  
  if (import.meta.env.VITE_MOCK_ERROR_RATE) {
    config.errorRate = parseFloat(import.meta.env.VITE_MOCK_ERROR_RATE)
  }
  
  if (import.meta.env.VITE_MOCK_FORCED_SCENARIO) {
    config.forcedScenario = import.meta.env.VITE_MOCK_FORCED_SCENARIO as MockConfig['forcedScenario']
  }
  
  if (import.meta.env.VITE_MOCK_LOCATIONS) {
    config.mockLocations = import.meta.env.VITE_MOCK_LOCATIONS.split(',')
  }
  
  return config
}

// =============================================================================
// GLOBAL CONFIGURATION
// =============================================================================

export const mockConfig = createMockConfigFromEnv()

// =============================================================================
// CONFIGURATION UTILITIES
// =============================================================================

/**
 * Check if weather API should use mock data
 */
export function shouldMockWeatherApi(): boolean {
  return mockConfig.enabled && mockConfig.mockWeatherApi
}

/**
 * Check if geocoding API should use mock data
 */
export function shouldMockGeocodingApi(): boolean {
  return mockConfig.enabled && mockConfig.mockGeocodingApi
}

/**
 * Check if specific location should use mock data
 */
export function shouldMockLocation(location: string): boolean {
  if (!mockConfig.enabled) return false
  if (mockConfig.mockLocations.length === 0) return true
  return mockConfig.mockLocations.some(mockLoc => 
    location.toLowerCase().includes(mockLoc.toLowerCase())
  )
}

/**
 * Get simulated delay for mock API calls
 */
export function getMockDelay(): number {
  if (!mockConfig.simulateDelay) return 0
  
  const variance = mockConfig.delayVariance * (Math.random() - 0.5)
  return Math.max(0, mockConfig.baseDelay + variance)
}

/**
 * Check if this call should simulate an error
 */
export function shouldSimulateError(): boolean {
  if (!mockConfig.simulateErrors) return false
  return Math.random() < mockConfig.errorRate
}

/**
 * Log mock API call if logging is enabled
 */
export function logMockCall(operation: string, params?: any): void {
  if (mockConfig.logMockCalls) {
    console.warn(`🎭 Mock API Call: ${operation}`, params)
  }
}

/**
 * Update mock configuration at runtime (for testing/debugging)
 */
export function updateMockConfig(updates: Partial<MockConfig>): void {
  Object.assign(mockConfig, updates)
  console.warn('Mock configuration updated:', updates)
}

/**
 * Reset mock configuration to defaults
 */
export function resetMockConfig(): void {
  Object.assign(mockConfig, DEFAULT_MOCK_CONFIG)
  console.warn('Mock configuration reset to defaults')
}

/**
 * Get current mock configuration
 */
export function getMockConfig(): Readonly<MockConfig> {
  return { ...mockConfig }
}

// =============================================================================
// DEVELOPMENT HELPERS
// =============================================================================

/**
 * Enable mock mode for development
 */
export function enableMockMode(): void {
  updateMockConfig({
    enabled: true,
    mockWeatherApi: true,
    mockGeocodingApi: true,
    simulateDelay: true,
    logMockCalls: true,
  })
}

/**
 * Disable mock mode (use real APIs)
 */
export function disableMockMode(): void {
  updateMockConfig({
    enabled: false,
    mockWeatherApi: false,
    mockGeocodingApi: false,
  })
}

/**
 * Enable error simulation for testing error handling
 */
export function enableErrorSimulation(errorRate = 0.3): void {
  updateMockConfig({
    simulateErrors: true,
    errorRate,
  })
}

/**
 * Force specific weather scenario for testing
 */
export function forceWeatherScenario(scenario: MockConfig['forcedScenario']): void {
  updateMockConfig({
    forcedScenario: scenario,
  })
}

// =============================================================================
// MOCK ERROR GENERATION
// =============================================================================

export class MockApiError extends Error {
  constructor(
    message: string,
    public readonly code: number = 500,
    public readonly type: 'network' | 'timeout' | 'ratelimit' | 'auth' = 'network'
  ) {
    super(message)
    this.name = 'MockApiError'
  }
}

/**
 * Generate realistic mock errors for testing
 */
export function generateMockError(): MockApiError {
  const errorTypes = [
    { type: 'network' as const, code: 500, message: 'Network connection failed' },
    { type: 'timeout' as const, code: 408, message: 'Request timeout' },
    { type: 'ratelimit' as const, code: 429, message: 'Too many requests' },
    { type: 'auth' as const, code: 401, message: 'Invalid API key' },
    { type: 'network' as const, code: 503, message: 'Service unavailable' },
  ]
  
  const errorType = errorTypes[Math.floor(Math.random() * errorTypes.length)]
  return new MockApiError(errorType.message, errorType.code, errorType.type)
}

// =============================================================================
// RUNTIME CONTROLS (EXPOSED TO WINDOW FOR DEBUGGING)
// =============================================================================

if (import.meta.env.DEV && typeof window !== 'undefined') {
  // Expose mock controls to window for browser console debugging
  (window as any).__weatherMockControls = {
    enableMockMode,
    disableMockMode,
    enableErrorSimulation,
    forceWeatherScenario,
    updateMockConfig,
    resetMockConfig,
    getMockConfig,
    shouldMockWeatherApi,
    shouldMockGeocodingApi,
  }
  
  console.warn('🎭 Mock controls available at window.__weatherMockControls')
}