/**
 * Weather data hooks with comprehensive caching strategy
 * Integrates with React Query for intelligent data management
 */

import { useQuery, useQueries, useMutation, useQueryClient } from '@tanstack/react-query'
import type { 
  CurrentWeather, 
  WeatherForecast, 
  Coordinates,
  WeatherServiceError 
} from '../types/weather'
import type { LocationInfo } from '../types/location'
import { 
  getCurrentWeatherByCity,
  getCurrentWeatherByCoordinates,
  getForecastByCity,
  getForecastByCoordinates,
  getOneCallWeather,
  getCurrentWeatherBatch
} from '../services/mockAwareWeatherApi'
import { searchLocations, reverseGeocode } from '../services/mockAwareWeatherApi'
import { QUERY_CONFIGS } from '../config/queryClient'
import { handleWeatherApiOperation, handleGeocodingOperation } from '../services/errorHandler'
import { env } from '../config/env'

// =============================================================================
// CURRENT WEATHER HOOKS
// =============================================================================

/**
 * Hook for fetching current weather by city name
 */
export function useCurrentWeatherByCity(
  cityName: string,
  options?: {
    enabled?: boolean
    units?: 'metric' | 'imperial'
    language?: string
    staleTime?: number
    refetchInterval?: number
  }
) {
  const { enabled = true, units = 'metric', language = 'en', ...queryOptions } = options || {}
  
  return useQuery({
    ...QUERY_CONFIGS.currentWeather(cityName),
    queryFn: async () => {
      return handleWeatherApiOperation(
        () => getCurrentWeatherByCity(cityName, units, language),
        { 
          endpoint: 'current-weather',
          method: 'GET',
          params: { city: cityName, units, language },
          timestamp: new Date()
        }
      )
    },
    enabled: enabled && !!cityName.trim(),
    ...queryOptions,
  })
}

/**
 * Hook for fetching current weather by coordinates
 */
export function useCurrentWeatherByCoordinates(
  coordinates: Coordinates | null,
  options?: {
    enabled?: boolean
    units?: 'metric' | 'imperial'
    language?: string
    staleTime?: number
    refetchInterval?: number
  }
) {
  const { enabled = true, units = 'metric', language = 'en', ...queryOptions } = options || {}
  
  return useQuery({
    ...QUERY_CONFIGS.currentWeather(`${coordinates?.latitude},${coordinates?.longitude}`),
    queryFn: async () => {
      if (!coordinates) throw new Error('Coordinates required')
      
      return handleWeatherApiOperation(
        () => getCurrentWeatherByCoordinates(coordinates, units, language),
        {
          endpoint: 'current-weather',
          method: 'GET',
          params: { coordinates, units, language },
          timestamp: new Date()
        }
      )
    },
    enabled: enabled && !!coordinates,
    ...queryOptions,
  })
}

/**
 * Hook for fetching current weather for user's location
 */
export function useCurrentWeatherForUserLocation(
  options?: {
    enabled?: boolean
    units?: 'metric' | 'imperial'
    language?: string
    fallbackCity?: string
  }
) {
  const { enabled = true, units = 'metric', language = 'en', fallbackCity } = options || {}
  
  // Get user's coordinates
  const { coordinates, isGeolocationEnabled } = useUserLocation({ enabled })
  
  // Fetch weather by coordinates if available
  const coordinatesQuery = useCurrentWeatherByCoordinates(coordinates, {
    enabled: enabled && !!coordinates,
    units,
    language
  })
  
  // Fallback to default city if geolocation fails
  const fallbackQuery = useCurrentWeatherByCity(
    fallbackCity || env.defaultCity,
    {
      enabled: enabled && !coordinates && !coordinatesQuery.isLoading,
      units,
      language
    }
  )
  
  return {
    ...coordinatesQuery,
    data: coordinatesQuery.data || fallbackQuery.data,
    isLoading: coordinatesQuery.isLoading || fallbackQuery.isLoading,
    error: coordinatesQuery.error || fallbackQuery.error,
    isGeolocationUsed: !!coordinates,
    isFallbackUsed: !coordinates && !!fallbackQuery.data
  }
}

// =============================================================================
// FORECAST HOOKS
// =============================================================================

/**
 * Hook for fetching weather forecast by city
 */
export function useForecastByCity(
  cityName: string,
  options?: {
    enabled?: boolean
    units?: 'metric' | 'imperial'
    language?: string
    useOneCall?: boolean
  }
) {
  const { enabled = true, units = 'metric', language = 'en', useOneCall = false } = options || {}
  
  return useQuery({
    ...QUERY_CONFIGS.forecast5Day(cityName),
    queryFn: async () => {
      return handleWeatherApiOperation(
        () => getForecastByCity(cityName, units, language),
        {
          endpoint: 'forecast',
          method: 'GET',
          params: { city: cityName, units, language },
          timestamp: new Date()
        }
      )
    },
    enabled: enabled && !!cityName.trim(),
  })
}

/**
 * Hook for fetching comprehensive weather data using One Call API
 */
export function useOneCallWeather(
  coordinates: Coordinates | null,
  options?: {
    enabled?: boolean
    units?: 'metric' | 'imperial'
    language?: string
    exclude?: Array<'current' | 'minutely' | 'hourly' | 'daily' | 'alerts'>
  }
) {
  const { enabled = true, units = 'metric', language = 'en', exclude = [] } = options || {}
  
  return useQuery({
    queryKey: ['weather', 'onecall', coordinates?.latitude, coordinates?.longitude, units, language, exclude],
    queryFn: async () => {
      if (!coordinates) throw new Error('Coordinates required')
      
      return handleWeatherApiOperation(
        () => getOneCallWeather(coordinates, units, language, exclude),
        {
          endpoint: 'onecall',
          method: 'GET',
          params: { coordinates, units, language, exclude },
          timestamp: new Date()
        }
      )
    },
    enabled: enabled && !!coordinates,
    staleTime: 10 * 60 * 1000, // 10 minutes
    gcTime: 30 * 60 * 1000,    // 30 minutes
  })
}

// =============================================================================
// BATCH OPERATIONS HOOKS
// =============================================================================

/**
 * Hook for fetching weather for multiple locations
 */
export function useMultipleLocationsWeather(
  locations: Array<{ name: string } | { coordinates: Coordinates }>,
  options?: {
    enabled?: boolean
    units?: 'metric' | 'imperial'
    language?: string
  }
) {
  const { enabled = true, units = 'metric', language = 'en' } = options || {}
  
  return useQuery({
    queryKey: ['weather', 'batch', locations, units, language],
    queryFn: async () => {
      return handleWeatherApiOperation(
        () => getCurrentWeatherBatch(locations, units, language),
        {
          endpoint: 'batch-weather',
          method: 'GET',
          params: { locations: locations.length, units, language },
          timestamp: new Date()
        }
      )
    },
    enabled: enabled && locations.length > 0,
    staleTime: 5 * 60 * 1000,  // 5 minutes
    gcTime: 15 * 60 * 1000,    // 15 minutes
  })
}

/**
 * Hook for managing favorite locations weather
 */
export function useFavoriteLocationsWeather(
  favoriteLocations: LocationInfo[],
  options?: {
    enabled?: boolean
    units?: 'metric' | 'imperial'
    language?: string
    refetchInterval?: number
  }
) {
  const { enabled = true, units = 'metric', language = 'en', refetchInterval } = options || {}
  
  return useQueries({
    queries: favoriteLocations.map(location => ({
      ...QUERY_CONFIGS.currentWeather(location.name),
      queryFn: async () => {
        return handleWeatherApiOperation(
          () => getCurrentWeatherByCoordinates(location.coordinates, units, language),
          {
            endpoint: 'favorite-weather',
            method: 'GET',
            params: { location: location.name, units, language },
            timestamp: new Date()
          }
        )
      },
      enabled: enabled,
      refetchInterval,
    }))
  })
}

// =============================================================================
// LOCATION AND GEOCODING HOOKS
// =============================================================================

/**
 * Hook for location search with debouncing
 */
export function useLocationSearch(
  query: string,
  options?: {
    enabled?: boolean
    debounceMs?: number
    limit?: number
  }
) {
  const { enabled = true, debounceMs = 300, limit = 5 } = options || {}
  
  return useQuery({
    ...QUERY_CONFIGS.geocoding(query),
    queryFn: async () => {
      return handleGeocodingOperation(
        () => searchLocations({ query, limit }),
        {
          endpoint: 'geocoding',
          method: 'GET',
          params: { query, limit },
          timestamp: new Date()
        }
      )
    },
    enabled: enabled && query.trim().length >= 2,
    staleTime: 24 * 60 * 60 * 1000, // 24 hours for location data
  })
}

/**
 * Hook for reverse geocoding coordinates to location name
 */
export function useReverseGeocode(
  coordinates: Coordinates | null,
  options?: {
    enabled?: boolean
  }
) {
  const { enabled = true } = options || {}
  
  return useQuery({
    queryKey: ['geocoding', 'reverse', coordinates?.latitude, coordinates?.longitude],
    queryFn: async () => {
      if (!coordinates) throw new Error('Coordinates required')
      
      return handleGeocodingOperation(
        () => reverseGeocode({ coordinates, limit: 1, language: 'en', detailLevel: 'city' }),
        {
          endpoint: 'reverse-geocoding',
          method: 'GET',
          params: { coordinates },
          timestamp: new Date()
        }
      )
    },
    enabled: enabled && !!coordinates,
    staleTime: 24 * 60 * 60 * 1000, // 24 hours
    gcTime: 7 * 24 * 60 * 60 * 1000, // 7 days
  })
}

/**
 * Hook for getting user's current location
 */
export function useUserLocation(options?: { enabled?: boolean }) {
  const { enabled = true } = options || {}
  
  return useQuery({
    ...QUERY_CONFIGS.userLocation(),
    queryFn: async (): Promise<Coordinates> => {
      return new Promise((resolve, reject) => {
        if (!navigator.geolocation) {
          reject(new Error('Geolocation not supported'))
          return
        }
        
        navigator.geolocation.getCurrentPosition(
          (position) => {
            resolve({
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
            })
          },
          (error) => {
            reject(new Error(`Geolocation error: ${error.message}`))
          },
          {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 5 * 60 * 1000, // 5 minutes
          }
        )
      })
    },
    enabled,
    retry: false, // Don't retry geolocation failures
    staleTime: 30 * 60 * 1000, // 30 minutes
    gcTime: 60 * 60 * 1000,    // 1 hour
  })
}

// =============================================================================
// CACHE MANAGEMENT HOOKS
// =============================================================================

/**
 * Hook for cache management operations
 */
export function useCacheManagement() {
  const queryClient = useQueryClient()
  
  const invalidateWeatherData = useMutation({
    mutationFn: async (location?: string) => {
      if (location) {
        await queryClient.invalidateQueries({
          queryKey: ['weather', 'current', location]
        })
        await queryClient.invalidateQueries({
          queryKey: ['weather', 'forecast', '5day', location]
        })
      } else {
        await queryClient.invalidateQueries({
          queryKey: ['weather']
        })
      }
    }
  })
  
  const prefetchWeatherData = useMutation({
    mutationFn: async (params: { 
      location: string | Coordinates
      includeForcast?: boolean 
    }) => {
      const { location, includeForcast = true } = params
      
      if (typeof location === 'string') {
        // Prefetch current weather
        await queryClient.prefetchQuery({
          ...QUERY_CONFIGS.currentWeather(location),
          queryFn: () => getCurrentWeatherByCity(location),
        })
        
        // Prefetch forecast if requested
        if (includeForcast) {
          await queryClient.prefetchQuery({
            ...QUERY_CONFIGS.forecast5Day(location),
            queryFn: () => getForecastByCity(location),
          })
        }
      } else {
        // Prefetch by coordinates
        const locationKey = `${location.latitude},${location.longitude}`
        
        await queryClient.prefetchQuery({
          ...QUERY_CONFIGS.currentWeather(locationKey),
          queryFn: () => getCurrentWeatherByCoordinates(location),
        })
        
        if (includeForcast) {
          await queryClient.prefetchQuery({
            queryKey: ['weather', 'onecall', location.latitude, location.longitude],
            queryFn: () => getOneCallWeather(location),
          })
        }
      }
    }
  })
  
  const clearCache = useMutation({
    mutationFn: async (cacheType?: 'weather' | 'geocoding' | 'all') => {
      switch (cacheType) {
        case 'weather':
          await queryClient.removeQueries({ queryKey: ['weather'] })
          break
        case 'geocoding':
          await queryClient.removeQueries({ queryKey: ['location'] })
          break
        case 'all':
        default:
          await queryClient.clear()
          break
      }
    }
  })
  
  const getCacheStats = () => {
    const queries = queryClient.getQueryCache().getAll()
    
    const stats = {
      totalQueries: queries.length,
      weatherQueries: queries.filter(q => q.queryKey[0] === 'weather').length,
      locationQueries: queries.filter(q => q.queryKey[0] === 'location').length,
      staleQueries: queries.filter(q => q.isStale()).length,
      errorQueries: queries.filter(q => q.state.status === 'error').length,
      cacheSize: queries.reduce((size, q) => {
        return size + (JSON.stringify(q.state.data || {}).length / 1024) // KB
      }, 0)
    }
    
    return stats
  }
  
  return {
    invalidateWeatherData,
    prefetchWeatherData,
    clearCache,
    getCacheStats,
    isInvalidating: invalidateWeatherData.isPending,
    isPrefetching: prefetchWeatherData.isPending,
    isClearing: clearCache.isPending,
  }
}

// =============================================================================
// OFFLINE SUPPORT HOOKS
// =============================================================================

/**
 * Hook for offline data management
 */
export function useOfflineWeatherData() {
  const queryClient = useQueryClient()
  
  const saveToOfflineStorage = useMutation({
    mutationFn: async (data: { key: string; value: any }) => {
      try {
        const serialized = JSON.stringify({
          data: data.value,
          timestamp: Date.now(),
          version: '1.0'
        })
        localStorage.setItem(`weather_offline_${data.key}`, serialized)
      } catch (error) {
        console.error('Failed to save offline data:', error)
        throw error
      }
    }
  })
  
  const loadFromOfflineStorage = useMutation({
    mutationFn: async (key: string) => {
      try {
        const stored = localStorage.getItem(`weather_offline_${key}`)
        if (!stored) return null
        
        const parsed = JSON.parse(stored)
        const age = Date.now() - parsed.timestamp
        
        // Return data if less than 1 hour old
        if (age < 60 * 60 * 1000) {
          return parsed.data
        }
        
        // Remove stale data
        localStorage.removeItem(`weather_offline_${key}`)
        return null
      } catch (error) {
        console.error('Failed to load offline data:', error)
        return null
      }
    }
  })
  
  const getOfflineDataKeys = () => {
    const keys: string[] = []
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key?.startsWith('weather_offline_')) {
        keys.push(key.replace('weather_offline_', ''))
      }
    }
    return keys
  }
  
  const clearOfflineData = useMutation({
    mutationFn: async () => {
      const keys = getOfflineDataKeys()
      keys.forEach(key => {
        localStorage.removeItem(`weather_offline_${key}`)
      })
    }
  })
  
  return {
    saveToOfflineStorage,
    loadFromOfflineStorage,
    clearOfflineData,
    getOfflineDataKeys,
    isSaving: saveToOfflineStorage.isPending,
    isLoading: loadFromOfflineStorage.isPending,
    isClearing: clearOfflineData.isPending,
  }
}

// =============================================================================
// BACKGROUND REFRESH HOOKS
// =============================================================================

/**
 * Hook for background data refresh
 */
export function useBackgroundRefresh(
  locations: string[],
  options?: {
    enabled?: boolean
    interval?: number // minutes
  }
) {
  const { enabled = true, interval = 15 } = options || {}
  const queryClient = useQueryClient()
  
  // Background refresh for favorite locations
  const backgroundRefresh = useMutation({
    mutationFn: async () => {
      const refreshPromises = locations.map(async (location) => {
        try {
          await queryClient.refetchQueries({
            queryKey: ['weather', 'current', location]
          })
        } catch (error) {
          console.warn(`Background refresh failed for ${location}:`, error)
        }
      })
      
      await Promise.allSettled(refreshPromises)
    }
  })
  
  // Set up interval for background refresh
  React.useEffect(() => {
    if (!enabled || locations.length === 0) return
    
    const intervalId = setInterval(() => {
      backgroundRefresh.mutate()
    }, interval * 60 * 1000)
    
    return () => clearInterval(intervalId)
  }, [enabled, locations, interval, backgroundRefresh])
  
  return {
    triggerBackgroundRefresh: backgroundRefresh.mutate,
    isRefreshing: backgroundRefresh.isPending,
    lastRefreshError: backgroundRefresh.error,
  }
}