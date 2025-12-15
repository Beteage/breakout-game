import http.server
import socketserver
import json
import urllib.request
import os

PORT = 8000
API_KEY = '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'

class ProxyHTTPRequestHandler(http.server.SimpleHTTPRequestHandler):
    def do_OPTIONS(self):
        self.send_response(200, "ok")
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()

    def do_POST(self):
        if self.path == '/chat':
            content_length = int(self.headers['Content-Length'])
            post_data = self.rfile.read(content_length)
            
            # Forward to Perplexity
            req = urllib.request.Request(
                'https://api.perplexity.ai/chat/completions',
                data=post_data,
                headers={
                    'Content-Type': 'application/json',
                    'Authorization': f'Bearer {API_KEY}'
                },
                method='POST'
            )
            
            try:
                with urllib.request.urlopen(req) as response:
                    response_body = response.read()
                    self.send_response(200)
                    self.send_header('Content-Type', 'application/json')
                    self.send_header('Access-Control-Allow-Origin', '*')
                    self.end_headers()
                    self.wfile.write(response_body)
            except urllib.error.HTTPError as e:
                self.send_response(e.code)
                self.send_header('Access-Control-Allow-Origin', '*')
                self.end_headers()
                self.wfile.write(e.read())
        else:
            self.send_error(404)

print(f"Starting proxy server on port {PORT}")
with socketserver.TCPServer(("", PORT), ProxyHTTPRequestHandler) as httpd:
    print("Proxy active. Minimize this window but DO NOT CLOSE IT.")
    httpd.serve_forever()
