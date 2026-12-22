"""Optional LAN relay. Run on a private network before sharing the board."""

import argparse
import ipaddress
import json
import secrets
import socket
import subprocess
import sys
import threading
import time
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


def address():
    if sys.platform == "darwin":
        for interface in ("en0", "en1"):
            result = subprocess.run(
                ["/usr/sbin/ipconfig", "getifaddr", interface],
                capture_output=True,
                text=True,
            )
            if result.returncode == 0 and result.stdout.strip():
                return result.stdout.strip()
    return socket.gethostbyname(socket.gethostname())


def qr(url):
    try:
        from reportlab.graphics.barcode.qrencoder import QRCode
    except ImportError:
        return
    q = QRCode(None, 1)
    q.addData(url)
    q.make()
    n = q.getModuleCount()

    def white(x, y):
        return not (0 <= x < n and 0 <= y < n and q.isDark(y, x))

    for y in range(-4, n + 4, 2):
        print(
            "".join(" ▀▄█"[white(x, y) + 2 * white(x, y + 1)] for x in range(-4, n + 4))
        )


class Relay:
    def __init__(self):
        self.lock = threading.Lock()
        self.state = {}
        self.updated = 0

    def exchange(self, role, data):
        with self.lock:
            now = time.monotonic()
            if role == "board":
                self.state = {
                    key: data[key]
                    for key in ("version", "game", "slot", "bonus")
                    if key in data
                }
                self.updated = now
                return {}
            if now - self.updated > 4:
                return {}
            return self.state


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass  # The URL grants access to the host's answers.

    def reply(self, content, mime):
        self.send_response(200)
        self.send_header("Cache-Control", "no-store")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("Content-Type", mime + "; charset=utf-8")
        self.send_header("Content-Length", str(len(content)))
        self.end_headers()
        self.wfile.write(content)

    def role(self):
        role = self.server.links.get(self.path)
        if role == "board" and self.client_address[0] != "127.0.0.1":
            return None
        return role

    def do_GET(self):
        role = self.role()
        if not role:
            return self.send_error(404)
        self.reply(self.server.pages[role], "text/html")

    def do_POST(self):
        role = self.role()
        if not role or self.headers.get("Content-Type") != "application/json":
            return self.send_error(403)
        try:
            n = int(self.headers.get("Content-Length", "0"))
            if not 0 < n <= 64000:
                raise ValueError
            data = json.loads(self.rfile.read(n))
            if not isinstance(data, dict):
                raise ValueError
        except (ValueError, RecursionError):
            return self.send_error(400)
        message = self.server.relay.exchange(role, data)
        self.reply(json.dumps(message).encode(), "application/json")


def main(argv=None):
    parser = argparse.ArgumentParser(
        description="Связь табло и телефона по локальной сети"
    )
    parser.add_argument("folder", type=Path, default=Path("output"), nargs="?")
    parser.add_argument("--ip", help="Локальный IPv4 ноутбука")
    parser.add_argument("--port", type=int, default=8765)
    args = parser.parse_args(argv)
    ip = ipaddress.IPv4Address(args.ip or address())
    if not ip.is_private or ip.is_loopback or ip.is_unspecified:
        parser.error("Задайте адрес ноутбука в локальной сети через --ip")
    pages = {}
    for role, file in [("board", "board.html"), ("phone", "host.html")]:
        page = (args.folder / file).read_bytes()
        if b"data-quiz-role" not in page:
            parser.error("Пересоберите файлы викторины")
        pages[role] = page.replace(
            b'<html lang="ru">', f'<html lang="ru" data-quiz-role="{role}">'.encode(), 1
        )
    with ThreadingHTTPServer(("0.0.0.0", args.port), Handler) as server:
        server.pages = pages
        server.relay = Relay()
        board, phone = ("/" + secrets.token_urlsafe(20) for _ in range(2))
        server.links = {board: "board", phone: "phone"}
        host_url = f"http://{ip}:{server.server_port}{phone}"
        board_url = f"http://127.0.0.1:{server.server_port}{board}"
        print("Только для ведущего. Не показывайте этот код аудитории.")
        qr(host_url)
        print("Телефон", host_url, "\nТабло", board_url, "\nОстановка — Ctrl+C")
        webbrowser.open(board_url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
