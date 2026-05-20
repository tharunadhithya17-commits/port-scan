import React, { useState } from 'react';
import { Database, Search, Globe, MapPin, Network, Layers } from 'lucide-react';
import axios from 'axios';
import CyberCard from '../components/CyberCard';

const inputStyle = { width: '100%', boxSizing: 'border-box', background: 'rgba(0,0,0,0.5)', border: '1px solid rgba(0,240,255,0.3)', borderRadius: 6, padding: '10px 14px', color: '#00f0ff', fontFamily: 'monospace', fontSize: 13, outline: 'none' };

const Recon = () => {
  const [domain, setDomain] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [results, setResults] = useState(null);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('recon');

  // Subdomain state
  const [subdomains, setSubdomains] = useState([]);
  const [isSubScanning, setIsSubScanning] = useState(false);
  const [subWs, setSubWs] = useState(null);

  const performRecon = async (e) => {
    e.preventDefault();
    if (!domain.trim()) return;
    setIsScanning(true); setResults(null); setError(null);
    try {
      const res = await axios.post('http://localhost:8000/api/recon', { domain: domain.trim() }, { timeout: 30000 });
      setResults(res.data);
    } catch {
      setError('Recon failed. Check that the backend is running.');
    } finally { setIsScanning(false); }
  };

  const startSubdomainScan = () => {
    if (!domain.trim() || isSubScanning) return;
    setSubdomains([]); setIsSubScanning(true);
    const clientId = Math.random().toString(36).substring(7);
    const ws = new WebSocket(`ws://localhost:8000/ws/subdomains/${clientId}`);
    ws.onopen = () => ws.send(JSON.stringify({ domain: domain.trim() }));
    ws.onmessage = (e) => {
      const d = JSON.parse(e.data);
      if (d.type === 'subdomain') setSubdomains(prev => [...prev, d]);
      else if (d.type === 'subdomain_complete') { setSubdomains(d.results); setIsSubScanning(false); ws.close(); }
    };
    ws.onerror = () => setIsSubScanning(false);
    setSubWs(ws);
  };

  const tabs = [
    { id: 'recon', label: '🔍 Recon', icon: Database },
    { id: 'subdomains', label: '🌐 Subdomains', icon: Layers },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <h1 style={{ margin: 0, fontSize: 26, fontWeight: 'bold', color: '#00f0ff', textTransform: 'uppercase' }}>🛰️ Reconnaissance Center</h1>

      <CyberCard>
        <div style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
          {tabs.map(t => (
            <button key={t.id} onClick={() => setActiveTab(t.id)} style={{
              padding: '7px 18px', borderRadius: 6, fontFamily: 'monospace', fontSize: 12,
              cursor: 'pointer', textTransform: 'uppercase', letterSpacing: '0.05em', transition: 'all 0.2s',
              background: activeTab === t.id ? 'rgba(0,240,255,0.15)' : 'transparent',
              border: activeTab === t.id ? '1px solid #00f0ff' : '1px solid rgba(0,240,255,0.2)',
              color: activeTab === t.id ? '#00f0ff' : '#6b7280',
              boxShadow: activeTab === t.id ? '0 0 10px rgba(0,240,255,0.2)' : 'none',
            }}>{t.label}</button>
          ))}
        </div>

        {activeTab === 'recon' && (
          <form onSubmit={performRecon} style={{ display: 'flex', gap: 12 }}>
            <input style={{ ...inputStyle, flex: 1 }} value={domain} onChange={e => setDomain(e.target.value)} placeholder="Target domain (e.g. google.com)" />
            <button type="submit" disabled={isScanning} style={{
              padding: '10px 24px', borderRadius: 6, fontFamily: 'monospace', fontWeight: 'bold',
              textTransform: 'uppercase', cursor: isScanning ? 'not-allowed' : 'pointer', whiteSpace: 'nowrap',
              background: isScanning ? 'rgba(0,240,255,0.04)' : 'rgba(0,240,255,0.1)',
              border: isScanning ? '1px solid rgba(0,240,255,0.15)' : '1px solid #00f0ff',
              color: isScanning ? 'rgba(0,240,255,0.35)' : '#00f0ff', transition: 'all 0.3s',
            }}>{isScanning ? 'Analyzing...' : 'Execute'}</button>
          </form>
        )}

        {activeTab === 'subdomains' && (
          <div style={{ display: 'flex', gap: 12 }}>
            <input style={{ ...inputStyle, flex: 1 }} value={domain} onChange={e => setDomain(e.target.value)} placeholder="Target domain (e.g. example.com)" />
            <button onClick={startSubdomainScan} disabled={isSubScanning} style={{
              padding: '10px 24px', borderRadius: 6, fontFamily: 'monospace', fontWeight: 'bold',
              textTransform: 'uppercase', cursor: isSubScanning ? 'not-allowed' : 'pointer',
              background: isSubScanning ? 'rgba(0,240,255,0.04)' : 'rgba(0,240,255,0.1)',
              border: isSubScanning ? '1px solid rgba(0,240,255,0.15)' : '1px solid #00f0ff',
              color: isSubScanning ? 'rgba(0,240,255,0.35)' : '#00f0ff',
            }}>{isSubScanning ? 'Scanning...' : 'Find Subdomains'}</button>
          </div>
        )}
        {error && <div style={{ marginTop: 10, color: '#ff003c', fontSize: 12 }}>{error}</div>}
      </CyberCard>

      {/* Subdomain results */}
      {activeTab === 'subdomains' && (
        <CyberCard title={`Subdomains Found (${subdomains.length})`} icon={Layers}>
          {isSubScanning && <div style={{ color: '#00f0ff', fontSize: 13, marginBottom: 12, animation: 'pulse 1s infinite' }}>⟳ Enumerating subdomains...</div>}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px,1fr))', gap: 8, maxHeight: 400, overflowY: 'auto' }}>
            {subdomains.length === 0 && !isSubScanning && <div style={{ color: '#6b7280' }}>No subdomains found yet. Run a scan above.</div>}
            {subdomains.map((s, i) => (
              <div key={i} style={{ padding: '8px 12px', background: 'rgba(0,240,255,0.05)', border: '1px solid rgba(0,240,255,0.2)', borderRadius: 6 }}>
                <div style={{ color: '#00f0ff', fontFamily: 'monospace', fontSize: 13, marginBottom: 2 }}>{s.subdomain}</div>
                <div style={{ color: '#6b7280', fontSize: 11 }}>{s.ip}</div>
              </div>
            ))}
          </div>
        </CyberCard>
      )}

      {/* Recon results */}
      {activeTab === 'recon' && results && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <CyberCard title="Network Overview" icon={Network} delay={0.1}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <p style={{ margin: '0 0 4px', fontSize: 10, color: '#6b7280', textTransform: 'uppercase' }}>Resolved IP</p>
                <div style={{ fontSize: 18, color: '#00ff41', fontFamily: 'monospace', background: 'rgba(0,0,0,0.4)', padding: '6px 12px', borderRadius: 4, display: 'inline-block', border: '1px solid rgba(0,255,65,0.2)' }}>{results.ip || 'Unknown'}</div>
              </div>
              {results.dns_records && (
                <div>
                  <p style={{ margin: '0 0 8px', fontSize: 10, color: '#6b7280', textTransform: 'uppercase' }}>DNS Records</p>
                  {Object.entries(results.dns_records).filter(([, v]) => v?.length > 0).map(([type, vals]) => (
                    <div key={type} style={{ background: 'rgba(0,0,0,0.3)', padding: '6px 10px', borderRadius: 4, marginBottom: 5 }}>
                      <span style={{ color: '#00f0ff', fontWeight: 'bold', marginRight: 8, fontSize: 12 }}>{type}:</span>
                      <span style={{ color: '#9ca3af', fontSize: 11 }}>{vals.slice(0, 2).join(', ')}{vals.length > 2 ? ` +${vals.length - 2} more` : ''}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </CyberCard>

          <CyberCard title="Geolocation Intel" icon={MapPin} delay={0.2}>
            {results.geoip?.status === 'success' ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {[['Country', `${results.geoip.country} (${results.geoip.countryCode})`, '#00f0ff'],
                  ['City', `${results.geoip.city}, ${results.geoip.regionName}`, '#d1d5db'],
                  ['ISP', results.geoip.isp, '#d1d5db'],
                  ['Org', results.geoip.org, '#d1d5db'],
                  ['Coordinates', `${results.geoip.lat}, ${results.geoip.lon}`, '#d1d5db'],
                  ['Timezone', results.geoip.timezone, '#d1d5db'],
                ].map(([k, v, c]) => (
                  <div key={k} style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #1f2937', paddingBottom: 8, fontSize: 13 }}>
                    <span style={{ color: '#6b7280' }}>{k}</span>
                    <span style={{ color: c, fontFamily: 'monospace', textAlign: 'right', maxWidth: 180 }}>{v}</span>
                  </div>
                ))}
              </div>
            ) : <div style={{ color: '#6b7280' }}>No geolocation data available.</div>}
          </CyberCard>

          <CyberCard title="WHOIS Information" icon={Globe} delay={0.3} style={{ gridColumn: '1 / -1' }}>
            {results.whois && Object.keys(results.whois).length > 0 ? (
              <div style={{ background: 'rgba(0,0,0,0.5)', padding: 14, borderRadius: 6, maxHeight: 220, overflowY: 'auto', border: '1px solid #1f2937' }}>
                <pre style={{ margin: 0, fontSize: 11, color: '#9ca3af', whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
                  {JSON.stringify(results.whois, null, 2)}
                </pre>
              </div>
            ) : <div style={{ color: '#6b7280' }}>No WHOIS data retrieved.</div>}
          </CyberCard>
        </div>
      )}
      <style>{`@keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.5} }`}</style>
    </div>
  );
};

export default Recon;
