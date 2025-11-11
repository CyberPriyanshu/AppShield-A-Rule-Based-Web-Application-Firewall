/**
 * Email validation utilities for AppShield signup
 * Provides provider detection, typo checking, and domain validation
 */

export interface EmailValidationResult {
  isValid: boolean;
  isKnownProvider: boolean;
  provider?: string;
  hasTypo: boolean;
  suggestion?: string;
  domain: string;
  warnings: string[];
}

// Known email providers that we trust
const KNOWN_PROVIDERS = [
  'gmail.com',
  'googlemail.com',
  'outlook.com',
  'hotmail.com',
  'live.com',
  'yahoo.com',
  'yahoo.co.uk',
  'icloud.com',
  'aol.com',
  'protonmail.com',
  'mail.com'
];

// Common typos for major providers
const TYPO_CORRECTIONS: Record<string, string> = {
  // Gmail variations
  'gmai.com': 'gmail.com',
  'gmial.com': 'gmail.com',
  'gmail.co': 'gmail.com',
  'gmail.con': 'gmail.com',
  'gmaill.com': 'gmail.com',
  'gmai.l.com': 'gmail.com',
  'gmeil.com': 'gmail.com',
  'g-mail.com': 'gmail.com',
  
  // Outlook variations
  'outlok.com': 'outlook.com',
  'outlook.co': 'outlook.com',
  'outlook.con': 'outlook.com',
  'outlooks.com': 'outlook.com',
  'outllok.com': 'outlook.com',
  
  // Hotmail variations
  'hotmai.com': 'hotmail.com',
  'hotmal.com': 'hotmail.com',
  'hotmail.co': 'hotmail.com',
  'hotmail.con': 'hotmail.com',
  'hotmial.com': 'hotmail.com',
  
  // Yahoo variations
  'yahoo.co': 'yahoo.com',
  'yahoo.con': 'yahoo.com',
  'yahooo.com': 'yahoo.com',
  'yahho.com': 'yahoo.com',
  'yaho.com': 'yahoo.com'
};

// Unicode homoglyph detection (basic)
const normalizeHomoglyphs = (domain: string): string => {
  return domain
    // Cyrillic to Latin
    .replace(/а/g, 'a') // Cyrillic 'a'
    .replace(/е/g, 'e') // Cyrillic 'e'
    .replace(/о/g, 'o') // Cyrillic 'o'
    .replace(/р/g, 'p') // Cyrillic 'p'
    .replace(/у/g, 'y') // Cyrillic 'y'
    .replace(/х/g, 'x') // Cyrillic 'x'
    // Greek to Latin
    .replace(/α/g, 'a') // Greek alpha
    .replace(/ο/g, 'o') // Greek omicron
    // Remove suspicious characters
    .replace(/[^\w.-]/g, '');
};

// Damerau-Levenshtein distance (simplified)
const getEditDistance = (a: string, b: string): number => {
  const matrix: number[][] = [];
  
  for (let i = 0; i <= b.length; i++) {
    matrix[i] = [i];
  }
  
  for (let j = 0; j <= a.length; j++) {
    matrix[0][j] = j;
  }
  
  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1, // substitution
          matrix[i][j - 1] + 1,     // insertion
          matrix[i - 1][j] + 1      // deletion
        );
      }
    }
  }
  
  return matrix[b.length][a.length];
};

// Find the closest known provider
const findClosestProvider = (domain: string): string | null => {
  const normalizedDomain = normalizeHomoglyphs(domain.toLowerCase());
  
  // Check exact typo corrections first
  if (TYPO_CORRECTIONS[normalizedDomain]) {
    return TYPO_CORRECTIONS[normalizedDomain];
  }
  
  // Find closest provider by edit distance
  let closestProvider = null;
  let minDistance = Infinity;
  
  for (const provider of KNOWN_PROVIDERS) {
    const distance = getEditDistance(normalizedDomain, provider);
    if (distance <= 2 && distance < minDistance) {
      minDistance = distance;
      closestProvider = provider;
    }
  }
  
  return closestProvider;
};

// Mock server-side email verification
// TODO: Replace with real backend API call
const mockEmailVerification = async (email: string): Promise<boolean> => {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 100));
  
  const domain = email.split('@')[1]?.toLowerCase();
  
  // Mock: Known providers are considered verified
  if (KNOWN_PROVIDERS.includes(domain)) {
    return true;
  }
  
  // Mock: Custom domains have 70% success rate for demo
  return Math.random() > 0.3;
};

// Main email validation function
export const validateEmail = (email: string): EmailValidationResult => {
  const warnings: string[] = [];
  
  // Basic email format validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return {
      isValid: false,
      isKnownProvider: false,
      hasTypo: false,
      domain: '',
      warnings: ['Invalid email format']
    };
  }
  
  const [localPart, domain] = email.toLowerCase().split('@');
  const normalizedDomain = normalizeHomoglyphs(domain);
  
  // Check for Unicode homoglyphs
  if (normalizedDomain !== domain) {
    warnings.push('Suspicious characters detected in domain');
  }
  
  // Check if it's a known provider
  const isKnownProvider = KNOWN_PROVIDERS.includes(normalizedDomain);
  
  // Check for typos
  const suggestion = findClosestProvider(normalizedDomain);
  const hasTypo = !isKnownProvider && suggestion !== null;
  
  // Additional validations
  if (localPart.length > 64) {
    warnings.push('Local part is too long (max 64 characters)');
  }
  
  if (domain.length > 253) {
    warnings.push('Domain is too long (max 253 characters)');
  }
  
  if (localPart.startsWith('.') || localPart.endsWith('.') || localPart.includes('..')) {
    warnings.push('Invalid local part format');
  }
  
  return {
    isValid: emailRegex.test(email) && warnings.length === 0,
    isKnownProvider,
    provider: isKnownProvider ? normalizedDomain : undefined,
    hasTypo,
    suggestion: suggestion || undefined,
    domain: normalizedDomain,
    warnings
  };
};

// Async email verification with backend
export const verifyEmailWithBackend = async (email: string): Promise<{
  isValid: boolean;
  mxExists: boolean;
  isDeliverable: boolean;
}> => {
  try {
    // TODO: Replace with real backend API
    // const response = await fetch(`/api/verify-email?email=${encodeURIComponent(email)}`);
    // const result = await response.json();
    // return result;
    
    // Mock implementation
    const isDeliverable = await mockEmailVerification(email);
    return {
      isValid: validateEmail(email).isValid,
      mxExists: isDeliverable,
      isDeliverable
    };
  } catch (error) {
    console.warn('Email verification failed, using fallback:', error);
    // Fallback to basic validation
    const validation = validateEmail(email);
    return {
      isValid: validation.isValid,
      mxExists: validation.isKnownProvider,
      isDeliverable: validation.isKnownProvider
    };
  }
};

// Export providers list for testing
export { KNOWN_PROVIDERS, TYPO_CORRECTIONS };
