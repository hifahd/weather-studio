/**
 * Comprehensive weather data TypeScript interfaces
 * Following OpenWeatherMap API structure with normalized internal types
 */

// =============================================================================
// UNITS AND MEASUREMENTS
// =============================================================================

export type TemperatureUnit = 'C' | 'F'
export type SpeedUnit = 'mps' | 'mph' | 'kmh' // meters/sec, miles/hour, km/hour
export type PressureUnit = 'hPa' | 'inHg' | 'mmHg'
export type DistanceUnit = 'km' | 'mi'

// =============================================================================
// WEATHER CONDITIONS
// =============================================================================

export type WeatherConditionId = 
  // Thunderstorm
  | 200 | 201 | 202 | 210 | 211 | 212 | 221 | 230 | 231 | 232
  // Drizzle  
  | 300 | 301 | 302 | 310 | 311 | 312 | 313 | 314 | 321
  // Rain
  | 500 | 501 | 502 | 503 | 504 | 511 | 520 | 521 | 522 | 531
  // Snow
  | 600 | 601 | 602 | 611 | 612 | 613 | 615 | 616 | 620 | 621 | 622
  // Atmosphere
  | 701 | 711 | 721 | 731 | 741 | 751 | 761 | 762 | 771 | 781
  // Clear
  | 800
  // Clouds
  | 801 | 802 | 803 | 804

export type WeatherConditionMain = 
  | 'Thunderstorm'
  | 'Drizzle' 
  | 'Rain'
  | 'Snow'
  | 'Mist'
  | 'Smoke'
  | 'Haze'
  | 'Dust'
  | 'Fog'
  | 'Sand'
  | 'Ash'
  | 'Squall'
  | 'Tornado'
  | 'Clear'
  | 'Clouds'

export type WeatherIconId = 
  | '01d' | '01n' // clear sky
  | '02d' | '02n' // few clouds
  | '03d' | '03n' // scattered clouds
  | '04d' | '04n' // broken clouds
  | '09d' | '09n' // shower rain
  | '10d' | '10n' // rain
  | '11d' | '11n' // thunderstorm
  | '13d' | '13n' // snow
  | '50d' | '50n' // mist

// =============================================================================
// CORE WEATHER DATA INTERFACES
// =============================================================================

export interface WeatherCondition {
  id: WeatherConditionId
  main: WeatherConditionMain
  description: string
  icon: WeatherIconId
}

export interface Temperature {
  current: number
  feelsLike: number
  min: number
  max: number
  unit: TemperatureUnit
}

export interface Wind {
  speed: number
  direction: number // degrees
  gust?: number
  unit: SpeedUnit
}

export interface Precipitation {
  /** Precipitation volume for last 1 hour (mm) */
  oneHour?: number
  /** Precipitation volume for last 3 hours (mm) */
  threeHours?: number
  /** Probability of precipitation (0-1) */
  probability?: number
}

export interface Visibility {
  distance: number
  unit: DistanceUnit
}

export interface Pressure {
  sea: number // Sea level pressure
  ground?: number // Ground level pressure  
  unit: PressureUnit
}

export interface Humidity {
  /** Humidity percentage (0-100) */
  percentage: number
}

export interface Clouds {
  /** Cloudiness percentage (0-100) */
  percentage: number
}

export interface UVIndex {
  /** UV index (0-11+) */
  current: number
  /** Risk level based on UV index */
  riskLevel: 'Low' | 'Moderate' | 'High' | 'Very High' | 'Extreme'
}

export interface AirQuality {
  /** Air Quality Index (1-5) */
  aqi: 1 | 2 | 3 | 4 | 5
  /** Components in μg/m³ */
  components: {
    co: number // Carbon monoxide
    no: number // Nitric oxide  
    no2: number // Nitrogen dioxide
    o3: number // Ozone
    so2: number // Sulphur dioxide
    pm2_5: number // Fine particles matter
    pm10: number // Coarse particulate matter
    nh3: number // Ammonia
  }
  /** Quality description */
  description: 'Good' | 'Fair' | 'Moderate' | 'Poor' | 'Very Poor'
}

export interface SunData {
  sunrise: Date
  sunset: Date
  /** Day length in seconds */
  dayLength: number
}

// =============================================================================
// LOCATION AND COORDINATE INTERFACES  
// =============================================================================

export interface Coordinates {
  latitude: number
  longitude: number
}

export interface LocationInfo {
  name: string
  country: string
  state?: string
  coordinates: Coordinates
  timezone: string
  timezoneOffset: number // seconds from UTC
}

// =============================================================================
// CURRENT WEATHER INTERFACE
// =============================================================================

export interface CurrentWeather {
  location: LocationInfo
  timestamp: Date
  conditions: WeatherCondition[]
  temperature: Temperature
  wind: Wind
  rain?: Precipitation
  snow?: Precipitation  
  visibility: Visibility
  pressure: Pressure
  humidity: Humidity
  clouds: Clouds
  uvIndex?: UVIndex
  sunData: SunData
}

// =============================================================================
// FORECAST INTERFACES
// =============================================================================

export interface HourlyForecast {
  timestamp: Date
  temperature: Temperature
  conditions: WeatherCondition[]
  wind: Wind
  rain?: Precipitation
  snow?: Precipitation
  clouds: Clouds
  visibility: Visibility
  /** Probability of precipitation (0-1) */
  precipitationProbability: number
}

export interface DailyForecast {
  date: Date
  temperature: {
    day: number
    night: number
    evening: number
    morning: number
    min: number
    max: number
    feelsLike: {
      day: number
      night: number
      evening: number
      morning: number
    }
    unit: TemperatureUnit
  }
  conditions: WeatherCondition[]
  wind: Wind
  rain?: Precipitation
  snow?: Precipitation
  clouds: Clouds
  pressure: Pressure
  humidity: Humidity
  uvIndex?: UVIndex
  sunData: SunData
  /** Probability of precipitation (0-1) */
  precipitationProbability: number
  /** Summary for the day */
  summary?: string
}

export interface WeatherForecast {
  location: LocationInfo
  current: CurrentWeather
  hourly: HourlyForecast[] // Next 48 hours
  daily: DailyForecast[] // Next 7-8 days
  alerts?: WeatherAlert[]
}

// =============================================================================
// WEATHER ALERTS
// =============================================================================

export interface WeatherAlert {
  id: string
  title: string
  description: string
  severity: 'Minor' | 'Moderate' | 'Severe' | 'Extreme'
  urgency: 'Immediate' | 'Expected' | 'Future' | 'Past'
  areas: string[]
  category: 'Met' | 'Geo' | 'Safety' | 'Security' | 'Rescue' | 'Fire' | 'Health' | 'Env' | 'Transport' | 'Infra' | 'CBRNE' | 'Other'
  startTime: Date
  endTime: Date
  source: string
}

// =============================================================================
// API RESPONSE INTERFACES (OpenWeatherMap specific)
// =============================================================================

export interface OpenWeatherMapCurrentResponse {
  coord: {
    lon: number
    lat: number
  }
  weather: Array<{
    id: WeatherConditionId
    main: WeatherConditionMain
    description: string
    icon: WeatherIconId
  }>
  base: string
  main: {
    temp: number
    feels_like: number
    temp_min: number
    temp_max: number
    pressure: number
    humidity: number
    sea_level?: number
    grnd_level?: number
  }
  visibility: number
  wind: {
    speed: number
    deg: number
    gust?: number
  }
  rain?: {
    '1h'?: number
    '3h'?: number
  }
  snow?: {
    '1h'?: number  
    '3h'?: number
  }
  clouds: {
    all: number
  }
  dt: number
  sys: {
    type?: number
    id?: number
    country: string
    sunrise: number
    sunset: number
  }
  timezone: number
  id: number
  name: string
  cod: number
}

export interface OpenWeatherMapForecastResponse {
  cod: string
  message: number
  cnt: number
  list: Array<{
    dt: number
    main: {
      temp: number
      feels_like: number
      temp_min: number
      temp_max: number
      pressure: number
      sea_level: number
      grnd_level: number
      humidity: number
      temp_kf: number
    }
    weather: Array<{
      id: WeatherConditionId
      main: WeatherConditionMain
      description: string
      icon: WeatherIconId
    }>
    clouds: {
      all: number
    }
    wind: {
      speed: number
      deg: number
      gust?: number
    }
    visibility: number
    pop: number // Probability of precipitation
    rain?: {
      '3h': number
    }
    snow?: {
      '3h': number
    }
    sys: {
      pod: 'd' | 'n' // Part of day
    }
    dt_txt: string
  }>
  city: {
    id: number
    name: string
    coord: {
      lat: number
      lon: number
    }
    country: string
    population: number
    timezone: number
    sunrise: number
    sunset: number
  }
}

export interface OpenWeatherMapOneCallResponse {
  lat: number
  lon: number
  timezone: string
  timezone_offset: number
  current: {
    dt: number
    sunrise: number
    sunset: number
    temp: number
    feels_like: number
    pressure: number
    humidity: number
    dew_point: number
    uvi: number
    clouds: number
    visibility: number
    wind_speed: number
    wind_deg: number
    wind_gust?: number
    weather: Array<{
      id: WeatherConditionId
      main: WeatherConditionMain
      description: string
      icon: WeatherIconId
    }>
    rain?: {
      '1h': number
    }
    snow?: {
      '1h': number
    }
  }
  minutely?: Array<{
    dt: number
    precipitation: number
  }>
  hourly: Array<{
    dt: number
    temp: number
    feels_like: number
    pressure: number
    humidity: number
    dew_point: number
    uvi: number
    clouds: number
    visibility: number
    wind_speed: number
    wind_deg: number
    wind_gust?: number
    weather: Array<{
      id: WeatherConditionId
      main: WeatherConditionMain
      description: string
      icon: WeatherIconId
    }>
    pop: number
    rain?: {
      '1h': number
    }
    snow?: {
      '1h': number
    }
  }>
  daily: Array<{
    dt: number
    sunrise: number
    sunset: number
    moonrise: number
    moonset: number
    moon_phase: number
    temp: {
      day: number
      min: number
      max: number
      night: number
      eve: number
      morn: number
    }
    feels_like: {
      day: number
      night: number
      eve: number
      morn: number
    }
    pressure: number
    humidity: number
    dew_point: number
    wind_speed: number
    wind_deg: number
    wind_gust?: number
    weather: Array<{
      id: WeatherConditionId
      main: WeatherConditionMain
      description: string
      icon: WeatherIconId
    }>
    clouds: number
    pop: number
    uvi: number
    rain?: number
    snow?: number
    summary?: string
  }>
  alerts?: Array<{
    sender_name: string
    event: string
    start: number
    end: number
    description: string
    tags: string[]
  }>
}

// =============================================================================
// ERROR INTERFACES
// =============================================================================

export interface WeatherApiError {
  code: number
  message: string
  details?: string
  timestamp: Date
  endpoint?: string
}

export interface WeatherServiceError extends Error {
  apiError?: WeatherApiError
  isNetworkError: boolean
  isRateLimited: boolean
  isAuthError: boolean
  retryAfter?: number
}

// =============================================================================
// UTILITY TYPES
// =============================================================================

export type WeatherDataSource = 'openweathermap' | 'weatherapi' | 'mock'

export interface WeatherServiceConfig {
  source: WeatherDataSource
  apiKey: string
  baseUrl: string
  units: 'metric' | 'imperial'
  language: string
  timeout: number
}

// =============================================================================
// COMPONENT PROP INTERFACES
// =============================================================================

export interface WeatherDisplayProps {
  weather: CurrentWeather
  showDetails?: boolean
  units?: {
    temperature: TemperatureUnit
    speed: SpeedUnit
    pressure: PressureUnit
  }
  onLocationChange?: (location: LocationInfo) => void
  onUnitsChange?: (units: WeatherDisplayProps['units']) => void
}

export interface ForecastDisplayProps {
  forecast: WeatherForecast
  viewMode: 'hourly' | 'daily'
  maxItems?: number
  showCharts?: boolean
  onViewModeChange?: (mode: 'hourly' | 'daily') => void
}

export interface WeatherChartProps {
  data: HourlyForecast[] | DailyForecast[]
  type: 'temperature' | 'precipitation' | 'wind' | 'pressure' | 'humidity'
  height?: number
  showLegend?: boolean
  showTooltip?: boolean
  animate?: boolean
}