import React, { useState, useEffect } from 'react';
import { 
  Shield, Settings as SettingsIcon, Save, RefreshCw, 
  Lock, Globe, Database, AlertTriangle, CheckCircle,
  Activity, Info, ShieldCheck, Zap, Filter
} from 'lucide-react';

const Settings = ({ userData, navigateTo }) => {
  const [settings, setSettings] = useState({
    block_non_academic: true,
    strict_mode: false,
    log_all_traffic: true,
    bandwidth_limit: '0',
    social_media_block: true,
    streaming_block: true
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState(null);

  const fetchSettings = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('http://localhost:5000/api/dashboard/settings', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.status === 'success') {
        // Convert string values back to booleans where appropriate
        const parsedSettings = {};
        Object.entries(data.settings).forEach(([key, val]) => {
          if (val === 'true') parsedSettings[key] = true;
          else if (val === 'false') parsedSettings[key] = false;
          else parsedSettings[key] = val;
        });
        setSettings(prev => ({ ...prev, ...parsedSettings }));
      }
    } catch (err) {
      console.error("Failed to fetch settings:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    document.title = 'Policy Control | IWACS';
    fetchSettings();
  }, []);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('http://localhost:5000/api/dashboard/settings', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify(settings)
      });
      const data = await res.json();
      if (data.status === 'success') {
        setMessage({ type: 'success', text: 'Policy configurations synchronized successfully.' });
        setTimeout(() => setMessage(null), 3000);
      }
    } catch (err) {
      setMessage({ type: 'error', text: 'Failed to update policy. Check connection.' });
    } finally {
      setIsSaving(false);
    }
  };

  const toggleSetting = (key) => {
    setSettings(prev => ({ ...prev, [key]: !prev[key] }));
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <RefreshCw size={48} className="text-black animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Black Professional Header */}
      <div className="bg-black text-white pt-20 pb-32 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center space-x-3 mb-6">
            <div className="p-3 bg-white/10 backdrop-blur-xl rounded-2xl">
              <SettingsIcon size={28} className="text-white" />
            </div>
            <span className="text-[10px] font-black uppercase tracking-[0.4em] text-gray-500">Master Governance Console</span>
          </div>
          <h1 className="text-6xl font-black tracking-tighter uppercase italic">Policy Control</h1>
          <p className="mt-4 text-gray-400 text-lg font-medium leading-relaxed max-w-2xl">
            Configure global network enforcement rules, academic filtering intensity, and protocol-level monitoring parameters.
          </p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 -mt-16">
        <div className="bg-white rounded-[3.5rem] shadow-2xl border border-gray-100 overflow-hidden">
          {/* Status Message */}
          {message && (
            <div className={`p-6 flex items-center justify-center space-x-3 ${message.type === 'success' ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'}`}>
              {message.type === 'success' ? <CheckCircle size={20} /> : <AlertTriangle size={20} />}
              <span className="text-xs font-black uppercase tracking-widest">{message.text}</span>
            </div>
          )}

          <div className="p-12 space-y-12">
            {/* Core Enforcement */}
            <section>
              <div className="flex items-center space-x-3 mb-8">
                <ShieldCheck size={20} className="text-black" />
                <h3 className="text-sm font-black uppercase tracking-widest text-black">Core Enforcement</h3>
              </div>
              
              <div className="space-y-6">
                {[
                  { key: 'block_non_academic', label: 'Strict Academic Mode', desc: 'Automatically intercept and block all traffic classified as Non-Academic by the AI engine.', icon: <Lock /> },
                  { key: 'strict_mode', label: 'Protocol Lockdown', desc: 'Enforce strict TLS verification and block all unencrypted HTTP traffic across the network.', icon: <Zap /> },
                  { key: 'log_all_traffic', label: 'Full Audit Logging', desc: 'Maintain detailed cryptographic logs of all allowed traffic for institutional compliance.', icon: <Activity /> }
                ].map((item) => (
                  <div key={item.key} className="flex items-center justify-between p-6 bg-gray-50 rounded-[2rem] border border-gray-100 hover:border-black transition-all group">
                    <div className="flex items-start space-x-4">
                      <div className="p-3 bg-white rounded-xl text-gray-400 group-hover:text-black transition-colors shadow-sm">
                        {item.icon}
                      </div>
                      <div>
                        <h4 className="text-sm font-black text-black uppercase tracking-tight">{item.label}</h4>
                        <p className="text-[10px] text-gray-400 font-medium mt-1 leading-relaxed max-w-sm">{item.desc}</p>
                      </div>
                    </div>
                    <button 
                      onClick={() => toggleSetting(item.key)}
                      className={`relative w-16 h-8 rounded-full transition-all duration-300 ${settings[item.key] ? 'bg-black' : 'bg-gray-200'}`}
                    >
                      <div className={`absolute top-1 left-1 w-6 h-6 bg-white rounded-full transition-all duration-300 transform ${settings[item.key] ? 'translate-x-8' : ''}`}></div>
                    </button>
                  </div>
                ))}
              </div>
            </section>

            <div className="h-px bg-gray-100"></div>

            {/* Content Filtering */}
            <section>
              <div className="flex items-center space-x-3 mb-8">
                <Filter size={20} className="text-black" />
                <h3 className="text-sm font-black uppercase tracking-widest text-black">Content Restrictions</h3>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {[
                  { key: 'social_media_block', label: 'Social Media', desc: 'Restrict Facebook, X, Instagram, etc.', icon: <Globe /> },
                  { key: 'streaming_block', label: 'Entertainment', desc: 'Block Netflix, YouTube, Twitch, etc.', icon: <Activity /> }
                ].map((item) => (
                  <div key={item.key} className="p-8 bg-gray-50 rounded-[2.5rem] border border-gray-100 flex flex-col justify-between h-48">
                    <div className="flex justify-between items-start">
                       <div className="p-3 bg-white rounded-xl text-black shadow-sm">
                          {item.icon}
                       </div>
                       <button 
                        onClick={() => toggleSetting(item.key)}
                        className={`relative w-12 h-6 rounded-full transition-all duration-300 ${settings[item.key] ? 'bg-black' : 'bg-gray-200'}`}
                      >
                        <div className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-all duration-300 transform ${settings[item.key] ? 'translate-x-6' : ''}`}></div>
                      </button>
                    </div>
                    <div>
                       <h4 className="text-xs font-black uppercase tracking-tight mb-1">{item.label}</h4>
                       <p className="text-[9px] text-gray-400 font-bold leading-tight">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <div className="h-px bg-gray-100"></div>

            {/* System Resources */}
            <section>
               <div className="flex items-center space-x-3 mb-8">
                <Database size={20} className="text-black" />
                <h3 className="text-sm font-black uppercase tracking-widest text-black">Resource Allocation</h3>
              </div>
              
              <div className="p-8 bg-gray-900 text-white rounded-[2.5rem] shadow-2xl relative overflow-hidden">
                 <div className="relative z-10">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                       <div>
                          <h4 className="text-sm font-black uppercase tracking-widest italic mb-2">Global Bandwidth Cap</h4>
                          <p className="text-xs text-gray-500 font-medium">Limit maximum data transfer per user session.</p>
                       </div>
                       <div className="flex items-center space-x-4">
                          <input 
                            type="text" 
                            className="w-24 px-4 py-3 bg-gray-800 border border-gray-700 rounded-xl text-center font-black text-white outline-none focus:border-white transition-all"
                            value={settings.bandwidth_limit}
                            onChange={(e) => setSettings({...settings, bandwidth_limit: e.target.value})}
                          />
                          <span className="text-[10px] font-black uppercase tracking-widest text-gray-500">MB / Hour</span>
                       </div>
                    </div>
                 </div>
                 <div className="absolute top-0 right-0 w-32 h-full bg-gradient-to-l from-white/5 to-transparent"></div>
              </div>
            </section>

            <div className="pt-8 flex justify-center">
              <button 
                onClick={handleSave}
                disabled={isSaving}
                className="group flex items-center justify-center space-x-4 px-12 py-6 bg-black text-white rounded-3xl font-black uppercase tracking-[0.2em] text-xs hover:bg-gray-800 hover:scale-105 transition-all shadow-[0_20px_50px_rgba(0,0,0,0.3)]"
              >
                {isSaving ? <RefreshCw className="animate-spin" size={18} /> : <Save size={18} className="group-hover:rotate-12 transition-transform" />}
                <span>Synchronize Policy</span>
              </button>
            </div>
          </div>
        </div>

        {/* Audit Note */}
        <div className="mt-12 flex flex-col items-center text-center">
           <div className="flex items-center space-x-2 mb-4">
              <Info size={16} className="text-gray-300" />
              <p className="text-[9px] font-black uppercase tracking-[0.2em] text-gray-400">Governance Audit Trail Active</p>
           </div>
           <p className="text-xs text-gray-400 font-medium max-w-md italic">
             All policy changes are logged with the administrative timestamp and enforced at the protocol level by the IWACS Proxy Engine.
           </p>
        </div>
      </div>
    </div>
  );
};

export default Settings;