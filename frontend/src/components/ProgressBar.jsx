import React from 'react';

const ProgressBar = ({ percent = 0, scanned = 0, total = 0 }) => (
  <div style={{ marginTop:12 }}>
    <div style={{ display:'flex', justifyContent:'space-between', fontSize:11, color:'#6b7280', marginBottom:6, fontFamily:'monospace', textTransform:'uppercase' }}>
      <span>Scanning... {scanned}/{total} ports</span>
      <span style={{ color:'#00ff41' }}>{percent}%</span>
    </div>
    <div style={{ height:6, background:'rgba(255,255,255,0.06)', borderRadius:3, overflow:'hidden' }}>
      <div style={{
        height:'100%',
        width: `${percent}%`,
        background: 'linear-gradient(90deg, #00ff41, #00f0ff)',
        borderRadius:3,
        transition:'width 0.2s ease',
        boxShadow: '0 0 10px rgba(0,255,65,0.6)',
        position:'relative',
        overflow:'hidden',
      }}>
        <div style={{
          position:'absolute', top:0, left:'-100%', right:0, bottom:0,
          background:'linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent)',
          animation:'shimmer 1.2s infinite',
        }} />
      </div>
    </div>
    <style>{`@keyframes shimmer { 0% { left:-100%; } 100% { left:200%; } }`}</style>
  </div>
);

export default ProgressBar;
