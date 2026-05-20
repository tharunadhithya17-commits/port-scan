import React, { useEffect, useRef } from 'react';

const RiskGauge = ({ score = 0, level = 'LOW', color = '#00ff41', factors = [] }) => {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const cx = canvas.width / 2;
    const cy = canvas.height / 2 + 10;
    const r = 70;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Background arc
    ctx.beginPath();
    ctx.arc(cx, cy, r, Math.PI, 2 * Math.PI);
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 12;
    ctx.stroke();

    // Score arc
    const angle = Math.PI + (score / 100) * Math.PI;
    ctx.beginPath();
    ctx.arc(cx, cy, r, Math.PI, angle);
    ctx.strokeStyle = color;
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.shadowBlur = 16;
    ctx.shadowColor = color;
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Score text
    ctx.fillStyle = color;
    ctx.font = 'bold 28px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(score, cx, cy - 6);

    // Level text
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.font = '11px monospace';
    ctx.fillText('RISK SCORE', cx, cy + 18);

  }, [score, color]);

  return (
    <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:16 }}>
      <canvas ref={canvasRef} width={180} height={120} />
      <div style={{ textAlign:'center' }}>
        <div style={{ fontSize:20, fontWeight:'bold', color, fontFamily:'monospace', letterSpacing:'0.1em' }}>{level}</div>
        <div style={{ fontSize:11, color:'#6b7280', textTransform:'uppercase', marginTop:4 }}>Threat Level</div>
      </div>
      {factors.length > 0 && (
        <div style={{ width:'100%', display:'flex', flexDirection:'column', gap:6 }}>
          {factors.map((f, i) => (
            <div key={i} style={{ fontSize:12 }}>
              <div style={{ display:'flex', justifyContent:'space-between', marginBottom:3 }}>
                <span style={{ color:'#9ca3af' }}>{f.factor}</span>
                <span style={{ color, fontFamily:'monospace' }}>+{f.contribution}</span>
              </div>
              <div style={{ height:4, background:'rgba(255,255,255,0.06)', borderRadius:2 }}>
                <div style={{ height:'100%', width:`${(f.contribution / 40) * 100}%`, background: color, borderRadius:2, transition:'width 1s ease', boxShadow:`0 0 6px ${color}` }} />
              </div>
              <div style={{ fontSize:10, color:'#4b5563', marginTop:2 }}>{f.detail}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default RiskGauge;
