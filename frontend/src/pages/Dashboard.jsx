import React, { useState, useEffect } from 'react';
import { Activity, ShieldCheck, AlertTriangle, Shield } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import CyberCard from '../components/CyberCard';

const COLORS = ['#00f0ff', '#00ff41', '#ff003c', '#ffaa00', '#a855f7', '#ec4899'];

const Dashboard = () => {
  const [stats, setStats] = useState([]);
  const [pieData, setPieData] = useState([]);
  const [lineData, setLineData] = useState([]);

  useEffect(() => {
    try {
      const scans = JSON.parse(localStorage.getItem('cyberScans') || '[]');
      let totalVulns = 0, secureHosts = 0, activeThreats = 0;
      const serviceCounts = {};
      const dateCounts = {};
      for (let i = 6; i >= 0; i--) {
        const d = new Date(); d.setDate(d.getDate() - i);
        dateCounts[d.toLocaleDateString('en-US', { weekday: 'short' })] = 0;
      }
      scans.forEach(scan => {
        if (scan.vulnerabilities?.length > 0) { totalVulns += scan.vulnerabilities.length; activeThreats++; } else { secureHosts++; }
        if (scan.services) Object.values(scan.services).forEach(srv => {
          const name = (srv.name || 'UNKNOWN').toUpperCase();
          serviceCounts[name] = (serviceCounts[name] || 0) + 1;
        });
        if (scan.timestamp) {
          const day = new Date(scan.timestamp).toLocaleDateString('en-US', { weekday: 'short' });
          if (dateCounts[day] !== undefined) dateCounts[day]++;
        }
      });
      setStats([
        { title: 'Total Scans', value: scans.length, icon: Activity, color: '#00f0ff' },
        { title: 'Vulnerabilities', value: totalVulns, icon: AlertTriangle, color: '#ff003c' },
        { title: 'Secure Hosts', value: secureHosts, icon: ShieldCheck, color: '#00ff41' },
        { title: 'Active Threats', value: activeThreats, icon: Shield, color: '#f97316' },
      ]);
      const pData = Object.entries(serviceCounts).map(([name, value], i) => ({ name, value, fill: COLORS[i % COLORS.length] }));
      setPieData(pData.length > 0 ? pData : [{ name: 'NO DATA', value: 1, fill: '#1f2937' }]);
      setLineData(Object.entries(dateCounts).map(([name, scans]) => ({ name, scans })));
    } catch (e) { console.error(e); }
  }, []);

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:24 }}>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
        <div>
          <h1 style={{ margin:0, fontSize:28, fontWeight:'bold', color:'#00ff41', textTransform:'uppercase', letterSpacing:'0.05em' }}>Command Center</h1>
          <p style={{ margin:'4px 0 0', fontSize:12, color:'#6b7280', textTransform:'uppercase', letterSpacing:'0.15em' }}>Live Scan Analytics</p>
        </div>
        <div style={{ padding:'8px 16px', background:'rgba(0,255,65,0.1)', border:'1px solid rgba(0,255,65,0.4)', borderRadius:8, color:'#00ff41', fontSize:13 }}>STATUS: OPTIMAL</div>
      </div>

      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(180px, 1fr))', gap:16 }}>
        {stats.map((s, i) => (
          <CyberCard key={i} delay={i * 0.1}>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
              <div>
                <p style={{ margin:'0 0 4px', fontSize:11, color:'#6b7280', textTransform:'uppercase' }}>{s.title}</p>
                <h3 style={{ margin:0, fontSize:36, fontWeight:'bold', color: s.color, fontFamily:'monospace' }}>{s.value}</h3>
              </div>
              <s.icon size={40} color={s.color} style={{ opacity:0.7 }} />
            </div>
          </CyberCard>
        ))}
      </div>

      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16, minHeight:360 }}>
        <CyberCard title="Service Distribution" delay={0.4} style={{ overflow:'hidden' }}>
          <div style={{ height:220, minHeight:220 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={55} outerRadius={80} paddingAngle={5} dataKey="value" stroke="none">
                  {pieData.map((e, i) => <Cell key={i} fill={e.fill} />)}
                </Pie>
                <Tooltip contentStyle={{ background:'rgba(10,10,15,0.95)', border:'1px solid #00ff41', color:'#00ff41' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div style={{ display:'flex', flexWrap:'wrap', gap:'8px 16px', marginTop:8, justifyContent:'center' }}>
            {pieData.map((e, i) => (
              <div key={i} style={{ display:'flex', alignItems:'center', gap:6, fontSize:11, color:'#9ca3af', textTransform:'uppercase' }}>
                <div style={{ width:10, height:10, borderRadius:'50%', background: e.fill }} />{e.name}
              </div>
            ))}
          </div>
        </CyberCard>

        <CyberCard title="Scan Activity (7 Days)" delay={0.5} style={{ overflow:'hidden' }}>
          <div style={{ height:280, minHeight:280 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={lineData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" vertical={false} />
                <XAxis dataKey="name" stroke="#4b5563" tick={{ fill:'#9ca3af', fontSize:12 }} />
                <YAxis stroke="#4b5563" tick={{ fill:'#9ca3af', fontSize:12 }} allowDecimals={false} />
                <Tooltip contentStyle={{ background:'rgba(10,10,15,0.95)', border:'1px solid #00f0ff', color:'#00f0ff' }} />
                <Line type="monotone" dataKey="scans" stroke="#00f0ff" strokeWidth={2} dot={{ fill:'#00f0ff', r:4 }} activeDot={{ r:7, fill:'#fff' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </CyberCard>
      </div>
    </div>
  );
};

export default Dashboard;
