/**
 * Mock weather data for development and testing
 * Provides realistic sample data that matches our type interfaces
 */

import type {
  CurrentWeather,
  WeatherForecast,
  HourlyForecast,
  DailyForecast,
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
} from '../types/weather'

import type {
  GeocodingResult,
  LocationSearchResult,
  LocationSuggestion,
  Coordinates,
} from '../types/location'

// =============================================================================
// LOCATION DATA
// =============================================================================

export const MOCK_LOCATIONS: LocationInfo[] = [
  {
    name: 'New York',
    country: 'US',
    countryName: 'United States',
    state: 'New York',
    coordinates: { latitude: 40.7128, longitude: -74.0060 },
    timezone: 'America/New_York',
    timezoneOffset: -18000,
    type: 'city',
    adminLevel: 2,
  },
  {
    name: 'London',
    country: 'GB',  
    countryName: 'United Kingdom',
    coordinates: { latitude: 51.5074, longitude: -0.1278 },
    timezone: 'Europe/London',
    timezoneOffset: 0,
    type: 'city',
    adminLevel: 2,
  },
  {
    name: 'Tokyo',
    country: 'JP',
    countryName: 'Japan',
    coordinates: { latitude: 35.6762, longitude: 139.6503 },
    timezone: 'Asia/Tokyo',
    timezoneOffset: 32400,
    type: 'city',
    adminLevel: 2,
  },
  {
    name: 'Sydney',
    country: 'AU',
    countryName: 'Australia',
    state: 'New South Wales',
    coordinates: { latitude: -33.8688, longitude: 151.2093 },
    timezone: 'Australia/Sydney',
    timezoneOffset: 39600,
    type: 'city',
    adminLevel: 2,
  },
  {
    name: 'Paris',
    country: 'FR',
    countryName: 'France',
    coordinates: { latitude: 48.8566, longitude: 2.3522 },
    timezone: 'Europe/Paris',
    timezoneOffset: 3600,
    type: 'city',
    adminLevel: 2,
  },
]

// =============================================================================
// WEATHER CONDITIONS
// =============================================================================

export const MOCK_CONDITIONS: Record<string, WeatherCondition[]> = {
  sunny: [
    {
      id: 800,
      main: 'Clear',
      description: 'clear sky',
      icon: '01d',
    }
  ],
  partlyCloudy: [
    {
      id: 801,
      main: 'Clouds',
      description: 'few clouds',
      icon: '02d',
    }
  ],
  cloudy: [
    {
      id: 804,
      main: 'Clouds',
      description: 'overcast clouds',
      icon: '04d',
    }
  ],
  rainy: [
    {
      id: 500,
      main: 'Rain',
      description: 'light rain',
      icon: '10d',
    }
  ],
  thunderstorm: [
    {
      id: 200,
      main: 'Thunderstorm',
      description: 'thunderstorm with light rain',
      icon: '11d',
    }
  ],
  snowy: [
    {
      id: 600,
      main: 'Snow',
      description: 'light snow',
      icon: '13d',
    }
  ],
  foggy: [
    {
      id: 741,
      main: 'Fog',
      description: 'fog',
      icon: '50d',
    }
  ],
}

// =============================================================================
// CURRENT WEATHER DATA
// =============================================================================

export const MOCK_CURRENT_WEATHER: Record<string, CurrentWeather> = {
  newYork: {
    location: MOCK_LOCATIONS[0],
    timestamp: new Date('2024-01-15T14:30:00Z'),
    conditions: MOCK_CONDITIONS.partlyCloudy,
    temperature: {
      current: 22,
      feelsLike: 24,
      min: 18,
      max: 26,
      unit: 'C',
    },
    wind: {
      speed: 3.5,
      direction: 230,
      gust: 5.2,
      unit: 'mps',
    },
    rain: {
      oneHour: 0.2,
      threeHours: 0.8,
    },
    visibility: {
      distance: 10,
      unit: 'km',
    },
    pressure: {
      sea: 1013,
      ground: 1011,
      unit: 'hPa',
    },
    humidity: {
      percentage: 68,
    },
    clouds: {
      percentage: 25,
    },
    uvIndex: {
      current: 6,
      riskLevel: 'High',
    },
    sunData: {
      sunrise: new Date('2024-01-15T07:25:00Z'),
      sunset: new Date('2024-01-15T17:45:00Z'),
      dayLength: 37200, // 10 hours 20 minutes
    },
  },
  
  london: {
    location: MOCK_LOCATIONS[1],
    timestamp: new Date('2024-01-15T12:00:00Z'),
    conditions: MOCK_CONDITIONS.rainy,
    temperature: {
      current: 8,
      feelsLike: 6,
      min: 5,
      max: 11,
      unit: 'C',
    },
    wind: {
      speed: 4.2,
      direction: 260,
      gust: 7.8,
      unit: 'mps',
    },
    rain: {
      oneHour: 2.1,
      threeHours: 5.6,
    },
    visibility: {
      distance: 6,
      unit: 'km',
    },
    pressure: {
      sea: 998,
      ground: 996,
      unit: 'hPa',
    },
    humidity: {
      percentage: 84,
    },
    clouds: {
      percentage: 90,
    },
    sunData: {
      sunrise: new Date('2024-01-15T08:00:00Z'),
      sunset: new Date('2024-01-15T16:30:00Z'),
      dayLength: 30600, // 8 hours 30 minutes
    },
  },

  tokyo: {
    location: MOCK_LOCATIONS[2],
    timestamp: new Date('2024-01-15T21:30:00Z'),
    conditions: MOCK_CONDITIONS.sunny,
    temperature: {
      current: 12,
      feelsLike: 10,
      min: 8,
      max: 15,
      unit: 'C',
    },
    wind: {
      speed: 1.8,
      direction: 180,
      gust: 2.4,
      unit: 'mps',
    },
    visibility: {
      distance: 15,
      unit: 'km',
    },
    pressure: {
      sea: 1022,
      ground: 1020,
      unit: 'hPa',
    },
    humidity: {
      percentage: 45,
    },
    clouds: {
      percentage: 5,
    },
    uvIndex: {
      current: 0,
      riskLevel: 'Low',
    },
    sunData: {
      sunrise: new Date('2024-01-15T22:50:00Z'),
      sunset: new Date('2024-01-15T08:00:00Z'),
      dayLength: 34200, // 9 hours 30 minutes
    },
  },

  sydney: {
    location: MOCK_LOCATIONS[3],
    timestamp: new Date('2024-01-15T23:45:00Z'),
    conditions: MOCK_CONDITIONS.thunderstorm,
    temperature: {
      current: 28,
      feelsLike: 32,
      min: 24,
      max: 31,
      unit: 'C',
    },
    wind: {
      speed: 6.8,
      direction: 90,
      gust: 12.5,
      unit: 'mps',
    },
    rain: {
      oneHour: 8.4,
      threeHours: 15.2,
    },
    visibility: {
      distance: 4,
      unit: 'km',
    },
    pressure: {
      sea: 995,
      ground: 993,
      unit: 'hPa',
    },
    humidity: {
      percentage: 78,
    },
    clouds: {
      percentage: 85,
    },
    uvIndex: {
      current: 0,
      riskLevel: 'Low',
    },
    sunData: {
      sunrise: new Date('2024-01-15T19:50:00Z'),
      sunset: new Date('2024-01-15T08:15:00Z'),
      dayLength: 45300, // 12 hours 35 minutes
    },
  },

  paris: {
    location: MOCK_LOCATIONS[4],
    timestamp: new Date('2024-01-15T13:15:00Z'),
    conditions: MOCK_CONDITIONS.snowy,
    temperature: {
      current: -2,
      feelsLike: -6,
      min: -5,
      max: 1,
      unit: 'C',
    },
    wind: {
      speed: 5.1,
      direction: 45,
      gust: 8.9,
      unit: 'mps',
    },
    snow: {
      oneHour: 1.2,
      threeHours: 3.8,
    },
    visibility: {
      distance: 2,
      unit: 'km',
    },
    pressure: {
      sea: 1008,
      ground: 1006,
      unit: 'hPa',
    },
    humidity: {
      percentage: 92,
    },
    clouds: {
      percentage: 100,
    },
    sunData: {
      sunrise: new Date('2024-01-15T07:40:00Z'),
      sunset: new Date('2024-01-15T17:20:00Z'),
      dayLength: 34800, // 9 hours 40 minutes
    },
  },
}

// =============================================================================
// HOURLY FORECAST DATA
// =============================================================================

export function generateMockHourlyForecast(
  baseWeatherType: keyof typeof MOCK_CONDITIONS,
  startTime: Date,
  hours = 24
): HourlyForecast[] {
  const hourlyData: HourlyForecast[] = []
  const baseConditions = MOCK_CONDITIONS[baseWeatherType]
  
  for (let i = 0; i < hours; i++) {
    const timestamp = new Date(startTime.getTime() + i * 60 * 60 * 1000)
    const temperature = 20 + Math.sin(i * Math.PI / 12) * 8 + (Math.random() - 0.5) * 4
    
    const weatherTypes = Object.keys(MOCK_CONDITIONS)
    const randomWeatherType = i % 6 === 0 
      ? weatherTypes[Math.floor(Math.random() * weatherTypes.length)]
      : baseWeatherType
    
    hourlyData.push({
      timestamp,
      temperature: {
        current: Math.round(temperature),
        feelsLike: Math.round(temperature + (Math.random() - 0.5) * 3),
        min: Math.round(temperature - 2),
        max: Math.round(temperature + 2),
        unit: 'C',
      },
      conditions: MOCK_CONDITIONS[randomWeatherType as keyof typeof MOCK_CONDITIONS],
      wind: {
        speed: 2 + Math.random() * 8,
        direction: Math.floor(Math.random() * 360),
        gust: 3 + Math.random() * 12,
        unit: 'mps',
      },
      rain: randomWeatherType === 'rainy' || randomWeatherType === 'thunderstorm'
        ? {
            oneHour: Math.random() * 5,
            threeHours: Math.random() * 12,
          }
        : undefined,
      snow: randomWeatherType === 'snowy'
        ? {
            oneHour: Math.random() * 3,
            threeHours: Math.random() * 8,
          }
        : undefined,
      clouds: {
        percentage: Math.floor(Math.random() * 100),
      },
      visibility: {
        distance: 5 + Math.random() * 10,
        unit: 'km',
      },
      precipitationProbability: randomWeatherType === 'rainy' || randomWeatherType === 'thunderstorm'
        ? 0.6 + Math.random() * 0.4
        : Math.random() * 0.3,
    })
  }
  
  return hourlyData
}

// =============================================================================
// DAILY FORECAST DATA
// =============================================================================

export function generateMockDailyForecast(
  baseWeatherType: keyof typeof MOCK_CONDITIONS,
  startDate: Date,
  days = 7
): DailyForecast[] {
  const dailyData: DailyForecast[] = []
  
  for (let i = 0; i < days; i++) {
    const date = new Date(startDate.getTime() + i * 24 * 60 * 60 * 1000)
    const maxTemp = 15 + Math.sin(i * Math.PI / 3) * 10 + (Math.random() - 0.5) * 6
    const minTemp = maxTemp - 8 - Math.random() * 4
    
    const weatherTypes = Object.keys(MOCK_CONDITIONS)
    const randomWeatherType = i % 4 === 0
      ? weatherTypes[Math.floor(Math.random() * weatherTypes.length)]
      : baseWeatherType
    
    dailyData.push({
      date,
      temperature: {
        day: Math.round(maxTemp - 2),
        night: Math.round(minTemp + 2),
        evening: Math.round(maxTemp - 4),
        morning: Math.round(minTemp + 4),
        min: Math.round(minTemp),
        max: Math.round(maxTemp),
        feelsLike: {
          day: Math.round(maxTemp - 1),
          night: Math.round(minTemp + 1),
          evening: Math.round(maxTemp - 3),
          morning: Math.round(minTemp + 3),
        },
        unit: 'C',
      },
      conditions: MOCK_CONDITIONS[randomWeatherType as keyof typeof MOCK_CONDITIONS],
      wind: {
        speed: 1 + Math.random() * 6,
        direction: Math.floor(Math.random() * 360),
        gust: 2 + Math.random() * 10,
        unit: 'mps',
      },
      rain: randomWeatherType === 'rainy' || randomWeatherType === 'thunderstorm'
        ? { oneHour: Math.random() * 8 }
        : undefined,
      snow: randomWeatherType === 'snowy'
        ? { oneHour: Math.random() * 5 }
        : undefined,
      clouds: {
        percentage: Math.floor(Math.random() * 100),
      },
      pressure: {
        sea: 995 + Math.random() * 30,
        unit: 'hPa',
      },
      humidity: {
        percentage: 40 + Math.floor(Math.random() * 50),
      },
      uvIndex: {
        current: Math.floor(Math.random() * 11),
        riskLevel: (['Low', 'Moderate', 'High', 'Very High', 'Extreme'] as const)[
          Math.floor(Math.random() * 5)
        ],
      },
      sunData: {
        sunrise: new Date(date.getTime() + (7 + Math.random()) * 60 * 60 * 1000),
        sunset: new Date(date.getTime() + (17 + Math.random() * 2) * 60 * 60 * 1000),
        dayLength: 36000 + Math.random() * 7200, // 10-12 hours
      },
      precipitationProbability: randomWeatherType === 'rainy' || randomWeatherType === 'thunderstorm'
        ? 0.7 + Math.random() * 0.3
        : Math.random() * 0.4,
      summary: `${randomWeatherType.charAt(0).toUpperCase() + randomWeatherType.slice(1)} conditions expected`,
    })
  }
  
  return dailyData
}

// =============================================================================
// COMPLETE FORECAST DATA
// =============================================================================

export const MOCK_FORECASTS: Record<string, WeatherForecast> = {
  newYork: {
    location: MOCK_LOCATIONS[0],
    current: MOCK_CURRENT_WEATHER.newYork,
    hourly: generateMockHourlyForecast('partlyCloudy', new Date(), 48),
    daily: generateMockDailyForecast('partlyCloudy', new Date(), 7),
  },
  
  london: {
    location: MOCK_LOCATIONS[1],
    current: MOCK_CURRENT_WEATHER.london,
    hourly: generateMockHourlyForecast('rainy', new Date(), 48),
    daily: generateMockDailyForecast('rainy', new Date(), 7),
  },
  
  tokyo: {
    location: MOCK_LOCATIONS[2],
    current: MOCK_CURRENT_WEATHER.tokyo,
    hourly: generateMockHourlyForecast('sunny', new Date(), 48),
    daily: generateMockDailyForecast('sunny', new Date(), 7),
  },
  
  sydney: {
    location: MOCK_LOCATIONS[3],
    current: MOCK_CURRENT_WEATHER.sydney,
    hourly: generateMockHourlyForecast('thunderstorm', new Date(), 48),
    daily: generateMockDailyForecast('thunderstorm', new Date(), 7),
    alerts: [
      {
        id: 'alert_001',
        title: 'Severe Thunderstorm Warning',
        description: 'Dangerous thunderstorms with heavy rain, damaging winds, and large hail are possible.',
        severity: 'Severe',
        urgency: 'Immediate',
        areas: ['Sydney', 'Blue Mountains'],
        category: 'Met',
        startTime: new Date(),
        endTime: new Date(Date.now() + 6 * 60 * 60 * 1000),
        source: 'Bureau of Meteorology',
      }
    ],
  },
  
  paris: {
    location: MOCK_LOCATIONS[4],
    current: MOCK_CURRENT_WEATHER.paris,
    hourly: generateMockHourlyForecast('snowy', new Date(), 48),
    daily: generateMockDailyForecast('snowy', new Date(), 7),
  },
}

// =============================================================================
// GEOCODING MOCK DATA
// =============================================================================

export const MOCK_GEOCODING_RESULTS: GeocodingResult[] = MOCK_LOCATIONS.map((location, index) => ({
  location,
  address: {
    city: location.name,
    state: location.state,
    country: location.countryName,
    countryCode: location.country,
    formattedAddress: `${location.name}${location.state ? `, ${location.state}` : ''}, ${location.countryName}`,
  },
  confidence: 0.95 - (index * 0.1),
  source: 'openweathermap',
  metadata: {},
}))

export const MOCK_LOCATION_SEARCH: LocationSearchResult = {
  results: MOCK_GEOCODING_RESULTS,
  totalResults: MOCK_GEOCODING_RESULTS.length,
  query: { query: 'test', limit: 5 },
  executionTime: 156,
  sources: ['openweathermap'],
  fromCache: false,
}

export const MOCK_LOCATION_SUGGESTIONS: LocationSuggestion[] = MOCK_LOCATIONS.map((location, index) => ({
  location,
  displayText: location.name,
  secondaryText: `${location.state ? `${location.state}, ` : ''}${location.countryName}`,
  relevance: 0.9 - (index * 0.1),
  matchRanges: [{ start: 0, end: location.name.length }],
}))

// =============================================================================
// MOCK API FUNCTIONS
// =============================================================================

/**
 * Mock function to simulate API delay
 */
export function mockApiDelay(ms = 500): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}

/**
 * Mock current weather by city
 */
export async function getMockCurrentWeatherByCity(cityName: string): Promise<CurrentWeather> {
  await mockApiDelay()
  
  const cityKey = cityName.toLowerCase().replace(/[^a-z]/g, '')
  const mockData = Object.values(MOCK_CURRENT_WEATHER).find(
    weather => weather.location.name.toLowerCase().replace(/[^a-z]/g, '') === cityKey
  )
  
  return mockData || MOCK_CURRENT_WEATHER.newYork
}

/**
 * Mock current weather by coordinates
 */
export async function getMockCurrentWeatherByCoordinates(coordinates: Coordinates): Promise<CurrentWeather> {
  await mockApiDelay()
  
  // Find closest location by simple distance calculation
  let closestWeather = MOCK_CURRENT_WEATHER.newYork
  let closestDistance = Infinity
  
  Object.values(MOCK_CURRENT_WEATHER).forEach(weather => {
    const distance = Math.sqrt(
      Math.pow(weather.location.coordinates.latitude - coordinates.latitude, 2) +
      Math.pow(weather.location.coordinates.longitude - coordinates.longitude, 2)
    )
    
    if (distance < closestDistance) {
      closestDistance = distance
      closestWeather = weather
    }
  })
  
  return closestWeather
}

/**
 * Mock forecast by city
 */
export async function getMockForecastByCity(cityName: string): Promise<WeatherForecast> {
  await mockApiDelay(800)
  
  const cityKey = cityName.toLowerCase().replace(/[^a-z]/g, '')
  const forecastKey = Object.keys(MOCK_FORECASTS).find(
    key => key.toLowerCase() === cityKey
  )
  
  return MOCK_FORECASTS[forecastKey || 'newYork']
}

/**
 * Mock location search
 */
export async function getMockLocationSearch(query: string): Promise<LocationSearchResult> {
  await mockApiDelay(300)
  
  const filtered = MOCK_GEOCODING_RESULTS.filter(result =>
    result.location.name.toLowerCase().includes(query.toLowerCase()) ||
    result.location.country.toLowerCase().includes(query.toLowerCase()) ||
    result.location.countryName.toLowerCase().includes(query.toLowerCase())
  )
  
  return {
    ...MOCK_LOCATION_SEARCH,
    results: filtered,
    totalResults: filtered.length,
    query: { query, limit: 5 },
  }
}

/**
 * Mock location suggestions
 */
export async function getMockLocationSuggestions(query: string): Promise<LocationSuggestion[]> {
  await mockApiDelay(200)
  
  return MOCK_LOCATION_SUGGESTIONS.filter(suggestion =>
    suggestion.location.name.toLowerCase().includes(query.toLowerCase())
  ).slice(0, 5)
}

// =============================================================================
// UTILITIES
// =============================================================================

/**
 * Generate random weather data for testing edge cases
 */
export function generateRandomWeatherData(location: LocationInfo): CurrentWeather {
  const weatherTypes = Object.keys(MOCK_CONDITIONS)
  const randomType = weatherTypes[Math.floor(Math.random() * weatherTypes.length)] as keyof typeof MOCK_CONDITIONS
  
  return {
    location,
    timestamp: new Date(),
    conditions: MOCK_CONDITIONS[randomType],
    temperature: {
      current: Math.round(-10 + Math.random() * 50),
      feelsLike: Math.round(-10 + Math.random() * 50),
      min: Math.round(-15 + Math.random() * 40),
      max: Math.round(-5 + Math.random() * 60),
      unit: 'C',
    },
    wind: {
      speed: Math.random() * 20,
      direction: Math.floor(Math.random() * 360),
      gust: Math.random() * 30,
      unit: 'mps',
    },
    rain: Math.random() > 0.7 ? {
      oneHour: Math.random() * 10,
      threeHours: Math.random() * 25,
    } : undefined,
    snow: Math.random() > 0.9 ? {
      oneHour: Math.random() * 5,
      threeHours: Math.random() * 15,
    } : undefined,
    visibility: {
      distance: 1 + Math.random() * 19,
      unit: 'km',
    },
    pressure: {
      sea: 950 + Math.random() * 100,
      ground: 948 + Math.random() * 100,
      unit: 'hPa',
    },
    humidity: {
      percentage: Math.floor(Math.random() * 100),
    },
    clouds: {
      percentage: Math.floor(Math.random() * 100),
    },
    uvIndex: {
      current: Math.floor(Math.random() * 12),
      riskLevel: (['Low', 'Moderate', 'High', 'Very High', 'Extreme'] as const)[
        Math.floor(Math.random() * 5)
      ],
    },
    sunData: {
      sunrise: new Date(Date.now() - 6 * 60 * 60 * 1000),
      sunset: new Date(Date.now() + 6 * 60 * 60 * 1000),
      dayLength: 43200, // 12 hours
    },
  }
}

/**
 * Create mock data preset for specific weather scenarios
 */
export const WEATHER_SCENARIOS = {
  heatWave: (location: LocationInfo): CurrentWeather => ({
    ...generateRandomWeatherData(location),
    conditions: MOCK_CONDITIONS.sunny,
    temperature: {
      current: 42,
      feelsLike: 47,
      min: 38,
      max: 45,
      unit: 'C',
    },
    uvIndex: {
      current: 11,
      riskLevel: 'Extreme',
    },
  }),
  
  blizzard: (location: LocationInfo): CurrentWeather => ({
    ...generateRandomWeatherData(location),
    conditions: MOCK_CONDITIONS.snowy,
    temperature: {
      current: -15,
      feelsLike: -22,
      min: -18,
      max: -12,
      unit: 'C',
    },
    wind: {
      speed: 15,
      direction: 350,
      gust: 25,
      unit: 'mps',
    },
    snow: {
      oneHour: 5,
      threeHours: 12,
    },
    visibility: {
      distance: 0.5,
      unit: 'km',
    },
  }),
  
  hurricane: (location: LocationInfo): CurrentWeather => ({
    ...generateRandomWeatherData(location),
    conditions: MOCK_CONDITIONS.thunderstorm,
    wind: {
      speed: 35,
      direction: 180,
      gust: 55,
      unit: 'mps',
    },
    rain: {
      oneHour: 25,
      threeHours: 60,
    },
    pressure: {
      sea: 945,
      ground: 943,
      unit: 'hPa',
    },
    visibility: {
      distance: 1,
      unit: 'km',
    },
  }),
}