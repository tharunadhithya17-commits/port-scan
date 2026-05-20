import React, { useState } from 'react';
import { Clock, Trash2, ChevronDown, ChevronUp, Download } from 'lucide-react';
import CyberCard from '../components/CyberCard';
import { exportJSON, exportCSV, exportHTML } from '../utils/exportUtils';

const History = () => {
  const [scans, setScans] = useState(() => {
    try { return JSON.parse(localStorage.getItem('cyberScans') || '[]').reverse(); } catch { return []; }
  });
  const [expanded, setExpanded] = useState(null);

  const clearHistory = () => {
    localStorage.removeItem('cyberScans');
    setScans([]);
  };

  const riskColor = (level) => ({ CRITICAL: '#ff003c', HIGH: '#f97316', MEDIUM: '#eab308', LOW: '#00ff41' }[level] || '#6b7280');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 style={{ margin: 0, fontSize: 26, fontWeight: 'bold', color: '#00ff41', textTransform: 'uppercase' }}>📋 Scan History</h1>
        <div style={{ display: 'flex', gap: 10 }}>
          <button onClick={() => exportCSV(scans.slice().reverse())} style={{ padding: '7px 14px', borderRadius: 6, border: '1px solid rgba(0,240,255,0.4)', background: 'rgba(0,240,255,0.08)', color: '#00f0ff', fontFamily: 'monospace', fontSize: 11, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Download size={13} /> CSV
          </button>
          <button onClick={() => exportJSON(scans.slice().reverse())} style={{ padding: '7px 14px', borderRadius: 6, border: '1px solid rgba(0,240,255,0.4)', background: 'rgba(0,240,255,0.08)', color: '#00f0ff', fontFamily: 'monospace', fontSize: 11, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Download size={13} /> JSON
          </button>
          <button onClick={() => exportHTML(scans.slice().reverse())} style={{ padding: '7px 14px', borderRadius: 6, border: '1px solid rgba(0,240,255,0.4)', background: 'rgba(0,240,255,0.08)', color: '#00f0ff', fontFamily: 'monospace', fontSize: 11, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Download size={13} /> HTML
          </button>
          {scans.length > 0 && (
            <button onClick={clearHistory} style={{ padding: '7px 14px', borderRadius: 6, border: '1px solid rgba(255,0,60,0.4)', background: 'rgba(255,0,60,0.08)', color: '#ff003c', fontFamily: 'monospace', fontSize: 11, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Trash2 size={13} /> Clear
            </button>
          )}
        </div>
      </div>

      {scans.length === 0 ? (
        <CyberCard>
          <div style={{ textAlign: 'center', padding: '60px 20px', color: '#4b5563' }}>
            <Clock size={40} style={{ marginBottom: 12, display: 'block', margin: '0 auto 12px' }} />
            <div style={{ fontSize: 14, textTransform: 'uppercase', letterSpacing: '0.1em' }}>No scan history yet</div>
            <div style={{ fontSize: 12, marginTop: 6 }}>Run a scan to see results here</div>
          </div>
        </CyberCard>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {scans.map((scan, i) => {
            const isOpen = expanded === i;
            const risk = scan.risk || {};
            const rc = riskColor(risk.level);
            return (
              <CyberCard key={i} delay={i * 0.04}>
                <div onClick={() => setExpanded(isOpen ? null : i)} style={{ cursor: 'pointer' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                      <span style={{ color: '#00ff41', fontFamily: 'monospace', fontWeight: 'bold', fontSize: 15 }}>{scan.target}</span>
                      <span style={{ fontSize: 11, color: '#6b7280' }}>{scan.open_ports?.length || 0} open ports</span>
                      <span style={{ fontSize: 11, color: '#ff003c' }}>{scan.vulnerabilities?.length || 0} vulns</span>
                      {risk.level && (
                        <span style={{ fontSize: 11, fontWeight: 'bold', color: rc, background: `${rc}18`, border: `1px solid ${rc}55`, padding: '2px 8px', borderRadius: 4 }}>
                          {risk.level} ({risk.score})
                        </span>
                      )}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <span style={{ fontSize: 11, color: '#4b5563' }}>{scan.timestamp ? new Date(scan.timestamp).toLocaleString() : ''}</span>
                      {isOpen ? <ChevronUp size={16} color="#6b7280" /> : <ChevronDown size={16} color="#6b7280" />}
                    </div>
                  </div>
                </div>

                {isOpen && (
                  <div style={{ marginTop: 16, paddingTop: 14, borderTop: '1px solid rgba(0,255,65,0.1)' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                      <div>
                        <div style={{ fontSize: 11, color: '#6b7280', textTransform: 'uppercase', marginBottom: 8 }}>Open Ports</div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                          {scan.open_ports?.map(p => {
                            const svc = scan.services?.[p] || scan.services?.[String(p)] || {};
                            return (
                              <span key={p} style={{ padding: '3px 8px', background: 'rgba(0,255,65,0.08)', border: '1px solid rgba(0,255,65,0.2)', borderRadius: 4, fontFamily: 'monospace', fontSize: 12, color: '#00ff41' }}>
                                {p} <span style={{ color: '#6b7280', fontSize: 10 }}>{svc.name}</span>
                              </span>
                            );
                          })}
                        </div>
                      </div>
                      <div>
                        <div style={{ fontSize: 11, color: '#6b7280', textTransform: 'uppercase', marginBottom: 8 }}>Vulnerabilities</div>
                        {scan.vulnerabilities?.length > 0
                          ? scan.vulnerabilities.map((v, vi) => (
                              <div key={vi} style={{ fontSize: 12, color: '#ff003c', marginBottom: 4 }}>⚠ Port {v.port} ({v.service}) — {v.description}</div>
                            ))
                          : <div style={{ color: '#6b7280', fontSize: 12 }}>✓ None detected</div>
                        }
                      </div>
                    </div>
                    <div style={{ marginTop: 12, display: 'flex', gap: 8 }}>
                      <button onClick={() => exportJSON(scan, `scan_${scan.target}`)} style={{ padding: '5px 12px', borderRadius: 5, border: '1px solid rgba(0,240,255,0.3)', background: 'rgba(0,240,255,0.07)', color: '#00f0ff', fontSize: 11, cursor: 'pointer', fontFamily: 'monospace', display: 'flex', alignItems: 'center', gap: 5 }}>
                        <Download size={12} /> Export JSON
                      </button>
                    </div>
                  </div>
                )}
              </CyberCard>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default History;
