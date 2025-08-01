/**
 * React hooks for rate limit monitoring and management
 * Provides real-time rate limit status and queue statistics
 */

import { useCallback, useEffect, useState } from 'react'
import {
  geocodingRateLimiter,
  weatherRateLimiter,
  type EnhancedRateLimiter,
  type RateLimitStatus,
} from '../services/rateLimiter'

// =============================================================================
// RATE LIMIT STATUS HOOK
// =============================================================================

/**
 * Hook to monitor rate limit status in real-time
 */
export function useRateLimitStatus(rateLimiter: EnhancedRateLimiter = weatherRateLimiter) {
  const [status, setStatus] = useState<RateLimitStatus>(() => rateLimiter.getStatus())
  const [isLoading, setIsLoading] = useState(false)

  const refreshStatus = useCallback(() => {
    setStatus(rateLimiter.getStatus())
  }, [rateLimiter])

  useEffect(() => {
    // Update status every second
    const interval = setInterval(refreshStatus, 1000)
    return () => clearInterval(interval)
  }, [refreshStatus])

  const requestPermission = useCallback(async (priority = 0, timeout = 10000) => {
    setIsLoading(true)
    try {
      const granted = await rateLimiter.requestPermission(priority, timeout)
      refreshStatus()
      return granted
    } finally {
      setIsLoading(false)
    }
  }, [rateLimiter, refreshStatus])

  const reset = useCallback(() => {
    rateLimiter.reset()
    refreshStatus()
  }, [rateLimiter, refreshStatus])

  return {
    status,
    isLoading,
    requestPermission,
    refreshStatus,
    reset,
  }
}

// =============================================================================
// QUEUE MONITORING HOOK
// =============================================================================

/**
 * Hook to monitor rate limit queue statistics
 */
export function useRateLimitQueue(rateLimiter: EnhancedRateLimiter = weatherRateLimiter) {
  const [queueStats, setQueueStats] = useState(() => rateLimiter.getQueueStats())

  const refreshStats = useCallback(() => {
    setQueueStats(rateLimiter.getQueueStats())
  }, [rateLimiter])

  useEffect(() => {
    // Update queue stats every 500ms for more responsive UI
    const interval = setInterval(refreshStats, 500)
    return () => clearInterval(interval)
  }, [refreshStats])

  const clearQueue = useCallback(() => {
    rateLimiter.clearQueue()
    refreshStats()
  }, [rateLimiter, refreshStats])

  return {
    queueStats,
    refreshStats,
    clearQueue,
  }
}

// =============================================================================
// COMBINED RATE LIMIT HOOK
// =============================================================================

/**
 * Combined hook for comprehensive rate limit monitoring
 */
export function useRateLimit(rateLimiter: EnhancedRateLimiter = weatherRateLimiter) {
  const statusHook = useRateLimitStatus(rateLimiter)
  const queueHook = useRateLimitQueue(rateLimiter)

  return {
    ...statusHook,
    ...queueHook,
  }
}

// =============================================================================
// WEATHER API SPECIFIC HOOKS
// =============================================================================

/**
 * Hook specifically for weather API rate limiting
 */
export function useWeatherRateLimit() {
  return useRateLimit(weatherRateLimiter)
}

/**
 * Hook specifically for geocoding API rate limiting
 */
export function useGeocodingRateLimit() {
  return useRateLimit(geocodingRateLimiter)
}

// =============================================================================
// RATE LIMIT HEALTH CHECK HOOK
// =============================================================================

export interface RateLimitHealth {
  isHealthy: boolean
  warningLevel: 'none' | 'low' | 'medium' | 'high' | 'critical'
  message: string
  recommendations: string[]
}

/**
 * Hook to assess overall rate limit health
 */
export function useRateLimitHealth(rateLimiter: EnhancedRateLimiter = weatherRateLimiter) {
  const { status, queueStats } = useRateLimit(rateLimiter)
  
  const health = calculateHealth(status, queueStats)
  
  return health
}

function calculateHealth(status: RateLimitStatus, queueStats: ReturnType<EnhancedRateLimiter['getQueueStats']>): RateLimitHealth {
  const recommendations: string[] = []
  let warningLevel: RateLimitHealth['warningLevel'] = 'none'
  let message = 'Rate limiting is healthy'
  
  // Check remaining limits
  const minuteUsage = (60 - status.remainingMinute) / 60
  const dayUsage = (1000 - status.remainingDay) / 1000
  const monthUsage = (30000 - status.remainingMonth) / 30000
  
  // Check queue health
  const queueLength = queueStats.queueLength
  const avgWaitTime = queueStats.averageWaitTime
  
  // Determine warning level
  if (minuteUsage > 0.9 || queueLength > 20) {
    warningLevel = 'critical'
    message = 'Rate limits critically strained'
    recommendations.push('Reduce API request frequency immediately')
    recommendations.push('Implement request batching')
  } else if (minuteUsage > 0.8 || dayUsage > 0.9 || queueLength > 10) {
    warningLevel = 'high'
    message = 'Rate limits under high pressure'
    recommendations.push('Consider reducing request frequency')
    recommendations.push('Optimize caching strategy')
  } else if (minuteUsage > 0.6 || dayUsage > 0.7 || monthUsage > 0.8 || queueLength > 5) {
    warningLevel = 'medium'
    message = 'Rate limits moderately utilized'
    recommendations.push('Monitor usage patterns')
    recommendations.push('Consider implementing request priorities')
  } else if (minuteUsage > 0.3 || dayUsage > 0.5 || monthUsage > 0.6 || avgWaitTime > 1000) {
    warningLevel = 'low'
    message = 'Rate limits lightly utilized'
    recommendations.push('Usage within normal parameters')
  }
  
  // Token-specific recommendations
  if (status.availableTokens < 2) {
    recommendations.push('Low burst capacity - requests may be delayed')
  }
  
  // Queue-specific recommendations
  if (queueLength > 0) {
    recommendations.push(`${queueLength} requests queued with average wait of ${Math.round(avgWaitTime)}ms`)
  }
  
  const isHealthy = warningLevel === 'none' || warningLevel === 'low'
  
  return {
    isHealthy,
    warningLevel,
    message,
    recommendations,
  }
}

// =============================================================================
// RATE LIMIT WARNING HOOK
// =============================================================================

/**
 * Hook that triggers warnings when rate limits are approaching
 */
export function useRateLimitWarnings(
  rateLimiter: EnhancedRateLimiter = weatherRateLimiter,
  thresholds = {
    minute: 0.8,    // Warn at 80% of minute limit
    day: 0.85,      // Warn at 85% of day limit
    month: 0.9,     // Warn at 90% of month limit
    queueLength: 5, // Warn when queue gets long
  }
) {
  const { status, queueStats } = useRateLimit(rateLimiter)
  const [warnings, setWarnings] = useState<string[]>([])
  const [lastWarningTime, setLastWarningTime] = useState(0)

  useEffect(() => {
    const newWarnings: string[] = []
    const now = Date.now()
    
    // Throttle warnings to avoid spam (max 1 per 10 seconds)
    if (now - lastWarningTime < 10000) {
      return
    }
    
    // Check minute threshold
    const minuteUsed = (60 - status.remainingMinute) / 60
    if (minuteUsed >= thresholds.minute) {
      newWarnings.push(`Approaching minute rate limit: ${Math.round(minuteUsed * 100)}% used`)
    }
    
    // Check day threshold
    const dayUsed = (1000 - status.remainingDay) / 1000
    if (dayUsed >= thresholds.day) {
      newWarnings.push(`Approaching daily rate limit: ${Math.round(dayUsed * 100)}% used`)
    }
    
    // Check month threshold
    const monthUsed = (30000 - status.remainingMonth) / 30000
    if (monthUsed >= thresholds.month) {
      newWarnings.push(`Approaching monthly rate limit: ${Math.round(monthUsed * 100)}% used`)
    }
    
    // Check queue length
    if (queueStats.queueLength >= thresholds.queueLength) {
      newWarnings.push(`Request queue backing up: ${queueStats.queueLength} requests waiting`)
    }
    
    if (newWarnings.length > 0) {
      setWarnings(newWarnings)
      setLastWarningTime(now)
    } else if (warnings.length > 0) {
      // Clear warnings if thresholds are no longer exceeded
      setWarnings([])
    }
  }, [status, queueStats, thresholds, warnings.length, lastWarningTime])

  const clearWarnings = useCallback(() => {
    setWarnings([])
    setLastWarningTime(0)
  }, [])

  return {
    warnings,
    hasWarnings: warnings.length > 0,
    clearWarnings,
  }
}

// =============================================================================
// UTILITY HOOKS
// =============================================================================

/**
 * Hook to format rate limit status for display
 */
export function useRateLimitDisplay(rateLimiter: EnhancedRateLimiter = weatherRateLimiter) {
  const { status } = useRateLimit(rateLimiter)

  const formatTimeRemaining = (ms: number): string => {
    if (ms < 1000) {
      return `${ms}ms`
    }
    if (ms < 60000) {
      return `${Math.ceil(ms / 1000)}s`
    }
    if (ms < 3600000) {
      return `${Math.ceil(ms / 60000)}m`
    }
    return `${Math.ceil(ms / 3600000)}h`
  }

  const getStatusColor = (status: RateLimitStatus): string => {
    if (!status.canRequest) {
      if (status.limitedBy === 'tokens') {
        return 'orange'
      }
      return 'red'
    }
    
    const minuteUsage = (60 - status.remainingMinute) / 60
    if (minuteUsage > 0.8) {
      return 'yellow'
    }
    return 'green'
  }

  const getStatusText = (status: RateLimitStatus): string => {
    if (!status.canRequest) {
      const waitTime = formatTimeRemaining(status.waitTime)
      return `Rate limited (${status.limitedBy}) - wait ${waitTime}`
    }
    
    if (status.remainingMinute < 10) {
      return `${status.remainingMinute} requests remaining this minute`
    }
    
    return 'Rate limit OK'
  }

  return {
    statusText: getStatusText(status),
    statusColor: getStatusColor(status),
    formatTimeRemaining,
    canRequest: status.canRequest,
    waitTime: formatTimeRemaining(status.waitTime),
  }
}