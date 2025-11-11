// NOTE: dropdown mounted via portal to avoid stacking-context issues

/*
FIGMA REPLICATION GUIDE - UserMenuDropdown
==========================================

Frame Structure:
├── UserMenuDropdown (Auto Layout, Vertical)
│   ├── AvatarTrigger (40x40px Circle)
│   │   ├── Background: Linear Gradient (315°, #4F46E5 → #7C3AED → #1D4ED8)
│   │   ├── Border: 2px, #6366F1 50% opacity
│   │   ├── Text: "AS" (14px, Font Weight 900, White, Letter Spacing 0.5px)
│   │   └── Shadow: Drop Shadow (0px 8px 32px, #000 25%)
│   │
│   └── DropdownPanel (224px width, Auto height)
│       ├── Background: Linear Gradient (135°, #FFFFFF 90% → #F8FAFC 90%)
│       ├── Backdrop Blur: 24px
│       ├── Border: 1px, #FFFFFF 20% opacity
│       ├── Corner Radius: 12px
│       ├── Shadow: Drop Shadow (0px 16px 64px, #000 15%)
│       │
│       ├── UserInfo Section (Padding: 12px)
│       │   ├── Avatar (32x32px, Same gradient as trigger)
│       │   ├── Name: "Admin User" (14px, Font Weight 500, #1F2937)
│       │   └── Email: "admin@appshield.com" (12px, #6B7280)
│       │
│       ├── Separator (1px, #E5E7EB)
│       │
│       ├── MenuItem - Profile (Padding: 8px 12px)
│       │   ├── Icon: User (16x16px, #6B7280)
│       │   ├── Text: "Profile" (14px, #374151)
│       │   └── Hover: Background (#FFFFFF 20%), Text (#1F2937)
│       │
│       ├── MenuItem - Settings (Same structure as Profile)
│       │   └── Icon: Settings
│       │
│       ├── Separator (if authenticated)
│       │
│       ├── MenuItem - Sign In (if not authenticated)
│       │   ├── Icon: LogIn (16x16px, #059669)
│       │   └── Text Color: #059669
│       │
│       ├── MenuItem - Create Account (if not authenticated)
│       │   ├── Icon: UserPlus (16x16px, #7C3AED)
│       │   └── Text Color: #7C3AED
│       │
│       └── MenuItem - Log Out (if authenticated)
│           ├── Icon: LogOut (16x16px, #DC2626)
│           └── Text Color: #DC2626

Interactions:
- Hover States: 200ms ease-in-out transition
- Click States: 100ms ease-in-out scale(0.98)
- Focus States: 2px outline, #6366F1 50% opacity
*/

import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Settings, LogIn, LogOut, UserPlus } from 'lucide-react';
import { Button } from '../ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '../ui/dropdown-menu';
import { Avatar, AvatarFallback } from '../ui/avatar';

interface UserMenuProps {
  className?: string;
}

// Function to generate initials from user name
function getUserInitials(name: string): string {
  if (!name) return 'U';
  
  const nameParts = name.trim().split(' ');
  if (nameParts.length === 1) {
    return nameParts[0].substring(0, 2).toUpperCase();
  }
  
  // Take first letter of first name and first letter of last name
  const firstInitial = nameParts[0].charAt(0);
  const lastInitial = nameParts[nameParts.length - 1].charAt(0);
  return (firstInitial + lastInitial).toUpperCase();
}

export function UserMenu({ className = '' }: UserMenuProps) {
  const navigate = useNavigate();
  
  // Check for actual user data in localStorage
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentUser, setCurrentUser] = useState<{
    name: string;
    email: string;
    avatar?: string | null;
  } | null>(null);

  // Check authentication status on component mount
  useEffect(() => {
    const checkAuthStatus = () => {
      // Check for auth token (set by auth service)
      const authToken = localStorage.getItem('appshield_auth_token');
      const sessionState = localStorage.getItem('appshield_session');
      
      // Get user data from the new storage location
      const storedUserData = localStorage.getItem('appshield_user_data');
      
      if (authToken && storedUserData && sessionState !== 'false') {
        try {
          const userData = JSON.parse(storedUserData);
          
          // Build full name from firstName and lastName
          const fullName = userData.firstName && userData.lastName 
            ? `${userData.firstName} ${userData.lastName}`
            : userData.email.split('@')[0]; // Fallback to email username
          
          setCurrentUser({
            name: fullName,
            email: userData.email,
            avatar: null
          });
          setIsAuthenticated(true);
          
          console.log('✅ User authenticated:', fullName);
        } catch (error) {
          console.error('❌ Failed to parse user data:', error);
          setIsAuthenticated(false);
          setCurrentUser(null);
        }
      } else {
        setIsAuthenticated(false);
        setCurrentUser(null);
      }
    };

    checkAuthStatus();
    
    // Listen for storage changes (e.g., when user signs up in another tab)
    window.addEventListener('storage', checkAuthStatus);
    
    // Listen for auth events
    window.addEventListener('auth:login', checkAuthStatus);
    window.addEventListener('auth:logout', checkAuthStatus);
    
    return () => {
      window.removeEventListener('storage', checkAuthStatus);
      window.removeEventListener('auth:login', checkAuthStatus);
      window.removeEventListener('auth:logout', checkAuthStatus);
    };
  }, []);

  const userInitials = currentUser ? getUserInitials(currentUser.name) : 'U';

  // TODO: Wire these functions to actual authentication service
  const handleSignIn = () => {
    console.log("Sign In clicked");
    // TODO: Replace with real auth and remove console.log
    navigate('/signin');
  };

  const handleCreateAccount = () => {
    console.log("Create Account clicked");
    // TODO: Replace with real auth and remove console.log
    navigate('/signup');
  };

  const handleLogOut = () => {
    console.log("Log Out clicked");
    // Set logged out state instead of removing account data
    localStorage.setItem('appshield_session', 'false');
    // Update authentication state
    setIsAuthenticated(false);
    setCurrentUser(null);
    // Navigate to signin page
    navigate('/signin');
  };

  const handleProfile = () => {
    console.log("Profile clicked");
    // TODO: Remove console.log when real profile page is ready
    navigate('/profile');
  };

  const handleSettings = () => {
    console.log("Settings clicked");
    // TODO: Remove console.log when settings integration is complete
    navigate('/settings');
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button 
          variant="ghost" 
          className={`relative h-10 w-10 rounded-full hover:bg-white/20 dark:hover:bg-gray-800/50 p-0 transition-all duration-200 hover:scale-105 focus:scale-105 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 ${className}`}
          data-dropdown-trigger="true"
        >
          <Avatar className="h-10 w-10 border-2 border-indigo-400/50 shadow-2xl transition-all duration-300 hover:border-indigo-400/70 hover:shadow-indigo-500/20">
            <AvatarFallback className="bg-gradient-to-br from-indigo-600 via-purple-600 to-blue-700 text-white font-black text-sm tracking-wider shadow-2xl relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-tr from-white/20 to-transparent opacity-30"></div>
              <div className="relative z-10 flex items-center justify-center h-full">
                <span className="drop-shadow-lg">{userInitials}</span>
              </div>
              <div className="absolute -top-1 -right-1 w-3 h-3 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full shadow-lg opacity-90"></div>
            </AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>
      
      <DropdownMenuContent 
        className="w-56 bg-white/90 dark:bg-gray-900/90 backdrop-blur-xl border-white/20 dark:border-gray-800/50 shadow-2xl rounded-xl p-2 mt-2" 
        align="end"
      >
        {/* User Info Section - Only show if authenticated */}
        {isAuthenticated && currentUser && (
          <>
            <div className="flex items-center gap-3 px-3 py-3 rounded-lg bg-gradient-to-r from-indigo-50/50 to-purple-50/50 dark:from-indigo-950/30 dark:to-purple-950/30 mb-2">
              <Avatar className="h-8 w-8 border border-indigo-300/50">
                <AvatarFallback className="bg-gradient-to-br from-indigo-600 via-purple-600 to-blue-700 text-white font-bold text-xs">
                  {userInitials}
                </AvatarFallback>
              </Avatar>
              <div className="flex flex-col space-y-1 leading-none min-w-0 flex-1">
                <p className="font-medium text-gray-900 dark:text-gray-100 text-sm truncate">{currentUser.name}</p>
                <p className="text-xs text-gray-600 dark:text-gray-400 truncate">{currentUser.email}</p>
              </div>
            </div>
            <DropdownMenuSeparator className="my-2 bg-gray-200/60 dark:bg-gray-700/60" />
          </>
        )}

        {/* Authenticated Menu Items */}
        {isAuthenticated ? (
          <>
            <DropdownMenuItem 
              onClick={handleProfile}
              className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-white/60 dark:hover:bg-gray-800/60 transition-all duration-200 cursor-pointer group"
            >
              <User className="h-4 w-4 text-gray-600 dark:text-gray-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors duration-200" />
              <span className="font-medium text-gray-700 dark:text-gray-300 group-hover:text-gray-900 dark:group-hover:text-gray-100">Profile</span>
            </DropdownMenuItem>
            
            <DropdownMenuItem 
              onClick={handleSettings}
              className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-white/60 dark:hover:bg-gray-800/60 transition-all duration-200 cursor-pointer group"
            >
              <Settings className="h-4 w-4 text-gray-600 dark:text-gray-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors duration-200" />
              <span className="font-medium text-gray-700 dark:text-gray-300 group-hover:text-gray-900 dark:group-hover:text-gray-100">Settings</span>
            </DropdownMenuItem>
            
            <DropdownMenuSeparator className="my-2 bg-gray-200/60 dark:bg-gray-700/60" />
            
            <DropdownMenuItem 
              onClick={handleLogOut}
              className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-red-50/80 dark:hover:bg-red-950/30 transition-all duration-200 cursor-pointer group"
            >
              <LogOut className="h-4 w-4 text-gray-600 dark:text-gray-400 group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors duration-200" />
              <span className="font-medium text-gray-700 dark:text-gray-300 group-hover:text-red-700 dark:group-hover:text-red-400">Log Out</span>
            </DropdownMenuItem>
          </>
        ) : (
          /* Unauthenticated Menu Items */
          <>
            <DropdownMenuItem 
              onClick={handleSignIn}
              className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-emerald-50/80 dark:hover:bg-emerald-950/30 transition-all duration-200 cursor-pointer group"
            >
              <LogIn className="h-4 w-4 text-gray-600 dark:text-gray-400 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors duration-200" />
              <span className="font-medium text-gray-700 dark:text-gray-300 group-hover:text-emerald-700 dark:group-hover:text-emerald-400">Sign In</span>
            </DropdownMenuItem>
            
            <DropdownMenuItem 
              onClick={handleCreateAccount}
              className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-purple-50/80 dark:hover:bg-purple-950/30 transition-all duration-200 cursor-pointer group"
            >
              <UserPlus className="h-4 w-4 text-gray-600 dark:text-gray-400 group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors duration-200" />
              <span className="font-medium text-gray-700 dark:text-gray-300 group-hover:text-purple-700 dark:group-hover:text-purple-400">Create Account</span>
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}