/**
 * Mock-aware weather API service
 * Automatically switches between real API and mock data based on configuration
 */

import type { CurrentWeather, WeatherForecast, Coordinates } from '../types/weather'
import type { GeocodingResult, LocationSearchResult, LocationSuggestion } from '../types/location'

import {
  shouldMockWeatherApi,
  shouldMockGeocodingApi,
  shouldMockLocation,
  getMockDelay,
  shouldSimulateError,
  logMockCall,
  generateMockError,
  mockConfig,
} from '../config/mockConfig'

import {
  getMockCurrentWeatherByCity,
  getMockCurrentWeatherByCoordinates,
  getMockForecastByCity,
  getMockLocationSearch,
  getMockLocationSuggestions,
  WEATHER_SCENARIOS,
  generateRandomWeatherData,
  MOCK_LOCATIONS,
} from '../mocks/weatherData'

// Import real API functions
import * as realWeatherApi from './weatherApi'
import * as realGeocodingApi from './geocodingApi'

// =============================================================================
// MOCK-AWARE WEATHER API
// =============================================================================

/**
 * Get current weather by city - mock-aware
 */
export async function getCurrentWeatherByCity(
  cityName: string,
  units: 'metric' | 'imperial' = 'metric',
  language = 'en'
): Promise<CurrentWeather> {
  logMockCall('getCurrentWeatherByCity', { cityName, units, language })
  
  if (shouldMockWeatherApi() || shouldMockLocation(cityName)) {
    // Simulate error if configured
    if (shouldSimulateError()) {
      throw generateMockError()
    }
    
    // Add delay if configured
    const delay = getMockDelay()
    if (delay > 0) {
      await new Promise(resolve => setTimeout(resolve, delay))
    }
    
    // Handle forced scenarios
    if (mockConfig.forcedScenario) {
      const location = MOCK_LOCATIONS.find(loc => 
        loc.name.toLowerCase() === cityName.toLowerCase()
      ) || MOCK_LOCATIONS[0]
      
      return WEATHER_SCENARIOS[mockConfig.forcedScenario](location)
    }
    
    return getMockCurrentWeatherByCity(cityName)
  }
  
  // Use real API
  return realWeatherApi.getCurrentWeatherByCity(cityName, units, language)
}

/**
 * Get current weather by coordinates - mock-aware
 */
export async function getCurrentWeatherByCoordinates(
  coordinates: Coordinates,
  units: 'metric' | 'imperial' = 'metric',
  language = 'en'
): Promise<CurrentWeather> {
  logMockCall('getCurrentWeatherByCoordinates', { coordinates, units, language })
  
  if (shouldMockWeatherApi()) {
    // Simulate error if configured
    if (shouldSimulateError()) {
      throw generateMockError()
    }
    
    // Add delay if configured
    const delay = getMockDelay()
    if (delay > 0) {
      await new Promise(resolve => setTimeout(resolve, delay))
    }
    
    // Handle forced scenarios
    if (mockConfig.forcedScenario) {
      const location = MOCK_LOCATIONS[0] // Use first location as default
      location.coordinates = coordinates // Update coordinates
      return WEATHER_SCENARIOS[mockConfig.forcedScenario](location)
    }
    
    return getMockCurrentWeatherByCoordinates(coordinates)
  }
  
  // Use real API
  return realWeatherApi.getCurrentWeatherByCoordinates(coordinates, units, language)
}

/**
 * Get current weather by location ID - mock-aware
 */
export async function getCurrentWeatherById(
  locationId: number,
  units: 'metric' | 'imperial' = 'metric',
  language = 'en'
): Promise<CurrentWeather> {
  logMockCall('getCurrentWeatherById', { locationId, units, language })
  
  if (shouldMockWeatherApi()) {
    // Simulate error if configured
    if (shouldSimulateError()) {
      throw generateMockError()
    }
    
    // Add delay if configured
    const delay = getMockDelay()
    if (delay > 0) {
      await new Promise(resolve => setTimeout(resolve, delay))
    }
    
    // Mock by using first location (simplified)
    return getMockCurrentWeatherByCity(MOCK_LOCATIONS[0].name)
  }
  
  // Use real API
  return realWeatherApi.getCurrentWeatherById(locationId, units, language)
}

/**
 * Get 5-day forecast by city - mock-aware
 */
export async function getForecastByCity(
  cityName: string,
  units: 'metric' | 'imperial' = 'metric',
  language = 'en'
): Promise<WeatherForecast> {
  logMockCall('getForecastByCity', { cityName, units, language })
  
  if (shouldMockWeatherApi() || shouldMockLocation(cityName)) {
    // Simulate error if configured
    if (shouldSimulateError()) {
      throw generateMockError()
    }
    
    // Add delay if configured
    const delay = getMockDelay()
    if (delay > 0) {
      await new Promise(resolve => setTimeout(resolve, delay))
    }
    
    return getMockForecastByCity(cityName)
  }
  
  // Use real API
  return realWeatherApi.getForecastByCity(cityName, units, language)
}

/**
 * Get 5-day forecast by coordinates - mock-aware
 */
export async function getForecastByCoordinates(
  coordinates: Coordinates,
  units: 'metric' | 'imperial' = 'metric',
  language = 'en'
): Promise<WeatherForecast> {
  logMockCall('getForecastByCoordinates', { coordinates, units, language })
  
  if (shouldMockWeatherApi()) {
    // Simulate error if configured
    if (shouldSimulateError()) {
      throw generateMockError()
    }
    
    // Add delay if configured
    const delay = getMockDelay()
    if (delay > 0) {
      await new Promise(resolve => setTimeout(resolve, delay))
    }
    
    // Find closest mock city
    const closestCity = MOCK_LOCATIONS.reduce((closest, location) => {
      const distance = Math.sqrt(
        Math.pow(location.coordinates.latitude - coordinates.latitude, 2) +
        Math.pow(location.coordinates.longitude - coordinates.longitude, 2)
      )
      
      const closestDistance = Math.sqrt(
        Math.pow(closest.coordinates.latitude - coordinates.latitude, 2) +
        Math.pow(closest.coordinates.longitude - coordinates.longitude, 2)
      )
      
      return distance < closestDistance ? location : closest
    }, MOCK_LOCATIONS[0])
    
    return getMockForecastByCity(closestCity.name)
  }
  
  // Use real API
  return realWeatherApi.getForecastByCoordinates(coordinates, units, language)
}

/**
 * Get comprehensive weather data using One Call API - mock-aware
 */
export async function getOneCallWeather(
  coordinates: Coordinates,
  units: 'metric' | 'imperial' = 'metric',
  language = 'en',
  exclude: Array<'current' | 'minutely' | 'hourly' | 'daily' | 'alerts'> = []
): Promise<WeatherForecast> {
  logMockCall('getOneCallWeather', { coordinates, units, language, exclude })
  
  if (shouldMockWeatherApi()) {
    // Simulate error if configured
    if (shouldSimulateError()) {
      throw generateMockError()
    }
    
    // Add delay if configured
    const delay = getMockDelay()
    if (delay > 0) {
      await new Promise(resolve => setTimeout(resolve, delay))
    }
    
    // Use forecast by coordinates mock
    return getForecastByCoordinates(coordinates, units, language)
  }
  
  // Use real API
  return realWeatherApi.getOneCallWeather(coordinates, units, language, exclude)
}

/**
 * Get current weather for multiple locations - mock-aware
 */
export async function getCurrentWeatherBatch(
  locations: Array<{ name: string } | { coordinates: Coordinates } | { id: number }>,
  units: 'metric' | 'imperial' = 'metric',
  language = 'en'
): Promise<Array<{ location: string; weather?: CurrentWeather; error?: any }>> {
  logMockCall('getCurrentWeatherBatch', { locations: locations.length, units, language })
  
  if (shouldMockWeatherApi()) {
    // Simulate error if configured
    if (shouldSimulateError()) {
      throw generateMockError()
    }
    
    // Add delay if configured
    const delay = getMockDelay()
    if (delay > 0) {
      await new Promise(resolve => setTimeout(resolve, delay))
    }
    
    // Process each location with mock data
    const results = await Promise.allSettled(
      locations.map(async (location) => {
        if ('name' in location) {
          const weather = await getMockCurrentWeatherByCity(location.name)
          return { location: location.name, weather }
        } else if ('coordinates' in location) {
          const weather = await getMockCurrentWeatherByCoordinates(location.coordinates)
          const locationKey = `${location.coordinates.latitude},${location.coordinates.longitude}`
          return { location: locationKey, weather }
        } else {
          const weather = await getMockCurrentWeatherByCity(MOCK_LOCATIONS[0].name)
          return { location: location.id.toString(), weather }
        }
      })
    )
    
    return results.map((result) => {
      if (result.status === 'fulfilled') {
        return result.value
      } else {
        return {
          location: 'unknown',
          error: result.reason,
        }
      }
    })
  }
  
  // Use real API
  return realWeatherApi.getCurrentWeatherBatch(locations, units, language)
}

// =============================================================================
// MOCK-AWARE GEOCODING API
// =============================================================================

/**
 * Search for locations - mock-aware
 */
export async function searchLocations(query: {
  query: string
  limit?: number
  countryCode?: string
  proximityBias?: Coordinates
  language?: string
}): Promise<LocationSearchResult> {
  logMockCall('searchLocations', query)
  
  if (shouldMockGeocodingApi() || shouldMockLocation(query.query)) {
    // Simulate error if configured
    if (shouldSimulateError()) {
      throw generateMockError()
    }
    
    // Add delay if configured
    const delay = getMockDelay()
    if (delay > 0) {
      await new Promise(resolve => setTimeout(resolve, delay))
    }
    
    return getMockLocationSearch(query.query)
  }
  
  // Use real API
  return realGeocodingApi.searchLocations(query)
}

/**
 * Reverse geocoding - mock-aware
 */
export async function reverseGeocode(query: {
  coordinates: Coordinates
  limit?: number
  language?: string
  detailLevel?: 'country' | 'state' | 'city' | 'street'
}): Promise<GeocodingResult[]> {
  logMockCall('reverseGeocode', query)
  
  if (shouldMockGeocodingApi()) {
    // Simulate error if configured
    if (shouldSimulateError()) {
      throw generateMockError()
    }
    
    // Add delay if configured
    const delay = getMockDelay()
    if (delay > 0) {
      await new Promise(resolve => setTimeout(resolve, delay))
    }
    
    // Find closest mock location
    const closestLocation = MOCK_LOCATIONS.reduce((closest, location) => {
      const distance = Math.sqrt(
        Math.pow(location.coordinates.latitude - query.coordinates.latitude, 2) +
        Math.pow(location.coordinates.longitude - query.coordinates.longitude, 2)
      )
      
      const closestDistance = Math.sqrt(
        Math.pow(closest.coordinates.latitude - query.coordinates.latitude, 2) +
        Math.pow(closest.coordinates.longitude - query.coordinates.longitude, 2)
      )
      
      return distance < closestDistance ? location : closest
    }, MOCK_LOCATIONS[0])
    
    return [{
      location: closestLocation,
      address: {
        city: closestLocation.name,
        state: closestLocation.state,
        country: closestLocation.countryName,
        countryCode: closestLocation.country,
        formattedAddress: `${closestLocation.name}${closestLocation.state ? `, ${closestLocation.state}` : ''}, ${closestLocation.countryName}`,
      },
      confidence: 0.95,
      source: 'mock',
      metadata: {},
    }]
  }
  
  // Use real API
  return realGeocodingApi.reverseGeocode(query)
}

/**
 * Get location suggestions - mock-aware
 */
export async function getLocationSuggestions(
  query: string,
  limit = 5
): Promise<LocationSuggestion[]> {
  logMockCall('getLocationSuggestions', { query, limit })
  
  if (shouldMockGeocodingApi() || shouldMockLocation(query)) {
    // Simulate error if configured
    if (shouldSimulateError()) {
      throw generateMockError()
    }
    
    // Add delay if configured
    const delay = getMockDelay()
    if (delay > 0) {
      await new Promise(resolve => setTimeout(resolve, delay))
    }
    
    return getMockLocationSuggestions(query)
  }
  
  // Use real API
  return realGeocodingApi.getLocationSuggestions(query, limit)
}

/**
 * Search for nearby locations - mock-aware
 */
export async function searchNearbyLocations(
  coordinates: Coordinates,
  radius = 50,
  limit = 10
): Promise<GeocodingResult[]> {
  logMockCall('searchNearbyLocations', { coordinates, radius, limit })
  
  if (shouldMockGeocodingApi()) {
    // Simulate error if configured
    if (shouldSimulateError()) {
      throw generateMockError()
    }
    
    // Add delay if configured
    const delay = getMockDelay()
    if (delay > 0) {
      await new Promise(resolve => setTimeout(resolve, delay))
    }
    
    // Return reverse geocoding result
    return reverseGeocode({ coordinates, limit })
  }
  
  // Use real API
  return realGeocodingApi.searchNearbyLocations(coordinates, radius, limit)
}

/**
 * Batch reverse geocoding - mock-aware
 */
export async function batchReverseGeocode(
  coordinates: Coordinates[],
  limit = 1
): Promise<Array<{ coordinates: Coordinates; results: GeocodingResult[]; error?: any }>> {
  logMockCall('batchReverseGeocode', { coordinates: coordinates.length, limit })
  
  if (shouldMockGeocodingApi()) {
    // Simulate error if configured
    if (shouldSimulateError()) {
      throw generateMockError()
    }
    
    // Add delay if configured
    const delay = getMockDelay()
    if (delay > 0) {
      await new Promise(resolve => setTimeout(resolve, delay))
    }
    
    // Process each coordinate set
    const results = await Promise.allSettled(
      coordinates.map(async (coords) => {
        const results = await reverseGeocode({ coordinates: coords, limit })
        return { coordinates: coords, results }
      })
    )
    
    return results.map((result) => {
      if (result.status === 'fulfilled') {
        return result.value
      } else {
        return {
          coordinates: { latitude: 0, longitude: 0 },
          results: [],
          error: result.reason,
        }
      }
    })
  }
  
  // Use real API
  return realGeocodingApi.batchReverseGeocode(coordinates, limit)
}

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

/**
 * Test API connectivity - mock-aware
 */
export async function testApiConnection(): Promise<{
  isConnected: boolean
  responseTime: number
  error?: any
}> {
  logMockCall('testApiConnection')
  
  const startTime = Date.now()
  
  if (shouldMockWeatherApi()) {
    // Simulate delay
    const delay = getMockDelay()
    if (delay > 0) {
      await new Promise(resolve => setTimeout(resolve, delay))
    }
    
    // Simulate occasional connection failures
    if (shouldSimulateError()) {
      return {
        isConnected: false,
        responseTime: Date.now() - startTime,
        error: generateMockError(),
      }
    }
    
    return {
      isConnected: true,
      responseTime: Date.now() - startTime,
    }
  }
  
  // Use real API
  return realWeatherApi.testApiConnection()
}

/**
 * Get API rate limit status - mock-aware
 */
export function getApiRateLimitStatus() {
  if (shouldMockWeatherApi()) {
    logMockCall('getApiRateLimitStatus')
    
    // Return mock rate limit status
    return {
      canRequest: true,
      remainingMinute: 50,
      remainingDay: 800,
      remainingMonth: 28000,
      availableTokens: 10,
      nextTokenIn: 0,
      waitTime: 0,
      limitedBy: null,
    }
  }
  
  // Use real API
  return realWeatherApi.getApiRateLimitStatus()
}

/**
 * Clear API cache - mock-aware
 */
export function clearApiCache(): void {
  logMockCall('clearApiCache')
  
  if (!shouldMockWeatherApi()) {
    // Use real API
    realWeatherApi.clearApiCache()
  }
  
  // For mocks, just log the action
  console.warn('🎭 Mock API cache cleared')
}