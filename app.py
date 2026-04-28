from flask import Flask, render_template, request, jsonify
import socket
import threading
import re

app = Flask(__name__)

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/scan", methods=["POST"])
def scan():
    data = request.json
    target = data["target"]
    range_input = data["range"]

    numbers = re.findall(r'\d+', range_input)
    start_port = int(numbers[0])
    end_port = int(numbers[1])

    results = []
    lock = threading.Lock()

    def scan_port(port):
        try:
            s = socket.socket()
            s.settimeout(1)

            if s.connect_ex((target, port)) == 0:
                try:
                    service = socket.getservbyport(port, 'tcp')
                except:
                    service = "Unknown"

                result = f"[OPEN] {port} | {service}"

                with lock:
                    results.append(result)

            s.close()
        except:
            pass

    threads = []
    for port in range(start_port, end_port + 1):
        t = threading.Thread(target=scan_port, args=(port,))
        threads.append(t)
        t.start()

    for t in threads:
        t.join()

    return jsonify(results)


if __name__ == "__main__":
    app.run(debug=True)