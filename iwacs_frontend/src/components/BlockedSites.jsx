import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Shield, Plus, Search, Trash2, 
  ExternalLink, Globe, Lock, AlertTriangle,
  Database, RefreshCw, Filter, CheckCircle
} from 'lucide-react';

const BlockedSites = ({ navigateTo }) => {
  const navigate = useNavigate();
  const [restrictedSites, setRestrictedSites] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [newSite, setNewSite] = useState({ url: '', reason: 'Non-Academic Content' });
  const [searchTerm, setSearchTerm] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const fetchSites = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('http://localhost:5000/api/malicious/list', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.status === 'success') {
        setRestrictedSites(data.sites);
      }
    } catch (err) {
      console.error("Failed to fetch restricted sites:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    document.title = 'Blocked Domains | IWACS';
    fetchSites();
  }, []);

  const handleAddSite = async (e) => {
    e.preventDefault();
    setIsAdding(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('http://localhost:5000/api/malicious/add', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify(newSite)
      });
      const data = await res.json();
      if (data.status === 'success' || data.status === 'warning') {
        setSuccessMessage(data.message);
        setNewSite({ url: '', reason: 'Non-Academic Content' });
        fetchSites();
        setTimeout(() => setSuccessMessage(''), 3000);
      }
    } catch (err) {
      console.error("Failed to add site:", err);
    } finally {
      setIsAdding(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to remove this domain from the restricted list?')) return;
    try {
      const token = localStorage.getItem('token');
      await fetch(`http://localhost:5000/api/malicious/delete/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      fetchSites();
    } catch (err) {
      console.error("Failed to delete site:", err);
    }
  };

  const filteredSites = restrictedSites.filter(site => 
    site.domain.toLowerCase().includes(searchTerm.toLowerCase()) ||
    site.reason.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Black Professional Header */}
      <div className="bg-black text-white pt-20 pb-28 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-10">
            <div className="max-w-2xl">
              <div className="flex items-center space-x-2 mb-4">
                <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
                <span className="text-[10px] font-black uppercase tracking-[0.4em] text-gray-400">Policy Enforcement Engine</span>
              </div>
              <h1 className="text-6xl font-black tracking-tighter uppercase italic">Restricted Domains</h1>
              <p className="mt-4 text-gray-400 text-lg font-medium leading-relaxed">
                Manage the manual override list for domains that must be blocked regardless of AI classification. 
                These rules are enforced at the protocol level.
              </p>
            </div>
            
            <div className="bg-gray-900/50 backdrop-blur-xl p-10 rounded-[3rem] border border-gray-800 shadow-2xl">
               <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-2">Total Restricted</p>
               <div className="flex items-end space-x-3">
                  <p className="text-5xl font-black text-white">{restrictedSites.length}</p>
                  <Database className="text-gray-700 mb-2" size={24} />
               </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-14">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          {/* Add New Site Panel */}
          <div className="lg:col-span-1">
            <div className="bg-white p-10 rounded-[3.5rem] shadow-2xl border border-gray-100 sticky top-10">
              <h3 className="font-black text-2xl uppercase tracking-tighter mb-8 italic">Add Restricted Domain</h3>
              
              <form onSubmit={handleAddSite} className="space-y-6">
                <div>
                  <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3 ml-1">Domain URL</label>
                  <div className="relative">
                    <Globe className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-300" size={18} />
                    <input 
                      type="text"
                      placeholder="example.com"
                      className="w-full pl-14 pr-6 py-5 bg-gray-50 border-none rounded-[1.5rem] text-sm font-black focus:ring-2 focus:ring-black outline-none transition-all shadow-inner"
                      value={newSite.url}
                      onChange={(e) => setNewSite({...newSite, url: e.target.value})}
                      required
                    />
                  </div>
                </div>
                
                <div>
                  <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3 ml-1">Reason / Category</label>
                  <select 
                    className="w-full px-6 py-5 bg-gray-50 border-none rounded-[1.5rem] text-sm font-black focus:ring-2 focus:ring-black outline-none transition-all shadow-inner appearance-none"
                    value={newSite.reason}
                    onChange={(e) => setNewSite({...newSite, reason: e.target.value})}
                  >
                    <option>Non-Academic Content</option>
                    <option>Social Media Restriction</option>
                    <option>Gaming/Entertainment</option>
                    <option>Bandwidth Preservation</option>
                    <option>Security Threat</option>
                  </select>
                </div>
                
                <button 
                  type="submit"
                  disabled={isAdding}
                  className="w-full bg-black text-white py-6 rounded-[1.5rem] font-black uppercase tracking-widest text-xs hover:bg-gray-800 transition-all shadow-xl flex items-center justify-center"
                >
                  {isAdding ? <RefreshCw className="animate-spin mr-2" size={16} /> : <Plus className="mr-2" size={16} />}
                  Enforce Block
                </button>
              </form>

              {successMessage && (
                <div className="mt-6 flex items-center justify-center p-4 bg-green-50 text-green-600 rounded-2xl border border-green-100 animate-in fade-in slide-in-from-top-2">
                   <CheckCircle size={16} className="mr-2" />
                   <span className="text-[10px] font-black uppercase tracking-widest">{successMessage}</span>
                </div>
              )}

              <div className="mt-10 p-6 bg-gray-50 rounded-[2rem] border border-gray-100">
                 <div className="flex items-center space-x-3 mb-4">
                    <AlertTriangle className="text-black" size={18} />
                    <h4 className="text-xs font-black uppercase tracking-tighter">Policy Guard</h4>
                 </div>
                 <p className="text-[10px] text-gray-400 font-medium leading-relaxed">
                   Changes take effect immediately across all connected client devices. Wildcard blocking is supported for subdomains.
                 </p>
              </div>
            </div>
          </div>

          {/* Site Table */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-[3.5rem] shadow-2xl border border-gray-100 overflow-hidden">
              <div className="p-10 border-b border-gray-50 flex justify-between items-center bg-gray-50/50">
                <div className="relative flex-grow max-w-md">
                  <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-300" size={18} />
                  <input 
                    type="text" 
                    placeholder="Search Restricted Domains..." 
                    className="w-full pl-14 pr-6 py-4 bg-white border border-gray-200 rounded-[1.25rem] text-sm font-bold focus:ring-2 focus:ring-black outline-none transition-all"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
                <button onClick={fetchSites} className="ml-4 p-4 text-gray-400 hover:text-black transition-colors">
                  <RefreshCw size={20} className={isLoading ? 'animate-spin' : ''} />
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-100">
                  <thead className="bg-white">
                    <tr>
                      <th className="px-10 py-6 text-left text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Domain Profile</th>
                      <th className="px-10 py-6 text-left text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Enforcement Date</th>
                      <th className="px-10 py-6 text-right text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Management</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {isLoading ? (
                      <tr>
                        <td colSpan="3" className="px-10 py-20 text-center">
                          <RefreshCw size={32} className="text-black animate-spin mx-auto mb-4" />
                          <p className="text-gray-400 font-black text-[10px] uppercase tracking-widest">Accessing Policy Database...</p>
                        </td>
                      </tr>
                    ) : filteredSites.map((site) => (
                      <tr key={site.id} className="hover:bg-gray-50/80 transition-all group">
                        <td className="px-10 py-8">
                          <div className="flex items-center space-x-5">
                            <div className="p-4 bg-black text-white rounded-2xl shadow-xl">
                              <Lock size={18} />
                            </div>
                            <div>
                              <div className="text-base font-black text-black group-hover:underline transition-all uppercase tracking-tight">{site.domain}</div>
                              <div className="flex items-center mt-1 space-x-2">
                                <span className="text-[10px] font-black uppercase tracking-tighter bg-gray-100 text-gray-500 px-2 py-0.5 rounded-md border border-gray-200">
                                  {site.reason}
                                </span>
                                <span className="text-[10px] font-black text-gray-300 uppercase italic">
                                  SOURCE: {site.source?.toUpperCase() || 'MANUAL'}
                                </span>
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-10 py-8 text-xs font-black text-gray-400 tabular-nums">
                          {new Date(site.date_added).toLocaleDateString()}
                        </td>
                        <td className="px-10 py-8 text-right">
                          <div className="flex items-center justify-end space-x-3">
                            <button 
                              onClick={() => navigate(`/traffic?audit=${site.domain}`)}
                              className="flex items-center space-x-2 px-4 py-2 bg-gray-50 text-gray-700 hover:bg-black hover:text-white rounded-xl transition-all border border-gray-100"
                              title="Audit traffic for this domain"
                            >
                              <ExternalLink size={14} />
                              <span className="text-[10px] font-black uppercase tracking-widest">Audit</span>
                            </button>
                            <button 
                              onClick={() => handleDelete(site.id)}
                              className="flex items-center space-x-2 px-4 py-2 bg-red-50 text-red-600 hover:bg-red-600 hover:text-white rounded-xl transition-all border border-red-100 shadow-sm"
                            >
                              <Trash2 size={14} />
                              <span className="text-[10px] font-black uppercase tracking-widest">Lift Block</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {!isLoading && filteredSites.length === 0 && (
                      <tr>
                        <td colSpan="3" className="px-10 py-32 text-center">
                          <Shield size={64} className="text-gray-100 mx-auto mb-6" />
                          <p className="text-gray-400 font-black uppercase tracking-[0.3em] text-xs italic">Clearance Active • No Manual Restrictions</p>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BlockedSites;