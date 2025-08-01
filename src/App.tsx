import { motion } from 'framer-motion'
import { fadeIn, stagger } from './utils/animations'
import { TemperatureChart } from './components/charts/TemperatureChart'

// Sample temperature data for testing
const sampleTemperatureData = [
  { time: '2024-01-01T06:00:00Z', temperature: 8, feelsLike: 6 },
  { time: '2024-01-01T09:00:00Z', temperature: 12, feelsLike: 11 },
  { time: '2024-01-01T12:00:00Z', temperature: 18, feelsLike: 19 },
  { time: '2024-01-01T15:00:00Z', temperature: 22, feelsLike: 24 },
  { time: '2024-01-01T18:00:00Z', temperature: 16, feelsLike: 15 },
  { time: '2024-01-01T21:00:00Z', temperature: 11, feelsLike: 9 },
]

function App() {
  return (
    <motion.div
      className="min-h-screen bg-gradient-to-br from-sky-50 to-blue-100 p-4"
      variants={stagger}
      initial="initial"
      animate="animate"
    >
      <div className="max-w-6xl mx-auto space-y-8">
        <motion.div variants={fadeIn} className="weather-card p-8 text-center">
          <motion.h1 variants={fadeIn} className="text-4xl font-semibold text-gray-900 mb-4">
            Weather Visualization Hub
          </motion.h1>
          <motion.p variants={fadeIn} className="text-gray-600 text-lg mb-8">
            Beautiful, modern weather data visualization with elegant design.
          </motion.p>

          <motion.div
            variants={fadeIn}
            className="flex items-center justify-center space-x-6 text-sm text-gray-500"
          >
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-sky-500 rounded-full"></div>
              <span>React 19</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-purple-400 rounded-full"></div>
              <span>TypeScript</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-amber-400 rounded-full"></div>
              <span>Tailwind CSS</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-blue-400 rounded-full"></div>
              <span>Framer Motion</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-sky-600 rounded-full"></div>
              <span>Recharts</span>
            </div>
          </motion.div>
        </motion.div>

        {/* Temperature Chart Demo */}
        <TemperatureChart data={sampleTemperatureData} showFeelsLike={true} height={300} />
      </div>
    </motion.div>
  )
}

export default App
