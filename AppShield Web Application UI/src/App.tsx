import { useState, useEffect } from 'react';
import { Sidebar } from './components/Layout/Sidebar';
import { TopNav } from './components/Layout/TopNav';
import { Dashboard } from './components/Pages/Dashboard';
import { Logs } from './components/Pages/Logs';
import { Rules } from './components/Pages/Rules';
import { Settings } from './components/Pages/Settings';
import { Help } from './components/Pages/Help';
import SignIn from './components/Pages/SignIn';
import SignUp from './components/Pages/SignUp';
import Profile from './components/Pages/Profile';
import Notifications from './components/Pages/Notifications';

type Page = 'Dashboard' | 'Logs' | 'Rules' | 'Settings' | 'Help' | 'Profile' | 'Notifications' | 'SignIn' | 'SignUp';

export default function App() {
  const [currentPage, setCurrentPage] = useState<Page>('Dashboard');
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(true); // Set to false to show auth pages

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  // Handle authentication pages
  if (!isAuthenticated) {
    if (currentPage === 'SignUp') {
      return <SignUp />;
    }
    return <SignIn />;
  }

  const renderPage = () => {
    switch (currentPage) {
      case 'Dashboard':
        return <Dashboard />;
      case 'Logs':
        return <Logs />;
      case 'Rules':
        return <Rules />;
      case 'Settings':
        return <Settings isDarkMode={isDarkMode} setIsDarkMode={setIsDarkMode} />;
      case 'Help':
        return <Help />;
      case 'Profile':
        return <Profile />;
      case 'Notifications':
        return <Notifications />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 dark:from-gray-900 dark:via-blue-900 dark:to-purple-900 transition-all duration-700">
      {/* Glassmorphism Background Overlay */}
      <div className="fixed inset-0 bg-white/20 dark:bg-black/20 backdrop-blur-3xl -z-10" />
      
      <div className="flex h-screen">
        <Sidebar
          currentPage={currentPage}
          setCurrentPage={setCurrentPage}
          isCollapsed={isSidebarCollapsed}
          setIsCollapsed={setIsSidebarCollapsed}
        />
        
        <div className={`flex-1 flex flex-col transition-all duration-300 ${
          isSidebarCollapsed ? 'ml-16' : 'ml-64'
        }`}>
          <TopNav 
            isDarkMode={isDarkMode}
            setIsDarkMode={setIsDarkMode}
            toggleSidebar={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
            setCurrentPage={setCurrentPage}
          />
          
          <main className="flex-1 p-6 overflow-auto">
            <div className="transition-all duration-500 ease-out">
              {renderPage()}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}