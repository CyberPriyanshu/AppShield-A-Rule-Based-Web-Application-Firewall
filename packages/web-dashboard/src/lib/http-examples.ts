/**
 * Example usage of HTTP Interceptor with Authorization Headers
 * 
 * This demonstrates how to use the new fetchWithAuth functions
 * in your React components or services.
 */

import { 
  fetchWithAuth, 
  get, 
  post, 
  del, 
  fetchJSON,
  setAuthToken,
  clearAuthToken,
  isAuthenticated 
} from '../lib/http';

// ========================================
// EXAMPLE 1: Simple GET Request
// ========================================
export async function fetchDashboardStats() {
  try {
    // Using get() helper - automatically adds Authorization header
    const response = await get('http://localhost:8088/api/stats');
    const data = await response.json();
    console.log('Dashboard stats:', data);
    return data;
  } catch (error) {
    console.error('Failed to fetch stats:', error);
    throw error;
  }
}

// ========================================
// EXAMPLE 2: GET with Query Parameters
// ========================================
export async function fetchRecentAttacks(limit: number = 10) {
  try {
    const response = await get(`http://localhost:8088/api/events?limit=${limit}`);
    const events = await response.json();
    console.log(`Fetched ${events.length} attack events`);
    return events;
  } catch (error) {
    console.error('Failed to fetch events:', error);
    return [];
  }
}

// ========================================
// EXAMPLE 3: POST Request with Body
// ========================================
export async function createSecurityRule(ruleData: {
  description: string;
  pattern: string;
  action: 'block' | 'allow';
  priority: number;
}) {
  try {
    // post() automatically stringifies the body and adds Authorization
    const response = await post('http://localhost:8088/api/rules', ruleData);
    const newRule = await response.json();
    console.log('Rule created:', newRule);
    return newRule;
  } catch (error) {
    console.error('Failed to create rule:', error);
    throw error;
  }
}

// ========================================
// EXAMPLE 4: DELETE Request
// ========================================
export async function deleteSecurityRule(ruleId: string) {
  try {
    const response = await del(`http://localhost:8088/api/rules/${ruleId}`);
    console.log(`Rule ${ruleId} deleted:`, response.ok);
    return response.ok;
  } catch (error) {
    console.error('Failed to delete rule:', error);
    return false;
  }
}

// ========================================
// EXAMPLE 5: Combined Fetch + Parse
// ========================================
export async function fetchAndParseEvents() {
  try {
    // fetchJSON combines fetch + parseJSON in one call
    const events = await fetchJSON<Array<{id: string; timestamp: string}>>
      ('http://localhost:8088/api/events?limit=5');
    console.log('Events:', events);
    return events;
  } catch (error) {
    console.error('Failed to fetch and parse:', error);
    return [];
  }
}

// ========================================
// EXAMPLE 6: Skip Auth for Public Endpoints
// ========================================
export async function fetchPublicStatus() {
  try {
    // Use skipAuth: true for endpoints that don't require authentication
    const response = await fetchWithAuth('http://localhost:8088/health', {
      skipAuth: true  // Won't add Authorization header
    });
    const health = await response.json();
    console.log('Public health status:', health);
    return health;
  } catch (error) {
    console.error('Failed to fetch health:', error);
    return null;
  }
}

// ========================================
// EXAMPLE 7: Token Management (Login)
// ========================================
export async function login(username: string, password: string) {
  try {
    // Login endpoint typically doesn't need auth (skipAuth: true)
    const response = await fetchWithAuth('http://localhost:8088/api/auth/login', {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify({ username, password }),
      headers: {
        'Content-Type': 'application/json'
      }
    });

    const data = await response.json();
    
    if (data.token) {
      // Store the token using the helper
      setAuthToken(data.token, 'appshield_session');
      console.log('✅ Login successful, token stored');
      return { success: true, user: data.user };
    }
    
    return { success: false, error: 'No token received' };
  } catch (error) {
    console.error('Login failed:', error);
    return { success: false, error: String(error) };
  }
}

// ========================================
// EXAMPLE 8: Token Management (Logout)
// ========================================
export function logout() {
  try {
    // Clear all auth tokens from localStorage
    clearAuthToken();
    console.log('✅ Logged out, tokens cleared');
    return true;
  } catch (error) {
    console.error('Logout failed:', error);
    return false;
  }
}

// ========================================
// EXAMPLE 9: Check Authentication Status
// ========================================
export function checkAuth() {
  const authenticated = isAuthenticated();
  console.log('User authenticated:', authenticated);
  return authenticated;
}

// ========================================
// EXAMPLE 10: React Component Usage
// ========================================
// Note: To use React components with JSX, create a .tsx file instead
// This example is commented out to avoid TypeScript errors in .ts files

/*
import { useEffect, useState } from 'react';

export function DashboardComponent() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadStats() {
      try {
        // Check if user is authenticated
        if (!isAuthenticated()) {
          console.warn('User not authenticated');
          return;
        }

        // Fetch stats with automatic Authorization header
        const response = await get('http://localhost:8088/api/stats');
        const data = await response.json();
        setStats(data);
      } catch (error) {
        console.error('Failed to load stats:', error);
      } finally {
        setLoading(false);
      }
    }

    loadStats();
  }, []);

  if (loading) return <div>Loading...</div>;
  if (!stats) return <div>No data</div>;

  return (
    <div>
      <h2>Dashboard Stats</h2>
      <pre>{JSON.stringify(stats, null, 2)}</pre>
    </div>
  );
}
*/

// Example without JSX - Use this pattern in .ts files:
export async function loadDashboardStats() {
  try {
    if (!isAuthenticated()) {
      console.warn('User not authenticated');
      return null;
    }

    const response = await get('http://localhost:8088/api/stats');
    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Failed to load stats:', error);
    return null;
  }
}

// ========================================
// EXAMPLE 11: Error Handling with Retry
// ========================================
export async function fetchWithRetry(url: string, maxRetries: number = 3) {
  let lastError;
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      console.log(`Attempt ${attempt}/${maxRetries} to fetch ${url}`);
      const response = await get(url);
      
      if (response.ok) {
        return await response.json();
      }
      
      // If 401, token might be expired
      if (response.status === 401) {
        console.warn('401 Unauthorized - token expired?');
        // Could trigger token refresh here
      }
      
      lastError = new Error(`HTTP ${response.status}`);
    } catch (error) {
      lastError = error;
      console.error(`Attempt ${attempt} failed:`, error);
      
      // Wait before retrying (exponential backoff)
      if (attempt < maxRetries) {
        await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
      }
    }
  }
  
  throw lastError;
}

// ========================================
// EXAMPLE 12: Manual Token Setting (for testing)
// ========================================
export function setDemoToken() {
  // For testing: set a demo token
  const demoToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.demo_payload.demo_signature';
  setAuthToken(demoToken, 'appshield_session');
  console.log('✅ Demo token set for testing');
  console.log('Run fetchDashboardStats() to see Authorization header in Network tab');
}

// To test in browser console:
// import { setDemoToken } from './examples';
// setDemoToken();
// Then check Network tab → Headers → Authorization header
