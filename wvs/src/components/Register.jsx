import React, { useState, useEffect } from 'react';
import { Shield, Lock, User, Mail, AlertTriangle, Eye, EyeOff, CheckCircle, ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import loginBg from '../assets/login_bg.png';

const Register = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [formState, setFormState] = useState('idle');
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    document.title = 'Register - HIT Intelligent Web Access Control System';
    setFormState('active');
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    
    // Clear specific error when user types
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const validateForm = () => {
    const newErrors = {};
    
    if (!formData.username.trim()) {
      newErrors.username = 'Username is required';
    } else if (formData.username.length < 4) {
      newErrors.username = 'Username must be at least 4 characters';
    }
    
    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Email is invalid';
    }
    
    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }
    
    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }
    
    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const validationErrors = validateForm();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setFormState('error');
      setTimeout(() => setFormState('active'), 500);
      return;
    }
    
    setIsLoading(true);
    setFormState('submitting');
    
    try {
      const response = await fetch('http://localhost:5000/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: formData.username,
          email: formData.email,
          password: formData.password
        })
      });
      
      const data = await response.json();
      
      if (response.ok) {
        setSuccessMessage('Registration successful! You can now log in.');
        setFormState('success');
        setTimeout(() => navigate('/login'), 2000);
      } else {
        setErrors({ form: data.error || 'Registration failed' });
        setFormState('error');
        setTimeout(() => setFormState('active'), 500);
      }
    } catch (err) {
      setErrors({ form: 'Failed to connect to server' });
      setFormState('error');
      setTimeout(() => setFormState('active'), 500);
    } finally {
      setIsLoading(false);
    }
  };

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  const handleBackToLogin = () => {
    navigate('/login');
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

      {/* Decorative elements */}
      <div className={`absolute inset-0 overflow-hidden z-10 pointer-events-none ${formState === 'active' ? 'opacity-100' : 'opacity-0'} transition-opacity duration-1000`}>
        <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-orange-500/10 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
      </div>

      <div className={`relative z-20 w-full max-w-lg px-6 transform transition-all duration-700 ease-out 
        ${formState === 'idle' ? 'opacity-0 translate-y-12' : 'opacity-100 translate-y-0'} 
        ${formState === 'submitting' ? 'scale-[0.98]' : ''} 
        ${formState === 'success' ? 'scale-105' : ''}`}>
        
        <div className="bg-white/10 backdrop-blur-xl rounded-[2.5rem] shadow-2xl overflow-hidden border border-white/20">
          <div className="relative h-32 bg-white/5 flex items-center justify-center border-b border-white/10">
            <div className="absolute inset-0 overflow-hidden">
              <div className="absolute -top-10 -left-10 w-40 h-40 bg-orange-500/10 rounded-full blur-2xl"></div>
              <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-blue-500/10 rounded-full blur-2xl"></div>
            </div>
            
            <div className="relative flex flex-col items-center">
              <div className="w-16 h-16 bg-white/10 backdrop-blur-md rounded-2xl flex items-center justify-center shadow-lg mb-2 border border-white/20">
                <Shield size={28} className="text-white" />
              </div>
              <h2 className="text-white text-xl font-black uppercase tracking-tighter italic">Institutional Guard</h2>
            </div>
          </div>
          
          <div className="p-8 sm:p-10">
            <div className="flex items-center mb-8">
              <button 
                onClick={handleBackToLogin}
                className="flex items-center text-blue-200/60 hover:text-white transition-colors group"
              >
                <ArrowLeft size={18} className="mr-2 group-hover:-translate-x-1 transition-transform" />
                <span className="text-xs font-black uppercase tracking-widest">Master Auth</span>
              </button>
              <h3 className="text-2xl font-black text-white uppercase tracking-tighter italic flex-1 text-right">Register Agent</h3>
            </div>
            
            {formState === 'success' ? (
              <div className="bg-green-500/20 text-green-200 p-6 rounded-2xl border border-green-500/30 flex items-start animate-in zoom-in-95 duration-500">
                <CheckCircle size={24} className="mr-4 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="font-black uppercase tracking-tight">{successMessage}</p>
                  <p className="text-xs mt-1 opacity-70">Synchronizing credentials with security core...</p>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-4">
                  {/* Username */}
                  <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                      <User size={18} className="text-blue-200 group-focus-within:text-white transition-colors" />
                    </div>
                    <input
                      type="text"
                      name="username"
                      className={`w-full bg-white/5 border ${errors.username ? 'border-red-500/50' : 'border-white/10'} rounded-xl pl-12 pr-4 py-4 text-white placeholder-blue-200/40 focus:outline-none focus:ring-2 focus:ring-orange-500/50 focus:bg-white/10 transition-all`}
                      placeholder="Security Username"
                      value={formData.username}
                      onChange={handleChange}
                    />
                  </div>
                  {errors.username && <p className="text-red-400 text-[10px] font-black uppercase tracking-widest pl-4">{errors.username}</p>}
                  
                  {/* Email */}
                  <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                      <Mail size={18} className="text-blue-200 group-focus-within:text-white transition-colors" />
                    </div>
                    <input
                      type="email"
                      name="email"
                      className={`w-full bg-white/5 border ${errors.email ? 'border-red-500/50' : 'border-white/10'} rounded-xl pl-12 pr-4 py-4 text-white placeholder-blue-200/40 focus:outline-none focus:ring-2 focus:ring-orange-500/50 focus:bg-white/10 transition-all`}
                      placeholder="Access Email"
                      value={formData.email}
                      onChange={handleChange}
                    />
                  </div>
                  {errors.email && <p className="text-red-400 text-[10px] font-black uppercase tracking-widest pl-4">{errors.email}</p>}
                  
                  {/* Password */}
                  <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                      <Lock size={18} className="text-blue-200 group-focus-within:text-white transition-colors" />
                    </div>
                    <input
                      type={showPassword ? "text" : "password"}
                      name="password"
                      className={`w-full bg-white/5 border ${errors.password ? 'border-red-500/50' : 'border-white/10'} rounded-xl pl-12 pr-12 py-4 text-white placeholder-blue-200/40 focus:outline-none focus:ring-2 focus:ring-orange-500/50 focus:bg-white/10 transition-all`}
                      placeholder="Security Password"
                      value={formData.password}
                      onChange={handleChange}
                    />
                    <div className="absolute inset-y-0 right-0 pr-4 flex items-center">
                      <button type="button" onClick={togglePasswordVisibility} className="text-blue-200/60 hover:text-white transition-colors">
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>
                  {errors.password && <p className="text-red-400 text-[10px] font-black uppercase tracking-widest pl-4">{errors.password}</p>}
                  
                  {/* Confirm Password */}
                  <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                      <Lock size={18} className="text-blue-200 group-focus-within:text-white transition-colors" />
                    </div>
                    <input
                      type={showPassword ? "text" : "password"}
                      name="confirmPassword"
                      className={`w-full bg-white/5 border ${errors.confirmPassword ? 'border-red-500/50' : 'border-white/10'} rounded-xl pl-12 pr-12 py-4 text-white placeholder-blue-200/40 focus:outline-none focus:ring-2 focus:ring-orange-500/50 focus:bg-white/10 transition-all`}
                      placeholder="Verify Password"
                      value={formData.confirmPassword}
                      onChange={handleChange}
                    />
                  </div>
                  {errors.confirmPassword && <p className="text-red-400 text-[10px] font-black uppercase tracking-widest pl-4">{errors.confirmPassword}</p>}
                </div>
                
                {errors.form && (
                  <div className="flex items-center text-red-200 text-xs p-4 bg-red-500/20 rounded-xl border border-red-500/30">
                    <AlertTriangle size={18} className="mr-3 flex-shrink-0" />
                    <span>{errors.form}</span>
                  </div>
                )}
                
                <button
                  type="submit"
                  disabled={isLoading}
                  className={`w-full py-4 rounded-xl font-black text-white transition-all duration-300 relative overflow-hidden group
                  ${isLoading 
                    ? 'bg-blue-600/50 cursor-not-allowed' 
                    : 'bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-500 hover:to-blue-600 shadow-[0_0_20px_rgba(37,99,235,0.4)] hover:shadow-[0_0_30px_rgba(37,99,235,0.6)] uppercase tracking-[0.2em] text-xs'}`}
                >
                  <span className={`flex items-center justify-center transition-all ${isLoading ? 'opacity-0' : 'opacity-100'}`}>
                    Initialize Access
                  </span>
                  {isLoading && (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="animate-spin rounded-full h-6 w-6 border-2 border-white/30 border-t-white"></div>
                    </div>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;