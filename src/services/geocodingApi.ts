/**
 * Geocoding API service layer
 * Handles location search and reverse geocoding via OpenWeatherMap
 */

import axios, { type AxiosInstance } from 'axios'
import type {
  GeocodingQuery,
  ReverseGeocodingQuery,
  GeocodingResult,
  LocationInfo,
  LocationSearchResult,
  LocationSuggestion,
  Coordinates,
  LocationServiceError,
  LocationErrorCode,
  OpenWeatherMapGeocodingResponse,
  OpenWeatherMapReverseGeocodingResponse
} from '../types/location'
import { 
  buildGeocodingUrl,
  OPENWEATHER_CONFIG
} from './weatherApiConfig'
import { geocodingRateLimiter } from './rateLimiter'
import { env } from '../config/env'

// =============================================================================
// HTTP CLIENT CONFIGURATION
// =============================================================================

/**
 * Create configured axios instance for geocoding API
 */
function createGeocodingApiClient(): AxiosInstance {
  const client = axios.create({
    timeout: OPENWEATHER_CONFIG.TIMEOUTS.SEARCH,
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
        const hasPermission = await geocodingRateLimiter.requestPermission(0, 5000) // Lower priority, 5s timeout
        
        if (!hasPermission) {
          const error = new Error('Rate limit exceeded') as LocationServiceError
          error.code = LocationErrorCode.RATE_LIMITED
          throw error
        }
        
        return config
      } catch (rateLimitError) {
        const error = new Error('Rate limit queue timeout') as LocationServiceError
        error.code = LocationErrorCode.RATE_LIMITED
        throw error
      }
    },
    (error) => Promise.reject(error)
  )

  // Response interceptor for error handling
  client.interceptors.response.use(
    (response) => {
      geocodingRateLimiter.recordCall()
      return response
    },
    (error) => {
      // Handle rate limit responses for adaptive limiting
      if (error.response?.status === 429) {
        const retryAfter = error.response.headers['retry-after']
        geocodingRateLimiter.handleRateLimitResponse(retryAfter ? parseInt(retryAfter, 10) : undefined)
      }
      
      const locationError = transformGeocodingError(error)
      return Promise.reject(locationError)
    }
  )

  return client
}

/**
 * Transform axios error to LocationServiceError
 */
function transformGeocodingError(error: any): LocationServiceError {
  const locationError = new Error(error.message) as LocationServiceError
  
  if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
    locationError.code = LocationErrorCode.TIMEOUT
    locationError.message = 'Location search timed out'
    return locationError
  }
  
  if (!error.response) {
    locationError.code = LocationErrorCode.NETWORK_ERROR
    locationError.message = 'Network error during location search'
    return locationError
  }
  
  const status = error.response.status
  
  switch (status) {
    case 400:
      locationError.code = LocationErrorCode.INVALID_QUERY
      locationError.message = 'Invalid search query'
      break
    case 401:
    case 403:
      locationError.code = LocationErrorCode.PERMISSION_DENIED
      locationError.message = 'API access denied - check API key'
      break
    case 404:
      locationError.code = LocationErrorCode.NO_RESULTS
      locationError.message = 'No locations found'
      break
    case 429:
      locationError.code = LocationErrorCode.RATE_LIMITED
      locationError.message = 'Too many location requests'
      break
    default:
      locationError.code = LocationErrorCode.API_ERROR
      locationError.message = `Location service error (${status})`
  }
  
  return locationError
}

// Global geocoding client instance
const geocodingApiClient = createGeocodingApiClient()

// =============================================================================
// LOCATION SEARCH FUNCTIONS
// =============================================================================

/**
 * Search for locations by name with autocomplete functionality
 */
export async function searchLocations(
  query: GeocodingQuery
): Promise<LocationSearchResult> {
  const startTime = Date.now()
  
  try {
    // Validate query
    if (!query.query || query.query.trim().length < 2) {
      throw new LocationServiceError('Search query must be at least 2 characters long')
    }
    
    // Build API URL
    const url = buildGeocodingUrl({
      appid: env.openWeatherApiKey,
      q: query.query.trim(),
      limit: Math.min(query.limit || 5, OPENWEATHER_CONFIG.LIMITS.MAX_SEARCH_RESULTS),
    })
    
    // Make API request
    const response = await geocodingApiClient.get<OpenWeatherMapGeocodingResponse[]>(url)
    
    // Transform results
    const results: GeocodingResult[] = response.data.map((item, index) => 
      transformGeocodingResponse(item, query.query, index)
    )
    
    // Apply filters if provided
    const filteredResults = applyLocationFilters(results, query)
    
    return {
      results: filteredResults,
      totalResults: filteredResults.length,
      query,
      executionTime: Date.now() - startTime,
      sources: ['openweathermap'],
      fromCache: false,
    }
    
  } catch (error) {
    if (error instanceof LocationServiceError) {
      throw error
    }
    
    const locationError = new Error(`Location search failed: ${error}`) as LocationServiceError
    locationError.code = LocationErrorCode.API_ERROR
    locationError.query = query.query
    throw locationError
  }
}

/**
 * Reverse geocoding - convert coordinates to location information
 */
export async function reverseGeocode(
  query: ReverseGeocodingQuery
): Promise<GeocodingResult[]> {
  try {
    // Validate coordinates
    if (!isValidCoordinates(query.coordinates)) {
      const error = new Error('Invalid coordinates') as LocationServiceError
      error.code = LocationErrorCode.INVALID_COORDINATES
      error.coordinates = query.coordinates
      throw error
    }
    
    // Build API URL
    const url = buildGeocodingUrl({
      appid: env.openWeatherApiKey,
      lat: query.coordinates.latitude,
      lon: query.coordinates.longitude,
      limit: Math.min(query.limit || 1, 5),
    }, true) // true for reverse geocoding
    
    // Make API request
    const response = await geocodingApiClient.get<OpenWeatherMapReverseGeocodingResponse[]>(url)
    
    // Transform results
    const results: GeocodingResult[] = response.data.map((item, index) => 
      transformReverseGeocodingResponse(item, query.coordinates, index)
    )
    
    return results
    
  } catch (error) {
    if (error instanceof LocationServiceError) {
      throw error
    }
    
    const locationError = new Error(`Reverse geocoding failed: ${error}`) as LocationServiceError
    locationError.code = LocationErrorCode.API_ERROR
    locationError.coordinates = query.coordinates
    throw locationError
  }
}

/**
 * Get location suggestions for autocomplete
 */
export async function getLocationSuggestions(
  query: string,
  limit = 5
): Promise<LocationSuggestion[]> {
  try {
    const searchResult = await searchLocations({
      query,
      limit,
      language: 'en'
    })
    
    return searchResult.results.map(result => ({
      location: result.location,
      displayText: formatLocationDisplayName(result.location),
      secondaryText: formatLocationSecondaryText(result.location),
      relevance: result.confidence,
      matchRanges: findQueryMatches(query, result.location.name),
    }))
    
  } catch (error) {
    console.warn('Failed to get location suggestions:', error)
    return []
  }
}

/**
 * Search for locations near coordinates
 */
export async function searchNearbyLocations(
  coordinates: Coordinates,
  radius: number = 50, // km
  limit = 10
): Promise<GeocodingResult[]> {
  try {
    // For simplicity, use reverse geocoding as OpenWeatherMap doesn't have a nearby search
    // In a real application, you might use a more sophisticated service
    const result = await reverseGeocode({
      coordinates,
      limit,
      language: 'en',
      detailLevel: 'city'
    })
    
    return result
    
  } catch (error) {
    console.error('Nearby location search failed:', error)
    return []
  }
}

// =============================================================================
// BATCH OPERATIONS
// =============================================================================

/**
 * Batch reverse geocoding for multiple coordinates
 */
export async function batchReverseGeocode(
  coordinates: Coordinates[],
  limit = 1
): Promise<Array<{ coordinates: Coordinates; results: GeocodingResult[]; error?: LocationServiceError }>> {
  const limitedCoordinates = coordinates.slice(0, OPENWEATHER_CONFIG.LIMITS.MAX_LOCATIONS_BULK)
  
  const promises = limitedCoordinates.map(async (coords) => {
    try {
      const results = await reverseGeocode({
        coordinates: coords,
        limit,
        language: 'en',
        detailLevel: 'city'
      })
      
      return { coordinates: coords, results }
      
    } catch (error) {
      return { 
        coordinates: coords, 
        results: [],
        error: error as LocationServiceError 
      }
    }
  })
  
  return Promise.all(promises)
}

// =============================================================================
// TRANSFORMATION FUNCTIONS
// =============================================================================

/**
 * Transform OpenWeatherMap geocoding response to GeocodingResult
 */
function transformGeocodingResponse(
  data: OpenWeatherMapGeocodingResponse,
  originalQuery: string,
  resultIndex: number
): GeocodingResult {
  const location: LocationInfo = {
    name: data.name,
    country: data.country,
    countryName: getCountryName(data.country),
    state: data.state,
    coordinates: {
      latitude: data.lat,
      longitude: data.lon,
    },
    timezone: 'UTC', // OpenWeatherMap doesn't provide timezone in geocoding
    timezoneOffset: 0,
    type: 'city',
    adminLevel: 2,
  }
  
  // Calculate confidence based on name match and result position
  const confidence = calculateLocationConfidence(originalQuery, data.name, resultIndex)
  
  return {
    location,
    address: {
      city: data.name,
      state: data.state,
      country: getCountryName(data.country),
      countryCode: data.country,
      formattedAddress: formatAddress(data),
    },
    confidence,
    source: 'openweathermap',
    metadata: {
      localNames: data.local_names,
    },
  }
}

/**
 * Transform reverse geocoding response
 */
function transformReverseGeocodingResponse(
  data: OpenWeatherMapReverseGeocodingResponse,
  originalCoordinates: Coordinates,
  resultIndex: number
): GeocodingResult {
  const location: LocationInfo = {
    name: data.name,
    country: data.country,
    countryName: getCountryName(data.country),
    state: data.state,
    coordinates: {
      latitude: data.lat,
      longitude: data.lon,
    },
    timezone: 'UTC',
    timezoneOffset: 0,
    type: 'city',
    adminLevel: 2,
  }
  
  // For reverse geocoding, confidence is based on coordinate proximity
  const confidence = calculateReverseGeocodingConfidence(
    originalCoordinates,
    { latitude: data.lat, longitude: data.lon },
    resultIndex
  )
  
  return {
    location,
    address: {
      city: data.name,
      state: data.state,
      country: getCountryName(data.country),
      countryCode: data.country,
      formattedAddress: formatAddress(data),
    },
    confidence,
    source: 'openweathermap',
    metadata: {
      localNames: data.local_names,
    },
  }
}

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

/**
 * Validate coordinate values
 */
function isValidCoordinates(coordinates: Coordinates): boolean {
  const { latitude, longitude } = coordinates
  return (
    typeof latitude === 'number' &&
    typeof longitude === 'number' &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180
  )
}

/**
 * Calculate location search confidence score
 */
function calculateLocationConfidence(
  query: string,
  locationName: string,
  resultIndex: number
): number {
  const normalizedQuery = query.toLowerCase().trim()
  const normalizedName = locationName.toLowerCase().trim()
  
  // Exact match gets highest score
  if (normalizedName === normalizedQuery) {
    return Math.max(0.95 - (resultIndex * 0.05), 0.7)
  }
  
  // Starts with query gets high score
  if (normalizedName.startsWith(normalizedQuery)) {
    return Math.max(0.85 - (resultIndex * 0.05), 0.6)
  }
  
  // Contains query gets medium score
  if (normalizedName.includes(normalizedQuery)) {
    return Math.max(0.75 - (resultIndex * 0.05), 0.5)
  }
  
  // Lower score for other matches, penalized by result position
  return Math.max(0.6 - (resultIndex * 0.1), 0.3)
}

/**
 * Calculate reverse geocoding confidence
 */
function calculateReverseGeocodingConfidence(
  originalCoords: Coordinates,
  resultCoords: Coordinates,
  resultIndex: number
): number {
  // Calculate distance between coordinates (simplified)
  const distance = calculateDistance(originalCoords, resultCoords)
  
  // Closer results get higher confidence
  let confidence = Math.max(0.9 - (distance / 10), 0.3) // 10km = 0.6 confidence penalty
  
  // Penalize by result index
  confidence = Math.max(confidence - (resultIndex * 0.05), 0.2)
  
  return Math.min(confidence, 0.95)
}

/**
 * Simple distance calculation between coordinates (Haversine formula)
 */
function calculateDistance(coord1: Coordinates, coord2: Coordinates): number {
  const R = 6371 // Earth's radius in km
  const dLat = (coord2.latitude - coord1.latitude) * Math.PI / 180
  const dLon = (coord2.longitude - coord1.longitude) * Math.PI / 180
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(coord1.latitude * Math.PI / 180) * Math.cos(coord2.latitude * Math.PI / 180) * 
    Math.sin(dLon/2) * Math.sin(dLon/2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a))
  return R * c
}

/**
 * Apply filters to geocoding results
 */
function applyLocationFilters(
  results: GeocodingResult[],
  query: GeocodingQuery
): GeocodingResult[] {
  let filtered = results
  
  // Filter by country if specified
  if (query.countryCode) {
    filtered = filtered.filter(result => 
      result.location.country.toLowerCase() === query.countryCode!.toLowerCase()
    )
  }
  
  // Filter by minimum confidence
  if (query.proximityBias) {
    // Boost confidence for results near bias coordinates
    filtered = filtered.map(result => ({
      ...result,
      confidence: result.confidence + calculateProximityBoost(
        result.location.coordinates,
        query.proximityBias!
      )
    }))
  }
  
  // Sort by confidence
  filtered.sort((a, b) => b.confidence - a.confidence)
  
  return filtered
}

/**
 * Calculate proximity boost for location confidence
 */
function calculateProximityBoost(
  resultCoords: Coordinates,
  biasCoords: Coordinates
): number {
  const distance = calculateDistance(resultCoords, biasCoords)
  // Boost confidence for results within 100km, max boost of 0.1
  return Math.max(0, 0.1 - (distance / 1000))
}

/**
 * Get country name from country code
 */
function getCountryName(countryCode: string): string {
  const countryNames: Record<string, string> = {
    'US': 'United States',
    'GB': 'United Kingdom',
    'CA': 'Canada',
    'FR': 'France',
    'DE': 'Germany',
    'IT': 'Italy',
    'ES': 'Spain',
    'JP': 'Japan',
    'CN': 'China',
    'IN': 'India',
    'AU': 'Australia',
    'BR': 'Brazil',
    'RU': 'Russia',
    // Add more as needed
  }
  return countryNames[countryCode] || countryCode
}

/**
 * Format address from geocoding response
 */
function formatAddress(data: OpenWeatherMapGeocodingResponse | OpenWeatherMapReverseGeocodingResponse): string {
  const parts = [data.name]
  
  if (data.state) {
    parts.push(data.state)
  }
  
  parts.push(getCountryName(data.country))
  
  return parts.join(', ')
}

/**
 * Format location display name
 */
function formatLocationDisplayName(location: LocationInfo): string {
  return location.name
}

/**
 * Format location secondary text
 */
function formatLocationSecondaryText(location: LocationInfo): string {
  const parts = []
  
  if (location.state) {
    parts.push(location.state)
  }
  
  parts.push(location.countryName)
  
  return parts.join(', ')
}

/**
 * Find query matches in location name for highlighting
 */
function findQueryMatches(query: string, locationName: string): Array<{ start: number; end: number }> {
  const normalizedQuery = query.toLowerCase()
  const normalizedName = locationName.toLowerCase()
  const matches: Array<{ start: number; end: number }> = []
  
  let startIndex = 0
  let matchIndex = normalizedName.indexOf(normalizedQuery, startIndex)
  
  while (matchIndex !== -1) {
    matches.push({
      start: matchIndex,
      end: matchIndex + normalizedQuery.length
    })
    
    startIndex = matchIndex + 1
    matchIndex = normalizedName.indexOf(normalizedQuery, startIndex)
  }
  
  return matches
}

// =============================================================================
// CACHING AND OPTIMIZATION
// =============================================================================

// Simple in-memory cache for geocoding results
const geocodingCache = new Map<string, { result: any; timestamp: number }>()
const CACHE_DURATION = OPENWEATHER_CONFIG.CACHE_TTL.GEOCODING * 1000 // Convert to milliseconds

/**
 * Get cached geocoding result
 */
function getCachedResult<T>(key: string): T | null {
  const cached = geocodingCache.get(key)
  if (!cached) return null
  
  const isExpired = Date.now() - cached.timestamp > CACHE_DURATION
  if (isExpired) {
    geocodingCache.delete(key)
    return null
  }
  
  return cached.result as T
}

/**
 * Cache geocoding result
 */
function setCachedResult<T>(key: string, result: T): void {
  geocodingCache.set(key, {
    result,
    timestamp: Date.now()
  })
  
  // Clean old entries if cache gets too large
  if (geocodingCache.size > 100) {
    const oldestKey = geocodingCache.keys().next().value
    geocodingCache.delete(oldestKey)
  }
}

/**
 * Clear geocoding cache
 */
export function clearGeocodingCache(): void {
  geocodingCache.clear()
}