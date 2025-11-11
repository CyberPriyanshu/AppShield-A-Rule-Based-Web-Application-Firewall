/*
FIGMA REPLICATION GUIDE - PasswordStrength Component
===================================================

Frame: PasswordStrength (Auto Layout, Vertical, Full width)
├── Strength Bar Container (Height: 12px, Border radius: 6px)
│   ├── Background: rgba(229, 231, 235, 0.3) (Gray 200/30%)
│   ├── Segments: 3 equal parts with 2px gaps
│   │   ├── Segment 1: Width 33% | Colors: Weak(#FF6B6B) / Medium(#FF6B6B) / Strong(#FF6B6B)
│   │   ├── Segment 2: Width 33% | Colors: Gray / Medium(#FFA94D) / Strong(#FFA94D)  
│   │   └── Segment 3: Width 33% | Colors: Gray / Gray / Strong(#69DB7C)
│   └── Smooth transitions: 300ms ease-in-out
│
├── Strength Label (12px margin top)
│   ├── Typography: 14px, Font Weight 500
│   ├── Colors: Weak(#DC2626) / Medium(#D97706) / Strong(#059669)
│   └── Text: "Weak" / "Medium" / "Strong"
│
└── Suggestions List (8px margin top)
    ├── Typography: 13px, Color: #6B7280 (Gray 500)
    ├── Line height: 1.4
    └── Bullet points with specific feedback

Interactions:
- Real-time updates with 200ms debounce
- Smooth color transitions
- ARIA live region for screen readers
- Visual feedback with color progression

Color Tokens:
- Weak: #FF6B6B (Red 400) - Bar & Text
- Medium: #FFA94D (Orange 400) - Bar & Text  
- Strong: #69DB7C (Green 400) - Bar & Text
- Gray Inactive: #E5E7EB (Gray 200)
- Text Gray: #6B7280 (Gray 500)

Accessibility:
- aria-live="polite" for strength announcements
- High contrast color ratios
- Keyboard navigation support
- Descriptive aria-labels
*/

import React from 'react';
import { PasswordStrength as PasswordStrengthType } from '@/utils/passwordValidation';

interface PasswordStrengthProps {
  password: string;
  strength: PasswordStrengthType;
}

export const PasswordStrength: React.FC<PasswordStrengthProps> = ({ password, strength }) => {
  const getStrengthColor = (score: number) => {
    if (score <= 1) return '#FF6B6B'; // Weak - Red 400
    if (score <= 3) return '#FFA94D'; // Medium - Orange 400
    return '#69DB7C'; // Strong - Green 400
  };

  const getStrengthLabel = (score: number) => {
    if (score <= 1) return 'Weak';
    if (score <= 3) return 'Medium';
    return 'Strong';
  };

  const getStrengthTextColor = (score: number) => {
    if (score <= 1) return 'text-red-600 dark:text-red-400';
    if (score <= 3) return 'text-orange-600 dark:text-orange-400';
    return 'text-green-600 dark:text-green-400';
  };

  const renderStrengthBar = () => {
    const segments = 3;
    const activeSegments = Math.min(Math.ceil((strength.score / 4) * segments), segments);
    
    return (
      <div className="flex gap-1 h-3 rounded-lg overflow-hidden bg-gray-200/30 dark:bg-gray-700/30">
        {Array.from({ length: segments }).map((_, index) => {
          const isActive = index < activeSegments;
          const segmentColor = isActive ? getStrengthColor(strength.score) : '#E5E7EB';
          
          return (
            <div
              key={index}
              className="flex-1 rounded-sm transition-all duration-300 ease-in-out"
              style={{ 
                backgroundColor: segmentColor,
                opacity: isActive ? 1 : 0.3
              }}
              data-testid={`strength-segment-${index}`}
            />
          );
        })}
      </div>
    );
  };

  if (!password) return null;

  return (
    <div className="space-y-2" data-testid="password-strength-meter">
      {/* Strength Bar */}
      <div aria-label={`Password strength: ${getStrengthLabel(strength.score)}`}>
        {renderStrengthBar()}
      </div>

      {/* Strength Label */}
      <div 
        className={`text-sm font-medium ${getStrengthTextColor(strength.score)} transition-colors duration-300`}
        aria-live="polite"
        aria-atomic="true"
      >
        Password Strength: {getStrengthLabel(strength.score)}
      </div>

      {/* Feedback Suggestions */}
      {strength.feedback && strength.feedback.length > 0 && (
        <div 
          className="text-xs text-gray-600 dark:text-gray-400 space-y-1"
          aria-live="polite"
          aria-label="Password improvement suggestions"
        >
          <div className="font-medium">Suggestions:</div>
          <ul className="list-disc list-inside space-y-0.5 ml-2">
            {strength.feedback.map((suggestion: string, index: number) => (
              <li key={index} className="leading-relaxed">
                {suggestion}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Password Policy Requirements */}
      <div className="text-xs text-gray-500 dark:text-gray-400 mt-2">
        <div className="font-medium mb-1">Requirements:</div>
        <div className="grid grid-cols-2 gap-1 text-xs">
          <div className={`flex items-center ${password.length >= 8 ? 'text-green-600 dark:text-green-400' : 'text-gray-400'}`}>
            <span className="mr-1">{password.length >= 8 ? '✓' : '○'}</span>
            8+ characters
          </div>
          <div className={`flex items-center ${/[A-Z]/.test(password) ? 'text-green-600 dark:text-green-400' : 'text-gray-400'}`}>
            <span className="mr-1">{/[A-Z]/.test(password) ? '✓' : '○'}</span>
            Uppercase letter
          </div>
          <div className={`flex items-center ${/[a-z]/.test(password) ? 'text-green-600 dark:text-green-400' : 'text-gray-400'}`}>
            <span className="mr-1">{/[a-z]/.test(password) ? '✓' : '○'}</span>
            Lowercase letter
          </div>
          <div className={`flex items-center ${/\d/.test(password) ? 'text-green-600 dark:text-green-400' : 'text-gray-400'}`}>
            <span className="mr-1">{/\d/.test(password) ? '✓' : '○'}</span>
            Number
          </div>
          <div className={`flex items-center ${/[!@#$%^&*(),.?":{}|<>]/.test(password) ? 'text-green-600 dark:text-green-400' : 'text-gray-400'}`}>
            <span className="mr-1">{/[!@#$%^&*(),.?":{}|<>]/.test(password) ? '✓' : '○'}</span>
            Special character
          </div>
        </div>
      </div>
    </div>
  );
};