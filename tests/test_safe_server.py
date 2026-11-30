import json
import http.server
import os
import socket
import subprocess
import sys
import tempfile
import time
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
SERVER = ROOT / "server.py"
INSTANCE = ROOT.parent / ".virtualecu-server.json"


def free_port():
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        return sock.getsockname()[1]


class SafeServerLauncherTests(unittest.TestCase):
    def setUp(self):
        self.assertFalse(INSTANCE.exists(), "stale instance file must be reviewed first")

    def test_launcher_exposes_safe_start_and_stop_entrypoints(self):
        source = SERVER.read_text(encoding="utf-8")
        self.assertIn("def start_server(", source)
        self.assertIn("def stop_server(", source)
        self.assertIn('"127.0.0.1"', source)

    def test_occupied_port_selects_loopback_alternative_and_stops_own_server(self):
        blocker = socket.socket()
        blocker.bind(("127.0.0.1", 0))
        blocker.listen()
        requested_port = blocker.getsockname()[1]
        try:
            started = subprocess.run(
                [sys.executable, str(SERVER), "start", "--port", str(requested_port), "--no-browser"],
                cwd=ROOT,
                capture_output=True,
                text=True,
                timeout=10,
            )
            self.assertEqual(started.returncode, 0, started.stderr or started.stdout)
            instance = json.loads(INSTANCE.read_text(encoding="utf-8"))
            self.assertNotEqual(instance["port"], requested_port)
            self.assertEqual(instance["host"], "127.0.0.1")
        finally:
            blocker.close()

        try:
            deadline = time.time() + 5
            while time.time() < deadline:
                try:
                    with socket.create_connection(("127.0.0.1", instance["port"]), timeout=0.3):
                        break
                except OSError:
                    time.sleep(0.05)
            else:
                self.fail("candidate server did not open its recorded loopback port")

            with socket.create_connection(("127.0.0.1", instance["port"]), timeout=1) as sock:
                sock.sendall(b"GET /lab.html HTTP/1.0\r\nHost: localhost\r\n\r\n")
                response = sock.recv(256)
            self.assertIn(b"200 OK", response)

            stopped = subprocess.run(
                [sys.executable, str(SERVER), "stop"],
                cwd=ROOT,
                capture_output=True,
                text=True,
                timeout=10,
            )
            self.assertEqual(stopped.returncode, 0, stopped.stderr or stopped.stdout)
            deadline = time.time() + 5
            while INSTANCE.exists() and time.time() < deadline:
                time.sleep(0.05)
            self.assertFalse(INSTANCE.exists(), "server instance metadata should be cleared after stop")
        finally:
            if INSTANCE.exists():
                # The test only cleans up its own candidate server via its public stop command.
                subprocess.run([sys.executable, str(SERVER), "stop"], cwd=ROOT, timeout=5)

    def test_server_refuses_non_loopback_bind(self):
        result = subprocess.run(
            [sys.executable, str(SERVER), "start", "--host", "0.0.0.0", "--no-browser"],
            cwd=ROOT,
            capture_output=True,
            text=True,
            timeout=5,
        )
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("127.0.0.1", result.stderr + result.stdout)

    def test_stop_does_not_terminate_unrelated_listener(self):
        class UnrelatedHandler(http.server.BaseHTTPRequestHandler):
            def do_POST(self):
                self.send_error(404)

            def log_message(self, *_args):
                pass

        unrelated = http.server.ThreadingHTTPServer(("127.0.0.1", 0), UnrelatedHandler)
        thread = __import__("threading").Thread(target=unrelated.serve_forever, daemon=True)
        thread.start()
        metadata = {
            "pid": os.getpid(),
            "host": "127.0.0.1",
            "port": unrelated.server_address[1],
            "root": str(ROOT),
            "token": "test-token-not-known-to-unrelated-server",
        }
        INSTANCE.write_text(json.dumps(metadata), encoding="utf-8")
        try:
            stopped = subprocess.run(
                [sys.executable, str(SERVER), "stop"],
                cwd=ROOT,
                capture_output=True,
                text=True,
                timeout=5,
            )
            self.assertNotEqual(stopped.returncode, 0)
            self.assertIn("nada foi encerrado", stopped.stderr + stopped.stdout)
            with socket.create_connection(unrelated.server_address, timeout=1):
                pass
            self.assertTrue(INSTANCE.exists(), "unrecognized server metadata must remain for review")
        finally:
            INSTANCE.unlink(missing_ok=True)
            unrelated.shutdown()
            unrelated.server_close()
            thread.join(timeout=2)


if __name__ == "__main__":
    unittest.main()
