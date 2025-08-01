/**
 * Chart configuration and themes for Recharts following CLAUDE.md specifications
 * Provides consistent styling across all weather data visualizations
 */

// Color palette from CLAUDE.md specifications
export const colors = {
  primary: {
    sky50: '#f0f9ff',
    sky100: '#e0f2fe',
    sky500: '#0ea5e9',
    sky600: '#0284c7',
    sky900: '#0c4a6e',
  },
  neutral: {
    gray50: '#f9fafb',
    gray100: '#f3f4f6',
    gray500: '#6b7280',
    gray600: '#4b5563',
    gray800: '#1f2937',
    gray900: '#111827',
  },
  accent: {
    amber400: '#fbbf24', // sunny weather
    blue400: '#60a5fa', // rainy weather
    purple400: '#a78bfa', // night theme
  },
} as const

// Temperature visualization colors
export const temperatureColors = {
  cold: '#60a5fa', // blue-400
  cool: '#0ea5e9', // sky-500
  mild: '#fbbf24', // amber-400
  warm: '#f59e0b', // amber-500
  hot: '#dc2626', // red-600
} as const

// Weather condition colors
export const conditionColors = {
  sunny: '#fbbf24', // amber-400
  cloudy: '#6b7280', // gray-500
  rainy: '#60a5fa', // blue-400
  stormy: '#1f2937', // gray-800
  snowy: '#f3f4f6', // gray-100
} as const

// Chart theme configuration
export const chartTheme = {
  // Grid styling
  grid: {
    stroke: colors.neutral.gray100,
    strokeDasharray: '3 3',
    opacity: 0.6,
  },

  // Axis styling
  axis: {
    fontSize: 12,
    fontFamily: 'Inter, system-ui, sans-serif',
    fill: colors.neutral.gray500,
    fontWeight: 400,
  },

  // Tooltip styling
  tooltip: {
    contentStyle: {
      backgroundColor: 'rgba(255, 255, 255, 0.95)',
      border: `1px solid ${colors.neutral.gray100}`,
      borderRadius: '8px',
      boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.1)',
      backdropFilter: 'blur(4px)',
      fontSize: '14px',
      fontFamily: 'Inter, system-ui, sans-serif',
      fontWeight: 400,
      color: colors.neutral.gray900,
    },
    labelStyle: {
      color: colors.neutral.gray600,
      fontWeight: 500,
      marginBottom: '4px',
    },
    cursor: {
      stroke: colors.primary.sky500,
      strokeWidth: 1,
      strokeDasharray: '3 3',
    },
  },

  // Legend styling
  legend: {
    fontSize: 12,
    fontFamily: 'Inter, system-ui, sans-serif',
    fill: colors.neutral.gray600,
    fontWeight: 400,
  },
} as const

// Chart dimension configurations
export const chartDimensions = {
  temperature: {
    height: 300,
    margin: { top: 20, right: 30, left: 20, bottom: 20 },
  },
  precipitation: {
    height: 200,
    margin: { top: 20, right: 30, left: 20, bottom: 20 },
  },
  wind: {
    height: 250,
    margin: { top: 20, right: 30, left: 20, bottom: 20 },
  },
  pressure: {
    height: 200,
    margin: { top: 20, right: 30, left: 20, bottom: 20 },
  },
  hourly: {
    height: 180,
    margin: { top: 10, right: 10, left: 10, bottom: 10 },
  },
} as const

// Animation configurations for charts
export const chartAnimations = {
  // Smooth data transitions
  line: {
    animationDuration: 1000,
    animationEasing: 'ease-out',
  },

  // Bar chart animations
  bar: {
    animationDuration: 800,
    animationEasing: 'ease-out',
  },

  // Area chart animations
  area: {
    animationDuration: 1200,
    animationEasing: 'ease-out',
  },
} as const

/**
 * Get color based on temperature value
 */
export const getTemperatureColor = (temperature: number): string => {
  if (temperature <= 0) {
    return temperatureColors.cold
  }
  if (temperature <= 10) {
    return temperatureColors.cool
  }
  if (temperature <= 20) {
    return temperatureColors.mild
  }
  if (temperature <= 30) {
    return temperatureColors.warm
  }
  return temperatureColors.hot
}

/**
 * Get gradient definition for temperature chart
 */
export const temperatureGradientConfig = {
  id: 'temperatureGradient',
  x1: '0',
  y1: '0',
  x2: '0',
  y2: '1',
  stops: [
    { offset: '5%', stopColor: colors.primary.sky500, stopOpacity: 0.8 },
    { offset: '95%', stopColor: colors.primary.sky500, stopOpacity: 0.1 },
  ],
}

/**
 * Get precipitation gradient definition
 */
export const precipitationGradientConfig = {
  id: 'precipitationGradient',
  x1: '0',
  y1: '0',
  x2: '0',
  y2: '1',
  stops: [
    { offset: '5%', stopColor: colors.accent.blue400, stopOpacity: 0.8 },
    { offset: '95%', stopColor: colors.accent.blue400, stopOpacity: 0.1 },
  ],
}

/**
 * Responsive breakpoints for chart sizing
 */
export const getResponsiveWidth = (containerWidth: number): number => {
  if (containerWidth < 768) {
    return containerWidth - 32
  } // mobile padding
  if (containerWidth < 1024) {
    return containerWidth - 64
  } // tablet padding
  return Math.min(containerWidth - 96, 800) // desktop max width
}

/**
 * Format temperature value for display
 */
export const formatTemperature = (value: number, unit: 'C' | 'F' = 'C'): string => {
  return `${Math.round(value)}°${unit}`
}

/**
 * Format time for hourly charts
 */
export const formatHour = (dateString: string): string => {
  const date = new Date(dateString)
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    hour12: true,
  })
}

/**
 * Format date for daily charts
 */
export const formatDate = (dateString: string): string => {
  const date = new Date(dateString)
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })
}
