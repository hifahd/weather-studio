/**
 * Location and geocoding TypeScript interfaces
 * Supporting OpenWeatherMap Geocoding API and international address standards
 */

// =============================================================================
// CORE LOCATION INTERFACES
// =============================================================================

export interface Coordinates {
  latitude: number
  longitude: number
}

export interface GeographicBounds {
  north: number // Maximum latitude
  south: number // Minimum latitude
  east: number // Maximum longitude
  west: number // Minimum longitude
}

export interface LocationInfo {
  /** Primary location name (city, town, etc.) */
  name: string
  /** ISO 3166-1 alpha-2 country code */
  country: string
  /** Country name in local language */
  countryName: string
  /** State/province/region (if applicable) */
  state?: string
  /** State/province code (if applicable) */
  stateCode?: string
  /** Precise coordinates */
  coordinates: Coordinates
  /** IANA timezone identifier */
  timezone: string
  /** Seconds offset from UTC */
  timezoneOffset: number
  /** Population (if available) */
  population?: number
  /** Location type classification */
  type: LocationType
  /** Administrative level (0=country, 1=state, 2=city, etc.) */
  adminLevel: number
}

export type LocationType = 
  | 'country'
  | 'state' 
  | 'city'
  | 'town'
  | 'village'
  | 'suburb'
  | 'district'
  | 'neighborhood'
  | 'landmark'
  | 'airport'
  | 'university'
  | 'other'

// =============================================================================
// GEOCODING SEARCH INTERFACES
// =============================================================================

export interface GeocodingQuery {
  /** Search query string */
  query: string
  /** Maximum number of results */
  limit?: number
  /** Restrict to specific country (ISO 3166-1 alpha-2) */
  countryCode?: string
  /** Restrict to specific state/province */
  state?: string
  /** Preferred language for results (ISO 639-1) */
  language?: string
  /** Geographic bounds to restrict search */
  bounds?: GeographicBounds
  /** Bias results towards this location */
  proximityBias?: Coordinates
}

export interface ReverseGeocodingQuery {
  /** Coordinates to reverse geocode */
  coordinates: Coordinates
  /** Maximum number of results */
  limit?: number
  /** Preferred language for results */
  language?: string
  /** Level of detail for address components */
  detailLevel: 'country' | 'state' | 'city' | 'street' | 'full'
}

export interface GeocodingResult {
  /** Unique identifier for this result */
  id?: string
  /** Location information */
  location: LocationInfo
  /** Detailed address components */
  address: AddressComponents
  /** Confidence score (0-1) */
  confidence: number
  /** Geographic bounds for this location */
  bounds?: GeographicBounds
  /** Data source that provided this result */
  source: GeocodingSource
  /** Additional metadata */
  metadata?: Record<string, unknown>
}

export interface AddressComponents {
  /** House/building number */
  houseNumber?: string
  /** Street name */
  street?: string
  /** Neighborhood/suburb */
  neighborhood?: string
  /** City/town/municipality */
  city?: string
  /** District/borough */
  district?: string
  /** County */
  county?: string
  /** State/province/region */
  state?: string
  /** State/province code */
  stateCode?: string
  /** Postal/ZIP code */
  postalCode?: string
  /** Country name */
  country: string
  /** ISO 3166-1 alpha-2 country code */
  countryCode: string
  /** Full formatted address */
  formattedAddress: string
}

export type GeocodingSource = 'openweathermap' | 'nominatim' | 'mapbox' | 'google' | 'mock'

// =============================================================================
// LOCATION FAVORITES AND HISTORY
// =============================================================================

export interface FavoriteLocation {
  /** Unique identifier */
  id: string
  /** Location information */
  location: LocationInfo
  /** User-assigned nickname */
  nickname?: string
  /** When this location was added to favorites */
  addedAt: Date
  /** Last time weather was checked for this location */
  lastChecked?: Date
  /** Order in favorites list */
  order: number
  /** Custom tags/categories */
  tags?: string[]
}

export interface LocationHistory {
  /** Unique identifier */
  id: string
  /** Location information */
  location: LocationInfo
  /** When this location was searched/visited */
  visitedAt: Date
  /** Search query that led to this location */
  searchQuery?: string
  /** How many times this location has been visited */
  visitCount: number
  /** Whether this was from user search or geolocation */
  source: 'search' | 'geolocation' | 'favorite'
}

// =============================================================================
// GEOLOCATION INTERFACES
// =============================================================================

export interface GeolocationResult {
  /** Current coordinates */
  coordinates: Coordinates
  /** Accuracy in meters */
  accuracy: number
  /** Altitude in meters (if available) */
  altitude?: number
  /** Altitude accuracy in meters (if available) */
  altitudeAccuracy?: number
  /** Heading in degrees (if available) */
  heading?: number
  /** Speed in m/s (if available) */
  speed?: number
  /** When the position was acquired */
  timestamp: Date
}

export interface GeolocationError {
  /** Error code */
  code: GeolocationErrorCode
  /** Human-readable error message */
  message: string
  /** Additional error details */
  details?: string
}

export enum GeolocationErrorCode {
  PERMISSION_DENIED = 1,
  POSITION_UNAVAILABLE = 2,
  TIMEOUT = 3,
  NOT_SUPPORTED = 4
}

export interface GeolocationOptions {
  /** Enable high accuracy (uses GPS if available) */
  enableHighAccuracy?: boolean
  /** Maximum age of cached position in milliseconds */
  maximumAge?: number
  /** Timeout in milliseconds */
  timeout?: number
}

// =============================================================================
// TIME ZONE INTERFACES
// =============================================================================

export interface TimeZoneInfo {
  /** IANA timezone identifier */
  identifier: string
  /** Display name in specified locale */
  displayName: string
  /** Short name/abbreviation */
  abbreviation: string
  /** Offset from UTC in seconds */
  offsetSeconds: number
  /** Formatted offset string (e.g., "+05:30") */
  offsetString: string
  /** Whether currently observing daylight saving time */
  isDST: boolean
  /** Next DST transition (if applicable) */
  nextDSTTransition?: Date
}

// =============================================================================
// API RESPONSE INTERFACES (OpenWeatherMap Geocoding)
// =============================================================================

export interface OpenWeatherMapGeocodingResponse {
  /** Location name */
  name: string
  /** Local names in different languages */
  local_names?: Record<string, string>
  /** Latitude */
  lat: number
  /** Longitude */
  lon: number
  /** Country code (ISO 3166-1 alpha-2) */
  country: string
  /** State (if available) */
  state?: string
}

export interface OpenWeatherMapReverseGeocodingResponse {
  /** Location name */
  name: string
  /** Local names in different languages */
  local_names?: Record<string, string>
  /** Latitude */
  lat: number
  /** Longitude */
  lon: number
  /** Country code (ISO 3166-1 alpha-2) */
  country: string
  /** State (if available) */
  state?: string
}

// =============================================================================
// SEARCH AND FILTERING INTERFACES
// =============================================================================

export interface LocationSearchFilters {
  /** Filter by location type */
  types?: LocationType[]
  /** Minimum population */
  minPopulation?: number
  /** Maximum population */
  maxPopulation?: number
  /** Countries to include (ISO 3166-1 alpha-2) */
  includeCountries?: string[]
  /** Countries to exclude (ISO 3166-1 alpha-2) */
  excludeCountries?: string[]
  /** Minimum confidence score */
  minConfidence?: number
  /** Geographic bounds to filter results */
  bounds?: GeographicBounds
}

export interface LocationSearchResult {
  /** Search results */
  results: GeocodingResult[]
  /** Total number of results found */
  totalResults: number
  /** Query that produced these results */
  query: GeocodingQuery
  /** Search execution time in milliseconds */
  executionTime: number
  /** Data sources used */
  sources: GeocodingSource[]
  /** Whether results were cached */
  fromCache: boolean
}

export interface LocationSuggestion {
  /** Suggested location */
  location: LocationInfo
  /** Display text for suggestion */
  displayText: string
  /** Secondary text (state, country, etc.) */
  secondaryText?: string
  /** Relevance score (0-1) */
  relevance: number
  /** Matching text ranges for highlighting */
  matchRanges?: Array<{
    start: number
    end: number
  }>
}

// =============================================================================
// USER PREFERENCES AND SETTINGS
// =============================================================================

export interface LocationPreferences {
  /** Default location when no geolocation */
  defaultLocation?: LocationInfo
  /** Whether to request geolocation permission */
  useGeolocation: boolean
  /** Whether to save search history */
  saveHistory: boolean
  /** Maximum items in search history */
  maxHistoryItems: number
  /** Whether to show location suggestions */
  showSuggestions: boolean
  /** Preferred language for location names */
  preferredLanguage: string
  /** Distance unit preference */
  distanceUnit: 'km' | 'mi'
  /** Coordinate display format */
  coordinateFormat: 'dd' | 'dms' | 'ddm' // decimal degrees, degrees-minutes-seconds, degrees-decimal minutes
}

// =============================================================================
// UTILITY TYPES AND CONSTANTS
// =============================================================================

export interface LocationDistance {
  /** Distance value */
  value: number
  /** Distance unit */
  unit: 'km' | 'mi' | 'm' | 'ft'
  /** Formatted distance string */
  formatted: string
}

export interface LocationBearing {
  /** Bearing in degrees (0-360) */
  degrees: number
  /** Cardinal direction */
  cardinal: CompassDirection
  /** Formatted bearing string */
  formatted: string
}

export type CompassDirection = 
  | 'N' | 'NNE' | 'NE' | 'ENE'
  | 'E' | 'ESE' | 'SE' | 'SSE' 
  | 'S' | 'SSW' | 'SW' | 'WSW'
  | 'W' | 'WNW' | 'NW' | 'NNW'

export interface LocationUtils {
  /** Calculate distance between two coordinates */
  calculateDistance: (from: Coordinates, to: Coordinates, unit?: 'km' | 'mi') => LocationDistance
  /** Calculate bearing from one coordinate to another */
  calculateBearing: (from: Coordinates, to: Coordinates) => LocationBearing
  /** Check if coordinates are within bounds */
  isWithinBounds: (coordinates: Coordinates, bounds: GeographicBounds) => boolean
  /** Format coordinates for display */
  formatCoordinates: (coordinates: Coordinates, format: LocationPreferences['coordinateFormat']) => string
  /** Generate location display name */
  formatLocationName: (location: LocationInfo, includeCountry?: boolean) => string
}

// =============================================================================
// ERROR INTERFACES
// =============================================================================

export interface LocationServiceError extends Error {
  code: LocationErrorCode
  details?: string
  coordinates?: Coordinates
  query?: string
}

export enum LocationErrorCode {
  NETWORK_ERROR = 'NETWORK_ERROR',
  API_ERROR = 'API_ERROR',
  INVALID_COORDINATES = 'INVALID_COORDINATES',
  INVALID_QUERY = 'INVALID_QUERY',
  NO_RESULTS = 'NO_RESULTS',
  RATE_LIMITED = 'RATE_LIMITED',
  PERMISSION_DENIED = 'PERMISSION_DENIED',
  GEOLOCATION_UNAVAILABLE = 'GEOLOCATION_UNAVAILABLE',
  TIMEOUT = 'TIMEOUT'
}