import React, { useState, useEffect } from 'react';
import { Shield, Lock, User, AlertTriangle, Eye, EyeOff } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import logo from '../assets/logo.png';
import loginBg from '../assets/login_bg.png';

const Login = ({ onLogin, navigateTo }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [formState, setFormState] = useState('idle');
  const navigate = useNavigate();

  useEffect(() => {
    document.title = 'Login - IWACS | Harare Institute of Technology';
    setFormState('active');
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!username || !password) {
      setError('Please enter both username and password');
      setFormState('error');
      setTimeout(() => setFormState('active'), 500);
      return;
    }
    
    setIsLoading(true);
    setError('');
    setFormState('submitting');
    
    try {
      const response = await fetch('http://localhost:5000/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      
      const data = await response.json();
      
      if (response.ok) {
        localStorage.setItem('token', data.access_token);
        localStorage.setItem('username', data.username);
        setFormState('success');
        
        if (onLogin) {
          onLogin({ username: data.username });
        }
        
        setTimeout(() => {
          navigate('/');
        }, 800);
      } else {
        setError(data.error || 'Failed to login');
        setFormState('error');
        setTimeout(() => setFormState('active'), 500);
      }
    } catch (err) {
      setError('Failed to connect to server');
      setFormState('error');
      setTimeout(() => setFormState('active'), 500);
    } finally {
      setIsLoading(false);
    }
  };

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  const handleRegisterClick = () => {
    navigate('/register');
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden font-sans">
      {/* Background Image with Overlay */}
      <div 
        className="absolute inset-0 z-0"
        style={{
          backgroundImage: `url(${loginBg})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        <div className="absolute inset-0 bg-black/60 backdrop-blur-[2px]"></div>
      </div>

      {/* Neural Pulse Background */}
      <div className="absolute inset-0 z-10 pointer-events-none opacity-20">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(37,99,235,0.1),transparent_50%)] animate-pulse"></div>
        <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-blue-500/50 to-transparent animate-scan"></div>
      </div>

      <div className={`relative z-20 w-full max-w-md px-6 transform transition-all duration-700 ease-out 
        ${formState === 'idle' ? 'opacity-0 translate-y-12' : 'opacity-100 translate-y-0'} 
        ${formState === 'submitting' ? 'scale-[0.98]' : ''} 
        ${formState === 'success' ? 'scale-105 opacity-0' : ''}`}>
        
        <div className="bg-black/40 backdrop-blur-2xl rounded-[3rem] shadow-[0_50px_100px_-20px_rgba(0,0,0,0.5)] overflow-hidden border border-white/10 p-10 sm:p-12">
          <div className="flex flex-col items-center mb-10 text-center">
            <div className="w-24 h-24 mb-8 relative group">
              <div className="absolute inset-0 bg-blue-500/20 rounded-full blur-2xl group-hover:bg-blue-500/40 transition-all duration-500 animate-pulse"></div>
              <img 
                src={logo} 
                alt="IWACS Logo" 
                className="w-full h-full object-contain relative z-10 drop-shadow-[0_0_15px_rgba(255,255,255,0.3)] transition-transform duration-500 group-hover:scale-110"
              />
            </div>
            <h2 className="text-white text-4xl font-black tracking-tighter uppercase italic">IWACS Administrative Portal</h2>
            <div className="flex items-center space-x-2 mt-3">
              <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></div>
              <p className="text-gray-400 text-[10px] font-black uppercase tracking-[0.3em]">Institutional Governance Active</p>
            </div>
          </div>
          
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-4">
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <User size={18} className="text-blue-200 group-focus-within:text-white transition-colors" />
                </div>
                <input
                  type="text"
                  className="w-full bg-white/5 border border-white/10 rounded-xl pl-12 pr-4 py-4 text-white placeholder-blue-200/40 focus:outline-none focus:ring-2 focus:ring-orange-500/50 focus:bg-white/10 transition-all"
                  placeholder="Administrator ID"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
              </div>
              
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <Lock size={18} className="text-blue-200 group-focus-within:text-white transition-colors" />
                </div>
                <input
                  type={showPassword ? "text" : "password"}
                  className="w-full bg-white/5 border border-white/10 rounded-xl pl-12 pr-12 py-4 text-white placeholder-blue-200/40 focus:outline-none focus:ring-2 focus:ring-orange-500/50 focus:bg-white/10 transition-all"
                  placeholder="Security Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <div className="absolute inset-y-0 right-0 pr-4 flex items-center">
                  <button
                    type="button"
                    onClick={togglePasswordVisibility}
                    className="text-blue-200/60 hover:text-white transition-colors focus:outline-none"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>
            </div>
            
            {error && (
              <div className="flex items-center text-red-200 text-sm p-4 bg-red-500/20 rounded-xl border border-red-500/30 animate-shake">
                <AlertTriangle size={18} className="mr-3 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}
            
            <button
              type="submit"
              disabled={isLoading}
              className={`w-full py-4 rounded-xl font-bold text-white transition-all duration-300 relative overflow-hidden group
              ${isLoading 
                ? 'bg-blue-600/50 cursor-not-allowed' 
                : 'bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-500 hover:to-blue-600 shadow-[0_0_20px_rgba(37,99,235,0.4)] hover:shadow-[0_0_30px_rgba(37,99,235,0.6)]'}`}
            >
              <span className={`flex items-center justify-center transition-all ${isLoading ? 'opacity-0' : 'opacity-100'}`}>
                Access Dashboard
              </span>
              {isLoading && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="animate-spin rounded-full h-6 w-6 border-2 border-white/30 border-t-white"></div>
                </div>
              )}
            </button>
            
            <div className="flex items-center justify-center pt-2">
              <span className="text-blue-200/60 text-sm">New personnel?</span>
              <button
                type="button"
                onClick={handleRegisterClick}
                className="ml-2 text-white text-sm font-semibold hover:text-orange-400 transition-colors focus:outline-none"
              >
                Register Credentials
              </button>
            </div>
          </form>
        </div>
        
        {/* Footer */}
        <div className="mt-8 text-center text-blue-200/40 text-xs uppercase tracking-widest space-y-1">
          <p>© 2026 IWACS v1.0.4</p>
          <p>Harare Institute of Technology | Capstone Project</p>
        </div>
      </div>
    </div>
  );
};

export default Login;