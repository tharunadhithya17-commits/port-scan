document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('scan-form');
    const scanType = document.getElementById('scan-type');
    const customPortsGroup = document.getElementById('custom-ports-group');
    const topPortsGroup = document.getElementById('top-ports-group');
    
    // UI Elements
    const scanBtn = document.getElementById('scan-btn');
    const btnText = scanBtn.querySelector('.btn-text');
    const loader = scanBtn.querySelector('.loader');
    
    const progressContainer = document.getElementById('progress-container');
    const progressBar = document.getElementById('progress-bar');
    const progressPct = document.getElementById('progress-pct');
    const progressStats = document.getElementById('progress-stats');
    
    const resultsContainer = document.getElementById('results-container');
    const resultsBody = document.getElementById('results-body');
    const metaInfo = document.getElementById('meta-info');

    let pollInterval = null;

    // Toggle port inputs based on scan type
    scanType.addEventListener('change', (e) => {
        if (e.target.value === 'custom') {
            customPortsGroup.style.display = 'block';
            topPortsGroup.style.display = 'none';
        } else if (e.target.value === 'top') {
            customPortsGroup.style.display = 'none';
            topPortsGroup.style.display = 'block';
        } else {
            customPortsGroup.style.display = 'none';
            topPortsGroup.style.display = 'none';
        }
    });

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        // Build payload
        const payload = {
            target: document.getElementById('target').value,
            threads: parseInt(document.getElementById('threads').value) || 150,
            timeout: parseFloat(document.getElementById('timeout').value) || 1.0,
            udp: document.getElementById('udp').checked,
            no_banner: document.getElementById('no-banner').checked
        };

        const type = scanType.value;
        if (type === 'custom') {
            payload.ports = document.getElementById('ports').value;
        } else if (type === 'top') {
            payload.top = parseInt(document.getElementById('top').value) || 100;
        } else if (type === 'all') {
            payload.all_ports = true;
        }

        // UI Reset
        scanBtn.disabled = true;
        btnText.classList.add('hidden');
        loader.classList.remove('hidden');
        
        resultsContainer.classList.add('hidden');
        resultsBody.innerHTML = '';
        
        progressContainer.classList.remove('hidden');
        progressBar.style.width = '0%';
        progressPct.textContent = '0%';
        progressStats.textContent = 'Starting scan...';

        try {
            const res = await fetch('/api/scan', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const data = await res.json();
            
            if (data.error) {
                alert('Error: ' + data.error);
                resetUI();
                return;
            }

            // Start polling
            pollInterval = setInterval(() => pollStatus(data.scan_id), 500);

        } catch (err) {
            alert('Failed to start scan: ' + err);
            resetUI();
        }
    });

    async function pollStatus(scanId) {
        try {
            const res = await fetch(`/api/status/${scanId}`);
            const data = await res.json();
            
            if (data.error) {
                clearInterval(pollInterval);
                alert('Error: ' + data.error);
                resetUI();
                return;
            }

            // Update Progress
            const done = data.progress || 0;
            const total = data.total || 0;
            
            if (total > 0) {
                const pct = Math.min(100, Math.round((done / total) * 100));
                progressBar.style.width = pct + '%';
                progressPct.textContent = pct + '%';
                progressStats.textContent = `${done} / ${total} ports scanned`;
            }

            // Check Status
            if (data.status === 'completed') {
                clearInterval(pollInterval);
                renderResults(data.results);
                resetUI(true);
            } else if (data.status === 'failed') {
                clearInterval(pollInterval);
                alert('Scan failed: ' + data.error);
                resetUI();
            }

        } catch (err) {
            console.error('Polling error', err);
        }
    }

    function renderResults(data) {
        progressContainer.classList.add('hidden');
        resultsContainer.classList.remove('hidden');
        
        metaInfo.innerHTML = `
            Target: <strong>${data.ip}</strong> <br>
            OS Hint: ${data.os_hint || 'Unknown'} <br>
            Time: ${data.duration ? data.duration.toFixed(2) + 's' : ''}
        `;

        if (!data.results || data.results.length === 0) {
            resultsBody.innerHTML = `<tr><td colspan="4" style="text-align: center; padding: 2rem;">No open ports found.</td></tr>`;
            return;
        }

        data.results.forEach(r => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${r.port}/${r.proto}</td>
                <td class="state-open">${r.state}</td>
                <td class="service-name">${r.service || 'unknown'}</td>
                <td class="banner-text">${r.version || r.banner || '-'}</td>
            `;
            resultsBody.appendChild(tr);
        });
        
        // Scroll to results smooth
        setTimeout(() => {
            resultsContainer.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 100);
    }

    function resetUI(completed = false) {
        scanBtn.disabled = false;
        loader.classList.add('hidden');
        btnText.classList.remove('hidden');
        if (!completed) {
            progressContainer.classList.add('hidden');
        }
    }
});
