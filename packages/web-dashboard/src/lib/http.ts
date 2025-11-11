/**
 * HTTP Interceptor with Authorization Header Injection
 * 
 * This solves the missing Authorization header problem by:
 * 1. Automatically reading auth tokens from localStorage
 * 2. Injecting "Authorization: Bearer <token>" into every request
 * 3. Logging requests/responses for debugging
 * 
 * To verify it works:
 * - Open Chrome DevTools → Network tab
 * - Make a request to the API
 * - Click on the request → Headers tab
 * - Look for "Authorization: Bearer ..." in Request Headers
 */

interface FetchWithAuthOptions extends RequestInit {
  skipAuth?: boolean; // Optional flag to skip auth for public endpoints
}

/**
 * Enhanced fetch wrapper that automatically injects Authorization headers
 * @param url - The URL to fetch (relative or absolute)
 * @param options - Standard fetch options (method, body, headers, etc.)
 * @returns Promise<Response> - Standard fetch Response object
 */
export async function fetchWithAuth(
  url: string,
  options: FetchWithAuthOptions = {}
): Promise<Response> {
  // List of possible localStorage keys where token might be stored
  const tokenKeys = ['appshield_session', 'appshield_user', 'accessToken', 'auth_token'];
  let token: string | null = null;

  // Skip token retrieval if explicitly requested (for public endpoints)
  if (!options.skipAuth) {
    // Try to find token in localStorage
    for (const key of tokenKeys) {
      const raw = localStorage.getItem(key);
      if (!raw) continue;

      try {
        // Try parsing as JSON (in case token is in an object)
        const parsed = JSON.parse(raw);
        token = parsed?.token || parsed?.accessToken || parsed?.auth_token;
        
        if (token && token !== 'true' && token !== 'false') {
          console.log(`🔑 Interceptor Active: Token found in "${key}"`);
          console.log(`📝 Token preview: ${token.substring(0, 20)}...`);
          break;
        }
      } catch {
        // If not JSON, use the raw value as token (but validate it's not a boolean string)
        if (raw !== 'true' && raw !== 'false' && raw.length > 10) {
          token = raw;
          console.log(`🔑 Interceptor Active: Token found (raw) in "${key}"`);
          console.log(`📝 Token preview: ${token.substring(0, 20)}...`);
          break;
        }
      }
    }

    // Security warning if no valid token found
    if (!token) {
      console.warn('⚠️ No valid authentication token found in localStorage');
      console.warn('🔒 Expected token in: appshield_session, appshield_user, accessToken, or auth_token');
    }
  }

  // Merge headers: existing headers + Authorization header
  const headers: HeadersInit = {
    'Content-Type': 'application/json', // Default to JSON
    ...(options.headers || {}), // User-provided headers
    ...(token && !options.skipAuth ? { Authorization: `Bearer ${token}` } : {}), // Add auth if token exists
  };

  // Remove skipAuth from options before passing to fetch
  const { skipAuth, ...fetchOptions } = options;

  // Log outgoing request for debugging (enhanced logging)
  console.group(`➡️ HTTP Request: ${fetchOptions.method || 'GET'} ${url}`);
  console.log('🌐 URL:', url);
  console.log('📋 Method:', fetchOptions.method || 'GET');
  console.log('📤 Headers:', headers);
  console.log('📦 Has Body:', !!fetchOptions.body);
  if (fetchOptions.body) {
    try {
      const bodyPreview = typeof fetchOptions.body === 'string' 
        ? fetchOptions.body.substring(0, 200) 
        : JSON.stringify(fetchOptions.body).substring(0, 200);
      console.log('📝 Body Preview:', bodyPreview);
    } catch (e) {
      console.log('📝 Body: [Unable to preview]');
    }
  }
  console.groupEnd();

  // Make the actual fetch call
  const response = await fetch(url, { ...fetchOptions, headers });

  // Log response for debugging (clone to avoid consuming the body)
  response.clone().text().then((bodyText) => {
    const preview = bodyText.length > 200 ? bodyText.slice(0, 200) + '...' : bodyText;
    console.group(`⬅️ HTTP Response: ${response.status} ${response.statusText}`);
    console.log('🌐 URL:', url);
    console.log('📊 Status:', response.status, response.statusText);
    console.log('✅ Success:', response.ok);
    console.log('📥 Body Preview:', preview);
    console.groupEnd();
  }).catch((err) => {
    console.warn('⚠️ Could not read response body:', err);
  });

  // Handle 401 Unauthorized with auto-refresh logic
  if (response.status === 401) {
    console.group('❌ 401 Unauthorized - Authentication Failed');
    console.error('🔒 Token is invalid, expired, or missing');
    console.error('🔄 Possible actions:');
    console.error('   1. User needs to log in again');
    console.error('   2. Token needs to be refreshed');
    console.error('   3. Check if token is being sent correctly');
    console.groupEnd();
    
    // Auto-refresh token attempt (if refresh token exists)
    const refreshToken = getRefreshToken();
    if (refreshToken && !options.skipAuth) {
      console.log('🔄 Attempting automatic token refresh...');
      try {
        const newToken = await refreshAuthToken(refreshToken);
        if (newToken) {
          console.log('✅ Token refreshed successfully, retrying request...');
          // Retry the original request with new token
          return fetchWithAuth(url, options);
        }
      } catch (refreshError) {
        console.error('❌ Token refresh failed:', refreshError);
        // Clear invalid tokens
        clearAuthToken();
        console.log('🗑️ Invalid tokens cleared - redirecting to login...');
        // Trigger logout/redirect (can be customized)
        window.dispatchEvent(new CustomEvent('auth:session-expired'));
      }
    }
  }

  return response;
}

/**
 * Convenience wrapper for GET requests
 */
export async function get(url: string, options: FetchWithAuthOptions = {}): Promise<Response> {
  return fetchWithAuth(url, { ...options, method: 'GET' });
}

/**
 * Convenience wrapper for POST requests
 */
export async function post(
  url: string,
  body?: any,
  options: FetchWithAuthOptions = {}
): Promise<Response> {
  return fetchWithAuth(url, {
    ...options,
    method: 'POST',
    body: body ? JSON.stringify(body) : undefined,
  });
}

/**
 * Convenience wrapper for PUT requests
 */
export async function put(
  url: string,
  body?: any,
  options: FetchWithAuthOptions = {}
): Promise<Response> {
  return fetchWithAuth(url, {
    ...options,
    method: 'PUT',
    body: body ? JSON.stringify(body) : undefined,
  });
}

/**
 * Convenience wrapper for DELETE requests
 */
export async function del(url: string, options: FetchWithAuthOptions = {}): Promise<Response> {
  return fetchWithAuth(url, { ...options, method: 'DELETE' });
}

/**
 * Helper to parse JSON response
 */
export async function parseJSON<T = any>(response: Response): Promise<T> {
  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`HTTP ${response.status}: ${errorText}`);
  }
  return response.json();
}

/**
 * Combined helper: fetch + parse JSON
 */
export async function fetchJSON<T = any>(
  url: string,
  options: FetchWithAuthOptions = {}
): Promise<T> {
  const response = await fetchWithAuth(url, options);
  return parseJSON<T>(response);
}

/**
 * Store authentication token in localStorage (SECURE VERSION)
 * Only stores token and timestamp - NEVER stores passwords
 * @param token - JWT or session token from backend
 * @param key - localStorage key (default: 'appshield_session')
 */
export function setAuthToken(token: string, key: string = 'appshield_session'): void {
  // Security: Validate token format (should be a JWT or long random string)
  if (!token || token.length < 10) {
    console.error('❌ Invalid token format - token too short');
    return;
  }
  
  // Only store token and metadata - NEVER passwords
  const securePayload = {
    token,
    timestamp: Date.now(),
    expiresAt: Date.now() + (24 * 60 * 60 * 1000), // 24 hours default
  };
  
  // Store in the default key (for isAuthenticated checks)
  localStorage.setItem(key, JSON.stringify(securePayload));
  
  // ALSO store in appshield_auth_token for UserMenu compatibility
  localStorage.setItem('appshield_auth_token', token);
  
  console.log(`✅ Auth token stored securely in "${key}" and "appshield_auth_token"`);
  console.log(`🔒 Token expires at: ${new Date(securePayload.expiresAt).toLocaleString()}`);
  
  // Security cleanup: Remove any password fields from localStorage
  cleanupSensitiveData();
}

/**
 * Store refresh token separately (for auto-refresh on 401)
 */
export function setRefreshToken(refreshToken: string): void {
  if (!refreshToken || refreshToken.length < 10) {
    console.error('❌ Invalid refresh token format');
    return;
  }
  localStorage.setItem('appshield_refresh_token', refreshToken);
  console.log('✅ Refresh token stored securely');
}

/**
 * Get refresh token for auto-refresh
 */
export function getRefreshToken(): string | null {
  return localStorage.getItem('appshield_refresh_token');
}

/**
 * Auto-refresh authentication token using refresh token
 */
export async function refreshAuthToken(refreshToken: string): Promise<string | null> {
  try {
    const response = await fetch('http://localhost:8088/api/auth/refresh', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });
    
    if (!response.ok) {
      throw new Error('Token refresh failed');
    }
    
    const data = await response.json();
    if (data.token) {
      setAuthToken(data.token);
      if (data.refreshToken) {
        setRefreshToken(data.refreshToken);
      }
      return data.token;
    }
    return null;
  } catch (error) {
    console.error('❌ Token refresh error:', error);
    return null;
  }
}

/**
 * Remove authentication token from localStorage
 */
export function clearAuthToken(): void {
  const tokenKeys = [
    'appshield_session', 
    'appshield_user', 
    'accessToken', 
    'auth_token',
    'appshield_refresh_token',
    'appshield_auth_token'  // Added for UserMenu compatibility
  ];
  
  tokenKeys.forEach((key) => {
    localStorage.removeItem(key);
    console.log(`🗑️ Removed: ${key}`);
  });
  
  console.log('✅ All auth tokens cleared from localStorage');
}

/**
 * Security: Remove sensitive data (passwords) from localStorage
 * This should run on every page load and after login
 */
export function cleanupSensitiveData(): void {
  const tokenKeys = ['appshield_session', 'appshield_user', 'accessToken', 'auth_token'];
  
  tokenKeys.forEach((key) => {
    const raw = localStorage.getItem(key);
    if (!raw) return;
    
    try {
      const parsed = JSON.parse(raw);
      
      // Remove password field if it exists
      if (parsed.password) {
        console.warn(`⚠️ SECURITY: Password found in localStorage key "${key}" - removing it`);
        delete parsed.password;
        
        // If only token remains, keep it
        if (parsed.token || parsed.accessToken) {
          const cleanedData = {
            token: parsed.token || parsed.accessToken,
            user: parsed.user || parsed.username || parsed.email,
            timestamp: parsed.timestamp || Date.now(),
          };
          localStorage.setItem(key, JSON.stringify(cleanedData));
          console.log(`✅ Cleaned "${key}" - password removed, token preserved`);
        } else {
          // Remove the entire entry if no token
          localStorage.removeItem(key);
          console.log(`🗑️ Removed "${key}" - contained password but no token`);
        }
      }
      
      // Check for other sensitive fields
      const sensitiveFields = ['creditCard', 'ssn', 'pin', 'secret', 'privateKey'];
      sensitiveFields.forEach(field => {
        if (parsed[field]) {
          console.error(`❌ CRITICAL: Sensitive field "${field}" found in localStorage - removing immediately`);
          delete parsed[field];
          localStorage.setItem(key, JSON.stringify(parsed));
        }
      });
      
    } catch (e) {
      // Not JSON, skip
    }
  });
}

/**
 * Check if user is authenticated (has a valid token)
 */
export function isAuthenticated(): boolean {
  // First check the direct token storage (used by UserMenu)
  const directToken = localStorage.getItem('appshield_auth_token');
  if (directToken && directToken.length > 10) {
    return true;
  }
  
  // Then check JSON-format storage keys
  const tokenKeys = ['appshield_session', 'appshield_user', 'accessToken', 'auth_token'];
  for (const key of tokenKeys) {
    const raw = localStorage.getItem(key);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        const token = parsed?.token || parsed?.accessToken;
        
        // Check if token exists and is not expired
        if (token && token !== 'true' && token !== 'false') {
          // Check expiration if available
          if (parsed.expiresAt) {
            const isExpired = Date.now() > parsed.expiresAt;
            if (isExpired) {
              console.warn(`⚠️ Token in "${key}" has expired`);
              localStorage.removeItem(key);
              return false;
            }
          }
          return true;
        }
      } catch {
        // If not JSON, check if raw value is a valid token
        if (raw && raw !== 'true' && raw !== 'false' && raw.length > 10) {
          return true;
        }
      }
    }
  }
  return false;
}

/**
 * Get current user info from localStorage (without sensitive data)
 */
export function getCurrentUser(): { user?: string; token?: string } | null {
  const tokenKeys = ['appshield_session', 'appshield_user', 'accessToken', 'auth_token'];
  for (const key of tokenKeys) {
    const raw = localStorage.getItem(key);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (parsed?.token || parsed?.accessToken) {
          return {
            user: parsed.user || parsed.username || parsed.email,
            token: '***' + (parsed.token || parsed.accessToken).slice(-10), // Only show last 10 chars
          };
        }
      } catch {
        // Not JSON
      }
    }
  }
  return null;
}
