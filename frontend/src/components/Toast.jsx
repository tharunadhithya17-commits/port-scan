import React, { useEffect, useState } from 'react';

const Toast = ({ toasts, removeToast }) => (
  <div style={{ position:'fixed', top:20, right:20, zIndex:9999, display:'flex', flexDirection:'column', gap:8 }}>
    {toasts.map(t => (
      <div key={t.id} onClick={() => removeToast(t.id)} style={{
        padding:'10px 16px', borderRadius:8, cursor:'pointer',
        fontFamily:'monospace', fontSize:13, maxWidth:320,
        display:'flex', alignItems:'center', gap:10,
        animation:'slideIn 0.3s ease',
        background: t.type === 'open' ? 'rgba(0,255,65,0.15)' :
                    t.type === 'error' ? 'rgba(255,0,60,0.15)' : 'rgba(0,240,255,0.12)',
        border: `1px solid ${t.type === 'open' ? '#00ff41' : t.type === 'error' ? '#ff003c' : '#00f0ff'}`,
        color: t.type === 'open' ? '#00ff41' : t.type === 'error' ? '#ff003c' : '#00f0ff',
        boxShadow: `0 0 12px ${t.type === 'open' ? 'rgba(0,255,65,0.3)' : t.type === 'error' ? 'rgba(255,0,60,0.3)' : 'rgba(0,240,255,0.3)'}`,
      }}>
        <span style={{ fontSize:16 }}>{t.type === 'open' ? '🔓' : t.type === 'error' ? '⚠️' : 'ℹ️'}</span>
        <span>{t.message}</span>
      </div>
    ))}
    <style>{`@keyframes slideIn { from { opacity:0; transform:translateX(40px); } to { opacity:1; transform:translateX(0); } }`}</style>
  </div>
);

export const useToast = () => {
  const [toasts, setToasts] = useState([]);

  const addToast = (message, type = 'info', duration = 3500) => {
    const id = Date.now() + Math.random();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), duration);
  };

  const removeToast = (id) => setToasts(prev => prev.filter(t => t.id !== id));

  return { toasts, addToast, removeToast, Toast };
};

export default Toast;
