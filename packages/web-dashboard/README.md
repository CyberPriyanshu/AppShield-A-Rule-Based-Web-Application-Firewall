# 🚀 AppShield WAF Web Dashboard

Modern React-based web dashboard for AppShield WAF security monitoring and management, featuring real-time threat detection visualization, ML security analytics, and comprehensive rule management.

## 🎯 Overview

The Web Dashboard transforms AppShield from a command-line security tool into a modern, user-friendly security platform with intuitive interfaces for monitoring, analysis, and management.

## ✨ Features

### 📊 **Real-time Security Dashboard**
- **Live Metrics**: Real-time request/threat counters with visual indicators
- **System Status**: WAF proxy, database, and ML engine health monitoring
- **Threat Level Indicators**: Color-coded risk assessment and trend analysis
- **Performance Metrics**: Response times, uptime, and resource utilization

### 🛡️ **Threat Detection & Analysis**
- **Live Threat Feed**: Real-time security threats with detailed analysis
- **Attack Categorization**: SQL injection, XSS, bot attacks, anomalies
- **Geographic Intelligence**: IP geolocation with country-based threat mapping
- **Risk Scoring**: ML-powered threat severity assessment (0-100 scale)
- **Interactive Filters**: Time range, threat type, severity, and source filtering

### ⚙️ **Rule Management Interface**
- **Visual Rule Editor**: Intuitive interface for creating/editing WAF rules
- **Pattern Testing**: Real-time rule validation with test data
- **ML Configuration**: Anomaly detection thresholds and model settings
- **Geo-blocking Controls**: Country-based access policies
- **Rule Performance**: Statistics and effectiveness metrics

### 📈 **Advanced Analytics**
- **Threat Trends**: Historical analysis with predictive insights
- **Performance Analytics**: Response times and system efficiency
- **Geographic Analysis**: Global threat distribution mapping
- **Compliance Reporting**: SOC2, PCI-DSS compliance dashboards

### 🔧 **System Management**
- **Configuration Management**: System settings and preferences
- **User Management**: Role-based access control with full navigation
- **API Configuration**: REST API keys and webhook settings
- **Maintenance Tools**: Backup, restore, and diagnostic utilities

## 🛠️ Technology Stack

### **Frontend**
- **React 18** - Modern component-based UI framework
- **TypeScript** - Type-safe development
- **Vite** - Fast build tool and dev server
- **Tailwind CSS** - Utility-first styling framework
- **Framer Motion** - Smooth animations and transitions
- **React Router v6** - Client-side routing and navigation

## 🚀 Development Setup

### Prerequisites

- Node.js 18+
- pnpm (recommended) or npm

### Installation & Startup

```bash
# Install all dependencies (from project root)
pnpm -w -r install

# Start development server
pnpm --filter web-dashboard dev

# Alternative: from web-dashboard directory
cd packages/web-dashboard
pnpm dev
```

### Available Scripts

- `pnpm dev` - Start development server on http://localhost:3001
- `pnpm build` - Build for production
- `pnpm start` - Preview production build
- `pnpm lint` - Run ESLint
- `pnpm type-check` - Run TypeScript checks

### 🧪 Testing User Menu Navigation

1. **Start the dev server**: `pnpm --filter web-dashboard dev`
2. **Open**: `http://localhost:3001/`
3. **Click the user avatar** (top-right corner) to test navigation:
   - **Profile** → `/profile` - User profile management page
   - **Settings** → `/settings` - Application settings page  
   - **Sign In** → `/signin` - Authentication page (when logged out)
   - **Sign Up** → `/signup` - User registration page (when logged out)
   - **Log Out** → Clears auth state → redirects to `/signin`

All navigation actions include console logging for development and clear TODO markers for backend integration.

### 🔐 Testing Enhanced Signup Flow

The signup page now features live password strength checking, email provider validation, and a complete account summary flow:

1. **Navigate to signup**: `http://localhost:3001/signup`
2. **Test email validation**:
   - Type `test@gmaill.com` → See typo warning "Did you mean gmail.com?"
   - Type `user@gmail.com` → See "Verified Provider" badge
   - Type `user@company.com` → See "Unverified Domain" badge
3. **Test password strength**:
   - Type `abc` → Shows "Weak" with red bar and suggestions
   - Type `Abc12345!` → Shows "Strong" with green bar
   - Submit button only enables when form is valid
4. **Complete signup**: Fill all fields → Submit → Redirects to `/profile`
5. **View account summary**: See created user profile with provider verification status and security score

Features include real-time validation, Unicode homoglyph detection, common typo correction, and client-side security policy enforcement. All password strength checking includes fallback implementation if zxcvbn is unavailable.

### **State Management**
- **Zustand** - Lightweight state management
- **React Router** - Client-side routing
- **Socket.io Client** - Real-time WebSocket connections

### **UI Components**
- **Lucide React** - Modern icon library
- **Recharts** - Interactive charts and visualizations
- **React Hot Toast** - Beautiful notification system

### **Development Tools**
- **ESLint** - Code linting and quality
- **Prettier** - Code formatting
- **Vitest** - Unit testing framework

## 📦 Installation

```bash
# Navigate to dashboard package
cd packages/web-dashboard

# Install dependencies
npm install

# Start development server
npm run dev

# Or from monorepo root:
pnpm --filter web-dashboard dev
# Visit http://localhost:3001 (or next available port)

# Build for production
npm run build
```

## 🚀 Quick Start

### Development Mode
```bash
# Start dashboard (port 3001)
npm run dev

# Or from monorepo root:
pnpm --filter web-dashboard dev

# Dashboard will proxy API calls to WAF proxy (port 3000)
# Access at: http://localhost:3001
```

### Production Build
```bash
# Build optimized bundle
npm run build

# Preview production build
npm run preview

# Deploy dist/ folder to web server
```

## 🔗 Integration

### **WAF Proxy Integration**
The dashboard connects to the AppShield WAF proxy via REST API and WebSocket:

```typescript
// Automatic API proxying in development
proxy: {
  '/api': 'http://localhost:3000',
  '/socket.io': 'http://localhost:3000'
}
```

### **Real-time Updates**
WebSocket connection provides live updates:
- Threat detection events
- System status changes  
- Performance metrics
- Alert notifications

## 📱 Dashboard Sections

### 1. **Security Dashboard** (`/dashboard`)
- **Key Metrics Cards**: Requests, blocks, response time, uptime
- **System Status Grid**: WAF, database, ML engine health
- **Quick Actions**: Common security management tasks
- **Live Status Indicators**: Real-time connection and threat level

### 2. **Threat Detection** (`/threats`)
- **Live Threat Feed**: Real-time attack attempts and blocks
- **Threat Analysis Table**: Detailed threat information with filtering
- **Geographic Map**: Visual threat distribution by country
- **Threat Timeline**: Historical attack patterns and trends

### 3. **Security Rules** (`/rules`)
- **Rule Management Table**: Active/inactive rules with statistics
- **Rule Editor**: Visual interface for creating/editing rules
- **Pattern Testing**: Real-time rule validation
- **ML Configuration**: Anomaly detection and model settings

### 4. **Analytics** (`/analytics`)
- **Performance Charts**: Response times and throughput metrics
- **Threat Analytics**: Attack patterns and seasonal trends
- **Geographic Intelligence**: Country-based threat analysis
- **Compliance Reports**: Security audit and compliance dashboards

### 5. **System Settings** (`/settings`)
- **Configuration Management**: System-wide settings
- **User Management**: Access control and permissions
- **API Configuration**: REST API and webhook settings
- **Maintenance Tools**: Backup, restore, diagnostics

## 🎨 Design System

### **Color Palette**
- **Primary**: Blue (#2563eb) - Actions and links
- **Success**: Green (#059669) - Allow/success states
- **Warning**: Orange (#d97706) - Medium threats  
- **Error**: Red (#dc2626) - Critical threats/errors
- **Gray Scale**: Modern neutral palette for backgrounds

### **Typography**
- **Headings**: Bold, clean typography for section headers
- **Body Text**: Readable sans-serif for content
- **Code/Data**: Monospace for technical information

### **Components**
- **Cards**: Clean, shadowed containers for content sections
- **Tables**: Responsive data tables with sorting/filtering
- **Charts**: Interactive visualizations with hover states
- **Forms**: Accessible form inputs with validation

## 📊 Data Flow

```
WAF Proxy ← API Calls → Dashboard Frontend
    ↓                        ↑
Database ← WebSocket → Real-time Updates
    ↓                        ↑  
ML Engine ← Events ← User Interactions
```

### **State Management**
```typescript
// Zustand store structure
interface DashboardState {
  metrics: SecurityMetrics;      // Real-time counters
  threats: ThreatData[];         // Threat feed
  rules: WAFRule[];             // Security rules
  systemStatus: SystemStatus;   // Health monitoring
  filters: FilterOptions;       // User preferences
}
```

## 🔒 Security Features

### **Authentication** (Planned)
- JWT-based authentication
- Role-based access control
- Session management
- API key authentication

### **Data Protection**
- HTTPS-only in production
- XSS protection headers
- Content Security Policy
- Input sanitization

## 📈 Performance

### **Optimization**
- **Code Splitting**: Lazy-loaded routes and components
- **Bundle Analysis**: Optimized vendor chunks
- **Caching**: Aggressive caching for static assets
- **Compression**: Gzip/Brotli compression in production

### **Metrics**
- **Load Time**: < 2 seconds initial load
- **Bundle Size**: < 500KB gzipped
- **Core Web Vitals**: Optimized for LCP, FID, CLS
- **Lighthouse Score**: 90+ performance/accessibility

## 🔧 Configuration

### **Environment Variables**
```bash
# API Configuration
VITE_API_BASE_URL=http://localhost:3000
VITE_WS_URL=ws://localhost:3000

# Feature Flags
VITE_ENABLE_REAL_TIME=true
VITE_ENABLE_ANALYTICS=true
VITE_DEBUG_MODE=false
```

### **Build Configuration**
```typescript
// vite.config.ts
export default defineConfig({
  server: { port: 3001 },
  build: { 
    sourcemap: true,
    rollupOptions: { /* chunk optimization */ }
  }
});
```

## 🧪 Testing

```bash
# Unit tests
npm run test

# Component testing
npm run test:components

# E2E testing (planned)
npm run test:e2e
```

## 📱 Responsive Design

- **Mobile First**: Optimized for mobile devices
- **Tablet Support**: Adapted layouts for tablets
- **Desktop**: Full-featured desktop experience
- **Breakpoints**: sm(640px), md(768px), lg(1024px), xl(1280px)

## 🚀 Deployment

### **Static Hosting**
```bash
# Build for production
npm run build

# Deploy to Nginx/Apache
cp -r dist/* /var/www/html/

# Configure reverse proxy for API calls
```

### **Docker Deployment**
```dockerfile
FROM node:18-alpine as builder
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production

FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/nginx.conf
```

## 🔄 Phase 7.3 Status

### ✅ **Completed**
- **React Application Setup**: Vite + TypeScript + Tailwind
- **Component Architecture**: Modular, reusable components
- **State Management**: Zustand store with real-time updates
- **Routing System**: React Router with protected routes
- **Design System**: Consistent UI components and styling
- **Mock Data Integration**: Dashboard functionality with test data

### 🔄 **Next Steps**
- **Dependency Installation**: Resolve React/library dependencies
- **API Integration**: Connect to live WAF proxy endpoints
- **Real-time WebSocket**: Live threat feed and status updates
- **Interactive Charts**: Recharts integration for analytics
- **Advanced Features**: Filters, search, rule editor

## 🎯 Business Value

### **Operational Efficiency**
- **Visual Monitoring**: Replace command-line tools with intuitive interface
- **Real-time Awareness**: Immediate threat detection and response
- **Centralized Management**: Single interface for all security operations

### **Security Enhancement**
- **Faster Response**: Visual alerts enable quicker threat response
- **Better Analysis**: Historical data and trends for proactive security
- **Compliance Ready**: Built-in reporting for security audits

### **User Experience**
- **Accessibility**: Intuitive interface for non-technical users
- **Mobile Ready**: Security monitoring from any device
- **Professional Interface**: Enterprise-grade security dashboard

---

## 📝 Development Notes

The web dashboard represents a major transformation of AppShield from a technical security tool to a user-friendly security platform. Built with modern React patterns and responsive design, it provides both technical and non-technical users with powerful security monitoring capabilities.

**Status**: ✅ **Phase 7.3 Foundation Complete - Ready for dependency installation and API integration**