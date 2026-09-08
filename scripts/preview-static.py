#!/usr/bin/env python3
"""Preview the included production build without installing Node dependencies."""
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
import webbrowser

root = Path(__file__).resolve().parents[1] / 'dist'
if not (root / 'index.html').is_file():
    raise SystemExit('Production files missing. Run npm ci and npm run build first, or use the complete V3 delivery.')
with ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=str(root))) as server:
    url = 'http://127.0.0.1:%s/' % server.server_port
    print('V3 preview: ' + url, flush=True)
    print('Gallery: ' + url + 'photography/', flush=True)
    print('Press Control+C to stop.', flush=True)
    webbrowser.open(url)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
