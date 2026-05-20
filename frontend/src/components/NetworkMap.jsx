import React, { useEffect, useRef } from 'react';

const NetworkMap = ({ target, openPorts = [], services = {} }) => {
  const canvasRef = useRef(null);

  const getRiskColor = (port) => {
    const critical = [21,23,445,3389,1433,3306,27017];
    const medium = [80,8080,25,110,143,8443];
    if (critical.includes(port)) return '#ff003c';
    if (medium.includes(port)) return '#f97316';
    return '#00ff41';
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animationFrameId;

    const W = canvas.width;
    const H = canvas.height;
    const cx = W / 2, cy = H / 2;

    const render = (time) => {
      ctx.clearRect(0, 0, W, H);

      // Draw background grid for high-tech feel
      ctx.strokeStyle = 'rgba(0, 255, 65, 0.03)';
      ctx.lineWidth = 1;
      for (let i = 0; i < W; i += 40) {
        ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, H); ctx.stroke();
      }
      for (let i = 0; i < H; i += 40) {
        ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(W, i); ctx.stroke();
      }

      const pulse = Math.sin(time / 400) * 0.2 + 1; // Pulse multiplier

      // Draw center node (target)
      ctx.beginPath();
      ctx.arc(cx, cy, 40 * pulse, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0, 240, 255, 0.05)';
      ctx.fill();
      
      // Target Glow
      ctx.shadowBlur = 20 * pulse;
      ctx.shadowColor = '#00f0ff';
      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.shadowBlur = 0;

      ctx.fillStyle = '#00f0ff';
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const label = target?.length > 18 ? target.slice(0, 15) + '...' : (target || 'TARGET');
      ctx.fillText(label.toUpperCase(), cx, cy);

      if (openPorts.length === 0) {
        ctx.fillStyle = 'rgba(255,255,255,0.15)';
        ctx.font = '11px monospace';
        ctx.fillText('WAITING FOR UPLINK...', cx, cy + 80);
      } else {
        // Draw port nodes in a circle
        const radius = Math.min(W, H) / 2 - 70;
        const maxPorts = Math.min(openPorts.length, 30);

        openPorts.slice(0, maxPorts).forEach((port, i) => {
          const orbitTime = time / 2000;
          const angle = (i / maxPorts) * Math.PI * 2 - Math.PI / 2 + (orbitTime * 0.1);
          const nx = cx + radius * Math.cos(angle);
          const ny = cy + radius * Math.sin(angle);
          const color = getRiskColor(port);
          const svc = services[String(port)]?.name || services[port]?.name || 'unk';

          // Thick Connector line
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(nx, ny);
          ctx.strokeStyle = `${color}44`;
          ctx.lineWidth = 2;
          ctx.setLineDash([8, 4]);
          ctx.lineDashOffset = -time / 50; // Animated dash
          ctx.stroke();
          ctx.setLineDash([]);

          // Port node background
          ctx.beginPath();
          ctx.arc(nx, ny, 25, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(10,10,15,0.95)';
          ctx.fill();
          
          // Port Glow
          ctx.shadowBlur = 12;
          ctx.shadowColor = color;
          ctx.strokeStyle = color;
          ctx.lineWidth = 2.5;
          ctx.stroke();
          ctx.shadowBlur = 0;

          // Port number
          ctx.fillStyle = color;
          ctx.font = 'bold 11px monospace';
          ctx.fillText(port, nx, ny - 5);
          
          ctx.font = '9px monospace';
          ctx.fillStyle = 'rgba(255,255,255,0.7)';
          ctx.fillText(svc.toUpperCase().slice(0, 7), nx, ny + 9);
        });
      }

      animationFrameId = requestAnimationFrame(render);
    };

    animationFrameId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animationFrameId);
  }, [target, openPorts, services]);

  return (
    <div style={{ position:'relative', padding: '10px' }}>
      <div style={{ fontSize:11, color:'#4b5563', textTransform:'uppercase', marginBottom:15, letterSpacing:'0.15em', display:'flex', justifyContent:'space-between', alignItems:'center', borderBottom: '1px solid rgba(0,255,65,0.1)', paddingBottom: '10px' }}>
        <span style={{ display:'flex', alignItems:'center', gap:8 }}>
          <span style={{ width:8, height:8, borderRadius:'50%', background:'#00ff41', boxShadow:'0 0 8px #00ff41' }} />
          LIVE TOPOLOGY: <span style={{ color:'#00f0ff', fontWeight:'bold' }}>{openPorts.length} UPLINKS FOUND</span>
        </span>
        <div style={{ display:'flex', gap:15 }}>
          <span style={{ color:'#ff003c', display:'flex', alignItems:'center', gap:4 }}>● <small style={{color:'#6b7280'}}>CRITICAL</small></span>
          <span style={{ color:'#f97316', display:'flex', alignItems:'center', gap:4 }}>● <small style={{color:'#6b7280'}}>HIGH</small></span>
          <span style={{ color:'#00ff41', display:'flex', alignItems:'center', gap:4 }}>● <small style={{color:'#6b7280'}}>SAFE</small></span>
        </div>
      </div>
      <div style={{ position:'relative', borderRadius:12, overflow:'hidden', border:'1px solid rgba(0,255,65,0.2)', boxShadow:'inset 0 0 40px rgba(0,255,65,0.05)' }}>
        <canvas ref={canvasRef} width={1200} height={500}
          style={{ width:'100%', height:400, background:'#050507', display:'block' }} />
        <div style={{ position:'absolute', top:0, left:0, right:0, bottom:0, pointerEvents:'none', background:'radial-gradient(circle at center, transparent 30%, rgba(0,0,0,0.4) 100%)' }} />
      </div>
    </div>
  );
};

export default NetworkMap;
