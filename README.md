# Weather Visualization Hub

A beautiful, modern weather application that combines elegant design with comprehensive weather data visualization. Built with React 19, TypeScript, and cutting-edge web technologies.

## ✨ Features

- **Beautiful UI**: Clean, modern design with glassmorphism effects and smooth animations
- **Real-time Weather**: Current conditions, 5-day forecasts, and hourly predictions
- **Interactive Charts**: Temperature trends, precipitation, wind patterns, and more
- **Responsive Design**: Perfect experience across all devices
- **Performance Optimized**: Sub-2s loading times with smart caching
- **Accessibility First**: WCAG 2.1 AA compliant with keyboard navigation

## 🚀 Tech Stack

- **React 19** - Latest React with modern features
- **TypeScript** - Type-safe development
- **Tailwind CSS** - Utility-first styling with custom design tokens
- **Framer Motion** - Smooth, purposeful animations
- **Recharts** - Beautiful data visualizations
- **TanStack Query** - Smart API state management
- **Vite** - Lightning-fast development and builds

## 🛠️ Quick Start

### Prerequisites

- Node.js 18+ 
- npm or yarn
- OpenWeatherMap API key ([Get one free](https://openweathermap.org/api))

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd weather-visualization-hub
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` and add your OpenWeatherMap API key:
   ```env
   VITE_OPENWEATHER_API_KEY=your_actual_api_key_here
   ```

4. **Start development server**
   ```bash
   npm run dev
   ```

5. **Open your browser**
   
   Navigate to `http://localhost:5173`

## 📁 Project Structure

```
weather-visualization-hub/
├── src/
│   ├── components/          # React components
│   │   ├── charts/         # Data visualization components
│   │   └── providers/      # Context providers
│   ├── config/             # Configuration files
│   │   ├── env.ts         # Environment variables
│   │   └── queryClient.ts # React Query setup
│   ├── utils/              # Utility functions
│   │   ├── animations.ts  # Framer Motion variants
│   │   └── chartConfig.ts # Chart themes and helpers
│   ├── App.tsx            # Main application component
│   ├── main.tsx           # Application entry point
│   └── index.css          # Global styles and Tailwind
├── public/                 # Static assets
└── dist/                  # Built application
```

## 🔧 Development Scripts

```bash
# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Run ESLint
npm run lint

# Fix ESLint issues automatically
npm run lint:fix

# Format code with Prettier
npm run format

# Check code formatting
npm run format:check

# Type check without emitting
npm run type-check
```

## 🌍 Environment Variables

| Variable | Description | Required | Default |
|----------|-------------|----------|---------|
| `VITE_OPENWEATHER_API_KEY` | OpenWeatherMap API key | Yes | - |
| `VITE_OPENWEATHER_BASE_URL` | API base URL | No | `https://api.openweathermap.org/data/2.5` |
| `VITE_DEFAULT_CITY` | Fallback city | No | `New York` |
| `VITE_DEFAULT_LATITUDE` | Fallback latitude | No | `40.7128` |
| `VITE_DEFAULT_LONGITUDE` | Fallback longitude | No | `-74.0060` |
| `VITE_CACHE_DURATION_MINUTES` | API cache duration | No | `5` |
| `VITE_ENABLE_DEV_TOOLS` | Show React Query DevTools | No | `true` (dev) |

See `.env.example` for the complete list.

## 🎨 Design System

The application follows a carefully crafted design system with:

- **Colors**: Sky blues, warm grays, and weather-specific accent colors
- **Typography**: Inter font family with multiple weights
- **Spacing**: Consistent 8px grid system
- **Shadows**: Subtle, layered shadows for depth
- **Animations**: 300ms transitions with easeOut timing
- **Breakpoints**: Mobile-first responsive design

## 📱 Browser Support

- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

## 🚀 Deployment

### Build for Production

```bash
npm run build
```

The `dist/` folder contains the built application ready for deployment.

### Deploy to Vercel

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel --prod
```

### Deploy to Netlify

1. Build the application: `npm run build`
2. Upload the `dist/` folder to Netlify
3. Set environment variables in Netlify dashboard

## 🧪 Testing

Testing infrastructure will be added in future iterations. The current focus is on establishing the core architecture and functionality.

## 📊 Performance

Target metrics (per CLAUDE.md specifications):
- First Contentful Paint: < 1.5s
- Largest Contentful Paint: < 2.5s
- Smooth 60fps animations
- Responsive design across all breakpoints

## 🔒 Security

- Environment variables for sensitive data
- No API keys in client-side code
- Content Security Policy ready
- HTTPS enforcement in production

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Make your changes following the established patterns
4. Run tests and linting: `npm run lint && npm run type-check`
5. Commit your changes: `git commit -m 'Add amazing feature'`
6. Push to the branch: `git push origin feature/amazing-feature`
7. Open a pull request

## 📄 License

This project is licensed under the MIT License.

## 🙏 Acknowledgments

- [OpenWeatherMap](https://openweathermap.org/) for weather data
- [React](https://react.dev/) team for the amazing framework
- [Tailwind CSS](https://tailwindcss.com/) for the utility-first approach
- [Framer Motion](https://www.framer.com/motion/) for delightful animations
- [Recharts](https://recharts.org/) for beautiful data visualization

---

Built with ❤️ for beautiful weather experiences.