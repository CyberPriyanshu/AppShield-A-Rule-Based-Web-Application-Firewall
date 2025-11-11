/**
 * Authentication Service
 * 
 * Integrates with HTTP Interceptor for token-based authentication
 * Handles login, logout, token refresh, and session management
 */

import { setAuthToken, clearAuthToken, isAuthenticated, setRefreshToken } from '../lib/http';

// Types
export interface User {
  id?: string;
  email: string;
  firstName?: string;
  lastName?: string;
  company?: string;
  role?: string;
  createdAt?: string;
}

export interface AuthResponse {
  success: boolean;
  token?: string;
  refreshToken?: string;
  user?: User;
  message?: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface SignupData {
  firstName: string;
  lastName: string;
  email: string;
  company?: string;
  password: string;
}

/**
 * Authentication Service Class
 */
class AuthService {
  private readonly API_BASE_URL = 'http://localhost:8088/api';
  private readonly BACKEND_AUTH_ENABLED = false; // Set to true when backend auth is ready

  /**
   * Sign in user with email and password
   */
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    console.group('🔐 AuthService: Login');
    console.log('Email:', credentials.email);
    console.log('Backend Auth Enabled:', this.BACKEND_AUTH_ENABLED);

    try {
      if (this.BACKEND_AUTH_ENABLED) {
        // Real backend authentication
        console.log('📡 Calling backend API: POST /auth/login');
        const response = await fetch(`${this.API_BASE_URL}/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(credentials),
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({ message: 'Authentication failed' }));
          console.error('❌ Login failed:', errorData);
          console.groupEnd();
          return {
            success: false,
            message: errorData.message || 'Invalid email or password',
          };
        }

        const data: AuthResponse = await response.json();
        
        if (data.token) {
          console.log('✅ Backend authentication successful');
          console.log('🎫 Token received:', data.token.substring(0, 20) + '...');
          
          // Store token using HTTP interceptor
          setAuthToken(data.token);
          
          // Store refresh token if provided
          if (data.refreshToken) {
            console.log('🔄 Refresh token received');
            setRefreshToken(data.refreshToken);
          }
          
          // Store user data (without password)
          if (data.user) {
            this.storeUserData(data.user);
          }
          
          console.log('✅ Login complete - tokens stored');
          console.groupEnd();
          return data;
        }
      } else {
        // Mock authentication (for development)
        console.log('🧪 Using mock authentication (localStorage)');
        
        // Get all stored users
        const storedUsers = localStorage.getItem('appshield_users');
        
        if (!storedUsers) {
          console.error('❌ No users found in localStorage');
          console.groupEnd();
          return {
            success: false,
            message: 'No account found. Please sign up first.',
          };
        }

        let users: any[] = [];
        try {
          users = JSON.parse(storedUsers);
          if (!Array.isArray(users)) {
            users = [];
          }
        } catch (e) {
          console.error('❌ Could not parse user data');
          console.groupEnd();
          return {
            success: false,
            message: 'Data error. Please try signing up again.',
          };
        }

        // Find user by email
        const userData = users.find(u => u.email.toLowerCase() === credentials.email.toLowerCase());
        
        if (!userData) {
          console.error('❌ User not found');
          console.groupEnd();
          return {
            success: false,
            message: 'Account not found. Please sign up first.',
          };
        }
        
        // Check password
        const passwordMatch = userData.password === credentials.password;

        if (passwordMatch) {
          console.log('✅ Mock authentication successful');
          
          // Generate mock JWT token
          const mockToken = this.generateMockJWT(userData);
          console.log('🎫 Mock JWT generated:', mockToken.substring(0, 40) + '...');
          
          // Store token using HTTP interceptor (this triggers the Authorization header)
          setAuthToken(mockToken);
          
          // Generate and store mock refresh token
          const mockRefreshToken = this.generateMockRefreshToken(userData);
          setRefreshToken(mockRefreshToken);
          
          // Clean up stored data (remove password)
          const cleanUser: User = {
            id: userData.id || userData.email,
            email: userData.email,
            firstName: userData.firstName,
            lastName: userData.lastName,
            company: userData.company,
            role: 'admin',
            createdAt: userData.createdAt || new Date().toISOString(),
          };
          
          this.storeUserData(cleanUser);
          
          // Set session as active
          localStorage.setItem('appshield_session', 'true');
          
          console.log('✅ Login complete - mock tokens stored');
          console.groupEnd();
          
          // Dispatch login event to update UI
          window.dispatchEvent(new CustomEvent('auth:login'));
          
          return {
            success: true,
            token: mockToken,
            refreshToken: mockRefreshToken,
            user: cleanUser,
            message: 'Login successful',
          };
        } else {
          console.error('❌ Invalid password');
          console.groupEnd();
          return {
            success: false,
            message: 'Invalid password',
          };
        }
      }

      console.groupEnd();
      return {
        success: false,
        message: 'Authentication failed',
      };
    } catch (error) {
      console.error('❌ Login error:', error);
      console.groupEnd();
      return {
        success: false,
        message: 'Network error. Please try again.',
      };
    }
  }

  /**
   * Sign up new user
   */
  async signup(data: SignupData): Promise<AuthResponse> {
    console.group('📝 AuthService: Signup');
    console.log('Email:', data.email);
    console.log('Backend Auth Enabled:', this.BACKEND_AUTH_ENABLED);

    try {
      if (this.BACKEND_AUTH_ENABLED) {
        // Real backend registration
        console.log('📡 Calling backend API: POST /auth/signup');
        const response = await fetch(`${this.API_BASE_URL}/auth/signup`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({ message: 'Registration failed' }));
          console.error('❌ Signup failed:', errorData);
          console.groupEnd();
          return {
            success: false,
            message: errorData.message || 'Registration failed',
          };
        }

        const responseData: AuthResponse = await response.json();
        
        if (responseData.token) {
          console.log('✅ Backend registration successful');
          setAuthToken(responseData.token);
          
          if (responseData.refreshToken) {
            setRefreshToken(responseData.refreshToken);
          }
          
          if (responseData.user) {
            this.storeUserData(responseData.user);
          }
          
          console.groupEnd();
          return responseData;
        }
      } else {
        // Mock registration (for development)
        console.log('🧪 Using mock registration (localStorage)');
        
        // Get all stored users
        let users: any[] = [];
        const storedUsers = localStorage.getItem('appshield_users');
        if (storedUsers) {
          try {
            users = JSON.parse(storedUsers);
            if (!Array.isArray(users)) {
              users = [];
            }
          } catch (e) {
            console.warn('⚠️ Could not parse existing users, starting fresh');
            users = [];
          }
        }

        // Check if user already exists with the same email
        const existingUser = users.find(u => u.email.toLowerCase() === data.email.toLowerCase());
        if (existingUser) {
          console.error('❌ Email already registered');
          console.groupEnd();
          return {
            success: false,
            message: 'Email already registered. Please sign in.',
          };
        }

        console.log('✅ Creating new user account');
        
        // Create user object
        const newUser: User & { password?: string } = {
          id: `user_${Date.now()}`,
          email: data.email,
          firstName: data.firstName,
          lastName: data.lastName,
          company: data.company,
          role: 'admin',
          createdAt: new Date().toISOString(),
          password: data.password, // Store for mock auth
        };

        // Add user to array and save
        users.push(newUser);
        localStorage.setItem('appshield_users', JSON.stringify(users));
        
        console.log(`📝 User stored (${users.length} total users)`);
        
        // Generate mock JWT token
        const mockToken = this.generateMockJWT(newUser);
        console.log('🎫 Mock JWT generated:', mockToken.substring(0, 40) + '...');
        
        // Store token using HTTP interceptor
        setAuthToken(mockToken);
        
        // Generate and store mock refresh token
        const mockRefreshToken = this.generateMockRefreshToken(newUser);
        setRefreshToken(mockRefreshToken);
        
        // Return clean user data (without password)
        const { password, ...cleanUser } = newUser;
        this.storeUserData(cleanUser);
        
        // Set session as active
        localStorage.setItem('appshield_session', 'true');
        
        console.log('✅ Signup complete - mock tokens stored');
        console.groupEnd();
        
        // Dispatch login event to update UI
        window.dispatchEvent(new CustomEvent('auth:login'));
        
        return {
          success: true,
          token: mockToken,
          refreshToken: mockRefreshToken,
          user: cleanUser,
          message: 'Account created successfully',
        };
      }

      console.groupEnd();
      return {
        success: false,
        message: 'Registration failed',
      };
    } catch (error) {
      console.error('❌ Signup error:', error);
      console.groupEnd();
      return {
        success: false,
        message: 'Network error. Please try again.',
      };
    }
  }

  /**
   * Log out user
   */
  async logout(): Promise<void> {
    console.group('👋 AuthService: Logout');
    
    try {
      if (this.BACKEND_AUTH_ENABLED) {
        // Call backend logout endpoint
        console.log('📡 Calling backend API: POST /auth/logout');
        await fetch(`${this.API_BASE_URL}/auth/logout`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
        }).catch(() => {
          console.warn('⚠️ Backend logout failed, continuing with local cleanup');
        });
      }

      console.log('🗑️ Clearing authentication data');
      
      // Clear all auth data
      clearAuthToken(); // This clears all tokens from localStorage
      
      // Remove user data
      localStorage.removeItem('appshield_user_data');
      
      console.log('✅ Logout complete');
      console.groupEnd();
      
      // Dispatch logout event
      window.dispatchEvent(new CustomEvent('auth:logout'));
    } catch (error) {
      console.error('❌ Logout error:', error);
      console.groupEnd();
    }
  }

  /**
   * Check if user is authenticated
   */
  isAuthenticated(): boolean {
    return isAuthenticated();
  }

  /**
   * Get current user data
   */
  getCurrentUser(): User | null {
    try {
      const userData = localStorage.getItem('appshield_user_data');
      if (userData) {
        return JSON.parse(userData);
      }
      
      // Fallback to old storage location
      const oldUserData = localStorage.getItem('appshield_user');
      if (oldUserData) {
        const parsed = JSON.parse(oldUserData);
        // Remove password if it exists
        const { password, ...cleanUser } = parsed;
        return cleanUser;
      }
      
      return null;
    } catch (error) {
      console.error('Error getting current user:', error);
      return null;
    }
  }

  /**
   * Store user data (without password)
   */
  private storeUserData(user: User): void {
    try {
      // Ensure no password is stored
      const { password, ...cleanUser } = user as any;
      localStorage.setItem('appshield_user_data', JSON.stringify(cleanUser));
      console.log('✅ User data stored:', cleanUser.email);
    } catch (error) {
      console.error('Error storing user data:', error);
    }
  }

  /**
   * Generate mock JWT token (for development)
   */
  private generateMockJWT(user: User): string {
    // Create a realistic-looking JWT token
    const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
    const payload = btoa(JSON.stringify({
      sub: user.id || user.email,
      email: user.email,
      name: `${user.firstName} ${user.lastName}`,
      role: user.role || 'admin',
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + (24 * 60 * 60), // 24 hours
    }));
    const signature = btoa(`mock_signature_${Date.now()}`);
    
    return `${header}.${payload}.${signature}`;
  }

  /**
   * Generate mock refresh token (for development)
   */
  private generateMockRefreshToken(user: User): string {
    return `refresh_${btoa(user.email)}_${Date.now()}`;
  }

  /**
   * Verify token validity (optional - for UI state management)
   */
  async verifyToken(): Promise<boolean> {
    if (!this.isAuthenticated()) {
      return false;
    }

    if (this.BACKEND_AUTH_ENABLED) {
      try {
        // Verify with backend
        const response = await fetch(`${this.API_BASE_URL}/auth/verify`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          },
        });
        
        return response.ok;
      } catch (error) {
        console.error('Token verification failed:', error);
        return false;
      }
    }

    // For mock auth, just check if token exists
    return true;
  }

  /**
   * Enable backend authentication
   * Call this when your backend auth endpoints are ready
   */
  enableBackendAuth(): void {
    (this as any).BACKEND_AUTH_ENABLED = true;
    console.log('✅ Backend authentication enabled');
  }
}

// Export singleton instance
export const authService = new AuthService();

// Export for use in components
export default authService;
