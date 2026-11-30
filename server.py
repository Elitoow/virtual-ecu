from __future__ import annotations

import argparse
import hmac
import ipaddress
import json
import os
import secrets
import socket
import subprocess
import sys
import threading
import time
import urllib.error
import urllib.request
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path, PurePosixPath


HOST = "127.0.0.1"
ROOT = Path(__file__).resolve().parent
WORKSPACE = ROOT.parent
INSTANCE_FILE = WORKSPACE / ".virtualecu-server.json"
SERVER_LOG = WORKSPACE / "virtualecu-server.log"
SHUTDOWN_PATH = "/__pavi_internal_shutdown__"
LOCAL_OPENER = urllib.request.build_opener(urllib.request.ProxyHandler({}))


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate")
        self.send_header("Pragma", "no-cache")
        super().end_headers()

    def do_POST(self):
        if self.path != SHUTDOWN_PATH:
            self.send_error(404)
            return
        try:
            loopback = ipaddress.ip_address(self.client_address[0]).is_loopback
        except ValueError:
            loopback = False
        supplied = self.headers.get("X-PAVI-Shutdown-Token", "")
        if not loopback or not hmac.compare_digest(supplied, self.server.shutdown_token):
            self.send_error(403)
            return
        self.send_response(204)
        self.end_headers()
        threading.Thread(target=self.server.shutdown, daemon=True).start()


class LocalServer(ThreadingHTTPServer):
    daemon_threads = True
    allow_reuse_address = False


def port_is_available(port: int) -> bool:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as probe:
        try:
            probe.bind((HOST, port))
        except OSError:
            return False
    return True


def next_available_port(start: int) -> int:
    for port in range(max(1024, start + 1), 65536):
        if port_is_available(port):
            return port
    raise RuntimeError("Nenhuma porta TCP disponível entre 1024 e 65535.")


def choose_port(requested: int) -> int:
    if not 1024 <= requested <= 65535:
        raise ValueError("A porta deve estar entre 1024 e 65535.")
    if port_is_available(requested):
        return requested

    print(f"A porta {requested} já está ocupada.")
    if sys.stdin.isatty():
        try:
            answer = input("Digite uma porta alternativa ou pressione Enter para escolher a próxima livre: ").strip()
        except EOFError:
            answer = ""
        if answer:
            try:
                alternative = int(answer)
            except ValueError as exc:
                raise ValueError("A porta alternativa deve ser numérica.") from exc
            if not 1024 <= alternative <= 65535:
                raise ValueError("A porta deve estar entre 1024 e 65535.")
            if not port_is_available(alternative):
                raise RuntimeError(f"A porta alternativa {alternative} também está ocupada.")
            return alternative

    alternative = next_available_port(requested)
    print(f"Usando a próxima porta livre: {alternative}.")
    return alternative


def validate_page(page: str) -> str:
    normalized = page.replace("\\", "/")
    parsed = PurePosixPath(normalized)
    if parsed.is_absolute() or not parsed.parts or any(part in ("", ".", "..") for part in parsed.parts):
        raise ValueError("A página deve ser um caminho relativo dentro do projeto.")
    target = (ROOT / Path(*parsed.parts)).resolve()
    if not target.is_relative_to(ROOT) or not target.is_file():
        raise ValueError("A página solicitada não existe dentro do projeto.")
    return "/".join(parsed.parts)


def write_instance_file(path: Path, data: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    temp_path = path.with_name(f"{path.name}.{os.getpid()}.tmp")
    temp_path.write_text(json.dumps(data, indent=2), encoding="utf-8")
    os.replace(temp_path, path)


def probe_page(port: int, page: str, timeout: float = 0.5) -> bool:
    request = f"HEAD /{page} HTTP/1.0\r\nHost: localhost\r\nConnection: close\r\n\r\n".encode("ascii")
    try:
        with socket.create_connection((HOST, port), timeout=timeout) as connection:
            connection.sendall(request)
            response = connection.recv(128)
        return response.startswith((b"HTTP/1.0 200", b"HTTP/1.1 200"))
    except OSError:
        return False


def clear_own_instance_file(path: Path, token: str) -> None:
    try:
        current = json.loads(path.read_text(encoding="utf-8"))
        if current.get("token") == token and current.get("pid") == os.getpid():
            path.unlink()
    except (OSError, ValueError, TypeError):
        pass


def serve(host: str, port: int, instance_file: Path) -> int:
    if host != HOST:
        raise ValueError(f"Este servidor só aceita bind em {HOST}.")
    token = secrets.token_urlsafe(32)
    server = LocalServer((HOST, port), Handler)
    server.shutdown_token = token
    write_instance_file(instance_file, {
        "pid": os.getpid(),
        "host": HOST,
        "port": port,
        "root": str(ROOT),
        "token": token,
    })
    print(f"Servidor local ativo em http://{HOST}:{port}/", flush=True)
    try:
        server.serve_forever(poll_interval=0.1)
    finally:
        server.server_close()
        clear_own_instance_file(instance_file, token)
    return 0


def start_server(port: int = 8765, page: str = "lab.html", open_browser: bool = True) -> int:
    page = validate_page(page)
    if INSTANCE_FILE.exists():
        raise RuntimeError(
            f"Existe um registro de instância em {INSTANCE_FILE}. "
            "Use STOP-VIRTUALECU antes de iniciar outra instância; nenhum processo foi encerrado."
        )

    selected_port = choose_port(port)
    flags = 0
    if os.name == "nt":
        flags = subprocess.DETACHED_PROCESS | subprocess.CREATE_NEW_PROCESS_GROUP
    with SERVER_LOG.open("ab") as log:
        process = subprocess.Popen(
            [
                sys.executable,
                str(Path(__file__).resolve()),
                "serve",
                "--host",
                HOST,
                "--port",
                str(selected_port),
                "--instance-file",
                str(INSTANCE_FILE),
            ],
            cwd=ROOT,
            stdin=subprocess.DEVNULL,
            stdout=log,
            stderr=subprocess.STDOUT,
            creationflags=flags,
            close_fds=True,
        )

    url = f"http://{HOST}:{selected_port}/{page}"
    deadline = time.monotonic() + 8
    while time.monotonic() < deadline:
        if probe_page(selected_port, page):
            print(f"VirtualECU ativo em {url}")
            print("Bind restrito ao localhost. Encerre com STOP-VIRTUALECU.")
            if open_browser:
                import webbrowser
                webbrowser.open(url)
            return 0
        if process.poll() is not None:
            raise RuntimeError(f"Servidor encerrou antes de iniciar. Consulte {SERVER_LOG}.")
        time.sleep(0.1)

    try:
        stop_server()
    except Exception:
        pass
    raise RuntimeError(f"Servidor não respondeu no prazo esperado. Consulte {SERVER_LOG}.")


def stop_server() -> int:
    if not INSTANCE_FILE.exists():
        print("Nenhum servidor VirtualECU registrado como iniciado por esta candidata.")
        return 0
    try:
        instance = json.loads(INSTANCE_FILE.read_text(encoding="utf-8"))
        if instance.get("host") != HOST or not isinstance(instance.get("token"), str):
            raise ValueError("metadados de instância inválidos")
        port = int(instance["port"])
        if not 1024 <= port <= 65535:
            raise ValueError("porta inválida nos metadados")
    except (OSError, ValueError, KeyError, TypeError) as exc:
        raise RuntimeError(f"Não foi possível validar os metadados da instância: {exc}") from exc

    request = urllib.request.Request(
        f"http://{HOST}:{port}{SHUTDOWN_PATH}",
        data=b"",
        headers={"X-PAVI-Shutdown-Token": instance["token"]},
        method="POST",
    )
    try:
        with LOCAL_OPENER.open(request, timeout=2) as response:
            if response.status != 204:
                raise RuntimeError(f"O servidor recusou o encerramento seguro (HTTP {response.status}).")
    except urllib.error.HTTPError as exc:
        raise RuntimeError(f"O processo na porta {port} não reconheceu a instância VirtualECU (HTTP {exc.code}); nada foi encerrado.") from exc
    except urllib.error.URLError as exc:
        raise RuntimeError(f"A instância registrada não respondeu em localhost:{port}; nada foi forçado. Revise os metadados antes de removê-los.") from exc

    deadline = time.monotonic() + 5
    while INSTANCE_FILE.exists() and time.monotonic() < deadline:
        time.sleep(0.05)
    if INSTANCE_FILE.exists():
        raise RuntimeError("O servidor aceitou o encerramento, mas o registro ainda existe. Verifique o log.")
    print("Servidor VirtualECU encerrado pelo próprio endpoint local autenticado.")
    return 0


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(description="Servidor local seguro do VirtualECU")
    parser.add_argument("action", choices=("start", "stop", "serve"))
    parser.add_argument("--host", default=HOST)
    parser.add_argument("--port", type=int, default=8765)
    parser.add_argument("--page", default="lab.html")
    parser.add_argument("--instance-file", type=Path, default=INSTANCE_FILE)
    parser.add_argument("--no-browser", action="store_true")
    args = parser.parse_args(argv)
    try:
        if args.action == "start":
            if args.host != HOST:
                raise ValueError(f"Este servidor só aceita bind em {HOST}.")
            return start_server(args.port, args.page, not args.no_browser)
        if args.action == "stop":
            return stop_server()
        if args.action == "serve":
            return serve(args.host, args.port, args.instance_file)
    except (OSError, ValueError, RuntimeError) as exc:
        print(f"Erro: {exc}", file=sys.stderr)
        return 1
    return 1


if __name__ == "__main__":
    raise SystemExit(main())

