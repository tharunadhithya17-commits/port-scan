import os
import threading
import uuid
import time
from flask import Flask, request, jsonify
from port_scanner import run_scan
from argparse import Namespace

app = Flask(__name__, static_folder='static')

# Store scans in memory
scans = {}

@app.route('/')
def index():
    return app.send_static_file('index.html')

@app.route('/api/scan', methods=['POST'])
def start_scan():
    data = request.json
    target = data.get('target')
    if not target:
        return jsonify({'error': 'Target is required'}), 400

    scan_id = str(uuid.uuid4())
    
    # Setup mock args object to match what argparse provides
    args = Namespace(
        target=target,
        ports=data.get('ports'),
        all_ports=data.get('all_ports', False),
        top=int(data.get('top', 0)) if data.get('top') else None,
        threads=int(data.get('threads', 150)),
        timeout=float(data.get('timeout', 1.0)),
        no_banner=data.get('no_banner', False),
        udp=data.get('udp', False),
        json=None,
        html=None
    )

    scans[scan_id] = {
        'status': 'running',
        'progress': 0,
        'total': 0,
        'results': None,
        'error': None
    }

    def progress_cb(done, total):
        scans[scan_id]['progress'] = done
        scans[scan_id]['total'] = total

    def scan_thread():
        try:
            results = run_scan(args, progress_callback=progress_cb)
            scans[scan_id]['status'] = 'completed'
            scans[scan_id]['results'] = results
        except BaseException as e:
            scans[scan_id]['status'] = 'failed'
            scans[scan_id]['error'] = 'Scan error: ' + str(e)

    thread = threading.Thread(target=scan_thread)
    thread.daemon = True
    thread.start()

    return jsonify({'scan_id': scan_id})

@app.route('/api/status/<scan_id>', methods=['GET'])
def scan_status(scan_id):
    if scan_id not in scans:
        return jsonify({'error': 'Scan not found'}), 404
    
    return jsonify(scans[scan_id])

if __name__ == '__main__':
    app.run(debug=True, port=5000)
