import React, { useState, useEffect } from 'react';
import { Target, Zap, Server, ShieldAlert, Settings, Cpu, Network } from 'lucide-react';
import CyberCard from '../components/CyberCard';
import Terminal from '../components/Terminal';
import ProgressBar from '../components/ProgressBar';
import RiskGauge from '../components/RiskGauge';
import NetworkMap from '../components/NetworkMap';
import { useToast } from '../components/Toast';

const inputStyle = {
  width: '100%', boxSizing: 'border-box',
  background: 'rgba(0,0,0,0.5)', border: '1px solid rgba(0,255,65,0.3)',
  borderRadius: 6, padding: '8px 12px', color: '#00ff41',
  fontFamily: 'monospace', fontSize: 13, outline: 'none',
};

const PRESETS = [
  { label: 'Quick', ports: '21,22,23,25,53,80,110,143,443,445,3306,3389,8080', speed: 'fast' },
  { label: 'Full', ports: '1-65535', speed: 'fast' },
  { label: 'Web', ports: '80,443,8080,8443,8888,3000,5000', speed: 'fast' },
  { label: 'Stealth', ports: '1-1000', speed: 'normal' },
];

const Scanner = () => {
  const [target, setTarget] = useState('');
  const [ports, setPorts] = useState('1-1000');
  const [speed, setSpeed] = useState('fast');
  const [isScanning, setIsScanning] = useState(false);
  const [logs, setLogs] = useState([]);
  const [results, setResults] = useState(null);
  const [progress, setProgress] = useState({ percent: 0, scanned: 0, total: 0 });
  const [ws, setWs] = useState(null);
  const { toasts, addToast, removeToast, Toast } = useToast();

  useEffect(() => {
    const saved = localStorage.getItem('cyberConfig');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.default_ports) setPorts(parsed.default_ports);
        if (parsed.default_speed) setSpeed(parsed.default_speed);
      } catch {}
    }
  }, []);

  useEffect(() => () => ws?.close(), [ws]);

  const applyPreset = (preset) => { setPorts(preset.ports); setSpeed(preset.speed); };

  const startScan = (e) => {
    e.preventDefault();
    if (!target.trim()) return;
    setLogs([]); setResults(null); setIsScanning(true);
    setProgress({ percent: 0, scanned: 0, total: 0 });

    const clientId = Math.random().toString(36).substring(7);
    const websocket = new WebSocket(`ws://localhost:8000/ws/scan/${clientId}`);

    websocket.onopen = () => {
      websocket.send(JSON.stringify({ target: target.trim(), ports, speed }));
      addToast(`Scanning ${target}...`, 'info');
    };

    websocket.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === 'log') {
        setLogs(prev => [...prev, data]);
        if (data.level === 'OPEN') addToast(data.message, 'open', 2500);
        if (data.level === 'ERROR') addToast(data.message, 'error');
      } else if (data.type === 'progress') {
        setProgress({ percent: data.percent, scanned: data.scanned, total: data.total });
      } else if (data.type === 'result') {
        setResults(data.data);
        setIsScanning(false);
        setProgress({ percent: 100, scanned: data.data.total_scanned, total: data.data.total_scanned });
        websocket.close();
        addToast(`Scan complete! ${data.data.open_ports.length} open ports found.`, 'info', 5000);
        try {
          const existing = JSON.parse(localStorage.getItem('cyberScans') || '[]');
          localStorage.setItem('cyberScans', JSON.stringify(
            [...existing, { ...data.data, timestamp: new Date().toISOString() }]
          ));
        } catch {}
      }
    };

    websocket.onerror = () => {
      setLogs(prev => [...prev, { level: 'ERROR', message: 'WebSocket failed. Is the backend running on port 8000?', timestamp: new Date().toLocaleTimeString() }]);
      setIsScanning(false);
      addToast('Connection failed. Check backend.', 'error');
    };

    setWs(websocket);
  };

  const riskData = results?.risk || { score: 0, level: 'N/A', color: '#6b7280', factors: [] };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <Toast toasts={toasts} removeToast={removeToast} />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 style={{ margin: 0, fontSize: 26, fontWeight: 'bold', color: '#00ff41', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          ⚡ Active Scanner
        </h1>
        <div style={{ display: 'flex', gap: 8 }}>
          {PRESETS.map(p => (
            <button key={p.label} onClick={() => applyPreset(p)} style={{
              padding: '5px 12px', borderRadius: 6, border: '1px solid rgba(0,255,65,0.3)',
              background: 'rgba(0,255,65,0.06)', color: '#00ff41', fontFamily: 'monospace',
              fontSize: 11, cursor: 'pointer', textTransform: 'uppercase', letterSpacing: '0.05em',
            }}>{p.label}</button>
          ))}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: 16 }}>
        {/* Config */}
        <CyberCard title="Configuration" icon={Settings} delay={0.1}>
          <form onSubmit={startScan} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <label style={{ fontSize: 10, color: 'rgba(0,255,65,0.6)', textTransform: 'uppercase', display: 'block', marginBottom: 4 }}>Target IP / Domain</label>
              <input style={inputStyle} value={target} onChange={e => setTarget(e.target.value)} placeholder="192.168.1.1 or scanme.nmap.org" required />
            </div>
            <div>
              <label style={{ fontSize: 10, color: 'rgba(0,255,65,0.6)', textTransform: 'uppercase', display: 'block', marginBottom: 4 }}>Port Range</label>
              <input style={inputStyle} value={ports} onChange={e => setPorts(e.target.value)} placeholder="1-1000 or 21,22,80,443" />
            </div>
            <div>
              <label style={{ fontSize: 10, color: 'rgba(0,255,65,0.6)', textTransform: 'uppercase', display: 'block', marginBottom: 4 }}>Speed</label>
              <select style={{ ...inputStyle, appearance: 'none' }} value={speed} onChange={e => setSpeed(e.target.value)}>
                <option value="normal">Normal (T3)</option>
                <option value="fast">Fast (T4)</option>
                <option value="insane">Insane (T5)</option>
              </select>
            </div>
            <button type="submit" disabled={isScanning} style={{
              marginTop: 6, padding: '10px', borderRadius: 6, fontFamily: 'monospace',
              fontSize: 13, fontWeight: 'bold', textTransform: 'uppercase', cursor: isScanning ? 'not-allowed' : 'pointer',
              display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8, transition: 'all 0.3s',
              background: isScanning ? 'rgba(0,255,65,0.04)' : 'rgba(0,255,65,0.1)',
              border: isScanning ? '1px solid rgba(0,255,65,0.15)' : '1px solid #00ff41',
              color: isScanning ? 'rgba(0,255,65,0.35)' : '#00ff41',
              boxShadow: isScanning ? 'none' : '0 0 10px rgba(0,255,65,0.2)',
            }}>
              {isScanning ? <><Zap size={15} style={{ animation: 'spin 0.8s linear infinite' }} /><span>Scanning...</span></> : <><Target size={15} /><span>Initiate Scan</span></>}
            </button>
          </form>
          {isScanning && <ProgressBar {...progress} />}
          <style>{`@keyframes spin { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }`}</style>
        </CyberCard>

        {/* Terminal */}
        <CyberCard title="Terminal Output" icon={Server} delay={0.2}>
          <Terminal logs={logs} />
        </CyberCard>
      </div>

      {/* Results */}
      {results && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 220px', gap: 16 }}>
            {/* Open Ports */}
            <CyberCard title={`Open Ports (${results.open_ports.length})`} icon={Network} delay={0.3}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5, maxHeight: 280, overflowY: 'auto' }}>
                {results.open_ports.length === 0
                  ? <div style={{ color: '#6b7280' }}>No open ports found.</div>
                  : results.open_ports.map(p => {
                      const svc = results.services[p] || results.services[String(p)] || {};
                      const critical = [21,23,445,3389,1433,3306].includes(p);
                      const c = critical ? '#ff003c' : '#00ff41';
                      return (
                        <div key={p} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 10px', background: 'rgba(0,0,0,0.4)', border: `1px solid ${c}22`, borderRadius: 5 }}>
                          <span style={{ color: c, fontFamily: 'monospace', fontWeight: 'bold' }}>{p}/tcp</span>
                          <span style={{ color: '#9ca3af', fontSize: 11, textTransform: 'uppercase' }}>{svc.name || 'unknown'}</span>
                          {svc.banner && <span style={{ color: '#4b5563', fontSize: 10, maxWidth: 80, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={svc.banner}>{svc.banner.slice(0, 15)}...</span>}
                        </div>
                      );
                    })}
              </div>
            </CyberCard>

            {/* Vulnerabilities */}
            <CyberCard title={`Vulnerabilities (${results.vulnerabilities?.length || 0})`} icon={ShieldAlert} delay={0.4}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 280, overflowY: 'auto' }}>
                {!results.vulnerabilities?.length
                  ? <div style={{ color: '#6b7280' }}>✓ No known vulnerabilities detected.</div>
                  : results.vulnerabilities.map((v, i) => (
                      <div key={i} style={{ padding: '8px 12px', background: 'rgba(255,0,60,0.07)', border: '1px solid rgba(255,0,60,0.35)', borderRadius: 6 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                          <span style={{ color: '#ff003c', fontWeight: 'bold', fontFamily: 'monospace', fontSize: 13 }}>Port {v.port} ({v.service})</span>
                          <span style={{ background: '#ff003c', color: '#000', fontSize: 10, padding: '2px 6px', borderRadius: 3, fontWeight: 'bold' }}>{v.risk}</span>
                        </div>
                        <p style={{ margin: 0, color: '#9ca3af', fontSize: 11 }}>{v.description}</p>
                      </div>
                    ))}
              </div>
            </CyberCard>

            {/* Risk Gauge */}
            <CyberCard title="AI Risk Score" icon={Cpu} delay={0.5}>
              <RiskGauge score={riskData.score} level={riskData.level} color={riskData.color} factors={riskData.factors} />
            </CyberCard>
          </div>

          {/* Network Map */}
          <CyberCard title="Network Port Map" delay={0.6} style={{ minHeight: 380 }}>
            <NetworkMap target={results.target} openPorts={results.open_ports} services={results.services} />
          </CyberCard>
        </div>
      )}
    </div>
  );
};

export default Scanner;
