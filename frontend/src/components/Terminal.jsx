import React, { useEffect, useRef } from 'react';

const Terminal = ({ logs }) => {
  const endRef = useRef(null);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [logs]);

  const getColor = (level) => {
    if (level === 'OPEN') return '#00ff41';
    if (level === 'CLOSED') return '#4b5563';
    if (level === 'ERROR') return '#ff003c';
    return '#00f0ff';
  };

  return (
    <div style={{
      background: 'rgba(0,0,0,0.85)', border: '1px solid rgba(0,255,65,0.3)',
      borderRadius: 8, padding: 16, fontFamily: 'monospace', fontSize: 13,
      height: 320, overflowY: 'auto', boxShadow: 'inset 0 0 10px rgba(0,255,65,0.1)'
    }}>
      <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:8, paddingBottom:8, borderBottom:'1px solid rgba(0,255,65,0.15)', fontSize:11, color:'rgba(0,255,65,0.6)', textTransform:'uppercase' }}>
        <span style={{ width:8, height:8, borderRadius:'50%', background:'#00ff41', display:'inline-block', animation:'pulse 1s infinite' }} />
        Live Terminal Output
      </div>
      {logs.length === 0 && <div style={{ color:'#374151', fontStyle:'italic' }}>Waiting for scan to start...</div>}
      {logs.map((log, i) => (
        <div key={i} style={{ display:'flex', marginBottom:2 }}>
          <span style={{ color:'#4b5563', marginRight:10 }}>[{log.timestamp}]</span>
          <span style={{ color: getColor(log.level), marginRight:8, minWidth:56 }}>[{log.level}]</span>
          <span style={{ color:'#d1d5db' }}>{log.message}</span>
        </div>
      ))}
      <div ref={endRef} />
    </div>
  );
};

export default Terminal;
