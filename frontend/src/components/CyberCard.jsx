import React from 'react';
import { motion } from 'framer-motion';

const CyberCard = ({ children, className = '', title, icon: Icon, delay = 0 }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.5, delay }}
    className={`relative overflow-hidden rounded-lg p-6 ${className}`}
    style={{
      background: 'rgba(10,10,15,0.7)',
      backdropFilter: 'blur(10px)',
      border: '1px solid rgba(0,255,65,0.3)',
      boxShadow: '0 4px 30px rgba(0,0,0,0.5)',
    }}
  >
    <div style={{ position:'absolute', top:0, left:0, width:8, height:8, borderTop:'2px solid #00ff41', borderLeft:'2px solid #00ff41' }} />
    <div style={{ position:'absolute', top:0, right:0, width:8, height:8, borderTop:'2px solid #00ff41', borderRight:'2px solid #00ff41' }} />
    <div style={{ position:'absolute', bottom:0, left:0, width:8, height:8, borderBottom:'2px solid #00ff41', borderLeft:'2px solid #00ff41' }} />
    <div style={{ position:'absolute', bottom:0, right:0, width:8, height:8, borderBottom:'2px solid #00ff41', borderRight:'2px solid #00ff41' }} />
    {title && (
      <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:16, paddingBottom:8, borderBottom:'1px solid rgba(0,255,65,0.2)' }}>
        {Icon && <Icon size={18} color="#00ff41" />}
        <h2 style={{ margin:0, fontSize:14, fontWeight:'bold', color:'#00ff41', textTransform:'uppercase', letterSpacing:'0.1em' }}>{title}</h2>
      </div>
    )}
    <div style={{ position:'relative', zIndex:10 }}>{children}</div>
  </motion.div>
);

export default CyberCard;
