/**
 * OpenWeatherMap API configuration and constants
 * Centralized configuration for all weather API interactions
 */

import { env } from '../config/env'
import type { 
  WeatherServiceConfig, 
  WeatherApiError,
  TemperatureUnit,
  SpeedUnit 
} from '../types/weather'

// =============================================================================
// API CONFIGURATION CONSTANTS
// =============================================================================

export const OPENWEATHER_CONFIG = {
  // Base URLs
  BASE_URL: 'https://api.openweathermap.org/data/2.5',
  GEO_URL: 'http://api.openweathermap.org/geo/1.0',
  ICON_URL: 'https://openweathermap.org/img/wn',
  
  // API Version
  VERSION: '2.5',
  
  // Rate Limits (free tier)
  RATE_LIMITS: {
    CALLS_PER_MINUTE: 60,
    CALLS_PER_DAY: 1000,
    CALLS_PER_MONTH: 30000,
  },
  
  // Request Timeouts (milliseconds)
  TIMEOUTS: {
    DEFAULT: 10000, // 10 seconds
    SEARCH: 5000,   // 5 seconds for search/geocoding
    SLOW: 15000,    // 15 seconds for complex requests
  },
  
  // Cache TTL (Time To Live in seconds)
  CACHE_TTL: {
    CURRENT_WEATHER: 300,    // 5 minutes
    FORECAST: 1800,          // 30 minutes
    GEOCODING: 86400,        // 24 hours
    ONE_CALL: 600,           // 10 minutes
  },
  
  // Request Limits
  LIMITS: {
    MAX_LOCATIONS_BULK: 20,  // Maximum locations in one request
    MAX_FORECAST_DAYS: 5,    // Free tier limit
    MAX_HOURLY_HOURS: 48,    // One Call API limit
    MAX_SEARCH_RESULTS: 10,  // Geocoding results limit
  },
} as const

// =============================================================================
// API ENDPOINTS
// =============================================================================

export const WEATHER_ENDPOINTS = {
  // Current Weather Data
  CURRENT_WEATHER: '/weather',
  
  // 5-Day Weather Forecast
  FORECAST_5DAY: '/forecast',
  
  // One Call API (current + forecast + historical)
  ONE_CALL: '/onecall',
  
  // Air Pollution Data
  AIR_POLLUTION: '/air_pollution',
  AIR_POLLUTION_FORECAST: '/air_pollution/forecast',
  AIR_POLLUTION_HISTORY: '/air_pollution/history',
  
  // Weather Maps
  WEATHER_MAPS: '/map',
  
  // Weather Stations
  STATIONS: '/stations',
} as const

export const GEOCODING_ENDPOINTS = {
  // Direct geocoding (location name → coordinates)
  DIRECT: '/direct',
  
  // Reverse geocoding (coordinates → location name)
  REVERSE: '/reverse',
  
  // ZIP code geocoding
  ZIP: '/zip',
} as const

// =============================================================================
// API PARAMETER CONFIGURATIONS
// =============================================================================

export type WeatherUnits = 'standard' | 'metric' | 'imperial'
export type WeatherLanguage = 
  | 'en' | 'es' | 'fr' | 'de' | 'it' | 'pt' | 'ru' | 'ja' | 'zh_cn' | 'zh_tw'
  | 'ar' | 'bg' | 'ca' | 'cz' | 'da' | 'el' | 'fa' | 'fi' | 'gl' | 'he'
  | 'hi' | 'hr' | 'hu' | 'id' | 'is' | 'ko' | 'la' | 'lt' | 'mk' | 'nl'
  | 'no' | 'pl' | 'ro' | 'sk' | 'sl' | 'sv' | 'th' | 'tr' | 'ua' | 'vi'

export interface WeatherApiParams {
  /** OpenWeatherMap API key */
  appid: string
  /** Units of measurement */
  units?: WeatherUnits
  /** Language for weather descriptions */
  lang?: WeatherLanguage
  /** Response format */
  mode?: 'json' | 'xml' | 'html'
}

export interface LocationParams {
  /** City name, state code (US), country code */
  q?: string
  /** Latitude */
  lat?: number
  /** Longitude */
  lon?: number
  /** City ID */
  id?: number
  /** ZIP/postal code */
  zip?: string
}

export interface ForecastParams extends WeatherApiParams, LocationParams {
  /** Number of timestamps (max 40 for 5-day forecast) */
  cnt?: number
}

export interface OneCallParams extends WeatherApiParams {
  /** Latitude (required) */
  lat: number
  /** Longitude (required) */
  lon: number
  /** Exclude data blocks */
  exclude?: Array<'current' | 'minutely' | 'hourly' | 'daily' | 'alerts'>
}

export interface GeocodingParams {
  /** OpenWeatherMap API key */
  appid: string
  /** Location query */
  q?: string
  /** Latitude (for reverse geocoding) */
  lat?: number
  /** Longitude (for reverse geocoding) */
  lon?: number
  /** Number of results (max 5) */
  limit?: number
}

// =============================================================================
// URL CONSTRUCTION UTILITIES
// =============================================================================

/**
 * Build complete API URL with parameters
 */
export function buildApiUrl(endpoint: string, params: Record<string, unknown>): string {
  const baseUrl = endpoint.startsWith('/geo') 
    ? env.openWeatherGeoUrl 
    : env.openWeatherBaseUrl
  
  const url = new URL(endpoint, baseUrl)
  
  // Add API key
  url.searchParams.append('appid', env.openWeatherApiKey)
  
  // Add other parameters
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      url.searchParams.append(key, String(value))
    }
  })
  
  return url.toString()
}

/**
 * Build weather icon URL
 */
export function buildIconUrl(iconId: string, size: '2x' | '4x' = '2x'): string {
  return `${OPENWEATHER_CONFIG.ICON_URL}/${iconId}${size === '2x' ? '@2x' : '@4x'}.png`
}

/**
 * Build current weather API URL
 */
export function buildCurrentWeatherUrl(params: LocationParams & WeatherApiParams): string {
  return buildApiUrl(WEATHER_ENDPOINTS.CURRENT_WEATHER, params)
}

/**
 * Build forecast API URL
 */
export function buildForecastUrl(params: ForecastParams): string {
  return buildApiUrl(WEATHER_ENDPOINTS.FORECAST_5DAY, params)
}

/**
 * Build One Call API URL
 */
export function buildOneCallUrl(params: OneCallParams): string {
  const { exclude, ...otherParams } = params
  const urlParams = {
    ...otherParams,
    ...(exclude && exclude.length > 0 && { exclude: exclude.join(',') })
  }
  return buildApiUrl(WEATHER_ENDPOINTS.ONE_CALL, urlParams)
}

/**
 * Build geocoding API URL
 */
export function buildGeocodingUrl(params: GeocodingParams, reverse = false): string {
  const endpoint = reverse ? GEOCODING_ENDPOINTS.REVERSE : GEOCODING_ENDPOINTS.DIRECT
  return buildApiUrl(endpoint, params)
}

// =============================================================================
// ERROR CODE MAPPINGS
// =============================================================================

export const OPENWEATHER_ERROR_CODES = {
  // HTTP Status Codes
  200: 'Success',
  400: 'Bad Request - Invalid parameters',
  401: 'Unauthorized - Invalid API key',
  404: 'Not Found - Location not found',
  429: 'Too Many Requests - Rate limit exceeded',
  500: 'Internal Server Error',
  502: 'Bad Gateway',
  503: 'Service Unavailable',
  504: 'Gateway Timeout',
  
  // OpenWeatherMap specific codes
  1000: 'Invalid API key',
  1001: 'API key not activated',
  1002: 'API key suspended',
  1003: 'API key exceeded calls limit',
  1004: 'Invalid API key type',
  1005: 'Invalid API key format',
  1006: 'API key blocked',
} as const

export type OpenWeatherErrorCode = keyof typeof OPENWEATHER_ERROR_CODES

/**
 * Map HTTP status code to error information
 */
export function mapErrorCode(statusCode: number): WeatherApiError {
  const message = OPENWEATHER_ERROR_CODES[statusCode as OpenWeatherErrorCode] 
    || `Unknown error (${statusCode})`
  
  return {
    code: statusCode,
    message,
    timestamp: new Date(),
  }
}

// =============================================================================
// UNITS CONVERSION UTILITIES
// =============================================================================

export const UNIT_CONVERSIONS = {
  TEMPERATURE: {
    // Kelvin to Celsius
    kelvinToCelsius: (k: number) => k - 273.15,
    // Kelvin to Fahrenheit  
    kelvinToFahrenheit: (k: number) => (k - 273.15) * 9/5 + 32,
    // Celsius to Fahrenheit
    celsiusToFahrenheit: (c: number) => c * 9/5 + 32,
    // Fahrenheit to Celsius
    fahrenheitToCelsius: (f: number) => (f - 32) * 5/9,
  },
  
  SPEED: {
    // Meters per second to kilometers per hour
    mpsToKmh: (mps: number) => mps * 3.6,
    // Meters per second to miles per hour
    mpsToMph: (mps: number) => mps * 2.237,
    // Kilometers per hour to miles per hour
    kmhToMph: (kmh: number) => kmh * 0.621,
    // Miles per hour to kilometers per hour
    mphToKmh: (mph: number) => mph * 1.609,
  },
  
  PRESSURE: {
    // Hectopascals to inches of mercury
    hPaToInHg: (hPa: number) => hPa * 0.02953,
    // Hectopascals to millimeters of mercury
    hPaToMmHg: (hPa: number) => hPa * 0.7501,
  },
  
  DISTANCE: {
    // Meters to kilometers
    metersToKm: (m: number) => m / 1000,
    // Meters to miles
    metersToMiles: (m: number) => m * 0.000621,
    // Kilometers to miles
    kmToMiles: (km: number) => km * 0.621,
  },
} as const

/**
 * Convert temperature based on target unit
 */
export function convertTemperature(
  value: number, 
  from: 'K' | 'C' | 'F', 
  to: TemperatureUnit
): number {
  if (from === 'K' && to === 'C') return UNIT_CONVERSIONS.TEMPERATURE.kelvinToCelsius(value)
  if (from === 'K' && to === 'F') return UNIT_CONVERSIONS.TEMPERATURE.kelvinToFahrenheit(value)
  if (from === 'C' && to === 'F') return UNIT_CONVERSIONS.TEMPERATURE.celsiusToFahrenheit(value)
  if (from === 'F' && to === 'C') return UNIT_CONVERSIONS.TEMPERATURE.fahrenheitToCelsius(value)
  return value // Same unit or unsupported conversion
}

/**
 * Convert wind speed based on target unit
 */
export function convertWindSpeed(value: number, to: SpeedUnit): number {
  // OpenWeatherMap returns wind speed in m/s by default
  switch (to) {
    case 'kmh': return UNIT_CONVERSIONS.SPEED.mpsToKmh(value)
    case 'mph': return UNIT_CONVERSIONS.SPEED.mpsToMph(value)
    case 'mps': return value
    default: return value
  }
}

// =============================================================================
// API CONFIGURATION VALIDATION
// =============================================================================

/**
 * Validate API configuration
 */
export function validateApiConfig(): { isValid: boolean; errors: string[] } {
  const errors: string[] = []
  
  // Check API key
  if (!env.openWeatherApiKey) {
    errors.push('OpenWeatherMap API key is required')
  } else if (env.openWeatherApiKey.length < 10) {
    errors.push('OpenWeatherMap API key appears to be invalid (too short)')
  }
  
  // Check base URLs
  try {
    new URL(env.openWeatherBaseUrl)
  } catch {
    errors.push('Invalid OpenWeatherMap base URL')
  }
  
  try {
    new URL(env.openWeatherGeoUrl)
  } catch {
    errors.push('Invalid OpenWeatherMap geocoding URL')
  }
  
  return {
    isValid: errors.length === 0,
    errors
  }
}

/**
 * Get default weather service configuration
 */
export function getDefaultWeatherConfig(): WeatherServiceConfig {
  return {
    source: 'openweathermap',
    apiKey: env.openWeatherApiKey,
    baseUrl: env.openWeatherBaseUrl,
    units: 'metric',
    language: 'en',
    timeout: OPENWEATHER_CONFIG.TIMEOUTS.DEFAULT,
  }
}

// =============================================================================
// RATE LIMITING UTILITIES
// =============================================================================

interface RateLimitState {
  callsThisMinute: number
  callsToday: number
  callsThisMonth: number
  lastResetMinute: number
  lastResetDay: number
  lastResetMonth: number
}

/**
 * Simple in-memory rate limiter for API calls
 */
export class ApiRateLimiter {
  private state: RateLimitState = {
    callsThisMinute: 0,
    callsToday: 0,
    callsThisMonth: 0,
    lastResetMinute: Date.now(),
    lastResetDay: Date.now(),
    lastResetMonth: Date.now(),
  }
  
  /**
   * Check if request can proceed without exceeding rate limits
   */
  canMakeRequest(): boolean {
    this.resetCountersIfNeeded()
    
    return (
      this.state.callsThisMinute < OPENWEATHER_CONFIG.RATE_LIMITS.CALLS_PER_MINUTE &&
      this.state.callsToday < OPENWEATHER_CONFIG.RATE_LIMITS.CALLS_PER_DAY &&
      this.state.callsThisMonth < OPENWEATHER_CONFIG.RATE_LIMITS.CALLS_PER_MONTH
    )
  }
  
  /**
   * Record a successful API call
   */
  recordCall(): void {
    this.resetCountersIfNeeded()
    this.state.callsThisMinute++
    this.state.callsToday++
    this.state.callsThisMonth++
  }
  
  /**
   * Get current rate limit status
   */
  getStatus(): {
    remainingCallsThisMinute: number
    remainingCallsToday: number
    remainingCallsThisMonth: number
  } {
    this.resetCountersIfNeeded()
    
    return {
      remainingCallsThisMinute: Math.max(0, 
        OPENWEATHER_CONFIG.RATE_LIMITS.CALLS_PER_MINUTE - this.state.callsThisMinute
      ),
      remainingCallsToday: Math.max(0,
        OPENWEATHER_CONFIG.RATE_LIMITS.CALLS_PER_DAY - this.state.callsToday
      ),
      remainingCallsThisMonth: Math.max(0,
        OPENWEATHER_CONFIG.RATE_LIMITS.CALLS_PER_MONTH - this.state.callsThisMonth
      ),
    }
  }
  
  private resetCountersIfNeeded(): void {
    const now = Date.now()
    
    // Reset minute counter
    if (now - this.state.lastResetMinute >= 60000) {
      this.state.callsThisMinute = 0
      this.state.lastResetMinute = now
    }
    
    // Reset day counter  
    if (now - this.state.lastResetDay >= 86400000) {
      this.state.callsToday = 0
      this.state.lastResetDay = now
    }
    
    // Reset month counter (approximate - 30 days)
    if (now - this.state.lastResetMonth >= 2592000000) {
      this.state.callsThisMonth = 0
      this.state.lastResetMonth = now
    }
  }
}

// Global rate limiter instance
export const weatherApiRateLimiter = new ApiRateLimiter()