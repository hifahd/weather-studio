/**
 * React Query configuration following CLAUDE.md specifications
 * Optimized for weather API data caching and error handling
 */

import { QueryClient } from '@tanstack/react-query'

// Query configuration constants
export const QUERY_KEYS = {
  // Weather data queries
  CURRENT_WEATHER: ['weather', 'current'] as const,
  FORECAST_5DAY: ['weather', 'forecast', '5day'] as const,
  FORECAST_HOURLY: ['weather', 'forecast', 'hourly'] as const,

  // Location queries
  GEOCODING: ['location', 'geocoding'] as const,
  USER_LOCATION: ['location', 'user'] as const,

  // Air quality and additional data
  AIR_QUALITY: ['weather', 'air-quality'] as const,
  UV_INDEX: ['weather', 'uv-index'] as const,
} as const

// Cache time constants (in milliseconds)
export const CACHE_TIMES = {
  // Current weather updates frequently
  CURRENT_WEATHER: 5 * 60 * 1000, // 5 minutes

  // Forecasts are more stable
  FORECAST_5DAY: 30 * 60 * 1000, // 30 minutes
  FORECAST_HOURLY: 15 * 60 * 1000, // 15 minutes

  // Location data is very stable
  GEOCODING: 24 * 60 * 60 * 1000, // 24 hours
  USER_LOCATION: 60 * 60 * 1000, // 1 hour

  // Environmental data updates moderately
  AIR_QUALITY: 60 * 60 * 1000, // 1 hour
  UV_INDEX: 30 * 60 * 1000, // 30 minutes
} as const

// Stale time constants (data considered fresh)
export const STALE_TIMES = {
  CURRENT_WEATHER: 2 * 60 * 1000, // 2 minutes
  FORECAST_5DAY: 15 * 60 * 1000, // 15 minutes
  FORECAST_HOURLY: 10 * 60 * 1000, // 10 minutes
  GEOCODING: 12 * 60 * 60 * 1000, // 12 hours
  USER_LOCATION: 30 * 60 * 1000, // 30 minutes
  AIR_QUALITY: 30 * 60 * 1000, // 30 minutes
  UV_INDEX: 15 * 60 * 1000, // 15 minutes
} as const

/**
 * Create and configure QueryClient with optimized settings for weather data
 */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // Global defaults for all queries
        staleTime: STALE_TIMES.CURRENT_WEATHER, // Default to most frequent update
        gcTime: CACHE_TIMES.CURRENT_WEATHER, // Garbage collection time

        // Error handling
        retry: (failureCount, error) => {
          // Don't retry on 4xx errors (client errors)
          if (error instanceof Error && 'status' in error) {
            const status = (error as Error & { status: number }).status
            if (status >= 400 && status < 500) {
              return false
            }
          }

          // Retry up to 3 times for other errors
          return failureCount < 3
        },

        retryDelay: attemptIndex => Math.min(1000 * 2 ** attemptIndex, 30000),

        // Network mode - handle offline scenarios
        networkMode: 'online',

        // Refetch behavior
        refetchOnWindowFocus: true,
        refetchOnReconnect: true,
        refetchOnMount: true,
      },

      mutations: {
        // Mutation defaults (for future use with user preferences, etc.)
        retry: 1,
        retryDelay: 1000,
        networkMode: 'online',
      },
    },
  })
}

/**
 * Global error handler for React Query
 */
export function handleQueryError(error: unknown): void {
  console.error('Query Error:', error)

  // In production, you might want to send errors to a logging service
  if (process.env.NODE_ENV === 'production') {
    // Example: sendToLoggingService(error)
  }
}

/**
 * Utility function to create query keys with location
 */
export function createLocationQueryKey(baseKey: readonly string[], location: string) {
  return [...baseKey, location] as const
}

/**
 * Utility function to create query keys with coordinates
 */
export function createCoordinateQueryKey(baseKey: readonly string[], lat: number, lon: number) {
  return [...baseKey, `${lat},${lon}`] as const
}

/**
 * Predefined query configurations for common weather queries
 */
export const QUERY_CONFIGS = {
  currentWeather: (location: string) => ({
    queryKey: createLocationQueryKey(QUERY_KEYS.CURRENT_WEATHER, location),
    staleTime: STALE_TIMES.CURRENT_WEATHER,
    gcTime: CACHE_TIMES.CURRENT_WEATHER,
  }),

  forecast5Day: (location: string) => ({
    queryKey: createLocationQueryKey(QUERY_KEYS.FORECAST_5DAY, location),
    staleTime: STALE_TIMES.FORECAST_5DAY,
    gcTime: CACHE_TIMES.FORECAST_5DAY,
  }),

  forecastHourly: (location: string) => ({
    queryKey: createLocationQueryKey(QUERY_KEYS.FORECAST_HOURLY, location),
    staleTime: STALE_TIMES.FORECAST_HOURLY,
    gcTime: CACHE_TIMES.FORECAST_HOURLY,
  }),

  geocoding: (query: string) => ({
    queryKey: createLocationQueryKey(QUERY_KEYS.GEOCODING, query),
    staleTime: STALE_TIMES.GEOCODING,
    gcTime: CACHE_TIMES.GEOCODING,
  }),

  userLocation: () => ({
    queryKey: QUERY_KEYS.USER_LOCATION,
    staleTime: STALE_TIMES.USER_LOCATION,
    gcTime: CACHE_TIMES.USER_LOCATION,
  }),

  airQuality: (lat: number, lon: number) => ({
    queryKey: createCoordinateQueryKey(QUERY_KEYS.AIR_QUALITY, lat, lon),
    staleTime: STALE_TIMES.AIR_QUALITY,
    gcTime: CACHE_TIMES.AIR_QUALITY,
  }),

  uvIndex: (lat: number, lon: number) => ({
    queryKey: createCoordinateQueryKey(QUERY_KEYS.UV_INDEX, lat, lon),
    staleTime: STALE_TIMES.UV_INDEX,
    gcTime: CACHE_TIMES.UV_INDEX,
  }),
} as const
