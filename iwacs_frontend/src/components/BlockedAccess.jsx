import React, { useState, useEffect } from 'react';
import { 
  Shield, Search, Filter, ArrowRight, 
  ExternalLink, Clock, ShieldAlert, 
  Database, RefreshCw, FileText, Lock, 
  User, Globe, AlertTriangle
} from 'lucide-react';

const BlockedAccess = () => {
  const [logs, setLogs] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    academic: 0,
    nonAcademic: 0,
    general: 0
  });
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  const fetchLogs = async () => {
    try {
      const token = localStorage.getItem('token');
      const headers = { 'Authorization': `Bearer ${token}` };

      // We use traffic logs filtered by action='Blocked' OR specifically blocked logs
      // Let's fetch both and combine or just fetch the blocked list
      const res = await fetch('http://localhost:5000/api/dashboard/blocked', { headers });
      const data = await res.json();
      
      if (data.status === 'success') {
        const sortedLogs = data.logs.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
        setLogs(sortedLogs);
        
        // Calculate real stats from logs
        const academic = sortedLogs.filter(l => l.category === 'Academic').length;
        const nonAcademic = sortedLogs.filter(l => l.category === 'Non-Academic' || !l.category).length;
        
        setStats({
          total: sortedLogs.length,
          academic: academic,
          nonAcademic: nonAcademic,
          general: sortedLogs.length - academic - nonAcademic
        });
      }
    } catch (err) {
      console.error("Failed to fetch blocked logs:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    document.title = 'Access Control Ledger | IWACS';
    fetchLogs();
    
    // Polling for updates
    const interval = setInterval(fetchLogs, 5000);
    return () => clearInterval(interval);
  }, []);

  const filteredLogs = logs.filter(log => {
    const matchesFilter = filter === 'all' || 
      (filter === 'Academic' && log.category === 'Academic') || 
      (filter === 'Non-Academic' && (log.category === 'Non-Academic' || !log.category));
    
    const matchesSearch = 
      log.url?.toLowerCase().includes(searchTerm.toLowerCase()) || 
      log.ip_address?.includes(searchTerm) ||
      log.reason?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.category?.toLowerCase().includes(searchTerm.toLowerCase());
      
    return matchesFilter && matchesSearch;
  });

  const handleExport = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5000/api/reports/export', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `iwacs_audit_report_${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
      }
    } catch (err) {
      console.error("Export failed:", err);
      alert("Failed to export report.");
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Premium Header */}
      <div className="bg-black text-white pt-16 pb-24 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-8">
            <div>
              <div className="flex items-center space-x-2 mb-4">
                <div className="p-2 bg-red-500 rounded-lg">
                  <ShieldAlert size={24} className="text-white" />
                </div>
                <span className="text-[10px] font-black uppercase tracking-[0.3em] text-red-500">Access Enforcement Ledger</span>
              </div>
              <h1 className="text-5xl font-black tracking-tighter uppercase italic">Policy Violations</h1>
              <p className="mt-4 text-gray-400 font-medium max-w-2xl text-lg">
                Comprehensive audit trail of intercepted and terminated network requests failing to meet academic compliance standards.
              </p>
            </div>
            
            <div className="flex flex-wrap gap-4 items-center">
               <button 
                 onClick={handleExport}
                 className="bg-white text-black px-8 py-4 rounded-2xl font-black uppercase tracking-widest text-[10px] hover:bg-gray-200 transition-all shadow-xl flex items-center space-x-2 h-fit"
               >
                  <FileText size={16} />
                  <span>Export Audit Report</span>
               </button>
               <div className="bg-gray-900 border border-gray-800 p-6 rounded-[2rem] text-center min-w-[140px]">
                  <p className="text-[9px] font-black text-gray-500 uppercase tracking-widest mb-1">Total Blocks</p>
                  <p className="text-3xl font-black text-white">{stats.total}</p>
               </div>
               <div className="bg-gray-900 border border-gray-800 p-6 rounded-[2rem] text-center min-w-[140px]">
                  <p className="text-[9px] font-black text-gray-500 uppercase tracking-widest mb-1">Last 24h</p>
                  <p className="text-3xl font-black text-red-500">{logs.filter(l => new Date(l.timestamp) > new Date(Date.now() - 86400000)).length}</p>
               </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-12">
        <div className="bg-white rounded-[3rem] shadow-2xl border border-gray-100 overflow-hidden">
          {/* Controls */}
          <div className="p-8 border-b border-gray-50 bg-white flex flex-col md:flex-row gap-6 justify-between items-center">
            <div className="relative w-full md:w-96">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input 
                type="text" 
                placeholder="Search by URL or IP Address..." 
                className="w-full pl-12 pr-6 py-4 bg-gray-50 border-none rounded-2xl text-sm font-black focus:ring-2 focus:ring-black outline-none transition-all"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            
            <div className="flex p-1 bg-gray-50 rounded-2xl">
              {['all', 'Academic', 'Non-Academic'].map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`px-6 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                    filter === f ? 'bg-black text-white shadow-lg' : 'text-gray-400 hover:text-black'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-100">
              <thead className="bg-gray-50/30">
                <tr>
                  <th className="px-10 py-6 text-left text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Intercepted Transaction</th>
                  <th className="px-10 py-6 text-left text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Violation Reason</th>
                  <th className="px-10 py-6 text-left text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Client IP</th>
                  <th className="px-10 py-6 text-left text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Timestamp</th>
                  <th className="px-10 py-6 text-right text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Action</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-50">
                {isLoading ? (
                  <tr>
                    <td colSpan="5" className="px-10 py-20 text-center">
                      <RefreshCw size={32} className="text-black animate-spin mx-auto mb-4" />
                      <p className="text-gray-400 font-black uppercase tracking-widest text-xs">Accessing Audit Vault...</p>
                    </td>
                  </tr>
                ) : filteredLogs.map((log, index) => (
                  <tr key={index} className="hover:bg-gray-50/50 transition-colors group">
                    <td className="px-10 py-6">
                      <div className="flex items-start space-x-4">
                        <div className="p-3 bg-red-50 text-red-600 rounded-xl group-hover:bg-red-600 group-hover:text-white transition-all">
                          <Lock size={16} />
                        </div>
                        <div className="max-w-md">
                          <div className="text-sm font-black text-black truncate uppercase tracking-tight">{log.url}</div>
                          <div className="text-[10px] text-gray-400 font-mono mt-1 italic">SECURED TUNNEL TERMINATED</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-10 py-6">
                      <span className="px-3 py-1 text-[10px] font-black uppercase tracking-tighter rounded-full bg-red-50 text-red-600 border border-red-100">
                        {log.reason || 'Restricted Category'}
                      </span>
                    </td>
                    <td className="px-10 py-6">
                      <div className="flex items-center space-x-2 text-xs font-black text-gray-600">
                        <Globe size={14} className="text-gray-300" />
                        <span>{log.ip_address}</span>
                      </div>
                    </td>
                    <td className="px-10 py-6">
                      <div className="flex items-center space-x-2 text-[11px] font-bold text-gray-400">
                        <Clock size={14} />
                        <span>{new Date(log.timestamp).toLocaleString()}</span>
                      </div>
                    </td>
                    <td className="px-10 py-6 text-right">
                      <button className="text-black hover:text-gray-500 transition-colors">
                        <ExternalLink size={18} />
                      </button>
                    </td>
                  </tr>
                ))}
                {!isLoading && filteredLogs.length === 0 && (
                  <tr>
                    <td colSpan="5" className="px-10 py-24 text-center">
                       <div className="max-w-xs mx-auto">
                          <Shield size={48} className="text-gray-100 mx-auto mb-6" />
                          <p className="text-gray-400 font-black uppercase tracking-[0.2em] text-[10px]">Vault Clean • No Violations Found</p>
                       </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Compliance Footer */}
        <div className="mt-12 py-8 border-t border-gray-200 flex flex-col md:flex-row justify-between items-center gap-4">
           <div className="flex items-center space-x-3">
              <Database size={16} className="text-gray-400" />
              <p className="text-[10px] text-gray-400 font-black uppercase tracking-widest">Persistence: Logs are retained for 90 days</p>
           </div>
           <p className="text-[10px] text-gray-300 font-bold uppercase tracking-tighter italic">Institutional Compliance Vault v4.2.0</p>
        </div>
      </div>
    </div>
  );
};

export default BlockedAccess;