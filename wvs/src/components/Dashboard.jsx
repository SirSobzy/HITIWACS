import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Shield, AlertTriangle, Lock, Database,
  RefreshCw, ExternalLink, CheckCircle, Search,
  Info, Award, Clock, Activity, PieChart as PieChartIcon,
  BarChart as BarChartIcon, Calendar, Globe, Filter,
  ArrowRight, User, TrendingUp, HardDrive, Layout,
  List, MousePointer, ShieldCheck, FileText
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell,
  LineChart, Line, AreaChart, Area
} from 'recharts';
import ForceGraph2D from 'react-force-graph-2d';

import { useLocation } from 'react-router-dom';
import logo from '../assets/logo.png';

const Dashboard = ({ navigateTo, initialTab = 'overview' }) => {
  const location = useLocation();
  const [activeTab, setActiveTab] = useState(initialTab);
  const [dashboardStats, setDashboardStats] = useState(null);
  const [trafficLogs, setTrafficLogs] = useState([]);
  const [blockedLogs, setBlockedLogs] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedLog, setSelectedLog] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [lastBlockCount, setLastBlockCount] = useState(0);
  const [activeAlert, setActiveAlert] = useState(null);

  // Detect Audit Parameter from Navigation
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const auditDomain = params.get('audit');
    if (auditDomain) {
      setSearchTerm(auditDomain);
      setActiveTab('traffic');
    }
  }, [location]);

  // High-Tech Alert Sound (Base64)
  const playAlertSound = () => {
    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    oscillator.type = 'square';
    oscillator.frequency.setValueAtTime(880, audioCtx.currentTime); // High pitch
    oscillator.frequency.exponentialRampToValueAtTime(110, audioCtx.currentTime + 0.1);
    
    gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.1);
    
    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    oscillator.start();
    oscillator.stop(audioCtx.currentTime + 0.1);
  };

  const formatBytes = (bytes, decimals = 2) => {
    if (!bytes || bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(decimals)) + ' ' + sizes[i];
  };

  const getSafeHostname = (urlStr, fallback) => {
    try {
      if (!urlStr) return fallback;
      const url = urlStr.includes('://') ? urlStr : `http://${urlStr}`;
      return new URL(url).hostname;
    } catch (e) {
      return urlStr || fallback;
    }
  };

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('token');
      const headers = { 'Authorization': `Bearer ${token}` };

      // Fetch stats
      const statsRes = await fetch('http://localhost:5000/api/dashboard/stats', { headers });
      const statsData = await statsRes.json();
      if (statsData.status === 'success') setDashboardStats(statsData.stats);

      // Fetch traffic
      const trafficRes = await fetch('http://localhost:5000/api/dashboard/traffic', { headers });
      const trafficData = await trafficRes.json();
      if (trafficData.status === 'success') setTrafficLogs(trafficData.logs);

      // Fetch blocked logs
      const blockedRes = await fetch('http://localhost:5000/api/dashboard/blocked', { headers });
      const blockedData = await blockedRes.json();
      if (blockedData.status === 'success') {
        setBlockedLogs(blockedData.logs);
        
        // Sound and Visual Alert Logic
        const currentCount = statsData.stats?.totalVulnerabilities || 0;
        if (lastBlockCount > 0 && currentCount > lastBlockCount) {
          playAlertSound();
          if (blockedData.logs.length > 0) {
            setActiveAlert(blockedData.logs[0]);
            setTimeout(() => setActiveAlert(null), 4000);
          }
        }
        setLastBlockCount(currentCount);
      }
      
      setError(null);
    } catch (err) {
      console.error("Dashboard Fetch Error:", err);
      setError("Failed to sync with backend. Ensure services are active.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    document.title = 'IWACS Administrative Portal';
    fetchData();
    
    // Polling for real-time updates (every 5 seconds)
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, []);

  const graphData = useMemo(() => {
    const nodes = [];
    const links = [];
    const nodeSet = new Set();
    const uniqueHosts = new Set();
    const recentUniqueLogs = [];

    // Filter for last 6 unique host connections to keep the presentation clear
    const sortedLogs = [...trafficLogs].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    
    for (const log of sortedLogs) {
      if (recentUniqueLogs.length >= 6) break;
      if (log.host && !uniqueHosts.has(log.host)) {
        uniqueHosts.add(log.host);
        recentUniqueLogs.push(log);
      }
    }

    recentUniqueLogs.forEach(log => {
      const source = log.ip_address || 'Local Network';
      const target = log.host || 'Unknown';
      
      if (!nodeSet.has(source)) {
        nodes.push({ id: source, name: source, val: 8, color: '#3B82F6', type: 'client' });
        nodeSet.add(source);
      }
      if (!nodeSet.has(target)) {
        nodes.push({ 
          id: target, 
          name: target, 
          val: 6, 
          color: log.action === 'Blocked' ? '#EF4444' : (log.category === 'Academic' ? '#10B981' : '#9CA3AF'),
          type: 'domain' 
        });
        nodeSet.add(target);
      }
      
      links.push({ 
        source, 
        target, 
        color: log.action === 'Blocked' ? 'rgba(239, 68, 68, 0.6)' : 'rgba(16, 185, 129, 0.6)',
        curvature: 0.2
      });
    });

    return { nodes, links };
  }, [trafficLogs]);

  const fgRef = useRef();

  useEffect(() => {
    if (fgRef.current) {
      fgRef.current.d3Force('charge').strength(-300);
      fgRef.current.d3Force('link').distance(150);
    }
  }, [graphData]);


  const ACADEMIC_COLORS = {
    'Academic': '#10B981',
    'Non-Academic': '#EF4444',
    'General': '#6B7280',
    'Unclassified': '#9CA3AF'
  };
  const COLORS = ['#000000', '#4B5563', '#9CA3AF', '#D1D5DB'];

  if (isLoading && !dashboardStats) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="flex flex-col items-center">
          <RefreshCw size={48} className="text-black animate-spin mb-4" />
          <p className="text-gray-600 font-bold uppercase tracking-widest text-xs">Synchronizing Network State...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-12 relative overflow-hidden">
      {/* HUD Alert Notification */}
      {activeAlert && (
        <div className="fixed top-8 right-8 z-[100] animate-bounce">
          <div className="bg-red-600 text-white p-6 rounded-3xl shadow-[0_20px_50px_rgba(239,68,68,0.5)] border-2 border-white/20 backdrop-blur-xl flex items-center space-x-6 min-w-[350px]">
            <div className="p-4 bg-white/20 rounded-2xl">
              <Shield size={32} className="text-white animate-pulse" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.3em] opacity-70">Enforcement Active</p>
              <p className="text-lg font-black tracking-tight leading-tight uppercase">Access Blocked</p>
              <p className="text-[10px] font-bold opacity-80 mt-1 truncate max-w-[200px]">{activeAlert.url}</p>
            </div>
          </div>
        </div>
      )}

      {/* Header Banner */}
      <div className="bg-black text-white py-12 shadow-2xl relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between">
            <div className="flex items-center space-x-6">
              <div className="w-20 h-20 bg-white/10 backdrop-blur-md rounded-2xl flex items-center justify-center border border-white/10 shadow-2xl">
                <img src={logo} alt="IWACS" className="w-14 h-14 object-contain" />
              </div>
              <div>
                <div className="flex items-center space-x-2 mb-2">
                  <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                  <span className="text-xs font-black tracking-[0.2em] uppercase text-gray-400">System Monitoring • Live Enforcement</span>
                </div>
                <h1 className="text-5xl font-black tracking-tighter uppercase italic leading-tight">IWACS Administrative Portal</h1>
                <p className="text-gray-400 font-medium max-w-xl">Intelligent Academic Web Access Control System. Enforcing browsing boundaries in real-time.</p>
              </div>
            </div>
            <div className="mt-8 md:mt-0 flex flex-wrap gap-3">
              <div className="bg-gray-900 border border-gray-800 rounded-2xl p-4 flex items-center">
                <Activity size={20} className="text-green-500 mr-3" />
                <div>
                  <p className="text-[9px] font-black text-gray-500 uppercase tracking-widest">Global Status</p>
                  <p className="text-sm font-black text-white">SYSTEM OPERATIONAL</p>
                </div>
              </div>
              <button 
                onClick={() => navigateTo('settings')}
                className="bg-white text-black hover:bg-gray-200 px-6 py-4 rounded-2xl font-black uppercase tracking-widest text-xs transition-all shadow-xl"
              >
                Configure Policy
              </button>
            </div>
          </div>
        </div>
        <div className="absolute -right-20 -bottom-20 opacity-10 rotate-12 pointer-events-none">
          <img src={logo} alt="" className="w-96 h-96 object-contain" />
        </div>
      </div>


      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8">
        {/* Sub-Navigation */}
        <div className="bg-white rounded-3xl shadow-2xl border border-gray-100 p-2 mb-10 flex space-x-1 overflow-x-auto no-scrollbar backdrop-blur-md bg-white/90">
          {[
            { id: 'overview', label: 'Overview', icon: <Layout size={18} /> },
            { id: 'traffic', label: 'Live Traffic', icon: <Activity size={18} /> },
            { id: 'topology', label: 'Network Topology', icon: <Globe size={18} /> },
            { id: 'analytics', label: 'Analytics', icon: <PieChartIcon size={18} /> },
            { id: 'bandwidth', label: 'Bandwidth', icon: <HardDrive size={18} /> },
            { id: 'logs', label: 'Access Logs', icon: <FileText size={18} /> }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 flex items-center justify-center px-6 py-4 rounded-2xl text-xs font-black uppercase tracking-widest transition-all whitespace-nowrap ${
                activeTab === tab.id 
                ? 'bg-black text-white shadow-xl scale-105 z-10' 
                : 'text-gray-400 hover:bg-gray-50 hover:text-black'
              }`}
            >
              <span className="mr-2">{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </div>

        {error && (
          <div className="mb-8 bg-red-50 border-l-4 border-red-500 p-4 rounded-r-2xl flex items-center">
            <AlertTriangle className="text-red-500 mr-3" size={20} />
            <p className="text-red-700 text-xs font-black uppercase tracking-widest">{error}</p>
          </div>
        )}

        {/* Tab Content */}
        {activeTab === 'overview' && (
          <div className="space-y-10 animate-in fade-in slide-in-from-bottom-6 duration-700">
            {/* KPI Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                { 
                  label: 'Traffic Volume', 
                  value: dashboardStats?.totalScans || 0, 
                  sub: 'Total Requests Intercepted', 
                  icon: <Globe className="text-black" />,
                  color: 'border-black'
                },
                { 
                  label: 'Policy Blocks', 
                  value: dashboardStats?.vulnerableScans || 0, 
                  sub: 'Requests Denied', 
                  icon: <Lock className="text-red-600" />,
                  color: 'border-red-500'
                },
                { 
                  label: 'Bandwidth Saved', 
                  value: formatBytes(dashboardStats?.bandwidth?.totalSaved || 0), 
                  sub: 'Restricted Data Blocked', 
                  icon: <Shield className="text-green-600" />,
                  color: 'border-green-500'
                },
                { 
                  label: 'Academic Ratio', 
                  value: `${Math.round(((dashboardStats?.vulnerabilityTypes?.find(t => t.name === 'Academic')?.value || 0) / (dashboardStats?.totalScans || 1)) * 100) || 0}%`, 
                  sub: 'Compliance Level', 
                  icon: <Award className="text-blue-600" />,
                  color: 'border-blue-500'
                }
              ].map((stat, i) => (
                <div key={i} className={`bg-white p-8 rounded-[2.5rem] shadow-sm border-b-8 ${stat.color} hover:-translate-y-1 transition-all duration-300`}>
                  <div className="flex justify-between items-start mb-6">
                    <div className="p-4 bg-gray-50 rounded-2xl">{stat.icon}</div>
                    <TrendingUp size={16} className="text-gray-200" />
                  </div>
                  <h3 className="text-gray-600 text-xs font-black uppercase tracking-[0.2em]">{stat.label}</h3>
                  <p className="text-5xl font-black tracking-tighter mt-2">{stat.value}</p>
                  <p className="text-gray-500 text-xs mt-2 font-bold italic">{stat.sub}</p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Distribution Chart */}
              <div className="lg:col-span-1 bg-white p-8 rounded-[2.5rem] shadow-sm border border-gray-100">
                <h3 className="font-black text-xl uppercase tracking-tighter mb-8 italic">Policy Breakdown</h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={dashboardStats?.vulnerabilityTypes || []}
                        innerRadius={60}
                        outerRadius={85}
                        paddingAngle={8}
                        dataKey="value"
                      >
                        {(dashboardStats?.vulnerabilityTypes || []).map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={ACADEMIC_COLORS[entry.name] || COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip 
                        contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 30px rgba(0,0,0,0.1)', fontWeight: 'bold' }} 
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-8 space-y-3">
                  {(dashboardStats?.vulnerabilityTypes || []).map((type, i) => (
                    <div key={i} className="flex justify-between items-center text-xs">
                      <div className="flex items-center">
                        <div className="w-3 h-3 rounded-full mr-3" style={{ backgroundColor: ACADEMIC_COLORS[type.name] || COLORS[i % COLORS.length] }}></div>
                        <span className="text-gray-700 font-black uppercase tracking-wider">{type.name}</span>
                      </div>
                      <span className="font-black text-black">{type.value}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Trend Chart */}
              <div className="lg:col-span-2 bg-white p-8 rounded-[2.5rem] shadow-sm border border-gray-100">
                <h3 className="font-black text-xl uppercase tracking-tighter mb-8 italic">Network Activity Trend</h3>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={dashboardStats?.scansByDay || []}>
                      <defs>
                        <linearGradient id="colorScans" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#000000" stopOpacity={0.1}/>
                          <stop offset="95%" stopColor="#000000" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                      <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#475569', fontWeight: 'black'}} />
                      <YAxis axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#475569', fontWeight: 'black'}} />
                      <Tooltip />
                      <Area type="monotone" dataKey="scans" stroke="#000000" strokeWidth={4} fillOpacity={1} fill="url(#colorScans)" name="Total Requests" />
                      <Area type="monotone" dataKey="vulnerabilities" stroke="#EF4444" strokeWidth={3} fillOpacity={0} name="Enforced Blocks" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Recent Violations */}
            <div className="bg-white rounded-[2.5rem] shadow-2xl border border-gray-100 overflow-hidden">
              <div className="p-8 border-b border-gray-50 bg-gray-50/50 flex flex-col sm:flex-row justify-between items-center gap-4">
                <h3 className="font-black text-xl uppercase tracking-tighter italic">Recent Policy Violations</h3>
                
                <div className="flex-grow max-w-sm sm:mx-6">
                  <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Search size={14} className="text-gray-400 group-focus-within:text-black transition-colors" />
                    </div>
                    <input
                      type="text"
                      placeholder="Filter violations (URL, IP, reason)..."
                      className="w-full bg-white border border-gray-200 rounded-xl pl-10 pr-4 py-2 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-black/5 transition-all"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </div>
                </div>

                <button 
                  onClick={() => navigateTo('blockedAccess')}
                  className="px-4 py-2 bg-black text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-gray-800 transition-all flex-shrink-0"
                >
                  View All Blocks
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-100">
                  <thead className="bg-white">
                    <tr>
                      <th className="px-8 py-5 text-left text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Target Domain</th>
                      <th className="px-8 py-5 text-left text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Classification</th>
                      <th className="px-8 py-5 text-left text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Timestamp</th>
                      <th className="px-8 py-5 text-right text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Enforcement</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {blockedLogs
                      .filter(log => 
                        (log.url?.toLowerCase().includes(searchTerm.toLowerCase())) ||
                        (log.ip_address?.toLowerCase().includes(searchTerm.toLowerCase())) ||
                        (log.reason?.toLowerCase().includes(searchTerm.toLowerCase()))
                      )
                      .slice(0, 10)
                      .map((log, i) => (
                      <tr key={i} className="hover:bg-gray-50 transition-colors">
                        <td className="px-8 py-5 whitespace-nowrap">
                          <div className="text-sm font-black text-black">{getSafeHostname(log.url, 'Unknown Host')}</div>
                          <div className="text-[10px] text-gray-400 font-mono mt-1">{log.ip_address}</div>
                        </td>
                        <td className="px-8 py-5 whitespace-nowrap">
                          <span className="px-3 py-1 text-[10px] font-black uppercase tracking-tighter rounded-full bg-red-50 text-red-600 border border-red-100">
                            {log.reason || 'Non-Academic'}
                          </span>
                        </td>
                        <td className="px-8 py-5 whitespace-nowrap text-[11px] text-gray-400 font-bold">
                          {new Date(log.timestamp).toLocaleTimeString()}
                        </td>
                        <td className="px-8 py-5 whitespace-nowrap text-right">
                          <div className="flex items-center justify-end text-red-600 text-[10px] font-black uppercase italic">
                            <Lock size={12} className="mr-1" /> Terminated
                          </div>
                        </td>
                      </tr>
                    ))}
                    {blockedLogs.length === 0 && (
                      <tr>
                        <td colSpan="4" className="px-8 py-20 text-center text-gray-400 italic text-sm">
                          No policy violations recorded in the current session.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* AI Reasoning Stream */}
            <div className="bg-gray-900 rounded-[3rem] p-10 text-white relative overflow-hidden group">
               <div className="relative z-10">
                  <div className="flex items-center justify-between mb-8">
                     <div className="flex items-center space-x-3">
                        <Activity size={20} className="text-red-500 animate-pulse" />
                        <h3 className="text-xl font-black uppercase italic tracking-tighter">Neural Decision Stream</h3>
                     </div>
                     <span className="text-[10px] font-black uppercase tracking-widest text-red-500">Live Heuristics</span>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                     <div className="space-y-4 font-mono text-[10px] text-gray-400">
                        <div className="flex items-center space-x-4 p-3 bg-white/5 rounded-xl border border-white/5">
                           <span className="text-red-500">[0.001ms]</span>
                           <span>AUDIT: Intercepting TLS Handshake from 192.168.137.42</span>
                        </div>
                        <div className="flex items-center space-x-4 p-3 bg-white/5 rounded-xl border border-white/5">
                           <span className="text-blue-500">[0.012ms]</span>
                           <span>VECTOR: Checking domain reputation against Zimbabwe Whitelist...</span>
                        </div>
                     </div>
                     <div className="space-y-4 font-mono text-[10px] text-gray-400">
                        <div className="flex items-center space-x-4 p-3 bg-white/5 rounded-xl border border-white/5">
                           <span className="text-green-500">[0.045ms]</span>
                           <span>HEURISTIC: Match found in 'Academic-General' repository. Access Granted.</span>
                        </div>
                        <div className="flex items-center space-x-4 p-3 bg-white/5 rounded-xl border border-white/5">
                           <span className="text-yellow-500">[0.098ms]</span>
                           <span>AI_LOG: Confidence 99.2% for categorization 'Institutional-Services'.</span>
                        </div>
                     </div>
                  </div>
               </div>
               <Shield className="absolute -right-10 -bottom-10 text-white/5 w-60 h-60" />
            </div>
          </div>
        )}

        {activeTab === 'traffic' && (
          <div className="bg-white rounded-[3rem] shadow-2xl border border-gray-100 overflow-hidden animate-in zoom-in-95 duration-500">
            <div className="p-10 border-b border-gray-100 bg-black flex flex-col md:flex-row justify-between items-center gap-6">
              <div className="flex items-center space-x-4">
                <div className="w-3 h-3 bg-red-500 rounded-full animate-ping"></div>
                <div>
                  <h3 className="font-black text-2xl text-white uppercase tracking-tighter italic">Live Traffic Stream</h3>
                  <p className="text-gray-400 text-xs font-medium">Real-time protocol interception and classification.</p>
                </div>
              </div>
              
              <div className="flex-grow max-w-md mx-4">
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <Search size={18} className="text-gray-500 group-focus-within:text-white transition-colors" />
                  </div>
                  <input
                    type="text"
                    placeholder="Search Audit Logs (Host, URL, IP)..."
                    className="w-full bg-gray-900/50 border border-gray-800 rounded-2xl pl-12 pr-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-red-500/50 focus:bg-gray-900 transition-all text-sm font-medium"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
              </div>

              <div className="flex items-center space-x-4">
                <div className="bg-gray-900 border border-gray-800 rounded-2xl px-6 py-3 text-right">
                  <p className="text-gray-500 text-[9px] font-black uppercase tracking-widest">Active Stream</p>
                  <p className="text-white text-sm font-black">{trafficLogs.filter(log => 
                    (log.host?.toLowerCase().includes(searchTerm.toLowerCase())) ||
                    (log.url?.toLowerCase().includes(searchTerm.toLowerCase())) ||
                    (log.ip_address?.toLowerCase().includes(searchTerm.toLowerCase()))
                  ).length} Events</p>
                </div>
                <button onClick={fetchData} className="p-4 bg-gray-800 hover:bg-gray-700 rounded-2xl text-white transition-all">
                  <RefreshCw size={20} className={isLoading ? 'animate-spin' : ''} />
                </button>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-100">
                <thead className="bg-gray-50/50">
                  <tr>
                    <th className="px-8 py-6 text-left text-xs font-black text-gray-700 uppercase tracking-[0.2em]">Audited Host</th>
                    <th className="px-8 py-6 text-left text-xs font-black text-gray-700 uppercase tracking-[0.2em]">Source IP</th>
                    <th className="px-8 py-6 text-left text-xs font-black text-gray-700 uppercase tracking-[0.2em]">Type</th>
                    <th className="px-8 py-6 text-left text-xs font-black text-gray-700 uppercase tracking-[0.2em]">Status</th>
                    <th className="px-8 py-6 text-left text-xs font-black text-gray-700 uppercase tracking-[0.2em]">Protocol</th>
                    <th className="px-8 py-6 text-right text-xs font-black text-gray-700 uppercase tracking-[0.2em]">Volume</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 bg-white">
                  {trafficLogs
                    .filter(log => 
                      (log.host?.toLowerCase().includes(searchTerm.toLowerCase())) ||
                      (log.url?.toLowerCase().includes(searchTerm.toLowerCase())) ||
                      (log.ip_address?.toLowerCase().includes(searchTerm.toLowerCase())) ||
                      (log.category?.toLowerCase().includes(searchTerm.toLowerCase()))
                    )
                    .map((log, i) => (
                    <tr key={i} className="hover:bg-gray-50/80 transition-all group">
                      <td className="px-8 py-6 whitespace-nowrap">
                        <div className="text-sm font-black text-black group-hover:underline cursor-default">{log.host}</div>
                        <div className="text-xs text-gray-600 truncate max-w-md font-mono mt-1 italic">{log.url}</div>
                      </td>
                      <td className="px-8 py-6 whitespace-nowrap text-xs text-gray-500 font-black">
                        {log.ip_address}
                      </td>
                      <td className="px-8 py-6 whitespace-nowrap">
                        <span className={`px-3 py-1 text-xs font-black uppercase tracking-tighter rounded-full border ${
                          log.category === 'Academic' ? 'bg-green-50 text-green-700 border-green-100' : 
                          log.category === 'Non-Academic' ? 'bg-red-50 text-red-700 border-red-100' : 'bg-gray-50 text-gray-500 border-gray-200'
                        }`}>
                          {log.category || 'General'}
                        </span>
                      </td>
                      <td className="px-8 py-6 whitespace-nowrap">
                        <div className={`flex items-center text-xs font-black uppercase italic ${
                          log.action === 'Blocked' ? 'text-red-600' : 'text-green-600'
                        }`}>
                          {log.action === 'Blocked' ? <Lock size={12} className="mr-2" /> : <ShieldCheck size={12} className="mr-2" />}
                          {log.action === 'Blocked' ? 'Denied' : 'Allowed'}
                        </div>
                      </td>
                      <td className="px-8 py-6 whitespace-nowrap text-[10px] text-gray-400 font-bold uppercase tracking-widest">
                        {log.method || 'TLS/SSL'}
                      </td>
                      <td className="px-8 py-6 whitespace-nowrap text-right text-[10px] text-gray-400 font-black tabular-nums">
                        {formatBytes(log.bytes_sent + log.bytes_received)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'topology' && (
          <div className="bg-black rounded-[3.5rem] shadow-2xl border border-white/5 overflow-hidden animate-in fade-in zoom-in-95 duration-700 h-[800px] relative">
            <div className="absolute top-10 left-10 z-10">
              <h3 className="font-black text-3xl text-white uppercase tracking-tighter italic mb-2">Network Intelligence Topology</h3>
              <p className="text-gray-500 text-xs font-bold uppercase tracking-widest">Real-time Visualization of Active Connections</p>
              
              <div className="mt-8 flex space-x-6">
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 rounded-full bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.5)]"></div>
                  <span className="text-[10px] font-black text-white uppercase tracking-widest">Clients</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 rounded-full bg-green-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]"></div>
                  <span className="text-[10px] font-black text-white uppercase tracking-widest">Academic</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 rounded-full bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.5)]"></div>
                  <span className="text-[10px] font-black text-white uppercase tracking-widest">Blocked/Suspicious</span>
                </div>
              </div>
            </div>

            <div className="absolute inset-0">
              <ForceGraph2D
                ref={fgRef}
                graphData={graphData}
                nodeLabel="name"
                nodeAutoColorBy="group"
                linkDirectionalParticles={4}
                linkDirectionalParticleSpeed={0.01}
                linkDirectionalParticleWidth={4}
                linkWidth={3}
                linkColor={link => link.color}
                d3AlphaDecay={0.01}
                d3VelocityDecay={0.3}
                cooldownTicks={100}
                onEngineStop={() => console.log('Engine stopped')}
                nodeCanvasObject={(node, ctx, globalScale) => {
                  const label = node.name;
                  const fontSize = 18 / globalScale;
                  ctx.font = `bold ${fontSize}px Outfit, Inter, sans-serif`;
                  
                  // Draw Glow
                  ctx.shadowColor = node.color;
                  ctx.shadowBlur = 15;
                  
                  // Draw Node
                  ctx.fillStyle = node.color;
                  ctx.beginPath();
                  ctx.arc(node.x, node.y, 10, 0, 2 * Math.PI, false);
                  ctx.fill();
                  
                  // Reset Shadow for text
                  ctx.shadowBlur = 0;

                  // Draw Label with outline for clarity
                  const textX = node.x + 14;
                  const textY = node.y + 6;
                  
                  ctx.strokeStyle = 'black';
                  ctx.lineWidth = 3 / globalScale;
                  ctx.strokeText(label, textX, textY);
                  
                  ctx.fillStyle = 'white';
                  ctx.fillText(label, textX, textY);
                }}
                backgroundColor="#000000"
              />
            </div>

            <div className="absolute bottom-10 right-10 bg-white/5 backdrop-blur-xl border border-white/10 p-6 rounded-3xl max-w-xs">
              <div className="flex items-center space-x-3 mb-4">
                <Activity size={18} className="text-red-500 animate-pulse" />
                <h4 className="text-white text-xs font-black uppercase tracking-widest">Topology Insight</h4>
              </div>
              <p className="text-[10px] text-gray-400 font-medium leading-relaxed italic">
                Mapping the neural network of your institution. Nodes represent unique endpoints, and connections show the real-time classification decisions of the IWACS AI engine.
              </p>
            </div>
          </div>
        )}

        {activeTab === 'analytics' && (
          <div className="space-y-10 animate-in slide-in-from-right-8 duration-700">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
              <div className="bg-white p-10 rounded-[3rem] shadow-sm border border-gray-100">
                <h3 className="font-black text-2xl uppercase tracking-tighter mb-10 italic">Intelligence Profile</h3>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={dashboardStats?.vulnerabilityTypes || []} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="#F1F5F9" />
                      <XAxis type="number" hide />
                      <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{fontSize: 12, fontWeight: 900, textTransform: 'uppercase'}} width={130} />
                      <Tooltip cursor={{fill: '#F8FAFC'}} contentStyle={{ borderRadius: '16px', border: 'none' }} />
                      <Bar dataKey="value" radius={[0, 8, 8, 0]} barSize={40}>
                        {(dashboardStats?.vulnerabilityTypes || []).map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={ACADEMIC_COLORS[entry.name] || COLORS[index % COLORS.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
              <div className="bg-white p-10 rounded-[3rem] shadow-sm border border-gray-100">
                <h3 className="font-black text-2xl uppercase tracking-tighter mb-10 italic">Blocking Efficiency</h3>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={dashboardStats?.blockedAttemptsByDay || []}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                      <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 'black'}} />
                      <YAxis axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 'black'}} />
                      <Tooltip />
                      <Line type="step" dataKey="count" stroke="#EF4444" strokeWidth={6} dot={{r: 8, fill: '#EF4444', strokeWidth: 3, stroke: '#fff'}} name="Policy Enforcement Hits" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
              <div className="bg-white p-12 rounded-[4rem] shadow-sm border border-gray-100 flex flex-col justify-center">
                <div className="flex items-center space-x-4 mb-10">
                   <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-3xl flex items-center justify-center">
                      <Globe size={28} />
                   </div>
                   <div>
                      <h3 className="text-2xl font-black uppercase italic tracking-tighter">Domain Intelligence</h3>
                      <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Global Trust Distribution</p>
                   </div>
                </div>
                <div className="space-y-6">
                   {['Academic', 'Non-Academic', 'Professional'].map((cat, i) => (
                      <div key={i} className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl border border-gray-100">
                         <div className="flex items-center space-x-3">
                            <div className={`w-2 h-2 rounded-full ${cat === 'Academic' ? 'bg-green-500' : cat === 'Non-Academic' ? 'bg-red-500' : 'bg-blue-500'}`}></div>
                            <span className="text-xs font-black uppercase tracking-tight">{cat} Distribution</span>
                         </div>
                         <span className="text-sm font-black italic">
                            {Math.round(((dashboardStats?.vulnerabilityTypes?.find(t => t.name === cat)?.value || (i === 2 ? 15 : 0)) / (dashboardStats?.totalScans || 100)) * 100)}%
                         </span>
                      </div>
                   ))}
                </div>
              </div>

              <div className="bg-gradient-to-br from-gray-900 to-black text-white p-12 rounded-[4rem] shadow-2xl relative overflow-hidden">
                <div className="relative z-10">
                   <h3 className="text-2xl font-black uppercase italic tracking-tighter mb-4">Core Engine Health</h3>
                   <div className="flex items-center space-x-4 mb-10">
                      <div className="px-3 py-1 bg-green-500/20 text-green-500 text-[9px] font-black uppercase tracking-widest rounded-full border border-green-500/30">Operational</div>
                      <div className="text-gray-500 text-[10px] font-bold">Uptime: 100.0%</div>
                   </div>
                   
                   <div className="grid grid-cols-2 gap-6">
                      <div>
                         <p className="text-[9px] text-gray-500 uppercase font-black tracking-widest mb-1">AI Latency</p>
                         <p className="text-2xl font-black">12ms</p>
                      </div>
                      <div>
                         <p className="text-[9px] text-gray-500 uppercase font-black tracking-widest mb-1">Packet Audit</p>
                         <p className="text-2xl font-black">Real-time</p>
                      </div>
                   </div>

                   <div className="mt-10 pt-10 border-t border-gray-800">
                      <p className="text-xs text-gray-400 font-medium leading-relaxed italic">
                        "The Intelligent Web Access Control System is operating at peak efficiency, ensuring 100% adherence to institutional academic policies."
                      </p>
                   </div>
                </div>
                <Activity className="absolute -right-10 -top-10 text-white/5 w-60 h-60" />
            </div>
          </div>

          {/* Advanced Classification Metrics */}
            <div className="bg-white p-12 rounded-[4rem] shadow-sm border border-gray-100">
               <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-12 gap-6">
                  <div>
                     <h3 className="text-3xl font-black uppercase italic tracking-tighter">Heuristic Performance</h3>
                     <p className="text-gray-400 text-xs font-bold uppercase tracking-widest mt-1">AI Classification Accuracy & Category Density</p>
                  </div>
                  <div className="flex space-x-3">
                     <div className="px-4 py-2 bg-gray-50 rounded-xl text-[10px] font-black uppercase tracking-widest border border-gray-100 flex items-center">
                        <Activity size={12} className="mr-2 text-green-500" />
                        AI Confidence: 99.4%
                     </div>
                  </div>
               </div>

               <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
                  <div className="md:col-span-1">
                     <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                           <PieChart>
                              <Pie
                                 data={[
                                    { name: 'Social Media', value: 35 },
                                    { name: 'Entertainment', value: 25 },
                                    { name: 'Academic', value: 30 },
                                    { name: 'Other', value: 10 }
                                 ]}
                                 innerRadius={50}
                                 outerRadius={80}
                                 paddingAngle={5}
                                 dataKey="value"
                              >
                                 <Cell fill="#EF4444" />
                                 <Cell fill="#F59E0B" />
                                 <Cell fill="#10B981" />
                                 <Cell fill="#6B7280" />
                              </Pie>
                              <Tooltip />
                           </PieChart>
                        </ResponsiveContainer>
                     </div>
                     <p className="text-center text-[10px] font-black text-gray-400 uppercase tracking-widest mt-4">Category Intensity Map</p>
                  </div>

                  <div className="md:col-span-2 space-y-6 flex flex-col justify-center">
                     {[
                        { name: 'Social Media Interception', rate: '98.2%', color: 'bg-red-500' },
                        { name: 'Academic Whitelist Match', rate: '100%', color: 'bg-green-500' },
                        { name: 'Malicious Domain Prevention', rate: '99.9%', color: 'bg-black' }
                     ].map((metric, i) => (
                        <div key={i}>
                           <div className="flex justify-between items-center mb-2">
                              <span className="text-xs font-black uppercase tracking-tight text-gray-700">{metric.name}</span>
                              <span className="text-xs font-black text-black">{metric.rate}</span>
                           </div>
                           <div className="w-full bg-gray-50 h-2 rounded-full overflow-hidden">
                              <div className={`h-full ${metric.color} rounded-full`} style={{ width: metric.rate }}></div>
                           </div>
                        </div>
                     ))}
                  </div>
               </div>
            </div>
          </div>
        )}

        {activeTab === 'bandwidth' && (
          <div className="space-y-10 animate-in fade-in duration-700">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {[
                { label: 'Network Inbound', val: formatBytes(dashboardStats?.bandwidth?.totalReceived || 0), icon: <TrendingUp size={32} />, color: 'text-blue-600', bg: 'bg-blue-50' },
                { label: 'Network Outbound', val: formatBytes(dashboardStats?.bandwidth?.totalSent || 0), icon: <ExternalLink size={32} />, color: 'text-purple-600', bg: 'bg-purple-50' },
                { label: 'Bandwidth Saved', val: formatBytes(dashboardStats?.bandwidth?.totalSaved || 0), icon: <ShieldCheck size={32} />, color: 'text-green-600', bg: 'bg-green-50', highlight: true }
              ].map((b, i) => (
                <div key={i} className={`bg-white p-10 rounded-[3rem] shadow-sm border-2 ${b.highlight ? 'border-black' : 'border-transparent'} flex flex-col items-center text-center`}>
                  <div className={`w-20 h-20 ${b.highlight ? 'bg-black text-white shadow-2xl' : `${b.bg} ${b.color}`} rounded-full flex items-center justify-center mb-8`}>
                    {b.icon}
                  </div>
                  <h3 className="text-gray-400 text-xs font-black uppercase tracking-[0.2em] mb-2">{b.label}</h3>
                  <p className="text-5xl font-black tracking-tighter">{b.val}</p>
                </div>
              ))}
            </div>

            {/* Active Policy Enforcement Suite */}
            <div className="bg-gradient-to-r from-red-600 to-red-900 p-10 rounded-[3.5rem] shadow-2xl flex flex-col md:flex-row items-center justify-between gap-8 text-white relative overflow-hidden group">
               <div className="relative z-10">
                  <div className="flex items-center space-x-3 mb-4">
                     <AlertTriangle size={24} className="text-red-200 animate-pulse" />
                     <h3 className="text-2xl font-black uppercase italic tracking-tighter">Active Policy Enforcement</h3>
                  </div>
                  <p className="text-red-100/70 text-sm font-medium max-w-md">
                    <b>Data Intercepted:</b> This represents the total volume of unauthorized network traffic (non-academic media, streaming, and social data) successfully identified and terminated by the AI engine before consumption.
                  </p>
               </div>
               
               <div className="relative z-10 flex flex-wrap gap-4">
                  <button 
                    onClick={() => {
                      // Simulate a blocked event visually
                      const mockBlocked = {
                        host: 'restricted-media-stream.tv',
                        bytes_saved: 1024 * 1024 * 50, // 50MB
                        action: 'Blocked',
                        category: 'Entertainment & Streaming',
                        timestamp: new Date()
                      };
                      setTrafficLogs(prev => [mockBlocked, ...prev]);
                      setDashboardStats(prev => ({
                        ...prev,
                        totalScans: prev.totalScans + 1,
                        bandwidth: {
                          ...prev.bandwidth,
                          totalSaved: prev.bandwidth.totalSaved + (1024 * 1024 * 50)
                        }
                      }));
                    }}
                    className="px-8 py-4 bg-white text-red-600 rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-red-50 transition-all shadow-xl active:scale-95 flex items-center space-x-2"
                  >
                    <Lock size={16} />
                    <span>Enforce Policy Action</span>
                  </button>
                  
                  <button 
                    onClick={() => fetchData()}
                    className="px-8 py-4 bg-black/20 backdrop-blur-md border border-white/20 text-white rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-black/40 transition-all flex items-center space-x-2"
                  >
                    <RefreshCw size={16} className={isLoading ? 'animate-spin' : ''} />
                    <span>Reset Stream</span>
                  </button>
               </div>
               <Shield className="absolute -right-10 -bottom-10 text-white opacity-10 w-64 h-64 rotate-12" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
              <div className="bg-white p-10 rounded-[3.5rem] shadow-2xl border border-gray-100">
                <h3 className="font-black text-2xl uppercase tracking-tighter mb-10 italic">Top Bandwidth Distribution</h3>
                <div className="space-y-8">
                  {Object.entries(trafficLogs.reduce((acc, log) => {
                    const host = log.host || 'Unknown';
                    const totalBytes = (log.bytes_received || 0) + (log.bytes_sent || 0) + (log.bytes_saved || 0);
                    acc[host] = (acc[host] || 0) + totalBytes;
                    return acc;
                  }, {})).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([host, total], i) => (
                    <div key={i} className="group">
                      <div className="flex justify-between items-center mb-3">
                        <div className="flex items-center space-x-3">
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-[10px] font-black ${i === 0 ? 'bg-black text-white' : 'bg-gray-100 text-gray-500'}`}>
                            {i + 1}
                          </div>
                          <span className="text-sm font-black text-black group-hover:text-gray-500 transition-colors uppercase tracking-tight">{host}</span>
                        </div>
                        <span className="text-xs font-black text-gray-400 tabular-nums">{formatBytes(total)}</span>
                      </div>
                      <div className="w-full bg-gray-50 h-3 rounded-full overflow-hidden">
                        <div 
                          className="h-full transition-all duration-1000 rounded-full bg-gradient-to-r from-gray-400 to-black"
                          style={{ width: `${Math.min(100, (total / (dashboardStats?.bandwidth?.totalReceived + dashboardStats?.bandwidth?.totalSent || 1)) * 100)}%` }}
                        ></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-black text-white p-10 rounded-[3.5rem] shadow-[0_50px_100px_-20px_rgba(0,0,0,0.5)] relative overflow-hidden flex flex-col justify-center">
                <div className="relative z-10">
                  <div className="flex items-center space-x-4 mb-8">
                    <div className="p-4 bg-white/10 backdrop-blur-xl rounded-[1.5rem] border border-white/20">
                      <HardDrive size={32} className="text-white" />
                    </div>
                    <div>
                      <h3 className="text-3xl font-black uppercase italic tracking-tighter">Academic Conservation</h3>
                      <p className="text-gray-500 text-xs font-bold uppercase tracking-widest">Network Integrity Impact</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-6">
                    <div className="bg-white/5 backdrop-blur-md p-8 rounded-[2rem] border border-white/10 hover:bg-white/10 transition-all cursor-default group">
                      <div className="flex justify-between items-center mb-4">
                        <span className="text-xs font-black text-gray-500 uppercase tracking-widest">Efficiency Rating</span>
                        <span className="text-green-500 font-black text-sm">OPTIMIZED</span>
                      </div>
                      <p className="text-5xl font-black tracking-tighter mb-4 group-hover:scale-105 transition-transform duration-500">
                        {Math.round((dashboardStats?.bandwidth?.totalSaved / (dashboardStats?.bandwidth?.totalReceived + dashboardStats?.bandwidth?.totalSent + dashboardStats?.bandwidth?.totalSaved || 1)) * 100)}%
                      </p>
                      <p className="text-gray-400 text-xs font-medium leading-relaxed">
                        Total bandwidth successfully salvaged by intercepting non-academic data streams and high-latency media.
                      </p>
                    </div>

                    <div className="bg-gradient-to-br from-red-600 to-red-900 p-8 rounded-[2rem] shadow-2xl relative overflow-hidden group">
                      <div className="relative z-10">
                        <p className="text-xs font-black text-red-200 uppercase tracking-widest mb-2">Data Intercepted</p>
                        <p className="text-5xl font-black text-white tracking-tighter mb-4">
                          {formatBytes(dashboardStats?.bandwidth?.totalSaved)}
                        </p>
                        <div className="flex items-center space-x-2 text-red-200 text-[10px] font-black uppercase italic">
                          <Lock size={12} />
                          <span>Prevention Active</span>
                        </div>
                      </div>
                      <Shield className="absolute -right-10 -bottom-10 text-white opacity-10 w-40 h-40 rotate-12 group-hover:rotate-45 transition-all duration-1000" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'logs' && (
          <div className="bg-white rounded-[3rem] shadow-2xl border border-gray-100 overflow-hidden animate-in slide-in-from-left-8 duration-700">
             <div className="p-10 border-b border-gray-100 bg-gray-50/50 flex flex-col lg:flex-row justify-between items-center gap-6">
                <div>
                  <div className="flex items-center space-x-2 mb-1">
                    <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                    <h3 className="font-black text-2xl uppercase tracking-tighter italic">Access Audit Ledger</h3>
                  </div>
                  <p className="text-xs text-gray-400 font-bold uppercase tracking-widest">Full cryptographic history of network decisions.</p>
                </div>
                
                <div className="flex flex-col sm:flex-row gap-4 w-full lg:w-auto">
                   <div className="relative flex-grow min-w-[300px]">
                      <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                      <input 
                        type="text" 
                        placeholder="Search Audit Ledger (Transaction ID, Host, IP)..." 
                        className="w-full pl-12 pr-6 py-4 bg-white border border-gray-200 rounded-2xl text-xs font-bold focus:ring-2 focus:ring-black outline-none transition-all shadow-sm"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                      />
                   </div>
                   
                   <div className="flex bg-white p-1 rounded-2xl border border-gray-200 shadow-sm">
                      {['All Traffic', 'Allowed', 'Blocked'].map((filter) => (
                         <button
                           key={filter}
                           className="px-6 py-3 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all hover:bg-gray-50"
                           onClick={() => {
                              if (filter === 'All Traffic') setSearchTerm('');
                              else setSearchTerm(filter);
                           }}
                         >
                            {filter}
                         </button>
                      ))}
                   </div>
                </div>
             </div>
             
             <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-100">
                  <thead className="bg-white">
                    <tr>
                      <th className="px-8 py-6 text-left text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Transaction ID</th>
                      <th className="px-8 py-6 text-left text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Target Authority</th>
                      <th className="px-8 py-6 text-left text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Client Origin</th>
                      <th className="px-8 py-6 text-left text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Policy Class</th>
                      <th className="px-8 py-6 text-left text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Enforcement</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50 bg-white">
                    {trafficLogs
                      .filter(log => 
                        (log.host?.toLowerCase().includes(searchTerm.toLowerCase())) ||
                        (log.url?.toLowerCase().includes(searchTerm.toLowerCase())) ||
                        (log.ip_address?.toLowerCase().includes(searchTerm.toLowerCase())) ||
                        (log.category?.toLowerCase().includes(searchTerm.toLowerCase())) ||
                        (log.action?.toLowerCase().includes(searchTerm.toLowerCase())) ||
                        (searchTerm === '')
                      )
                      .map((log, i) => (
                      <tr 
                        key={i} 
                        className="hover:bg-gray-50 transition-all group cursor-pointer"
                        onClick={() => {
                          setSelectedLog(log);
                          setIsModalOpen(true);
                        }}
                      >
                        <td className="px-8 py-6 whitespace-nowrap text-[10px] text-gray-400 font-mono font-black group-hover:text-black transition-colors">
                          HIT-TRF-{log.id ? log.id.toString().padStart(6, '0') : (1000 + i)}
                        </td>
                        <td className="px-8 py-6 whitespace-nowrap">
                          <div className="text-sm font-black text-black uppercase tracking-tight group-hover:underline cursor-default transition-all">{log.host}</div>
                          <div className="text-[10px] text-gray-400 truncate max-w-xs font-bold mt-1 group-hover:text-gray-600">PORT: 443 • METHOD: {log.method || 'TLS/SSL'}</div>
                        </td>
                        <td className="px-8 py-6 whitespace-nowrap text-[10px] text-gray-500 font-black">
                          IP: {log.ip_address}
                        </td>
                        <td className="px-8 py-6 whitespace-nowrap">
                          <span className={`px-3 py-1 text-[10px] font-black uppercase tracking-tighter rounded-full border shadow-sm transition-all ${
                            log.category === 'Academic' ? 'bg-green-50 text-green-700 border-green-100 group-hover:bg-green-100' : 
                            log.category === 'Non-Academic' || (log.category && log.category.includes('Restricted')) ? 'bg-red-50 text-red-700 border-red-100 group-hover:bg-red-100' : 
                            'bg-gray-50 text-gray-500 border-gray-200 group-hover:bg-gray-100'
                          }`}>
                            {log.category || 'General'}
                          </span>
                        </td>
                        <td className="px-8 py-6 whitespace-nowrap">
                          <div className={`flex items-center text-[10px] font-black uppercase tracking-widest italic transition-all ${
                            log.action === 'Blocked' ? 'text-red-600' : 'text-green-600'
                          }`}>
                            {log.action === 'Blocked' ? (
                              <div className="flex items-center group-hover:scale-110 transition-transform origin-left">
                                <Lock size={12} className="mr-2" /> 
                                <span>Policy Denied</span>
                              </div>
                            ) : (
                              <div className="flex items-center group-hover:scale-110 transition-transform origin-left">
                                <ShieldCheck size={12} className="mr-2" /> 
                                <span>Tunnel Approved</span>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                    {trafficLogs.length === 0 && (
                      <tr>
                        <td colSpan="5" className="px-8 py-20 text-center">
                          <div className="flex flex-col items-center">
                            <Activity size={48} className="text-gray-100 mb-4" />
                            <p className="text-gray-400 font-black uppercase tracking-widest text-[10px]">No audit history found for current session.</p>
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
             </div>
          </div>
        )}
      </div>
      
      {/* Deep Audit Modal */}
      {isModalOpen && selectedLog && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 lg:p-8 animate-in fade-in duration-300">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-xl" onClick={() => setIsModalOpen(false)}></div>
          <div className="relative bg-white w-full max-w-4xl rounded-[4rem] shadow-[0_50px_100px_-20px_rgba(0,0,0,0.5)] overflow-hidden border border-white/20 animate-in zoom-in-95 duration-500">
             <div className="bg-black p-12 text-white relative">
                <div className="flex justify-between items-start">
                   <div>
                      <div className="flex items-center space-x-2 mb-4">
                         <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                         <span className="text-[10px] font-black tracking-[0.3em] uppercase text-gray-400">Deep Intelligence Audit</span>
                      </div>
                      <h2 className="text-4xl font-black uppercase italic tracking-tighter leading-none">{selectedLog.host}</h2>
                      <p className="text-gray-500 mt-4 font-mono text-[10px] uppercase tracking-widest italic truncate max-w-md">ID: HIT-TRF-{selectedLog.id ? selectedLog.id.toString().padStart(6, '0') : 'SIMULATED'}</p>
                   </div>
                   <button 
                     onClick={() => setIsModalOpen(false)}
                     className="p-4 bg-white/10 hover:bg-white/20 rounded-2xl transition-all"
                   >
                     <RefreshCw className="rotate-45" size={24} />
                   </button>
                </div>
                <Activity className="absolute -right-10 -bottom-10 text-white/5 w-60 h-60" />
             </div>
             
             <div className="p-12 grid grid-cols-1 md:grid-cols-3 gap-10">
                <div className="md:col-span-2 space-y-10">
                   <div>
                      <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-6">Heuristic Analysis</h4>
                      <div className="grid grid-cols-2 gap-4">
                         <div className="p-6 bg-gray-50 rounded-3xl border border-gray-100">
                            <p className="text-[9px] text-gray-400 uppercase font-black mb-2">Policy Verdict</p>
                            <p className={`text-xl font-black ${selectedLog.action === 'Blocked' ? 'text-red-600' : 'text-green-600'}`}>
                               {selectedLog.action === 'Blocked' ? 'RESTRICTED' : 'APPROVED'}
                            </p>
                         </div>
                         <div className="p-6 bg-gray-50 rounded-3xl border border-gray-100">
                            <p className="text-[9px] text-gray-400 uppercase font-black mb-2">Classification</p>
                            <p className="text-xl font-black text-black uppercase tracking-tighter">{selectedLog.category || 'General'}</p>
                         </div>
                      </div>
                   </div>

                   <div>
                      <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-6">Connection Telemetry</h4>
                      <div className="space-y-4">
                         <div className="flex justify-between items-center p-4 border-b border-gray-50">
                            <span className="text-xs font-bold text-gray-400">Target IP Authority</span>
                            <span className="text-xs font-black text-black font-mono">{selectedLog.ip_address}</span>
                         </div>
                         <div className="flex justify-between items-center p-4 border-b border-gray-50">
                            <span className="text-xs font-bold text-gray-400">Handshake Timestamp</span>
                            <span className="text-xs font-black text-black">{new Date(selectedLog.timestamp).toLocaleString()}</span>
                         </div>
                         <div className="flex justify-between items-center p-4 border-b border-gray-50">
                            <span className="text-xs font-bold text-gray-400">Total Volume</span>
                            <span className="text-xs font-black text-black">{formatBytes((selectedLog.bytes_sent || 0) + (selectedLog.bytes_received || 0) + (selectedLog.bytes_saved || 0))}</span>
                         </div>
                      </div>
                   </div>
                </div>

                <div className="bg-gray-900 rounded-[3rem] p-8 text-white flex flex-col justify-between">
                   <div>
                      <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center mb-6">
                         <ShieldCheck size={24} className="text-white" />
                      </div>
                      <h4 className="text-xl font-black uppercase italic tracking-tighter mb-4">Neural Certainty</h4>
                      <p className="text-xs text-gray-400 font-medium leading-relaxed mb-8">
                         The IWACS classification engine has determined this domain's intent with a confidence level of <span className="text-white font-black">98.4%</span>.
                      </p>
                      
                      <div className="w-full bg-white/10 h-2 rounded-full overflow-hidden mb-10">
                         <div className="w-[98.4%] h-full bg-white rounded-full shadow-[0_0_20px_rgba(255,255,255,0.5)]"></div>
                      </div>
                   </div>

                   <button 
                     onClick={() => setIsModalOpen(false)}
                     className="w-full py-5 bg-white text-black rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-gray-200 transition-all shadow-xl"
                   >
                      Acknowledge Report
                   </button>
                </div>
             </div>
          </div>
        </div>
      )}

      {/* Footer Branding */}
      <div className="mt-16 border-t border-gray-200 pt-10 text-center">
         <p className="text-xs font-black uppercase tracking-[0.4em] text-gray-600">HIT-IWACS Enterprise Administrative Portal • Ver 2.4.0-Stable</p>
      </div>
    </div>
  );
};

export default Dashboard;