import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { QueryProvider } from './components/providers/QueryProvider'
import { validateEnvironment, devHelpers } from './config/env'

// Validate environment configuration
try {
  validateEnvironment()
} catch (error) {
  console.error('❌ Environment validation failed:', error)
  if (import.meta.env.DEV) {
    const instructions = devHelpers.getSetupInstructions()
    if (instructions) {
      console.log(instructions)
    }
  }
  throw error
}

const rootElement = document.getElementById('root')
if (!rootElement) {
  throw new Error('Root element not found')
}

createRoot(rootElement).render(
  <StrictMode>
    <QueryProvider>
      <App />
    </QueryProvider>
  </StrictMode>
)
