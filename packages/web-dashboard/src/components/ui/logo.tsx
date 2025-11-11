import { Shield } from 'lucide-react';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  variant?: 'default' | 'avatar' | 'sidebar';
  className?: string;
}

const sizeClasses = {
  sm: 'h-6 w-6',
  md: 'h-8 w-8',
  lg: 'h-10 w-10',
  xl: 'h-12 w-12'
};

const iconSizes = {
  sm: 'h-3 w-3',
  md: 'h-4 w-4',
  lg: 'h-5 w-5',
  xl: 'h-6 w-6'
};

export function Logo({ size = 'md', variant = 'default', className = '' }: LogoProps) {
  const sizeClass = sizeClasses[size];
  const iconSize = iconSizes[size];
  
  if (variant === 'avatar') {
    return (
      <div className={`${sizeClass} rounded-full bg-gradient-to-br from-indigo-600 via-purple-600 to-blue-700 text-white font-black tracking-wider shadow-2xl relative overflow-hidden border-2 border-indigo-400/50 ${className}`}>
        <div className="absolute inset-0 bg-gradient-to-tr from-white/20 to-transparent opacity-30"></div>
        <div className="relative z-10 flex items-center justify-center h-full">
          <Shield className={`${iconSize} drop-shadow-lg`} />
        </div>
        <div className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full shadow-lg opacity-90"></div>
      </div>
    );
  }

  if (variant === 'sidebar') {
    return (
      <div className={`${sizeClass} rounded-lg bg-gradient-to-br from-indigo-600 via-purple-600 to-blue-700 text-white font-black tracking-wider shadow-xl relative overflow-hidden ${className}`}>
        <div className="absolute inset-0 bg-gradient-to-tr from-white/10 to-transparent opacity-40"></div>
        <div className="relative z-10 flex items-center justify-center h-full">
          <Shield className={`${iconSize} drop-shadow-lg`} />
        </div>
        <div className="absolute top-1 right-1 w-1.5 h-1.5 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full shadow-sm opacity-80"></div>
      </div>
    );
  }

  // Default logo variant
  return (
    <div className={`${sizeClass} rounded-xl bg-gradient-to-br from-indigo-600 via-purple-600 to-blue-700 text-white font-black tracking-wider shadow-2xl relative overflow-hidden border border-indigo-400/30 ${className}`}>
      <div className="absolute inset-0 bg-gradient-to-tr from-white/15 to-transparent opacity-50"></div>
      <div className="relative z-10 flex items-center justify-center h-full">
        <Shield className={`${iconSize} drop-shadow-lg`} />
      </div>
      <div className="absolute top-1 right-1 w-2 h-2 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full shadow-lg opacity-90"></div>
    </div>
  );
}