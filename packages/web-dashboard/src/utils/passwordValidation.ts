/**
 * Password validation utilities for AppShield signup
 * Implements robust password strength checking with zxcvbn fallback
 */

export interface PasswordStrength {
  score: number; // 0-4 (0=worst, 4=best)
  feedback: string[];
  isValid: boolean;
  entropy?: number;
  crackTime?: string;
}

// Password policy requirements
const PASSWORD_POLICY = {
  minLength: 8,
  requireUppercase: true,
  requireLowercase: true,
  requireNumbers: true,
  requireSpecialChars: true,
  maxLength: 128
};

// Common weak passwords to avoid
const COMMON_WEAK_PASSWORDS = [
  'password', 'password123', '123456789', 'qwerty', 'abc123',
  'password1', 'admin', 'welcome', 'login', 'user', 'test',
  'guest', '12345678', '1234567890', 'qwerty123', 'letmein',
  'welcome123', 'admin123', 'root', 'toor', 'pass'
];

// Character sets for entropy calculation
const CHAR_SETS = {
  lowercase: 'abcdefghijklmnopqrstuvwxyz',
  uppercase: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  numbers: '0123456789',
  special: '!@#$%^&*()_+-=[]{}|;:,.<>?'
};

/**
 * Calculate password entropy
 */
const calculateEntropy = (password: string): number => {
  const charSets = [];
  
  if (/[a-z]/.test(password)) charSets.push(CHAR_SETS.lowercase);
  if (/[A-Z]/.test(password)) charSets.push(CHAR_SETS.uppercase);
  if (/\d/.test(password)) charSets.push(CHAR_SETS.numbers);
  if (/[!@#$%^&*()_+\-=\[\]{}|;:,.<>?]/.test(password)) charSets.push(CHAR_SETS.special);
  
  const charPoolSize = charSets.reduce((acc, set) => acc + set.length, 0);
  const entropy = Math.log2(Math.pow(charPoolSize, password.length));
  
  return entropy;
};

/**
 * Estimate crack time based on entropy
 */
const estimateCrackTime = (entropy: number): string => {
  const secondsPerGuess = 1000; // Assume 1000 guesses per second
  const totalCombinations = Math.pow(2, entropy);
  const averageGuesses = totalCombinations / 2;
  const seconds = averageGuesses / secondsPerGuess;
  
  if (seconds < 60) return 'instant';
  if (seconds < 3600) return `${Math.round(seconds / 60)} minutes`;
  if (seconds < 86400) return `${Math.round(seconds / 3600)} hours`;
  if (seconds < 2592000) return `${Math.round(seconds / 86400)} days`;
  if (seconds < 31536000) return `${Math.round(seconds / 2592000)} months`;
  return `${Math.round(seconds / 31536000)} years`;
};

/**
 * Check if password meets basic policy requirements
 */
const checkPolicyRequirements = (password: string): string[] => {
  const feedback: string[] = [];
  
  if (password.length < PASSWORD_POLICY.minLength) {
    feedback.push(`Use at least ${PASSWORD_POLICY.minLength} characters`);
  }
  
  if (password.length > PASSWORD_POLICY.maxLength) {
    feedback.push(`Use no more than ${PASSWORD_POLICY.maxLength} characters`);
  }
  
  if (PASSWORD_POLICY.requireUppercase && !/[A-Z]/.test(password)) {
    feedback.push('Add uppercase letters');
  }
  
  if (PASSWORD_POLICY.requireLowercase && !/[a-z]/.test(password)) {
    feedback.push('Add lowercase letters');
  }
  
  if (PASSWORD_POLICY.requireNumbers && !/\d/.test(password)) {
    feedback.push('Add numbers');
  }
  
  if (PASSWORD_POLICY.requireSpecialChars && !/[!@#$%^&*()_+\-=\[\]{}|;:,.<>?]/.test(password)) {
    feedback.push('Add special characters (!@#$%^&* etc.)');
  }
  
  return feedback;
};

/**
 * Check for common patterns and weak passwords
 */
const checkCommonPatterns = (password: string): string[] => {
  const feedback: string[] = [];
  const lower = password.toLowerCase();
  
  // Check against common weak passwords
  if (COMMON_WEAK_PASSWORDS.includes(lower)) {
    feedback.push('This is a very common password');
  }
  
  // Check for simple patterns
  if (/^(.)\1+$/.test(password)) {
    feedback.push('Avoid repeated characters');
  }
  
  if (/^(012|123|234|345|456|567|678|789|890|abc|bcd|cde|def|efg|fgh|ghi|hij|ijk|jkl|klm|lmn|mno|nop|opq|pqr|qrs|rst|stu|tuv|uvw|vwx|wxy|xyz)/.test(lower)) {
    feedback.push('Avoid common sequences');
  }
  
  if (/^(qwerty|asdf|zxcv|1234|4321|abcd|dcba)/.test(lower)) {
    feedback.push('Avoid keyboard patterns');
  }
  
  // Check for dates (simple patterns)
  if (/\d{4}|\d{2}\/\d{2}\/\d{4}|\d{2}-\d{2}-\d{4}/.test(password)) {
    feedback.push('Avoid dates in passwords');
  }
  
  // Check if password is just a word with numbers
  if (/^[a-zA-Z]+\d+$/.test(password) && password.length < 12) {
    feedback.push('Avoid simple word + number combinations');
  }
  
  return feedback;
};

/**
 * Fallback password strength calculation (when zxcvbn is not available)
 */
const calculateFallbackStrength = (password: string): PasswordStrength => {
  const entropy = calculateEntropy(password);
  const policyFeedback = checkPolicyRequirements(password);
  const patternFeedback = checkCommonPatterns(password);
  const allFeedback = [...policyFeedback, ...patternFeedback];
  
  // Score based on entropy and requirements
  let score = 0;
  
  if (entropy >= 60 && allFeedback.length === 0) score = 4; // Very strong
  else if (entropy >= 40 && policyFeedback.length === 0) score = 3; // Strong
  else if (entropy >= 25 && password.length >= 8) score = 2; // Medium
  else if (password.length >= 6) score = 1; // Weak
  else score = 0; // Very weak
  
  const isValid = policyFeedback.length === 0 && score >= 3;
  
  // Add encouraging feedback for strong passwords
  if (score >= 3 && allFeedback.length === 0) {
    allFeedback.push('Great! This is a strong password');
  } else if (score === 2) {
    allFeedback.push('Add more complexity for a stronger password');
  }
  
  return {
    score,
    feedback: allFeedback,
    isValid,
    entropy: Math.round(entropy),
    crackTime: estimateCrackTime(entropy)
  };
};

/**
 * Main password validation function
 * Uses zxcvbn if available, falls back to custom implementation
 */
export const validatePassword = (password: string): PasswordStrength => {
  if (!password) {
    return {
      score: 0,
      feedback: ['Enter a password'],
      isValid: false
    };
  }
  
  try {
    // Try to use zxcvbn if available
    // Note: zxcvbn will be dynamically imported if installed
    if (typeof window !== 'undefined' && (window as any).zxcvbn) {
      const zxcvbn = (window as any).zxcvbn;
      const result = zxcvbn(password);
      
      // Convert zxcvbn feedback to our format
      const feedback: string[] = [];
      
      if (result.feedback.warning) {
        feedback.push(result.feedback.warning);
      }
      
      if (result.feedback.suggestions) {
        feedback.push(...result.feedback.suggestions);
      }
      
      // Add policy check feedback
      const policyFeedback = checkPolicyRequirements(password);
      feedback.push(...policyFeedback);
      
      const isValid = policyFeedback.length === 0 && result.score >= 3;
      
      return {
        score: result.score,
        feedback,
        isValid,
        entropy: Math.round(result.guesses_log10 * Math.log10(2)),
        crackTime: result.crack_times_display.offline_slow_hashing_1e4_per_second
      };
    }
  } catch (error) {
    console.warn('zxcvbn not available, using fallback:', error);
  }
  
  // Fallback to custom implementation
  return calculateFallbackStrength(password);
};

/**
 * Load zxcvbn dynamically (optional enhancement)
 */
export const loadZxcvbn = async (): Promise<void> => {
  try {
    if (typeof window !== 'undefined' && !(window as any).zxcvbn) {
      // Dynamic import would go here if zxcvbn is installed
      // const zxcvbn = await import('zxcvbn');
      // (window as any).zxcvbn = zxcvbn.default;
      console.log('zxcvbn would be loaded here if installed');
    }
  } catch (error) {
    console.warn('Failed to load zxcvbn:', error);
  }
};

export { PASSWORD_POLICY, COMMON_WEAK_PASSWORDS };