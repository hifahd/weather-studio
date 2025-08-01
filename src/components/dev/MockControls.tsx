/**
 * Development-only component for controlling mock data
 * Provides UI controls to toggle mock modes and scenarios
 */

import React, { useState, useEffect } from 'react'
import {
  getMockConfig,
  updateMockConfig,
  enableMockMode,
  disableMockMode,
  enableErrorSimulation,
  forceWeatherScenario,
  resetMockConfig,
  type MockConfig,
} from '../../config/mockConfig'

// Only render in development
if (import.meta.env.PROD) {
  console.warn('MockControls component should not be included in production builds')
}

// =============================================================================
// MOCK CONTROLS COMPONENT
// =============================================================================

export function MockControls() {
  const [config, setConfig] = useState<MockConfig>(getMockConfig())
  const [isVisible, setIsVisible] = useState(false)

  // Update local state when config changes
  useEffect(() => {
    const interval = setInterval(() => {
      setConfig(getMockConfig())
    }, 1000)
    
    return () => clearInterval(interval)
  }, [])

  if (import.meta.env.PROD) {
    return null
  }

  const handleConfigUpdate = (updates: Partial<MockConfig>) => {
    updateMockConfig(updates)
    setConfig(getMockConfig())
  }

  const weatherScenarios = [
    { value: null, label: 'Default' },
    { value: 'heatWave', label: 'Heat Wave' },
    { value: 'blizzard', label: 'Blizzard' },
    { value: 'hurricane', label: 'Hurricane' },
  ] as const

  return (
    <div
      style={{
        position: 'fixed',
        top: 10,
        right: 10,
        zIndex: 9999,
        backgroundColor: '#1a1a1a',
        color: '#fff',
        padding: isVisible ? '16px' : '8px',
        borderRadius: '8px',
        border: '1px solid #333',
        fontSize: '12px',
        fontFamily: 'monospace',
        maxWidth: isVisible ? '300px' : 'auto',
        transition: 'all 0.2s ease',
      }}
    >
      <div
        style={{
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: isVisible ? '12px' : '0',
        }}
        onClick={() => setIsVisible(!isVisible)}
      >
        <span>🎭 Mock Controls</span>
        <span>{isVisible ? '▼' : '▶'}</span>
      </div>

      {isVisible && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {/* Global Enable/Disable */}
          <div>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <input
                type="checkbox"
                checked={config.enabled}
                onChange={(e) => handleConfigUpdate({ enabled: e.target.checked })}
              />
              Enable Mock Mode
            </label>
          </div>

          {/* Quick Actions */}
          <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
            <button
              onClick={enableMockMode}
              style={buttonStyle}
            >
              Enable All
            </button>
            <button
              onClick={disableMockMode}
              style={buttonStyle}
            >
              Disable All
            </button>
            <button
              onClick={resetMockConfig}
              style={buttonStyle}
            >
              Reset
            </button>
          </div>

          {config.enabled && (
            <>
              {/* API Mocking */}
              <div style={{ borderTop: '1px solid #333', paddingTop: '8px' }}>
                <div style={{ marginBottom: '4px', fontWeight: 'bold' }}>APIs</div>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input
                    type="checkbox"
                    checked={config.mockWeatherApi}
                    onChange={(e) => handleConfigUpdate({ mockWeatherApi: e.target.checked })}
                  />
                  Mock Weather API
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input
                    type="checkbox"
                    checked={config.mockGeocodingApi}
                    onChange={(e) => handleConfigUpdate({ mockGeocodingApi: e.target.checked })}
                  />
                  Mock Geocoding API
                </label>
              </div>

              {/* Simulation Options */}
              <div style={{ borderTop: '1px solid #333', paddingTop: '8px' }}>
                <div style={{ marginBottom: '4px', fontWeight: 'bold' }}>Simulation</div>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input
                    type="checkbox"
                    checked={config.simulateDelay}
                    onChange={(e) => handleConfigUpdate({ simulateDelay: e.target.checked })}
                  />
                  Simulate Delays
                </label>
                {config.simulateDelay && (
                  <div style={{ marginLeft: '20px', marginTop: '4px' }}>
                    <label style={{ display: 'block', marginBottom: '2px' }}>
                      Base Delay: {config.baseDelay}ms
                    </label>
                    <input
                      type="range"
                      min="0"
                      max="2000"
                      step="100"
                      value={config.baseDelay}
                      onChange={(e) => handleConfigUpdate({ baseDelay: parseInt(e.target.value) })}
                      style={{ width: '100%' }}
                    />
                  </div>
                )}
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input
                    type="checkbox"
                    checked={config.simulateErrors}
                    onChange={(e) => handleConfigUpdate({ simulateErrors: e.target.checked })}
                  />
                  Simulate Errors
                </label>
                {config.simulateErrors && (
                  <div style={{ marginLeft: '20px', marginTop: '4px' }}>
                    <label style={{ display: 'block', marginBottom: '2px' }}>
                      Error Rate: {Math.round(config.errorRate * 100)}%
                    </label>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      value={config.errorRate}
                      onChange={(e) => handleConfigUpdate({ errorRate: parseFloat(e.target.value) })}
                      style={{ width: '100%' }}
                    />
                  </div>
                )}
              </div>

              {/* Weather Scenarios */}
              <div style={{ borderTop: '1px solid #333', paddingTop: '8px' }}>
                <div style={{ marginBottom: '4px', fontWeight: 'bold' }}>Weather Scenario</div>
                <select
                  value={config.forcedScenario || ''}
                  onChange={(e) => forceWeatherScenario(e.target.value as any || null)}
                  style={{
                    width: '100%',
                    padding: '4px',
                    backgroundColor: '#333',
                    color: '#fff',
                    border: '1px solid #555',
                    borderRadius: '4px',
                  }}
                >
                  {weatherScenarios.map(scenario => (
                    <option key={scenario.value || 'default'} value={scenario.value || ''}>
                      {scenario.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Debug Options */}
              <div style={{ borderTop: '1px solid #333', paddingTop: '8px' }}>
                <div style={{ marginBottom: '4px', fontWeight: 'bold' }}>Debug</div>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input
                    type="checkbox"
                    checked={config.logMockCalls}
                    onChange={(e) => handleConfigUpdate({ logMockCalls: e.target.checked })}
                  />
                  Log Mock Calls
                </label>
              </div>

              {/* Quick Error Test */}
              <div style={{ borderTop: '1px solid #333', paddingTop: '8px' }}>
                <div style={{ marginBottom: '4px', fontWeight: 'bold' }}>Quick Tests</div>
                <button
                  onClick={() => enableErrorSimulation(0.8)}
                  style={buttonStyle}
                >
                  Test Errors (80%)
                </button>
              </div>
            </>
          )}

          {/* Status Display */}
          <div style={{ 
            borderTop: '1px solid #333', 
            paddingTop: '8px',
            fontSize: '10px',
            color: '#888' 
          }}>
            Status: {config.enabled ? (
              <>
                ✅ Mock Mode Active
                {config.forcedScenario && <> • Scenario: {config.forcedScenario}</>}
                {config.simulateErrors && <> • Errors: {Math.round(config.errorRate * 100)}%</>}
              </>
            ) : (
              '❌ Real APIs'
            )}
          </div>
        </div>
      )}
    </div>
  )
}

// =============================================================================
// STYLES
// =============================================================================

const buttonStyle: React.CSSProperties = {
  padding: '4px 8px',
  fontSize: '10px',
  backgroundColor: '#333',
  color: '#fff',
  border: '1px solid #555',
  borderRadius: '4px',
  cursor: 'pointer',
  transition: 'background-color 0.2s',
}

// =============================================================================
// CONSOLE HELPER
// =============================================================================

// Add console helper for quick access
if (import.meta.env.DEV && typeof window !== 'undefined') {
  (window as any).__mockHelpers = {
    enableMock: enableMockMode,
    disableMock: disableMockMode,
    heatWave: () => forceWeatherScenario('heatWave'),
    blizzard: () => forceWeatherScenario('blizzard'),
    hurricane: () => forceWeatherScenario('hurricane'),
    errors: (rate = 0.3) => enableErrorSimulation(rate),
    reset: resetMockConfig,
    status: getMockConfig,
  }
  
  console.warn('🎭 Mock helpers available at window.__mockHelpers')
}

export default MockControls