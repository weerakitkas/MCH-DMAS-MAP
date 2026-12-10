import http.server
import json
import os
import shutil
import socketserver

PORT = 8085
DIRECTORY = os.path.dirname(os.path.abspath(__file__))


class ReusableTCPServer(socketserver.TCPServer):
    allow_reuse_address = True


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=DIRECTORY, **kwargs)

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0')
        self.send_header('Pragma', 'no-cache')
        self.send_header('Expires', '0')
        super().end_headers()

    def do_POST(self):
        if self.path == '/api/save-map':
            try:
                length = int(self.headers.get('Content-Length', '0'))
                raw = self.rfile.read(length).decode('utf-8')
                parsed = json.loads(raw)
                doc = parsed.get('doc', parsed)
                if not isinstance(doc, dict) or 'floors' not in doc or 'rooms' not in doc:
                    raise ValueError('Invalid map schema')

                map_path = os.path.join(DIRECTORY, 'map.json')
                bak_dir = os.path.join(DIRECTORY, 'backup_old')
                os.makedirs(bak_dir, exist_ok=True)
                if os.path.exists(map_path):
                    shutil.copy2(map_path, os.path.join(bak_dir, 'map.json.latest_bak'))

                with open(map_path, 'w', encoding='utf-8') as f:
                    json.dump(doc, f, ensure_ascii=False, indent=1)

                body = json.dumps({'ok': True, 'savedToDisk': True}).encode('utf-8')
                self.send_response(200)
                self.send_header('Content-Type', 'application/json; charset=utf-8')
                self.send_header('Content-Length', str(len(body)))
                self.end_headers()
                self.wfile.write(body)
            except Exception as err:
                body = json.dumps({'ok': False, 'error': str(err)}).encode('utf-8')
                self.send_response(400)
                self.send_header('Content-Type', 'application/json; charset=utf-8')
                self.send_header('Content-Length', str(len(body)))
                self.end_headers()
                self.wfile.write(body)
            return
        self.send_error(404, 'Not Found')


if __name__ == '__main__':
    with ReusableTCPServer(('127.0.0.1', PORT), Handler) as httpd:
        print(f'MCH SCP Map Viewer running at http://localhost:{PORT}')
        httpd.serve_forever()
