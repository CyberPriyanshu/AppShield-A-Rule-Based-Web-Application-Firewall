/*
FIGMA REPLICATION GUIDE - SignUpForm & Components
=================================================

Frame: SignUpForm (Auto Layout, Vertical, 400px width)
├── Header Section (Padding: 24px 0)
│   ├── Logo: Shield icon in gradient circle (64x64px)
│   ├── Title: "Join AppShield" (28px, Font Weight 700, Gradient text)
│   └── Subtitle: "Create your account" (16px, #6B7280)
│
├── Form Container (Glassmorphism panel, 32px padding)
│   ├── Name Fields Row (Grid 2 columns, 16px gap)
│   │   ├── First Name Input (Height: 44px, Border radius: 8px)
│   │   └── Last Name Input (Same styling)
│   │
│   ├── Email Field (16px margin top)
│   │   ├── Email Input (Height: 44px, Icon: Mail 16px left)
│   │   └── Provider Badge (Top right: "Verified" green / "Unverified" orange)
│   │
│   ├── Password Field (16px margin top)
│   │   ├── Password Input (Height: 44px, Icon: Lock 16px left, Eye toggle right)
│   │   └── PasswordStrength Component (8px margin top)
│   │
│   └── Confirm Password Field (16px margin top)
│
└── Submit Button (Height: 48px, Full width, Gradient background)

Frame: PasswordStrength (Auto Layout, Vertical)
├── Strength Bar (Height: 12px, Border radius: 6px, 3 segments)
│   ├── Segment 1: Weak (#FF6B6B) / Gray (#E5E7EB)
│   ├── Segment 2: Medium (#FFA94D) / Gray
│   └── Segment 3: Strong (#69DB7C) / Gray
│
├── Strength Label (12px margin top)
│   └── Text: "Weak/Medium/Strong" with matching colors
│
└── Suggestions List (8px margin top)
    └── Bullet points with helpful tips (14px, #6B7280)

Color Tokens:
- Weak: #FF6B6B (Red 400)
- Medium: #FFA94D (Orange 400) 
- Strong: #69DB7C (Green 400)
- Glass Panel: backdrop-blur(8px), rgba(255,255,255,0.04)
- Verified Badge: #10B981 (Emerald 500)
- Unverified Badge: #F59E0B (Amber 500)

Interactions:
- Real-time password strength updates (200ms debounce)
- Email provider detection on blur/change
- Form validation prevents submit until valid
- Smooth transitions (300ms ease-in-out)
*/

import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Mail, Lock, User, Eye, EyeOff, Shield, Building, AlertTriangle, CheckCircle } from 'lucide-react';
import { PasswordStrength } from '@/components/ui/PasswordStrength';
import { validateEmail, EmailValidationResult } from '@/utils/emailValidation';
import { validatePassword, PasswordStrength as PasswordStrengthType } from '@/utils/passwordValidation';
import { authService } from '@/services/auth-service';

export default function SignUp() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    company: '',
    password: '',
    confirmPassword: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [emailValidation, setEmailValidation] = useState<EmailValidationResult | null>(null);
  const [passwordStrength, setPasswordStrength] = useState<PasswordStrengthType>({
    score: 0,
    feedback: [],
    isValid: false
  });

  // Real-time password strength checking
  useEffect(() => {
    if (formData.password) {
      const strength = validatePassword(formData.password);
      setPasswordStrength(strength);
    } else {
      setPasswordStrength({ score: 0, feedback: [], isValid: false });
    }
  }, [formData.password]);

  // Email validation on change
  useEffect(() => {
    if (formData.email && formData.email.includes('@')) {
      const validation = validateEmail(formData.email);
      setEmailValidation(validation);
    } else {
      setEmailValidation(null);
    }
  }, [formData.email]);

  /**
   * Handle sign up with real authentication service
   * Integrates with HTTP interceptor for token management
   */
  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage('');

    // Client-side validation
    if (!passwordStrength.isValid) {
      setErrorMessage('Please ensure your password meets all requirements');
      setIsLoading(false);
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setErrorMessage('Passwords do not match');
      setIsLoading(false);
      return;
    }

    if (!emailValidation?.isValid) {
      setErrorMessage('Please enter a valid email address');
      setIsLoading(false);
      return;
    }

    console.group('📝 SignUp Component: Creating Account');
    console.log('👤 Name:', `${formData.firstName} ${formData.lastName}`);
    console.log('📧 Email:', formData.email);
    console.log('🏢 Company:', formData.company || 'Not provided');
    console.log('🔒 Password Strength:', passwordStrength.score);

    try {
      // Call authentication service
      const result = await authService.signup({
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
        company: formData.company,
        password: formData.password,
      });

      if (result.success) {
        console.log('✅ Account created successfully');
        console.log('👤 User:', result.user?.email);
        console.log('🎫 Token stored by HTTP interceptor');
        console.log('🔄 All API calls will now include Authorization header');
        console.groupEnd();

        // Navigate to dashboard
        setTimeout(() => {
          navigate('/dashboard');
        }, 500);
      } else {
        console.error('❌ Registration failed:', result.message);
        console.groupEnd();
        setErrorMessage(result.message || 'Registration failed');
      }
    } catch (error) {
      console.error('❌ Signup error:', error);
      console.groupEnd();
      setErrorMessage('Network error. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  const isFormValid = () => {
    return (
      formData.firstName.trim() &&
      formData.lastName.trim() &&
      formData.email.trim() &&
      emailValidation?.isValid &&
      passwordStrength.isValid &&
      formData.password === formData.confirmPassword
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 dark:from-gray-900 dark:via-blue-900 dark:to-purple-900 flex items-center justify-center p-4" data-testid="signup-page">
      {/* Glassmorphism Background */}
      <div className="fixed inset-0 bg-white/20 dark:bg-black/20 backdrop-blur-3xl -z-10" />
      
      <div className="w-full max-w-md">
        {/* Logo Section */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-gradient-to-br from-indigo-600 via-purple-600 to-blue-700 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-2xl">
            <Shield className="h-8 w-8 text-white drop-shadow-lg" />
          </div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            Join AppShield
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-2">
            Create your account to get started
          </p>
        </div>

        {/* Sign Up Form */}
        <div className="bg-white/10 dark:bg-black/10 backdrop-blur-xl border border-white/20 dark:border-gray-800/50 rounded-2xl p-8 shadow-2xl">
          <form onSubmit={handleSignUp} className="space-y-4">
            {/* Error Message */}
            {errorMessage && (
              <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3 flex items-start gap-2">
                <svg className="h-5 w-5 text-red-500 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p className="text-sm text-red-600 dark:text-red-400">{errorMessage}</p>
              </div>
            )}

            {/* Name Fields */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="firstName" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  First Name
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <input
                    id="firstName"
                    name="firstName"
                    type="text"
                    value={formData.firstName}
                    onChange={handleInputChange}
                    required
                    aria-label="First name"
                    className="w-full pl-9 pr-3 py-2.5 bg-white/50 dark:bg-gray-800/50 border border-white/30 dark:border-gray-700/50 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-transparent backdrop-blur-sm transition-all duration-200 text-sm"
                    placeholder="John"
                    data-testid="firstname-input"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="lastName" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Last Name
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <input
                    id="lastName"
                    name="lastName"
                    type="text"
                    value={formData.lastName}
                    onChange={handleInputChange}
                    required
                    aria-label="Last name"
                    className="w-full pl-9 pr-3 py-2.5 bg-white/50 dark:bg-gray-800/50 border border-white/30 dark:border-gray-700/50 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-transparent backdrop-blur-sm transition-all duration-200 text-sm"
                    placeholder="Doe"
                    data-testid="lastname-input"
                  />
                </div>
              </div>
            </div>

            {/* Email Field with Provider Validation */}
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  id="email"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  required
                  aria-label="Email address"
                  className={`w-full pl-9 pr-20 py-2.5 bg-white/50 dark:bg-gray-800/50 border ${
                    emailValidation?.hasTypo ? 'border-orange-400' : 'border-white/30 dark:border-gray-700/50'
                  } rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-transparent backdrop-blur-sm transition-all duration-200 text-sm`}
                  placeholder="john@company.com"
                  data-testid="email-input"
                />
                
                {/* Provider Badge */}
                {emailValidation && (
                  <div className="absolute right-2 top-1/2 transform -translate-y-1/2">
                    {emailValidation.isKnownProvider ? (
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400">
                        <CheckCircle className="w-3 h-3 mr-1" />
                        Verified
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400">
                        <AlertTriangle className="w-3 h-3 mr-1" />
                        Unverified
                      </span>
                    )}
                  </div>
                )}
              </div>
              
              {/* Email Validation Messages */}
              {emailValidation?.hasTypo && (
                <p className="mt-1 text-sm text-orange-600 dark:text-orange-400 flex items-center">
                  <AlertTriangle className="w-4 h-4 mr-1" />
                  Did you mean {emailValidation.suggestion}?
                </p>
              )}
              {emailValidation && !emailValidation.isKnownProvider && !emailValidation.hasTypo && (
                <p className="mt-1 text-sm text-amber-600 dark:text-amber-400">
                  Custom domain - verification email will be sent
                </p>
              )}
            </div>

            {/* Company Field */}
            <div>
              <label htmlFor="company" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Company
              </label>
              <div className="relative">
                <Building className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  id="company"
                  name="company"
                  type="text"
                  value={formData.company}
                  onChange={handleInputChange}
                  aria-label="Company name (optional)"
                  className="w-full pl-9 pr-3 py-2.5 bg-white/50 dark:bg-gray-800/50 border border-white/30 dark:border-gray-700/50 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-transparent backdrop-blur-sm transition-all duration-200 text-sm"
                  placeholder="Your Company (Optional)"
                  data-testid="company-input"
                />
              </div>
            </div>

            {/* Password Field with Strength Meter */}
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  value={formData.password}
                  onChange={handleInputChange}
                  required
                  aria-label="Password"
                  className="w-full pl-9 pr-10 py-2.5 bg-white/50 dark:bg-gray-800/50 border border-white/30 dark:border-gray-700/50 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-transparent backdrop-blur-sm transition-all duration-200 text-sm"
                  placeholder="Create a strong password"
                  data-testid="password-input"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              
              {/* Password Strength Component */}
              {formData.password && (
                <div className="mt-2">
                  <PasswordStrength 
                    password={formData.password} 
                    strength={passwordStrength}
                  />
                </div>
              )}
            </div>

            {/* Confirm Password Field */}
            <div>
              <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Confirm Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={formData.confirmPassword}
                  onChange={handleInputChange}
                  required
                  aria-label="Confirm password"
                  className={`w-full pl-9 pr-10 py-2.5 bg-white/50 dark:bg-gray-800/50 border ${
                    formData.confirmPassword && formData.password !== formData.confirmPassword 
                      ? 'border-red-400' : 'border-white/30 dark:border-gray-700/50'
                  } rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-transparent backdrop-blur-sm transition-all duration-200 text-sm`}
                  placeholder="Confirm your password"
                  data-testid="confirm-password-input"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                  aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                >
                  {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {formData.confirmPassword && formData.password !== formData.confirmPassword && (
                <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                  Passwords do not match
                </p>
              )}
            </div>

            {/* Sign Up Button */}
            <button
              type="submit"
              disabled={isLoading || !isFormValid()}
              className="w-full py-3 px-4 bg-gradient-to-r from-blue-500 to-purple-600 text-white font-medium rounded-lg hover:from-blue-600 hover:to-purple-700 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all duration-200 shadow-lg disabled:opacity-50 disabled:cursor-not-allowed mt-6"
              data-testid="signup-submit-button"
              aria-label="Create account"
            >
              {isLoading ? 'Creating Account...' : 'Create Account'}
            </button>
          </form>

          {/* Footer Links */}
          <div className="mt-6 pt-6 border-t border-white/10 dark:border-gray-800/50">
            <div className="text-center">
              <Link 
                to="/signin" 
                className="text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 text-sm font-medium transition-colors duration-200"
                data-testid="signin-link"
              >
                Already have an account? Sign in
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}