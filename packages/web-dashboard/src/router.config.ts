// Router Adapter Configuration
// This file exposes environment configuration for default routing behavior
// Used by dev servers and deployment scripts to ensure consistent navigation

export const DEFAULT_ROUTE = '/dashboard';

export const ROUTE_CONFIG = {
  // Default redirect target when accessing root path
  defaultRoute: DEFAULT_ROUTE,
  
  // Available routes for verification
  requiredRoutes: ['/login', '/register', '/dashboard'],
  
  // Development server preferences
  dev: {
    port: 3001,
    openPath: DEFAULT_ROUTE,
    host: true
  }
} as const;

// Export for use in verification scripts
export default ROUTE_CONFIG;