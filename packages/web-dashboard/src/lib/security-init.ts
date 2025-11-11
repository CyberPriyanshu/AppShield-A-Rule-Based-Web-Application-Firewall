/**
 * Security Initialization Module
 * 
 * Purpose: Automatically clean up sensitive data from localStorage on app load
 * This ensures passwords and other sensitive data are never stored persistently
 * 
 * Usage: Import this file in App.tsx or main.tsx to run on startup
 */

import { cleanupSensitiveData, isAuthenticated, getCurrentUser } from './http';

/**
 * Migrate old single-user storage to new multi-user format
 */
function migrateUserStorage(): void {
  const oldUserKey = 'appshield_user';
  const newUsersKey = 'appshield_users';
  
  // Check if we need to migrate
  const oldUser = localStorage.getItem(oldUserKey);
  const newUsers = localStorage.getItem(newUsersKey);
  
  if (oldUser && !newUsers) {
    try {
      const userData = JSON.parse(oldUser);
      console.log('🔄 Migrating single user to multi-user storage...');
      
      // Create users array with the old user
      const users = [userData];
      localStorage.setItem(newUsersKey, JSON.stringify(users));
      
      // Remove old storage
      localStorage.removeItem(oldUserKey);
      
      console.log('✅ Migration complete - user data preserved');
    } catch (e) {
      console.warn('⚠️ Could not migrate old user data:', e);
      // Don't fail the app, just remove the corrupted data
      localStorage.removeItem(oldUserKey);
    }
  }
}

/**
 * Initialize security checks and cleanup on app load
 */
export function initializeSecurity(): void {
  console.group('🔒 Security Initialization');
  console.log('🛡️ Running security checks...');
  
  // 0. Migrate old user storage format
  migrateUserStorage();
  
  // 1. Clean up sensitive data (passwords, etc.)
  cleanupSensitiveData();
  
  // 2. Check authentication status
  const isAuth = isAuthenticated();
  console.log(`🔐 Authentication Status: ${isAuth ? '✅ Authenticated' : '❌ Not Authenticated'}`);
  
  // 3. Display current user (without exposing full token)
  if (isAuth) {
    const user = getCurrentUser();
    if (user) {
      console.log(`👤 Current User: ${user.user || 'Unknown'}`);
      console.log(`🎫 Token Preview: ${user.token || 'N/A'}`);
    }
  }
  
  // 4. Set up auth event listeners
  setupAuthEventListeners();
  
  console.log('✅ Security initialization complete');
  console.groupEnd();
}

/**
 * Set up event listeners for authentication events
 */
function setupAuthEventListeners(): void {
  // Listen for session expiration events
  window.addEventListener('auth:session-expired', () => {
    console.error('🚨 Session Expired - Redirecting to login...');
    
    // Clear all tokens
    const { clearAuthToken } = require('./http');
    clearAuthToken();
    
    // Redirect to login page (customize this URL)
    const loginUrl = '/login';
    console.log(`🔄 Redirecting to: ${loginUrl}`);
    
    // Show user-friendly message
    alert('Your session has expired. Please log in again.');
    
    // Redirect after a short delay
    setTimeout(() => {
      window.location.href = loginUrl;
    }, 1000);
  });
  
  // Listen for manual logout events
  window.addEventListener('auth:logout', () => {
    console.log('👋 User logged out');
    const { clearAuthToken } = require('./http');
    clearAuthToken();
  });
  
  console.log('📡 Auth event listeners registered');
}

/**
 * Perform security audit on localStorage
 * Returns list of security issues found
 */
export function performSecurityAudit(): string[] {
  console.group('🔍 Security Audit');
  const issues: string[] = [];
  
  // Check all localStorage keys
  const allKeys = Object.keys(localStorage);
  console.log(`📊 Scanning ${allKeys.length} localStorage keys...`);
  
  allKeys.forEach((key) => {
    const value = localStorage.getItem(key);
    if (!value) return;
    
    try {
      const parsed = JSON.parse(value);
      
      // Check for sensitive fields
      const sensitiveFields = [
        'password', 
        'creditCard', 
        'ssn', 
        'pin', 
        'secret', 
        'privateKey',
        'apiKey',
        'secretKey'
      ];
      
      sensitiveFields.forEach(field => {
        if (parsed[field]) {
          const issue = `❌ SECURITY ISSUE: Sensitive field "${field}" found in localStorage key "${key}"`;
          console.error(issue);
          issues.push(issue);
        }
      });
      
      // Check for plain text passwords in values
      if (typeof parsed === 'string' && parsed.includes('password')) {
        const issue = `⚠️ WARNING: String containing "password" found in "${key}"`;
        console.warn(issue);
        issues.push(issue);
      }
      
    } catch {
      // Not JSON, check raw value
      if (value.toLowerCase().includes('password')) {
        const issue = `⚠️ WARNING: Raw value containing "password" in "${key}"`;
        console.warn(issue);
        issues.push(issue);
      }
    }
  });
  
  if (issues.length === 0) {
    console.log('✅ No security issues found');
  } else {
    console.error(`❌ Found ${issues.length} security issue(s)`);
  }
  
  console.groupEnd();
  return issues;
}

/**
 * Display localStorage contents (safe version - masks sensitive data)
 */
export function displayLocalStorageContents(): void {
  console.group('📦 localStorage Contents (Safe View)');
  
  const allKeys = Object.keys(localStorage);
  
  if (allKeys.length === 0) {
    console.log('Empty - No data stored');
    console.groupEnd();
    return;
  }
  
  allKeys.forEach((key) => {
    const value = localStorage.getItem(key);
    if (!value) return;
    
    try {
      const parsed = JSON.parse(value);
      const safeData = { ...parsed };
      
      // Mask sensitive fields
      if (safeData.token) safeData.token = '***' + safeData.token.slice(-8);
      if (safeData.accessToken) safeData.accessToken = '***' + safeData.accessToken.slice(-8);
      if (safeData.password) safeData.password = '*** MASKED ***';
      if (safeData.refreshToken) safeData.refreshToken = '***' + safeData.refreshToken.slice(-8);
      
      console.log(`🔑 ${key}:`, safeData);
    } catch {
      // Not JSON
      const masked = value.length > 20 ? value.substring(0, 20) + '...' : value;
      console.log(`📝 ${key}: ${masked}`);
    }
  });
  
  console.groupEnd();
}

/**
 * Emergency security cleanup - removes ALL localStorage data
 * Use this in case of security breach or data corruption
 */
export function emergencySecurityCleanup(): void {
  console.group('🚨 Emergency Security Cleanup');
  console.warn('⚠️ Removing ALL localStorage data...');
  
  const keyCount = Object.keys(localStorage).length;
  localStorage.clear();
  
  console.log(`✅ Cleared ${keyCount} localStorage keys`);
  console.log('🔄 Please refresh the page and log in again');
  console.groupEnd();
  
  alert('Security cleanup completed. Please refresh the page and log in again.');
}

// Auto-run security initialization when this module is imported
if (typeof window !== 'undefined') {
  // Run security checks on page load
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeSecurity);
  } else {
    initializeSecurity();
  }
}
