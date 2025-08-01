/**
 * Temperature chart component using Recharts
 * Displays temperature trends with elegant styling per CLAUDE.md specifications
 */

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { motion } from 'framer-motion'
import { fadeIn } from '../../utils/animations'
import { chartTheme, colors, formatHour, formatTemperature } from '../../utils/chartConfig'

interface TemperatureData {
  time: string
  temperature: number
  feelsLike?: number
}

interface TemperatureChartProps {
  data: TemperatureData[]
  height?: number
  showFeelsLike?: boolean
  unit?: 'C' | 'F'
}

export function TemperatureChart({
  data,
  height = 300,
  showFeelsLike = false,
  unit = 'C',
}: TemperatureChartProps) {
  return (
    <motion.div variants={fadeIn} className="weather-card p-6">
      <motion.h3 variants={fadeIn} className="text-lg font-semibold text-gray-900 mb-4">
        Temperature Trend
      </motion.h3>

      <div style={{ width: '100%', height }}>
        <ResponsiveContainer>
          <LineChart data={data} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
            <defs>
              <linearGradient id="temperatureGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={colors.primary.sky500} stopOpacity={0.8} />
                <stop offset="95%" stopColor={colors.primary.sky500} stopOpacity={0.1} />
              </linearGradient>
              {showFeelsLike && (
                <linearGradient id="feelsLikeGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={colors.accent.amber400} stopOpacity={0.6} />
                  <stop offset="95%" stopColor={colors.accent.amber400} stopOpacity={0.1} />
                </linearGradient>
              )}
            </defs>

            <CartesianGrid strokeDasharray="3 3" stroke={colors.neutral.gray100} opacity={0.6} />

            <XAxis
              dataKey="time"
              tickFormatter={formatHour}
              axisLine={false}
              tickLine={false}
              style={chartTheme.axis}
            />

            <YAxis
              tickFormatter={value => formatTemperature(value as number, unit)}
              axisLine={false}
              tickLine={false}
              style={chartTheme.axis}
            />

            <Tooltip
              contentStyle={chartTheme.tooltip.contentStyle}
              labelStyle={chartTheme.tooltip.labelStyle}
              cursor={chartTheme.tooltip.cursor}
              formatter={(value: unknown, name: unknown) => [
                formatTemperature(value as number, unit),
                name === 'temperature' ? 'Temperature' : 'Feels Like',
              ]}
              labelFormatter={label => `Time: ${formatHour(label as string)}`}
            />

            <Line
              type="monotone"
              dataKey="temperature"
              stroke={colors.primary.sky500}
              strokeWidth={2}
              dot={false}
              activeDot={{
                r: 4,
                fill: colors.primary.sky600,
                strokeWidth: 2,
                stroke: '#fff',
              }}
              animationDuration={1000}
              animationEasing="ease-out"
            />

            {showFeelsLike && (
              <Line
                type="monotone"
                dataKey="feelsLike"
                stroke={colors.accent.amber400}
                strokeWidth={2}
                strokeDasharray="5 5"
                dot={false}
                activeDot={{
                  r: 4,
                  fill: colors.accent.amber400,
                  strokeWidth: 2,
                  stroke: '#fff',
                }}
                animationDuration={1000}
                animationEasing="ease-out"
              />
            )}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </motion.div>
  )
}
