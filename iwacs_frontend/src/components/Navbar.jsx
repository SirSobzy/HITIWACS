import React, { useState, useEffect } from 'react';
import { 
  Shield, Menu, X, User, BarChart2, Clock, Settings, 
  LogOut, AlertTriangle, Bell, ChevronDown, Globe, Activity, TrendingUp, HardDrive
} from 'lucide-react';

import logo from '../assets/logo.png';

const Navbar = ({ isAuthenticated, onLogout, navigateTo, currentPage }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [animateNavbar, setAnimateNavbar] = useState(false);

  const fetchNotifications = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('http://localhost:5000/api/dashboard/blocked', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.status === 'success') {
        const alerts = data.logs.slice(0, 5).map(log => ({
          id: log.id,
          type: 'alert',
          message: `Blocked: ${log.url.split('/')[2] || log.url}`,
          time: new Date(log.timestamp).toLocaleTimeString(),
          fullUrl: log.url
        }));
        setNotifications(alerts);
      }
    } catch (err) {
      console.error("Notification sync failed:", err);
    }
  };

  useEffect(() => {
    setAnimateNavbar(true);
    if (isAuthenticated) {
      fetchNotifications();
      const interval = setInterval(fetchNotifications, 5000);
      return () => clearInterval(interval);
    }
  }, [isAuthenticated]);

  const toggleMobileMenu = () => {
    setMobileMenuOpen(!mobileMenuOpen);
  };

  const toggleDropdown = () => {
    setDropdownOpen(!dropdownOpen);
  };

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: <BarChart2 size={16} className="mr-1" />, target: 'dashboard' },
    { id: 'traffic', label: 'Live Traffic', icon: <Activity size={16} className="mr-1" />, target: 'dashboard' },
    { id: 'blockedAccess', label: 'Access Logs', icon: <Globe size={16} className="mr-1" />, target: 'blockedAccess' },
    { id: 'blockedSites', label: 'Blocked Sites', icon: <AlertTriangle size={16} className="mr-1" />, target: 'blockedSites' },
    { id: 'analytics', label: 'Analytics', icon: <TrendingUp size={16} className="mr-1" />, target: 'dashboard' },
    { id: 'bandwidth', label: 'Bandwidth', icon: <HardDrive size={16} className="mr-1" />, target: 'dashboard' },
    { id: 'settings', label: 'Policy Control', icon: <Settings size={16} className="mr-1" />, target: 'settings' },
  ];

  return (
    <nav className={`bg-black shadow-lg transition-all duration-500 border-b border-gray-800 ${animateNavbar ? 'opacity-100' : 'opacity-0'}`}>
      <div className="max-w-7xl mx-auto px-2 sm:px-4 lg:px-8">
        <div className="relative flex items-center justify-between h-16">
          {/* Logo section */}
          <div className="flex items-center">
            <div className="flex-shrink-0 flex items-center">
              <div className="w-10 h-10 bg-white/5 rounded-lg flex items-center justify-center mr-3 border border-white/10 shadow-inner">
                <img src={logo} alt="IWACS Logo" className="w-7 h-7 object-contain" />
              </div>
              <span 
                className="text-white text-xl font-extrabold cursor-pointer tracking-tight group"
                onClick={() => isAuthenticated && navigateTo('dashboard')}
              >
                IWACS <span className="text-blue-400 font-light hidden sm:inline group-hover:text-white transition-colors">| Secure Network</span>
              </span>
            </div>

            
            {isAuthenticated && (
              <div className="hidden xl:ml-6 xl:flex xl:space-x-1">
                {navItems.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => navigateTo(item.target)}
                    className={`${
                      currentPage === item.id || (item.id === 'dashboard' && currentPage === 'dashboard')
                        ? 'bg-white text-black'
                        : 'text-gray-300 hover:bg-gray-800 hover:text-white'
                    } px-3 py-2 rounded-md text-xs font-medium transition-colors duration-200 flex items-center whitespace-nowrap`}
                  >
                    {item.icon}
                    {item.label}
                  </button>
                ))}
              </div>
            )}
          </div>
          
          {/* Right section */}
          {isAuthenticated ? (
            <div className="flex items-center">
              {/* Notifications dropdown */}
              <div className="relative mr-3">
                <button
                  className="relative p-1 rounded-full text-gray-300 hover:text-white focus:outline-none"
                  onClick={() => {
                    setNotificationsOpen(!notificationsOpen);
                    setDropdownOpen(false);
                  }}
                >
                  <Bell size={20} />
                  {notifications.length > 0 && (
                    <span className="absolute top-0 right-0 -mt-1 -mr-1 px-1.5 py-0.5 text-xs leading-none bg-red-600 text-white rounded-full">
                      {notifications.length}
                    </span>
                  )}
                </button>
                
                {notificationsOpen && (
                  <div className="origin-top-right absolute right-0 mt-2 w-80 rounded-md shadow-lg bg-white ring-1 ring-black ring-opacity-5 focus:outline-none z-50">
                    <div className="py-1">
                      <div className="px-4 py-3 border-b border-gray-200">
                        <h3 className="text-sm font-medium text-gray-700">Policy Alerts</h3>
                      </div>
                      {notifications.length > 0 ? (
                        <div>
                          {notifications.map(notification => (
                            <div key={notification.id} className="px-4 py-3 hover:bg-gray-50 border-b border-gray-100">
                              <div className="flex items-start">
                                <div className={`flex-shrink-0 rounded-full p-1 ${
                                  notification.type === 'alert' ? 'bg-red-100 text-red-600' : 'bg-gray-100 text-black'
                                }`}>
                                  {notification.type === 'alert' ? <AlertTriangle size={16} /> : <Bell size={16} />}
                                </div>
                                <div className="ml-3 w-0 flex-1">
                                  <p className="text-sm font-medium text-gray-900">{notification.message}</p>
                                  <p className="mt-1 text-xs text-gray-500">{notification.time}</p>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="px-4 py-6 text-center">
                          <p className="text-sm text-gray-600">No new alerts</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
              
              {/* User menu */}
              <div className="hidden sm:ml-3 sm:flex sm:items-center">
                <div className="relative">
                  <button
                    onClick={() => {
                      setDropdownOpen(!dropdownOpen);
                      setNotificationsOpen(false);
                    }}
                    className="flex items-center space-x-2 text-gray-300 hover:text-white focus:outline-none"
                  >
                    <div className="h-8 w-8 rounded-full bg-gray-900 flex items-center justify-center border border-gray-700">
                      <User size={16} className="text-white" />
                    </div>
                    <ChevronDown size={16} className={`transition-transform duration-200 ${dropdownOpen ? 'transform rotate-180' : ''}`} />
                  </button>
                  
                  {dropdownOpen && (
                    <div className="origin-top-right absolute right-0 mt-2 w-48 rounded-md shadow-lg bg-white ring-1 ring-black ring-opacity-5 focus:outline-none z-50">
                      <div className="py-1">
                        <button
                          onClick={() => {
                            setDropdownOpen(false);
                            navigateTo('settings');
                          }}
                          className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 w-full text-left"
                        >
                          <Settings size={16} className="mr-2 text-gray-500" />
                          Policy Settings
                        </button>
                        <button
                          onClick={() => {
                            setDropdownOpen(false);
                            onLogout();
                          }}
                          className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 w-full text-left"
                        >
                          <LogOut size={16} className="mr-2 text-gray-500" />
                          Logout
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
              
              {/* Mobile menu button */}
              <div className="flex items-center xl:hidden">
                <button
                  onClick={toggleMobileMenu}
                  className="inline-flex items-center justify-center p-2 rounded-md text-gray-300 hover:text-white hover:bg-gray-800 focus:outline-none"
                >
                  {mobileMenuOpen ? (
                    <X size={24} />
                  ) : (
                    <Menu size={24} />
                  )}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center">
              <button
                onClick={() => navigateTo('login')}
                className="bg-white px-4 py-2 rounded-md text-sm font-medium text-black hover:bg-gray-100 transition-colors duration-200 shadow-sm flex items-center"
              >
                <User size={16} className="mr-1" />
                Admin Login
              </button>
            </div>
          )}
        </div>
      </div>
      
      {/* Mobile menu */}
      {isAuthenticated && mobileMenuOpen && (
        <div className="xl:hidden bg-black border-t border-gray-800">
          <div className="pt-2 pb-3 space-y-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  navigateTo(item.target);
                  setMobileMenuOpen(false);
                }}
                className={`${
                  currentPage === item.id
                    ? 'bg-white text-black'
                    : 'text-gray-300 hover:bg-gray-800 hover:text-white'
                } flex items-center w-full px-3 py-3 text-base font-medium`}
              >
                <div className="mr-3">{item.icon}</div>
                {item.label}
              </button>
            ))}
            
            <button
              onClick={() => {
                onLogout();
                setMobileMenuOpen(false);
              }}
              className="text-gray-300 hover:bg-gray-800 hover:text-white flex items-center w-full px-3 py-3 text-base font-medium"
            >
              <LogOut size={16} className="mr-3" />
              Logout
            </button>
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;