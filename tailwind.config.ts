// Tailwind CSS v4 configuration
// Most configuration is now done in CSS using @theme directive in index.css

import type { Config } from 'tailwindcss'

const config: Config = {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
}

export default config
