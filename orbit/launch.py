"""Serve only the packaged game, on this computer, until Ctrl+C."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import webbrowser

GAME = Path(__file__).with_name('Orbit.html').read_bytes()


class Player(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path != '/':
            self.send_error(404)
            return
        self.send_response(200)
        self.send_header('Content-Type', 'text/html; charset=utf-8')
        self.send_header('Content-Length', str(len(GAME)))
        self.end_headers()
        self.wfile.write(GAME)


if __name__ == '__main__':
    with ThreadingHTTPServer(('127.0.0.1', 0), Player) as server:
        url = f'http://127.0.0.1:{server.server_port}/'
        print(f'Open {url} to play. Press Ctrl+C here to stop.', flush=True)
        webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
