// Utility functions for exporting scan reports

export const exportJSON = (data, filename = 'scan-report') => {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `${filename}.json`;
  a.click(); URL.revokeObjectURL(url);
};

export const exportCSV = (scans, filename = 'scan-history') => {
  const rows = [['Target', 'Open Ports', 'Services', 'Vulnerabilities', 'Risk Score', 'Risk Level', 'Timestamp']];
  scans.forEach(s => {
    const services = Object.values(s.services || {}).map(sv => sv.name).join(';');
    const vulns = (s.vulnerabilities || []).map(v => `Port ${v.port}:${v.service}`).join(';');
    rows.push([
      s.target,
      (s.open_ports || []).join(';'),
      services,
      vulns,
      s.risk?.score ?? '',
      s.risk?.level ?? '',
      s.timestamp || ''
    ]);
  });
  const csv = rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `${filename}.csv`;
  a.click(); URL.revokeObjectURL(url);
};

export const exportHTML = (scans, filename = 'scan-report') => {
  const rows = scans.map(s => `
    <tr>
      <td>${s.target}</td>
      <td>${(s.open_ports || []).length}</td>
      <td>${(s.vulnerabilities || []).length}</td>
      <td style="color:${s.risk?.color || '#00ff41'};font-weight:bold">${s.risk?.level || 'N/A'} (${s.risk?.score ?? 0})</td>
      <td>${s.timestamp ? new Date(s.timestamp).toLocaleString() : ''}</td>
    </tr>`).join('');

  const html = `<!DOCTYPE html>
<html><head><meta charset="UTF-8"><title>CyberScanner X — Scan Report</title>
<style>
  body { background:#0a0a0c; color:#d1d5db; font-family:'Courier New',monospace; padding:40px; }
  h1 { color:#00ff41; border-bottom:2px solid #00ff41; padding-bottom:10px; }
  .meta { color:#6b7280; font-size:13px; margin-bottom:30px; }
  table { width:100%; border-collapse:collapse; }
  th { background:rgba(0,255,65,0.1); color:#00ff41; text-align:left; padding:10px 14px; font-size:12px; text-transform:uppercase; letter-spacing:0.1em; border:1px solid rgba(0,255,65,0.2); }
  td { padding:10px 14px; font-size:13px; border:1px solid rgba(255,255,255,0.05); vertical-align:top; }
  tr:nth-child(even) { background:rgba(255,255,255,0.02); }
  .badge { display:inline-block; padding:2px 8px; border-radius:4px; font-weight:bold; font-size:11px; }
</style></head>
<body>
<h1>⚡ CyberScanner X — Penetration Test Report</h1>
<div class="meta">Generated: ${new Date().toLocaleString()} | Total Scans: ${scans.length}</div>
<table><thead><tr><th>Target</th><th>Open Ports</th><th>Vulnerabilities</th><th>Risk Level</th><th>Timestamp</th></tr></thead>
<tbody>${rows}</tbody></table>
</body></html>`;

  const blob = new Blob([html], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `${filename}.html`;
  a.click(); URL.revokeObjectURL(url);
};
