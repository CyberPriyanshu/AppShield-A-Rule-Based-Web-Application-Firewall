import { useState, useEffect } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Sidebar } from './components/Layout/Sidebar.tsx';
import { TopNav } from './components/Layout/TopNav.tsx';
import { Dashboard } from './components/Pages/Dashboard.tsx';
import { Logs } from './components/Pages/Logs.tsx';
import { Rules } from './components/Pages/Rules.tsx';
import { Settings } from './components/Pages/Settings.tsx';
import Help from './components/Pages/Help.tsx';
import Status from './components/Pages/Status';
import AlertSystem from './components/Pages/AlertSystem';
import Reports from './components/Pages/Reports';
import Profile from './components/Pages/Profile';
import { Notifications } from './components/Pages/Notifications';
import SignIn from './components/Pages/SignIn';
import SignUp from './components/Pages/SignUp';
import { ErrorBoundary } from './components/ErrorBoundary';
// Security initialization - removes passwords from localStorage
import { initializeSecurity } from './lib/security-init';

export default function App() {
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const location = useLocation();

  // Check if current route is authentication page
  const isAuthPage = ['/signin', '/signup'].includes(location.pathname);

  useEffect(() => {
    // Apply dark mode immediately on mount
    document.documentElement.classList.add('dark');
    
    // Initialize security (cleanup sensitive data from localStorage)
    initializeSecurity();
  }, []);

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  // For auth pages, render without sidebar/topnav
  if (isAuthPage) {
    return (
      <Routes>
        <Route path="/signin" element={<SignIn />} />
        <Route path="/signup" element={<SignUp />} />
      </Routes>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 dark:from-gray-900 dark:via-blue-900 dark:to-purple-900 transition-all duration-700">
      {/* Glassmorphism Background Overlay */}
      <div className="fixed inset-0 bg-white/20 dark:bg-black/20 backdrop-blur-3xl -z-10" />
      
      <div className="flex h-screen">
        {/* Mobile overlay */}
        {!isSidebarCollapsed && (
          <div 
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-30 sm:hidden"
            onClick={() => setIsSidebarCollapsed(true)}
          />
        )}
        
        <Sidebar
          isCollapsed={isSidebarCollapsed}
          setIsCollapsed={setIsSidebarCollapsed}
        />
        
        <div className={`flex-1 flex flex-col transition-all duration-300 ${
          isSidebarCollapsed ? 'ml-0 sm:ml-16' : 'ml-0 sm:ml-64'
        }`}>
          <TopNav 
            isDarkMode={isDarkMode}
            setIsDarkMode={setIsDarkMode}
            toggleSidebar={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
          />
          
          <main className="flex-1 p-6 overflow-auto">
            <div className="transition-all duration-500 ease-out">
              <Routes>
                <Route path="/" element={<Navigate to="/dashboard" replace />} />
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/logs" element={<Logs />} />
                <Route path="/rules" element={<Rules />} />
                <Route path="/status" element={<Status />} />
                <Route path="/alerts" element={<AlertSystem />} />
                <Route path="/reports" element={<Reports />} />
                <Route path="/settings" element={<Settings isDarkMode={isDarkMode} setIsDarkMode={setIsDarkMode} />} />
                <Route path="/help" element={
                  <ErrorBoundary
                    fallback={
                      <div className="flex items-center justify-center min-h-[60vh]">
                        <div className="text-center space-y-4 p-8 bg-red-500/10 border border-red-500/30 rounded-2xl">
                          <div className="text-6xl">⚠️</div>
                          <h2 className="text-2xl font-bold text-white">Help Page Error</h2>
                          <p className="text-gray-400">Something went wrong loading the Help section.</p>
                          <p className="text-sm text-gray-500">Please check the browser console for details.</p>
                        </div>
                      </div>
                    }
                  >
                    <Help />
                  </ErrorBoundary>
                } />
                <Route path="/profile" element={<Profile />} />
                <Route path="/notifications" element={<Notifications />} />
                {/* Fallback route */}
                <Route path="*" element={<Navigate to="/dashboard" replace />} />
              </Routes>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}