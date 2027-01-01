"""Local test server with the same headers as vercel.json.   Usage: python3 tests/serve.py [port]"""
import http.server, json, os, re, sys
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); C = json.load(open(R + '/vercel.json'))
class H(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2'}
    def __init__(s, *a): super().__init__(*a, directory=R + '/public')
    def end_headers(s):
        for h in C['headers']:
            if re.fullmatch(h['source'], s.path.split('?')[0]):
                for k in h['headers']: s.send_header(k['key'], k['value'])
        super().end_headers()
    def log_message(s, *a): pass
http.server.ThreadingHTTPServer(('127.0.0.1', int(sys.argv[1]) if len(sys.argv) > 1 else 8123), H).serve_forever()
