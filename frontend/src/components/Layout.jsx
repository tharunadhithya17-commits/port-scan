import React from 'react';
import { NavLink } from 'react-router-dom';
import { Shield, Activity, Target, Database, Clock, Settings } from 'lucide-react';
import MatrixRain from './MatrixRain';

const navItems = [
  { name: 'Dashboard', path: '/', icon: Activity },
  { name: 'Scanner', path: '/scanner', icon: Target },
  { name: 'Recon', path: '/recon', icon: Database },
  { name: 'History', path: '/history', icon: Clock },
  { name: 'Settings', path: '/settings', icon: Settings },
];

const Layout = ({ children }) => (
  <div style={{ display: 'flex', height: '100vh', overflow: 'hidden', background: '#0a0a0c', color: '#d1d5db', fontFamily: 'monospace' }}>
    <MatrixRain />
    <aside style={{
      width: 220, display: 'flex', flexDirection: 'column', zIndex: 10, margin: 14,
      background: 'rgba(10,10,15,0.85)', backdropFilter: 'blur(16px)',
      border: '1px solid rgba(0,255,65,0.2)', borderRadius: 14,
      boxShadow: '0 0 30px rgba(0,255,65,0.08)',
    }}>
      {/* Logo */}
      <div style={{ padding: '20px 18px', borderBottom: '1px solid rgba(0,255,65,0.12)', display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{ position: 'relative' }}>
          <Shield size={26} color="#00ff41" />
          <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', width: 36, height: 36, borderRadius: '50%', background: 'rgba(0,255,65,0.08)', border: '1px solid rgba(0,255,65,0.2)', animation: 'ripple 2s infinite' }} />
        </div>
        <div>
          <div style={{ fontSize: 16, fontWeight: 'bold', color: '#00ff41', letterSpacing: '0.2em' }}>CYBER X</div>
          <div style={{ fontSize: 9, color: 'rgba(0,255,65,0.4)', letterSpacing: '0.15em', textTransform: 'uppercase' }}>v2.0 Advanced</div>
        </div>
      </div>

      <nav style={{ flex: 1, padding: '14px 10px', display: 'flex', flexDirection: 'column', gap: 4 }}>
        {navItems.map(item => (
          <NavLink key={item.name} to={item.path} end={item.path === '/'} style={({ isActive }) => ({
            display: 'flex', alignItems: 'center', gap: 10, padding: '9px 12px',
            borderRadius: 8, textDecoration: 'none', fontSize: 12, fontWeight: '600',
            textTransform: 'uppercase', letterSpacing: '0.07em', transition: 'all 0.2s',
            color: isActive ? '#00ff41' : '#6b7280',
            background: isActive ? 'rgba(0,255,65,0.1)' : 'transparent',
            border: isActive ? '1px solid rgba(0,255,65,0.35)' : '1px solid transparent',
            boxShadow: isActive ? 'inset 0 0 12px rgba(0,255,65,0.15), 0 0 8px rgba(0,255,65,0.1)' : 'none',
          })}>
            <item.icon size={15} />
            {item.name}
          </NavLink>
        ))}
      </nav>

      {/* Status footer */}
      <div style={{ padding: '12px 16px', borderTop: '1px solid rgba(0,255,65,0.1)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 10, color: 'rgba(0,255,65,0.5)', textTransform: 'uppercase' }}>
          <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#00ff41', display: 'inline-block', animation: 'pulse 1.5s infinite', boxShadow: '0 0 6px #00ff41' }} />
          System Online
        </div>
        <div style={{ marginTop: 6, fontSize: 9, color: '#374151' }}>API: localhost:8000</div>
      </div>
    </aside>

    <main style={{ flex: 1, zIndex: 10, padding: '14px 14px 14px 0', display: 'flex', flexDirection: 'column' }}>
      <div style={{
        flex: 1, overflowY: 'auto', padding: 28,
        background: 'rgba(10,10,15,0.75)', backdropFilter: 'blur(16px)',
        border: '1px solid rgba(0,255,65,0.1)', borderRadius: 14,
        boxShadow: '0 0 30px rgba(0,0,0,0.5)',
      }}>
        {children}
      </div>
    </main>
    <style>{`
      @keyframes ripple { 0%,100%{transform:translate(-50%,-50%) scale(1);opacity:0.4} 50%{transform:translate(-50%,-50%) scale(1.4);opacity:0} }
      @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.4} }
    `}</style>
  </div>
);

export default Layout;
