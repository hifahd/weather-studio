/**
 * Weather API service layer
 * Handles all interactions with OpenWeatherMap API
 */

import axios, { type AxiosInstance, type AxiosError } from 'axios'
import type { 
  CurrentWeather,
  WeatherForecast,
  OpenWeatherMapCurrentResponse,
  OpenWeatherMapForecastResponse,
  OpenWeatherMapOneCallResponse,
  WeatherServiceError,
  LocationInfo,
  Coordinates
} from '../types/weather'
import type { GeocodingResult } from '../types/location'
import { 
  buildCurrentWeatherUrl,
  buildForecastUrl,
  buildOneCallUrl,
  buildGeocodingUrl,
  mapErrorCode,
  OPENWEATHER_CONFIG,
  getDefaultWeatherConfig,
  validateApiConfig
} from './weatherApiConfig'
import { weatherRateLimiter } from './rateLimiter'
import { transformCurrentWeather, transformForecastWeather } from './weatherTransformers'

// =============================================================================
// HTTP CLIENT CONFIGURATION
// =============================================================================

/**
 * Create configured axios instance for weather API
 */
function createWeatherApiClient(): AxiosInstance {
  const config = getDefaultWeatherConfig()
  
  const client = axios.create({
    timeout: config.timeout,
    headers: {
      'Accept': 'application/json',
      'Content-Type': 'application/json',
      'User-Agent': 'WeatherVisualizationHub/1.0',
    },
  })
  
  // Request interceptor for enhanced rate limiting
  client.interceptors.request.use(
    async (config) => {
      try {
        // Request permission from enhanced rate limiter
        const hasPermission = await weatherRateLimiter.requestPermission(1, 10000) // Priority 1, 10s timeout
        
        if (!hasPermission) {
          const status = weatherRateLimiter.getStatus()
          const error = new Error('Rate limit exceeded') as WeatherServiceError
          error.isRateLimited = true
          error.isNetworkError = false
          error.isAuthError = false
          error.retryAfter = Math.ceil(status.waitTime / 1000)
          error.apiError = {
            code: 429,
            message: `Rate limit exceeded. ${status.limitedBy ? `Limited by: ${status.limitedBy}` : ''} Wait time: ${Math.ceil(status.waitTime / 1000)}s`,
            timestamp: new Date(),
            endpoint: config.url,
          }
          throw error
        }
        
        return config
      } catch (rateLimitError) {
        if (rateLimitError instanceof Error && rateLimitError.message.includes('timeout')) {
          const error = new Error('Rate limit queue timeout') as WeatherServiceError
          error.isRateLimited = true
          error.isNetworkError = false
          error.isAuthError = false
          error.retryAfter = 60
          throw error
        }
        throw rateLimitError
      }
    },
    (error) => Promise.reject(error)
  )
  
  // Response interceptor for error handling and rate limit tracking
  client.interceptors.response.use(
    (response) => {
      // Record successful API call in enhanced rate limiter
      weatherRateLimiter.recordCall()
      return response
    },
    (error: AxiosError) => {
      // Handle rate limit responses for adaptive limiting
      if (error.response?.status === 429) {
        const retryAfter = error.response.headers['retry-after']
        weatherRateLimiter.handleRateLimitResponse(retryAfter ? parseInt(retryAfter, 10) : undefined)
      }
      
      const weatherError = transformAxiosError(error)
      return Promise.reject(weatherError)
    }
  )
  
  return client
}

/**
 * Transform axios error to WeatherServiceError
 */
function transformAxiosError(error: AxiosError): WeatherServiceError {
  const weatherError = new Error(error.message) as WeatherServiceError
  
  // Network error
  if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
    weatherError.isNetworkError = true
    weatherError.isRateLimited = false
    weatherError.isAuthError = false
    weatherError.message = 'Network timeout - please check your connection'
    return weatherError
  }
  
  // No response received
  if (!error.response) {
    weatherError.isNetworkError = true
    weatherError.isRateLimited = false
    weatherError.isAuthError = false
    weatherError.message = 'Network error - unable to reach weather service'
    return weatherError
  }
  
  // HTTP error response
  const status = error.response.status
  const apiError = mapErrorCode(status)
  
  weatherError.apiError = {
    ...apiError,
    endpoint: error.config?.url,
    details: typeof error.response.data === 'string' 
      ? error.response.data 
      : JSON.stringify(error.response.data)
  }
  
  // Categorize error types
  weatherError.isNetworkError = false
  weatherError.isRateLimited = status === 429
  weatherError.isAuthError = status === 401 || status === 403
  
  // Set retry after for rate limited requests
  if (weatherError.isRateLimited) {
    const retryAfter = error.response.headers['retry-after']
    weatherError.retryAfter = retryAfter ? parseInt(retryAfter, 10) : 60
  }
  
  // Set user-friendly message
  switch (status) {
    case 400:
      weatherError.message = 'Invalid location or parameters'
      break
    case 401:
      weatherError.message = 'Invalid API key - please check your configuration'
      break
    case 404:
      weatherError.message = 'Location not found'
      break
    case 429:
      weatherError.message = 'Too many requests - please try again later'
      break
    case 500:
    case 502:
    case 503:
    case 504:
      weatherError.message = 'Weather service temporarily unavailable'
      break
    default:
      weatherError.message = `Weather service error (${status})`
  }
  
  return weatherError
}

// Global API client instance
const weatherApiClient = createWeatherApiClient()

// =============================================================================
// CURRENT WEATHER API
// =============================================================================

/**
 * Fetch current weather by city name
 */
export async function getCurrentWeatherByCity(
  cityName: string,
  units: 'metric' | 'imperial' = 'metric',
  language = 'en'
): Promise<CurrentWeather> {
  try {
    // Validate API configuration
    const validation = validateApiConfig()
    if (!validation.isValid) {
      throw new Error(`API configuration invalid: ${validation.errors.join(', ')}`)
    }
    
    const url = buildCurrentWeatherUrl({
      q: cityName,
      units,
      lang: language as any,
    })
    
    const response = await weatherApiClient.get<OpenWeatherMapCurrentResponse>(url)
    return transformCurrentWeather(response.data)
    
  } catch (error) {
    if (error instanceof Error && 'isRateLimited' in error) {
      throw error // Re-throw WeatherServiceError as-is
    }
    
    // Transform unexpected errors
    const serviceError = new Error(`Failed to fetch weather for ${cityName}`) as WeatherServiceError
    serviceError.isNetworkError = true
    serviceError.isRateLimited = false
    serviceError.isAuthError = false
    serviceError.cause = error
    throw serviceError
  }
}

/**
 * Fetch current weather by coordinates
 */
export async function getCurrentWeatherByCoordinates(
  coordinates: Coordinates,
  units: 'metric' | 'imperial' = 'metric',
  language = 'en'
): Promise<CurrentWeather> {
  try {
    const validation = validateApiConfig()
    if (!validation.isValid) {
      throw new Error(`API configuration invalid: ${validation.errors.join(', ')}`)
    }
    
    const url = buildCurrentWeatherUrl({
      lat: coordinates.latitude,
      lon: coordinates.longitude,
      units,
      lang: language as any,
    })
    
    const response = await weatherApiClient.get<OpenWeatherMapCurrentResponse>(url)
    return transformCurrentWeather(response.data)
    
  } catch (error) {
    if (error instanceof Error && 'isRateLimited' in error) {
      throw error
    }
    
    const serviceError = new Error(
      `Failed to fetch weather for coordinates ${coordinates.latitude}, ${coordinates.longitude}`
    ) as WeatherServiceError
    serviceError.isNetworkError = true
    serviceError.isRateLimited = false
    serviceError.isAuthError = false
    serviceError.cause = error
    throw serviceError
  }
}

/**
 * Fetch current weather by location ID
 */
export async function getCurrentWeatherById(
  locationId: number,
  units: 'metric' | 'imperial' = 'metric',
  language = 'en'
): Promise<CurrentWeather> {
  try {
    const validation = validateApiConfig()
    if (!validation.isValid) {
      throw new Error(`API configuration invalid: ${validation.errors.join(', ')}`)
    }
    
    const url = buildCurrentWeatherUrl({
      id: locationId,
      units,
      lang: language as any,
    })
    
    const response = await weatherApiClient.get<OpenWeatherMapCurrentResponse>(url)
    return transformCurrentWeather(response.data)
    
  } catch (error) {
    if (error instanceof Error && 'isRateLimited' in error) {
      throw error
    }
    
    const serviceError = new Error(`Failed to fetch weather for location ID ${locationId}`) as WeatherServiceError
    serviceError.isNetworkError = true
    serviceError.isRateLimited = false
    serviceError.isAuthError = false
    serviceError.cause = error
    throw serviceError
  }
}

// =============================================================================
// FORECAST API
// =============================================================================

/**
 * Fetch 5-day weather forecast by city name
 */
export async function getForecastByCity(
  cityName: string,
  units: 'metric' | 'imperial' = 'metric',
  language = 'en'
): Promise<WeatherForecast> {
  try {
    const validation = validateApiConfig()
    if (!validation.isValid) {
      throw new Error(`API configuration invalid: ${validation.errors.join(', ')}`)
    }
    
    const url = buildForecastUrl({
      q: cityName,
      units,
      lang: language as any,
    })
    
    const response = await weatherApiClient.get<OpenWeatherMapForecastResponse>(url)
    return transformForecastWeather(response.data)
    
  } catch (error) {
    if (error instanceof Error && 'isRateLimited' in error) {
      throw error
    }
    
    const serviceError = new Error(`Failed to fetch forecast for ${cityName}`) as WeatherServiceError
    serviceError.isNetworkError = true
    serviceError.isRateLimited = false
    serviceError.isAuthError = false
    serviceError.cause = error
    throw serviceError
  }
}

/**
 * Fetch 5-day weather forecast by coordinates
 */
export async function getForecastByCoordinates(
  coordinates: Coordinates,
  units: 'metric' | 'imperial' = 'metric',
  language = 'en'
): Promise<WeatherForecast> {
  try {
    const validation = validateApiConfig()
    if (!validation.isValid) {
      throw new Error(`API configuration invalid: ${validation.errors.join(', ')}`)
    }
    
    const url = buildForecastUrl({
      lat: coordinates.latitude,
      lon: coordinates.longitude,
      units,
      lang: language as any,
    })
    
    const response = await weatherApiClient.get<OpenWeatherMapForecastResponse>(url)
    return transformForecastWeather(response.data)
    
  } catch (error) {
    if (error instanceof Error && 'isRateLimited' in error) {
      throw error
    }
    
    const serviceError = new Error(
      `Failed to fetch forecast for coordinates ${coordinates.latitude}, ${coordinates.longitude}`
    ) as WeatherServiceError
    serviceError.isNetworkError = true
    serviceError.isRateLimited = false
    serviceError.isAuthError = false
    serviceError.cause = error
    throw serviceError
  }
}

// =============================================================================
// ONE CALL API (COMPREHENSIVE WEATHER DATA)
// =============================================================================

/**
 * Fetch comprehensive weather data using One Call API
 * Includes current, hourly, daily, and alerts (if available)
 */
export async function getOneCallWeather(
  coordinates: Coordinates,
  units: 'metric' | 'imperial' = 'metric',
  language = 'en',
  exclude: Array<'current' | 'minutely' | 'hourly' | 'daily' | 'alerts'> = []
): Promise<WeatherForecast> {
  try {
    const validation = validateApiConfig()
    if (!validation.isValid) {
      throw new Error(`API configuration invalid: ${validation.errors.join(', ')}`)
    }
    
    const url = buildOneCallUrl({
      lat: coordinates.latitude,
      lon: coordinates.longitude,
      units,
      lang: language as any,
      exclude: exclude.length > 0 ? exclude : undefined,
    })
    
    const response = await weatherApiClient.get<OpenWeatherMapOneCallResponse>(url)
    return transformForecastWeather(response.data)
    
  } catch (error) {
    if (error instanceof Error && 'isRateLimited' in error) {
      throw error
    }
    
    const serviceError = new Error(
      `Failed to fetch comprehensive weather for coordinates ${coordinates.latitude}, ${coordinates.longitude}`
    ) as WeatherServiceError
    serviceError.isNetworkError = true
    serviceError.isRateLimited = false
    serviceError.isAuthError = false
    serviceError.cause = error
    throw serviceError
  }
}

// =============================================================================
// BATCH OPERATIONS
// =============================================================================

/**
 * Fetch current weather for multiple locations
 * Uses Promise.allSettledl to handle partial failures
 */
export async function getCurrentWeatherBatch(
  locations: Array<{ name: string } | { coordinates: Coordinates } | { id: number }>,
  units: 'metric' | 'imperial' = 'metric',
  language = 'en'
): Promise<Array<{ location: string; weather?: CurrentWeather; error?: WeatherServiceError }>> {
  // Limit batch size to prevent rate limiting
  const limitedLocations = locations.slice(0, OPENWEATHER_CONFIG.LIMITS.MAX_LOCATIONS_BULK)
  
  const promises = limitedLocations.map(async (location, index) => {
    try {
      let weather: CurrentWeather
      let locationKey: string
      
      if ('name' in location) {
        weather = await getCurrentWeatherByCity(location.name, units, language)
        locationKey = location.name
      } else if ('coordinates' in location) {
        weather = await getCurrentWeatherByCoordinates(location.coordinates, units, language)
        locationKey = `${location.coordinates.latitude},${location.coordinates.longitude}`
      } else if ('id' in location) {
        weather = await getCurrentWeatherById(location.id, units, language)
        locationKey = location.id.toString()
      } else {
        throw new Error('Invalid location format')
      }
      
      return { location: locationKey, weather }
    } catch (error) {
      const locationKey = 'name' in location 
        ? location.name 
        : 'coordinates' in location
        ? `${location.coordinates.latitude},${location.coordinates.longitude}`
        : location.id.toString()
        
      return { 
        location: locationKey, 
        error: error as WeatherServiceError 
      }
    }
  })
  
  const results = await Promise.allSettled(promises)
  
  return results.map((result, index) => {
    if (result.status === 'fulfilled') {
      return result.value
    } else {
      const locationKey = `location_${index}`
      return {
        location: locationKey,
        error: result.reason as WeatherServiceError
      }
    }
  })
}

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

/**
 * Test API connectivity and configuration
 */
export async function testApiConnection(): Promise<{
  isConnected: boolean
  responseTime: number
  error?: WeatherServiceError
}> {
  const startTime = Date.now()
  
  try {
    // Test with a known location (London)
    await getCurrentWeatherByCity('London,GB', 'metric', 'en')
    
    return {
      isConnected: true,
      responseTime: Date.now() - startTime,
    }
  } catch (error) {
    return {
      isConnected: false,
      responseTime: Date.now() - startTime,
      error: error as WeatherServiceError,
    }
  }
}

/**
 * Get current API rate limit status
 */
export function getApiRateLimitStatus() {
  return weatherRateLimiter.getStatus()
}

/**
 * Get rate limit queue statistics
 */
export function getRateLimitQueueStats() {
  return weatherRateLimiter.getQueueStats()
}

/**
 * Clear rate limit queue (emergency function)
 */
export function clearRateLimitQueue() {
  weatherRateLimiter.clearQueue()
}

/**
 * Clear API client cache (if any caching is implemented)
 */
export function clearApiCache(): void {
  // Future implementation for clearing any client-side cache
  console.log('API cache cleared')
}