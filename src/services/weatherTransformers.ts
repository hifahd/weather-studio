/**
 * Data transformation utilities
 * Convert OpenWeatherMap API responses to normalized internal interfaces
 */

import type {
  CurrentWeather,
  WeatherForecast,
  HourlyForecast,
  DailyForecast,
  OpenWeatherMapCurrentResponse,
  OpenWeatherMapForecastResponse,
  OpenWeatherMapOneCallResponse,
  WeatherCondition,
  Temperature,
  Wind,
  Precipitation,
  Pressure,
  Humidity,
  Clouds,
  UVIndex,
  SunData,
  LocationInfo,
  WeatherAlert,
  TemperatureUnit,
  SpeedUnit
} from '../types/weather'
import { convertTemperature, convertWindSpeed } from './weatherApiConfig'

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

/**
 * Convert Unix timestamp to Date object
 */
function unixToDate(timestamp: number): Date {
  return new Date(timestamp * 1000)
}

/**
 * Convert wind direction degrees to cardinal direction
 */
function getWindDirection(degrees: number): string {
  const directions = [
    'N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE',
    'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'
  ]
  const index = Math.round(degrees / 22.5) % 16
  return directions[index]
}

/**
 * Determine UV risk level from UV index
 */
function getUVRiskLevel(uvIndex: number): UVIndex['riskLevel'] {
  if (uvIndex <= 2) return 'Low'
  if (uvIndex <= 5) return 'Moderate'
  if (uvIndex <= 7) return 'High'
  if (uvIndex <= 10) return 'Very High'
  return 'Extreme'
}

/**
 * Calculate day length in seconds
 */
function calculateDayLength(sunrise: number, sunset: number): number {
  return sunset - sunrise
}

/**
 * Get country name from country code (basic implementation)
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
    'MX': 'Mexico',
    'NL': 'Netherlands',
    'SE': 'Sweden',
    'NO': 'Norway',
    'DK': 'Denmark',
    'FI': 'Finland',
    // Add more as needed
  }
  return countryNames[countryCode] || countryCode
}

// =============================================================================
// CORE TRANSFORMATION FUNCTIONS
// =============================================================================

/**
 * Transform OpenWeatherMap location data to LocationInfo
 */
function transformLocation(
  data: Pick<OpenWeatherMapCurrentResponse, 'name' | 'sys' | 'coord' | 'timezone'>
): LocationInfo {
  return {
    name: data.name,
    country: data.sys.country,
    countryName: getCountryName(data.sys.country),
    coordinates: {
      latitude: data.coord.lat,
      longitude: data.coord.lon,
    },
    timezone: 'UTC', // OpenWeatherMap doesn't provide IANA timezone
    timezoneOffset: data.timezone,
    type: 'city',
    adminLevel: 2,
  }
}

/**
 * Transform weather condition data
 */
function transformWeatherConditions(
  weather: OpenWeatherMapCurrentResponse['weather']
): WeatherCondition[] {
  return weather.map(condition => ({
    id: condition.id,
    main: condition.main,
    description: condition.description,
    icon: condition.icon,
  }))
}

/**
 * Transform temperature data
 */
function transformTemperature(
  main: OpenWeatherMapCurrentResponse['main'],
  units: 'metric' | 'imperial' = 'metric'
): Temperature {
  const unit: TemperatureUnit = units === 'metric' ? 'C' : 'F'
  
  return {
    current: main.temp,
    feelsLike: main.feels_like,
    min: main.temp_min,
    max: main.temp_max,
    unit,
  }
}

/**
 * Transform wind data
 */
function transformWind(
  wind: OpenWeatherMapCurrentResponse['wind'],
  units: 'metric' | 'imperial' = 'metric'
): Wind {
  const unit: SpeedUnit = units === 'metric' ? 'mps' : 'mph'
  
  return {
    speed: wind.speed,
    direction: wind.deg,
    gust: wind.gust,
    unit,
  }
}

/**
 * Transform precipitation data
 */
function transformPrecipitation(
  precip?: { '1h'?: number; '3h'?: number }
): Precipitation | undefined {
  if (!precip) return undefined
  
  return {
    oneHour: precip['1h'],
    threeHours: precip['3h'],
  }
}

/**
 * Transform pressure data
 */
function transformPressure(
  main: OpenWeatherMapCurrentResponse['main']
): Pressure {
  return {
    sea: main.sea_level || main.pressure,
    ground: main.grnd_level,
    unit: 'hPa',
  }
}

/**
 * Transform humidity data
 */
function transformHumidity(
  main: OpenWeatherMapCurrentResponse['main']
): Humidity {
  return {
    percentage: main.humidity,
  }
}

/**
 * Transform clouds data
 */
function transformClouds(
  clouds: OpenWeatherMapCurrentResponse['clouds']
): Clouds {
  return {
    percentage: clouds.all,
  }
}

/**
 * Transform sun data
 */
function transformSunData(
  sys: OpenWeatherMapCurrentResponse['sys']
): SunData {
  const sunrise = unixToDate(sys.sunrise)
  const sunset = unixToDate(sys.sunset)
  
  return {
    sunrise,
    sunset,
    dayLength: calculateDayLength(sys.sunrise, sys.sunset),
  }
}

// =============================================================================
// MAIN TRANSFORMATION FUNCTIONS
// =============================================================================

/**
 * Transform OpenWeatherMap current weather response to CurrentWeather
 */
export function transformCurrentWeather(
  data: OpenWeatherMapCurrentResponse,
  units: 'metric' | 'imperial' = 'metric'
): CurrentWeather {  
  return {
    location: transformLocation(data),
    timestamp: unixToDate(data.dt),
    conditions: transformWeatherConditions(data.weather),
    temperature: transformTemperature(data.main, units),
    wind: transformWind(data.wind, units),
    rain: transformPrecipitation(data.rain),
    snow: transformPrecipitation(data.snow),
    visibility: {
      distance: data.visibility / 1000, // Convert meters to kilometers
      unit: 'km',
    },
    pressure: transformPressure(data.main),
    humidity: transformHumidity(data.main),
    clouds: transformClouds(data.clouds),
    sunData: transformSunData(data.sys),
  }
}

/**
 * Transform OpenWeatherMap forecast response to WeatherForecast
 */
export function transformForecastWeather(
  data: OpenWeatherMapForecastResponse | OpenWeatherMapOneCallResponse,
  units: 'metric' | 'imperial' = 'metric'
): WeatherForecast {
  // Handle different response formats
  if ('list' in data) {
    // Standard 5-day forecast response
    return transformStandardForecast(data, units)
  } else {
    // One Call API response
    return transformOneCallForecast(data, units)
  }
}

/**
 * Transform standard 5-day forecast response
 */
function transformStandardForecast(
  data: OpenWeatherMapForecastResponse,
  units: 'metric' | 'imperial' = 'metric'
): WeatherForecast {
  const location: LocationInfo = {
    name: data.city.name,
    country: data.city.country,
    countryName: getCountryName(data.city.country),
    coordinates: {
      latitude: data.city.coord.lat,
      longitude: data.city.coord.lon,
    },
    timezone: 'UTC',
    timezoneOffset: data.city.timezone,
    type: 'city',
    adminLevel: 2,
  }
  
  // Transform hourly forecasts
  const hourly: HourlyForecast[] = data.list.map(item => ({
    timestamp: unixToDate(item.dt),
    temperature: {
      current: item.main.temp,
      feelsLike: item.main.feels_like,
      min: item.main.temp_min,
      max: item.main.temp_max,
      unit: units === 'metric' ? 'C' : 'F',
    },
    conditions: transformWeatherConditions(item.weather),
    wind: transformWind(item.wind, units),
    rain: transformPrecipitation(item.rain),
    snow: transformPrecipitation(item.snow),
    clouds: { percentage: item.clouds.all },
    visibility: {
      distance: item.visibility / 1000,
      unit: 'km',
    },
    precipitationProbability: item.pop,
  }))
  
  // Group hourly data into daily forecasts
  const dailyMap = new Map<string, HourlyForecast[]>()
  
  hourly.forEach(hour => {
    const dateKey = hour.timestamp.toISOString().split('T')[0]
    if (!dailyMap.has(dateKey)) {
      dailyMap.set(dateKey, [])
    }
    dailyMap.get(dateKey)!.push(hour)
  })
  
  // Transform to daily forecasts
  const daily: DailyForecast[] = Array.from(dailyMap.entries()).map(([dateStr, hours]) => {
    const date = new Date(dateStr)
    const temps = hours.map(h => h.temperature.current)
    const dayHours = hours.filter(h => h.timestamp.getHours() >= 6 && h.timestamp.getHours() <= 18)
    const nightHours = hours.filter(h => h.timestamp.getHours() < 6 || h.timestamp.getHours() > 18)
    
    return {
      date,
      temperature: {
        day: dayHours.length > 0 ? dayHours.reduce((sum, h) => sum + h.temperature.current, 0) / dayHours.length : temps[0],
        night: nightHours.length > 0 ? nightHours.reduce((sum, h) => sum + h.temperature.current, 0) / nightHours.length : temps[temps.length - 1],
        evening: temps[temps.length - 1] || temps[0],
        morning: temps[0],
        min: Math.min(...temps),
        max: Math.max(...temps),
        feelsLike: {
          day: dayHours.length > 0 ? dayHours.reduce((sum, h) => sum + h.temperature.feelsLike, 0) / dayHours.length : hours[0].temperature.feelsLike,
          night: nightHours.length > 0 ? nightHours.reduce((sum, h) => sum + h.temperature.feelsLike, 0) / nightHours.length : hours[hours.length - 1].temperature.feelsLike,
          evening: hours[hours.length - 1]?.temperature.feelsLike || hours[0].temperature.feelsLike,
          morning: hours[0].temperature.feelsLike,
        },
        unit: units === 'metric' ? 'C' : 'F',
      },
      conditions: hours[Math.floor(hours.length / 2)].conditions, // Use middle of day conditions
      wind: hours[Math.floor(hours.length / 2)].wind,
      rain: hours.find(h => h.rain)?.rain,
      snow: hours.find(h => h.snow)?.snow,
      clouds: hours[Math.floor(hours.length / 2)].clouds,
      pressure: {
        sea: hours[0].temperature.current, // Placeholder - need actual pressure data
        unit: 'hPa',
      },
      humidity: {
        percentage: 50, // Placeholder - need actual humidity data
      },
      sunData: {
        sunrise: new Date(date.getTime() + 6 * 60 * 60 * 1000), // Placeholder
        sunset: new Date(date.getTime() + 18 * 60 * 60 * 1000), // Placeholder
        dayLength: 12 * 60 * 60, // Placeholder
      },
      precipitationProbability: Math.max(...hours.map(h => h.precipitationProbability)),
    }
  })
  
  // Use first forecast item as current weather
  const current = transformCurrentWeatherFromForecast(hourly[0], location)
  
  return {
    location,
    current,
    hourly: hourly.slice(0, 48), // Next 48 hours
    daily: daily.slice(0, 7), // Next 7 days
  }
}

/**
 * Transform One Call API response
 */
function transformOneCallForecast(
  data: OpenWeatherMapOneCallResponse,
  units: 'metric' | 'imperial' = 'metric'
): WeatherForecast {
  const location: LocationInfo = {
    name: 'Location', // One Call doesn't provide city name
    country: '',
    countryName: '',
    coordinates: {
      latitude: data.lat,
      longitude: data.lon,
    },
    timezone: data.timezone,
    timezoneOffset: data.timezone_offset,
    type: 'city',
    adminLevel: 2,
  }
  
  // Transform current weather
  const current: CurrentWeather = {
    location,
    timestamp: unixToDate(data.current.dt),
    conditions: transformWeatherConditions(data.current.weather),
    temperature: {
      current: data.current.temp,
      feelsLike: data.current.feels_like,
      min: data.current.temp,
      max: data.current.temp,
      unit: units === 'metric' ? 'C' : 'F',
    },
    wind: {
      speed: data.current.wind_speed,
      direction: data.current.wind_deg,
      gust: data.current.wind_gust,
      unit: units === 'metric' ? 'mps' : 'mph',
    },
    rain: transformPrecipitation(data.current.rain),
    snow: transformPrecipitation(data.current.snow),
    visibility: {
      distance: data.current.visibility / 1000,
      unit: 'km',
    },
    pressure: {
      sea: data.current.pressure,
      unit: 'hPa',
    },
    humidity: {
      percentage: data.current.humidity,
    },
    clouds: {
      percentage: data.current.clouds,
    },
    uvIndex: {
      current: data.current.uvi,
      riskLevel: getUVRiskLevel(data.current.uvi),
    },
    sunData: {
      sunrise: unixToDate(data.current.sunrise),
      sunset: unixToDate(data.current.sunset),
      dayLength: calculateDayLength(data.current.sunrise, data.current.sunset),
    },
  }
  
  // Transform hourly forecasts
  const hourly: HourlyForecast[] = data.hourly.map(item => ({
    timestamp: unixToDate(item.dt),
    temperature: {
      current: item.temp,
      feelsLike: item.feels_like,
      min: item.temp,
      max: item.temp,
      unit: units === 'metric' ? 'C' : 'F',
    },
    conditions: transformWeatherConditions(item.weather),
    wind: {
      speed: item.wind_speed,
      direction: item.wind_deg,
      gust: item.wind_gust,
      unit: units === 'metric' ? 'mps' : 'mph',
    },
    rain: transformPrecipitation(item.rain),
    snow: transformPrecipitation(item.snow),
    clouds: { percentage: item.clouds },
    visibility: {
      distance: item.visibility / 1000,
      unit: 'km',
    },
    precipitationProbability: item.pop,
  }))
  
  // Transform daily forecasts
  const daily: DailyForecast[] = data.daily.map(item => ({
    date: unixToDate(item.dt),
    temperature: {
      day: item.temp.day,
      night: item.temp.night,
      evening: item.temp.eve,
      morning: item.temp.morn,
      min: item.temp.min,
      max: item.temp.max,
      feelsLike: {
        day: item.feels_like.day,
        night: item.feels_like.night,
        evening: item.feels_like.eve,
        morning: item.feels_like.morn,
      },
      unit: units === 'metric' ? 'C' : 'F',
    },
    conditions: transformWeatherConditions(item.weather),
    wind: {
      speed: item.wind_speed,
      direction: item.wind_deg,
      gust: item.wind_gust,
      unit: units === 'metric' ? 'mps' : 'mph',
    },
    rain: item.rain ? { oneHour: item.rain } : undefined,
    snow: item.snow ? { oneHour: item.snow } : undefined,
    clouds: { percentage: item.clouds },
    pressure: {
      sea: item.pressure,
      unit: 'hPa',
    },
    humidity: {
      percentage: item.humidity,
    },
    uvIndex: {
      current: item.uvi,
      riskLevel: getUVRiskLevel(item.uvi),
    },
    sunData: {
      sunrise: unixToDate(item.sunrise),
      sunset: unixToDate(item.sunset),
      dayLength: calculateDayLength(item.sunrise, item.sunset),
    },
    precipitationProbability: item.pop,
    summary: item.summary,
  }))
  
  // Transform alerts if present
  const alerts: WeatherAlert[] | undefined = data.alerts?.map(alert => ({
    id: `alert_${alert.start}_${alert.end}`,
    title: alert.event,
    description: alert.description,
    severity: 'Moderate', // Default severity
    urgency: 'Expected', // Default urgency
    areas: alert.tags,
    category: 'Met',
    startTime: unixToDate(alert.start),
    endTime: unixToDate(alert.end),
    source: alert.sender_name,
  }))
  
  return {
    location,
    current,
    hourly: hourly.slice(0, 48),
    daily: daily.slice(0, 7),
    alerts,
  }
}

/**
 * Transform hourly forecast item to current weather format
 */
function transformCurrentWeatherFromForecast(
  hourly: HourlyForecast,
  location: LocationInfo
): CurrentWeather {
  return {
    location,
    timestamp: hourly.timestamp,
    conditions: hourly.conditions,
    temperature: hourly.temperature,
    wind: hourly.wind,
    rain: hourly.rain,
    snow: hourly.snow,
    visibility: hourly.visibility,
    pressure: {
      sea: 1013, // Default sea level pressure
      unit: 'hPa',
    },
    humidity: {
      percentage: 50, // Default humidity
    },
    clouds: hourly.clouds,
    sunData: {
      sunrise: new Date(),
      sunset: new Date(),
      dayLength: 12 * 60 * 60,
    },
  }
}