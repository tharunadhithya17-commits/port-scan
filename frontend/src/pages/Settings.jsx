import React, { useState, useEffect } from 'react';
import { Settings as SettingsIcon, Globe, Shield, Zap, Trash2, Save, RefreshCw, Cpu, Monitor } from 'lucide-react';
import CyberCard from '../components/CyberCard';

const inputStyle = {
  width: '100%', boxSizing: 'border-box',
  background: 'rgba(0,0,0,0.4)', border: '1px solid rgba(0,255,65,0.2)',
  borderRadius: 6, padding: '10px 14px', color: '#00ff41',
  fontFamily: 'monospace', fontSize: 13, outline: 'none',
  transition: 'border-color 0.3s',
};

const Settings = () => {
  const [config, setConfig] = useState({
    api_url: 'http://localhost:8000',
    default_ports: '1-1000',
    default_speed: 'fast',
    matrix_speed: 30,
    theme_color: '#00ff41',
    auto_save: true,
    history_limit: 50
  });

  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState('');

  useEffect(() => {
    const saved = localStorage.getItem('cyberConfig');
    if (saved) {
      try { setConfig(prev => ({ ...prev, ...JSON.parse(saved) })); } catch {}
    }
  }, []);

  const handleSave = () => {
    setIsSaving(true);
    setSaveStatus('WRITING TO CMOS...');
    localStorage.setItem('cyberConfig', JSON.stringify(config));
    
    setTimeout(() => {
      setIsSaving(false);
      setSaveStatus('CONFIG SYNCED');
      setTimeout(() => setSaveStatus(''), 2000);
    }, 1200);
  };

  const clearHistory = () => {
    if (window.confirm('WIPE ALL SCAN LOGS? THIS ACTION IS IRREVERSIBLE.')) {
      localStorage.removeItem('cyberScans');
      alert('HISTORY PURGED');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 28, fontWeight: 'bold', color: '#00ff41', textTransform: 'uppercase' }}>⚙ System Configuration</h1>
          <p style={{ margin: '4px 0 0', fontSize: 11, color: '#4b5563', textTransform: 'uppercase', letterSpacing: '0.15em' }}>Hardware & Software Parameters</p>
        </div>
        <button onClick={handleSave} disabled={isSaving} style={{
          display: 'flex', alignItems: 'center', gap: 8, padding: '10px 24px',
          background: 'rgba(0,255,65,0.1)', border: '1px solid #00ff41', borderRadius: 8,
          color: '#00ff41', fontFamily: 'monospace', fontWeight: 'bold', cursor: 'pointer',
          transition: 'all 0.3s', boxShadow: '0 0 15px rgba(0,255,65,0.1)'
        }}>
          {isSaving ? <RefreshCw size={16} style={{ animation: 'spin 1s linear infinite' }} /> : <Save size={16} />}
          {saveStatus || 'SAVE CHANGES'}
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: 20 }}>
        {/* Network Settings */}
        <CyberCard title="Network Interface" icon={Globe} delay={0.1}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <label style={{ fontSize: 10, color: '#4b5563', textTransform: 'uppercase', display: 'block', marginBottom: 6 }}>Backend API Endpoint</label>
              <input style={inputStyle} value={config.api_url} onChange={e => setConfig({ ...config, api_url: e.target.value })} />
            </div>
            <div>
              <label style={{ fontSize: 10, color: '#4b5563', textTransform: 'uppercase', display: 'block', marginBottom: 6 }}>Proxy Gateway (Optional)</label>
              <input style={inputStyle} placeholder="socks5://127.0.0.1:9050" disabled />
            </div>
          </div>
        </CyberCard>

        {/* Scanner Defaults */}
        <CyberCard title="Scanner Engine" icon={Zap} delay={0.2}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div>
              <label style={{ fontSize: 10, color: '#4b5563', textTransform: 'uppercase', display: 'block', marginBottom: 6 }}>Default Port Range</label>
              <input style={inputStyle} value={config.default_ports} onChange={e => setConfig({ ...config, default_ports: e.target.value })} />
            </div>
            <div>
              <label style={{ fontSize: 10, color: '#4b5563', textTransform: 'uppercase', display: 'block', marginBottom: 6 }}>Default Profile</label>
              <select style={{ ...inputStyle, appearance: 'none' }} value={config.default_speed} onChange={e => setConfig({ ...config, default_speed: e.target.value })}>
                <option value="normal">NORMAL (STABLE)</option>
                <option value="fast">FAST (AGGRESSIVE)</option>
                <option value="insane">INSANE (NOISY)</option>
              </select>
            </div>
          </div>
        </CyberCard>

        {/* UI Preferences */}
        <CyberCard title="Neural Interface (UI)" icon={Monitor} delay={0.3}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 12, color: '#d1d5db' }}>Matrix Rain Speed</span>
              <input type="range" min="10" max="100" value={config.matrix_speed} onChange={e => setConfig({ ...config, matrix_speed: parseInt(e.target.value) })} style={{ width: 120, accentColor: '#00ff41' }} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 12, color: '#d1d5db' }}>Neon Core Theme</span>
              <div style={{ display: 'flex', gap: 8 }}>
                {['#00ff41', '#00f0ff', '#f97316', '#a855f7'].map(c => (
                  <div key={c} onClick={() => setConfig({ ...config, theme_color: c })} style={{
                    width: 20, height: 20, borderRadius: '50%', background: c,
                    cursor: 'pointer', border: config.theme_color === c ? '2px solid #fff' : 'none',
                    boxShadow: config.theme_color === c ? `0 0 8px ${c}` : 'none'
                  }} />
                ))}
              </div>
            </div>
          </div>
        </CyberCard>

        {/* Security & Data */}
        <CyberCard title="Data Persistence" icon={Shield} delay={0.4}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: 12, color: '#d1d5db' }}>Auto-Save Results</div>
                <div style={{ fontSize: 10, color: '#4b5563' }}>Persist scan data to LocalStorage</div>
              </div>
              <input type="checkbox" checked={config.auto_save} onChange={e => setConfig({ ...config, auto_save: e.target.checked })} />
            </div>
            <div style={{ borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: 16 }}>
              <button onClick={clearHistory} style={{
                width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                padding: '10px', background: 'rgba(255,0,60,0.1)', border: '1px solid #ff003c',
                borderRadius: 6, color: '#ff003c', fontFamily: 'monospace', fontSize: 12, cursor: 'pointer'
              }}>
                <Trash2 size={14} /> PURGE SYSTEM HISTORY
              </button>
            </div>
          </div>
        </CyberCard>
      </div>

      {/* Advanced Debug Info */}
      <CyberCard title="Hardware Info" icon={Cpu} delay={0.5}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 20 }}>
          {[
            { label: 'OS ARCH', value: navigator.platform },
            { label: 'ENGINE', value: navigator.vendor },
            { label: 'CORES', value: navigator.hardwareConcurrency },
            { label: 'MEM_SIG', value: '0x' + Math.random().toString(16).slice(2, 10).toUpperCase() }
          ].map(h => (
            <div key={h.label}>
              <div style={{ fontSize: 9, color: '#4b5563', textTransform: 'uppercase' }}>{h.label}</div>
              <div style={{ fontSize: 14, color: '#00ff41', fontFamily: 'monospace', marginTop: 2 }}>{h.value}</div>
            </div>
          ))}
        </div>
      </CyberCard>

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        input[type="checkbox"] {
          appearance: none; width: 40px; height: 20px; background: rgba(255,255,255,0.1);
          border-radius: 10px; position: relative; cursor: pointer; transition: background 0.3s;
        }
        input[type="checkbox"]:checked { background: rgba(0,255,65,0.3); }
        input[type="checkbox"]::after {
          content: ''; position: absolute; top: 2px; left: 2px; width: 16px; height: 16px;
          background: #fff; border-radius: 50%; transition: transform 0.3s;
        }
        input[type="checkbox"]:checked::after { transform: translateX(20px); background: #00ff41; }
      `}</style>
    </div>
  );
};

export default Settings;
