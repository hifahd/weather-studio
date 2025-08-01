/**
 * Environment configuration and validation
 * Provides type-safe access to environment variables
 */

interface EnvironmentConfig {
  // API Configuration
  openWeatherApiKey: string
  openWeatherBaseUrl: string
  openWeatherGeoUrl: string
  
  // Application Configuration
  appName: string
  appVersion: string
  
  // Feature Flags
  enableDevTools: boolean
  enableAnalytics: boolean
  
  // Default Location
  defaultLatitude: number
  defaultLongitude: number
  defaultCity: string
  
  // Performance Configuration
  cacheDurationMinutes: number
  maxLocations: number
  
  // Environment Info
  isDevelopment: boolean
  isProduction: boolean
}

/**
 * Parse boolean environment variable with fallback
 */
function parseBoolean(value: string | undefined, fallback: boolean): boolean {
  if (!value) return fallback
  return value.toLowerCase() === 'true'
}

/**
 * Parse number environment variable with fallback
 */
function parseNumber(value: string | undefined, fallback: number): number {
  if (!value) return fallback
  const parsed = Number(value)
  return isNaN(parsed) ? fallback : parsed
}

/**
 * Validate required environment variable
 */
function requireEnvVar(name: string, value: string | undefined): string {
  if (!value || value.trim() === '') {
    throw new Error(`Missing required environment variable: ${name}`)
  }
  return value
}

/**
 * Get environment variable with fallback
 */
function getEnvVar(name: string, fallback: string): string {
  return import.meta.env[name] || fallback
}

/**
 * Validate and create environment configuration
 */
function createEnvironmentConfig(): EnvironmentConfig {
  const isDevelopment = import.meta.env.DEV
  const isProduction = import.meta.env.PROD
  
  // In development, allow demo key, but warn user
  const apiKey = import.meta.env.VITE_OPENWEATHER_API_KEY
  if (isDevelopment && (!apiKey || apiKey === 'demo_key_replace_with_real_key')) {
    console.warn(
      '⚠️ Using demo API key. Please get a real API key from https://openweathermap.org/api'
    )
  } else if (isProduction) {
    // In production, API key is required
    requireEnvVar('VITE_OPENWEATHER_API_KEY', apiKey)
  }
  
  return {
    // API Configuration
    openWeatherApiKey: apiKey || '',
    openWeatherBaseUrl: getEnvVar('VITE_OPENWEATHER_BASE_URL', 'https://api.openweathermap.org/data/2.5'),
    openWeatherGeoUrl: getEnvVar('VITE_OPENWEATHER_GEO_URL', 'http://api.openweathermap.org/geo/1.0'),
    
    // Application Configuration
    appName: getEnvVar('VITE_APP_NAME', 'Weather Visualization Hub'),
    appVersion: getEnvVar('VITE_APP_VERSION', '1.0.0'),
    
    // Feature Flags
    enableDevTools: parseBoolean(import.meta.env.VITE_ENABLE_DEV_TOOLS, isDevelopment),
    enableAnalytics: parseBoolean(import.meta.env.VITE_ENABLE_ANALYTICS, false),
    
    // Default Location
    defaultLatitude: parseNumber(import.meta.env.VITE_DEFAULT_LATITUDE, 40.7128),
    defaultLongitude: parseNumber(import.meta.env.VITE_DEFAULT_LONGITUDE, -74.0060),
    defaultCity: getEnvVar('VITE_DEFAULT_CITY', 'New York'),
    
    // Performance Configuration
    cacheDurationMinutes: parseNumber(import.meta.env.VITE_CACHE_DURATION_MINUTES, 5),
    maxLocations: parseNumber(import.meta.env.VITE_MAX_LOCATIONS, 10),
    
    // Environment Info
    isDevelopment,
    isProduction,
  }
}

/**
 * Global environment configuration instance
 */
export const env = createEnvironmentConfig()

/**
 * Environment validation function to run at startup
 */
export function validateEnvironment(): void {
  if (env.isProduction && !env.openWeatherApiKey) {
    throw new Error('OpenWeatherMap API key is required in production')
  }
  
  // Validate URL formats
  try {
    new URL(env.openWeatherBaseUrl)
    new URL(env.openWeatherGeoUrl)
  } catch {
    throw new Error('Invalid API URL configuration')
  }
  
  // Validate coordinates
  if (env.defaultLatitude < -90 || env.defaultLatitude > 90) {
    throw new Error('Invalid default latitude')
  }
  
  if (env.defaultLongitude < -180 || env.defaultLongitude > 180) {
    throw new Error('Invalid default longitude')
  }
  
  // Validate cache duration
  if (env.cacheDurationMinutes <= 0) {
    throw new Error('Cache duration must be positive')
  }
  
  // Validate max locations
  if (env.maxLocations <= 0) {
    throw new Error('Max locations must be positive')
  }
  
  console.log('✅ Environment configuration validated successfully')
}

/**
 * Get API endpoint URLs
 */
export const apiEndpoints = {
  currentWeather: (query: string) => 
    `${env.openWeatherBaseUrl}/weather?q=${encodeURIComponent(query)}&appid=${env.openWeatherApiKey}&units=metric`,
  
  forecastWeather: (query: string) => 
    `${env.openWeatherBaseUrl}/forecast?q=${encodeURIComponent(query)}&appid=${env.openWeatherApiKey}&units=metric`,
  
  oneCallWeather: (lat: number, lon: number) => 
    `${env.openWeatherBaseUrl}/onecall?lat=${lat}&lon=${lon}&appid=${env.openWeatherApiKey}&units=metric`,
  
  geocoding: (query: string, limit = 5) => 
    `${env.openWeatherGeoUrl}/direct?q=${encodeURIComponent(query)}&limit=${limit}&appid=${env.openWeatherApiKey}`,
  
  reverseGeocoding: (lat: number, lon: number, limit = 1) => 
    `${env.openWeatherGeoUrl}/reverse?lat=${lat}&lon=${lon}&limit=${limit}&appid=${env.openWeatherApiKey}`,
} as const

/**
 * Development helpers
 */
export const devHelpers = {
  isApiKeyValid: () => {
    return env.openWeatherApiKey && 
           env.openWeatherApiKey !== 'demo_key_replace_with_real_key' &&
           env.openWeatherApiKey.length > 10
  },
  
  getSetupInstructions: () => {
    if (devHelpers.isApiKeyValid()) {
      return null
    }
    
    return [
      '🔧 Setup Required:',
      '1. Get an API key from https://openweathermap.org/api',
      '2. Copy .env.example to .env',
      '3. Replace VITE_OPENWEATHER_API_KEY with your actual key',
      '4. Restart the development server',
    ].join('\n')
  },
} as const