import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate, useLocation, useParams } from 'react-router-dom';
import Dashboard from './components/Dashboard';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Login from './components/Login';
import Register from './components/Register';
import Settings from './components/Settings';
import BlockedSites from './components/BlockedSites';
import BlockedAccess from './components/BlockedAccess';

// A wrapper component for authenticated routes
const ProtectedRoute = ({ children }) => {
  const token = localStorage.getItem('token');
  const username = localStorage.getItem('username');
  
  if (!token || !username) {
    return <Navigate to="/login" replace />;
  }
  
  return children;
};

// Layout component that includes the Navbar and Footer
const Layout = ({ children }) => {
  const location = useLocation();
  const isAuthenticated = localStorage.getItem('token') && localStorage.getItem('username');
  const navigate = useNavigate();
  
  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('username');
    navigate('/login');
  };
  
  // Determine current page for the Navbar
  const getCurrentPage = () => {
    const path = location.pathname;
    if (path === '/') return 'dashboard';
    if (path === '/traffic') return 'traffic';
    if (path === '/analytics') return 'analytics';
    if (path === '/bandwidth') return 'bandwidth';
    return path.replace('/', '');
  };
  
  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      <Navbar 
        isAuthenticated={isAuthenticated} 
        onLogout={handleLogout} 
        currentPage={getCurrentPage()}
        navigateTo={(page) => navigate(page === 'dashboard' ? '/' : `/${page}`)}
      />
      <main className="flex-grow">
        {children}
      </main>
      <Footer />
    </div>
  );
};

// Wrapper components with hooks for each route
const DashboardWrapper = ({ defaultTab = 'overview' }) => {
  const navigate = useNavigate();
  const navigateTo = (page) => navigate(page === 'dashboard' ? '/' : `/${page}`);
  return <Dashboard navigateTo={navigateTo} initialTab={defaultTab} />;
};

const SettingsWrapper = () => {
  const navigate = useNavigate();
  const [userData, setUserData] = useState(null);
  
  useEffect(() => {
    const username = localStorage.getItem('username');
    if (username) {
      setUserData({ username });
    }
  }, []);
  
  const navigateTo = (page) => {
    navigate(page === 'dashboard' ? '/' : `/${page}`);
  };
  
  return <Settings userData={userData} navigateTo={navigateTo} />;
};

const BlockedSitesWrapper = () => {
  const navigate = useNavigate();
  const navigateTo = (page) => navigate(page === 'dashboard' ? '/' : `/${page}`);
  return <BlockedSites navigateTo={navigateTo} />;
};

const BlockedAccessWrapper = () => {
  const navigate = useNavigate();
  const navigateTo = (page) => navigate(page === 'dashboard' ? '/' : `/${page}`);
  return <BlockedAccess navigateTo={navigateTo} />;
};

const App = () => {
  const [user, setUser] = useState(null);
  
  useEffect(() => {
    const username = localStorage.getItem('username');
    if (username) {
      setUser({ username });
    }
  }, []);
  
  const handleLogin = (userData) => {
    setUser(userData);
  };
  
  return (
    <Router>
      <Routes>
        <Route path="/login" element={
          <Login onLogin={handleLogin} />
        } />
        
        <Route path="/register" element={
          <Register />
        } />
        
        <Route path="/" element={
          <Layout>
            <ProtectedRoute>
              <DashboardWrapper defaultTab="overview" />
            </ProtectedRoute>
          </Layout>
        } />

        <Route path="/traffic" element={
          <Layout>
            <ProtectedRoute>
              <DashboardWrapper defaultTab="traffic" />
            </ProtectedRoute>
          </Layout>
        } />

        <Route path="/analytics" element={
          <Layout>
            <ProtectedRoute>
              <DashboardWrapper defaultTab="analytics" />
            </ProtectedRoute>
          </Layout>
        } />

        <Route path="/bandwidth" element={
          <Layout>
            <ProtectedRoute>
              <DashboardWrapper defaultTab="bandwidth" />
            </ProtectedRoute>
          </Layout>
        } />
        
        <Route path="/settings" element={
          <Layout>
            <ProtectedRoute>
              <SettingsWrapper />
            </ProtectedRoute>
          </Layout>
        } />
        
        <Route path="/blockedSites" element={
          <Layout>
            <ProtectedRoute>
              <BlockedSitesWrapper />
            </ProtectedRoute>
          </Layout>
        } />
        
        <Route path="/blockedAccess" element={
          <Layout>
            <ProtectedRoute>
              <BlockedAccessWrapper />
            </ProtectedRoute>
          </Layout>
        } />
        
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
};

export default App;