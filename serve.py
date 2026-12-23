"""Local quiz server. Run on a private network before sharing the board."""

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
from qrcode import QRCode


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
    code = QRCode()
    code.add_data(url)
    code.print_ascii(tty=sys.stdout.isatty(), invert=True)


class Relay:
    def __init__(self):
        self.lock = threading.Lock()
        self.state = {}
        self.updated = 0
        self.phone_seen = None
        self.pending_sound = None

    def exchange(self, role, data):
        with self.lock:
            now = time.monotonic()
            if role == "board":
                self.state = {
                    key: data[key]
                    for key in (
                        "version",
                        "game",
                        "slot",
                        "bonus",
                        "used",
                        "seconds",
                        "paused",
                        "review",
                        "audio",
                        "ticket",
                    )
                    if key in data
                }
                reply = {}
                if self.phone_seen is not None:
                    reply["phone"] = now - self.phone_seen < 4
                if self.pending_sound:
                    ticket, sound, sent = self.pending_sound
                    self.pending_sound = None
                    if ticket == self.state.get("ticket"):
                        del self.state["ticket"]
                        if now - sent < 1:
                            reply["sound"] = sound
                self.updated = now
                return reply
            self.phone_seen = now
            if "sound" in data:
                ticket = self.state.get("ticket")
                accepted = bool(
                    ticket
                    and data.get("ticket") == ticket
                    and data["sound"] in ("yes", "no")
                    and now - self.updated < 1
                    and not self.pending_sound
                )
                if accepted:
                    self.pending_sound = (ticket, data["sound"], now)
                    del self.state["ticket"]
                return {"accepted": accepted}
            if now - self.updated > 4:
                return {}
            return self.state.copy()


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


def run(folder):
    try:
        ip = ipaddress.IPv4Address(address())
        if not ip.is_private or ip.is_unspecified:
            ip = ipaddress.IPv4Address("127.0.0.1")
    except (OSError, ValueError):
        ip = ipaddress.IPv4Address("127.0.0.1")
    bind = "127.0.0.1" if ip.is_loopback else "0.0.0.0"
    pages = {}
    for role, file in [("board", "board.html"), ("phone", "host.html")]:
        page = (folder / file).read_bytes()
        if b"data-quiz-role" not in page:
            raise ValueError("Пересоберите файлы викторины")
        pages[role] = page.replace(
            b'<html lang="ru">', f'<html lang="ru" data-quiz-role="{role}">'.encode(), 1
        )
    with ThreadingHTTPServer((bind, 8765), Handler) as server:
        server.pages = pages
        server.relay = Relay()
        board, phone = ("/" + secrets.token_urlsafe(20) for _ in range(2))
        server.links = {board: "board", phone: "phone"}
        host_url = f"http://{ip}:{server.server_port}{phone}"
        board_url = f"http://127.0.0.1:{server.server_port}{board}"
        print("Только для ведущего. Не показывайте этот код аудитории.")
        if ip.is_loopback:
            print(
                "Нет локальной сети. QR-код и ссылка доступны только на этом компьютере."
            )
        qr(host_url)
        print("Телефон", host_url, "\nТабло", board_url, "\nОстановка — Ctrl+C")
        sys.stdout.flush()
        webbrowser.open(board_url)
        server.serve_forever()
