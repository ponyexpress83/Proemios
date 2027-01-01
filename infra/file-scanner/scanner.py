
# Deployment notes (candidate, not enabled in the application)
# # Proemios private antivirus adapter (candidate)
# 
# This component implements the existing server-only `FILE_SCANNER_URL` / `FILE_SCANNER_TOKEN` contract. It is **not deployed** and its current tests use a fake ClamAV transport. It is not a replacement for the existing structural content checks.
# 
# ## Deployment prerequisites / owner decision
# 
# Deploy only on an approved EU-hosted private compute service under the controller's instructions, after verifying the data processing terms, location, security, cost and retention. Keep ClamAV internal; never expose its unauthenticated daemon to the public internet. Use a reviewed, pinned version of the official ClamAV container, a pinned Python runtime, a TLS reverse proxy, firewall, request time/size/concurrency limits and dependency/OS patching. Do not mount document volumes or log request bodies, URLs containing credentials, filenames or scanner responses containing names. No outbound document transfer or public malware-analysis services. Only permit the daemon signature update network access; application network access limited to the required internal service.
# 
# The adapter receives authenticated binary POSTs to `/scan`, streams bytes to the private daemon `clamav:3310`, and returns exactly `{"clean":true}` only for a complete `stream: OK` verdict; a detection yields `{"clean":false}`, and any limit, timeout, malformed response or failure is rejected. No filename or document content is persisted by the adapter. Review ClamAV temporary-file behavior and configure encrypted ephemeral work storage with cleanup; keep only definitions persistently. Configure ClamAV `StreamMaxLength`, `MaxFileSize`, `MaxScanSize`, archive/recursion/scan limits and the alert-on-exceeded-limits policy to cover the permitted Proemios upload size without silent skips; reject unsupported/encrypted content. The provider may not meet the caller's current 20s timeout for very large archives: size/latency tests are mandatory.
# 
# Do not change the production launch flags until all gate checks pass. Provision secrets as server-only sensitive env vars (no value in Git or frontend). Use the same newly generated high-entropy token in the adapter and Vercel `FILE_SCANNER_TOKEN`. `FILE_SCANNER_URL` must be the exact verified HTTPS scan endpoint. Configure in isolated Preview first.
# 
# ## Verification
# 
# `python -m unittest -v` runs synthetic protocol and HTTP authorization tests locally, no external requests or documents. Before production, deploy in a protected test environment and exercise a clean synthetic document, the standard safe antivirus test fixture (EICAR from its official source), limits, malformed inputs, unavailable daemon, timeout, private archive write/read/deletion with separate authenticated test actors and rejection of unauthorized reads. Verify ClamAV signatures update and are fresh; inspect only sanitized service health and error counts. Confirm no request bodies/material are retained, then record approval and test evidence. Never enable the production flag solely because these mock tests pass.
"""Private streaming adapter for the Proemios FILE_SCANNER_URL contract.
Never writes or logs document bytes. TLS termination is required in deployment.
"""
import hmac
import json
import os
import socket
import struct
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

MAX_BYTES = 100 * 1024 * 1024
CHUNK_BYTES = 64 * 1024
TIMEOUT = 15
SLOTS = threading.BoundedSemaphore(2)


def scan_stream(stream, size, connect):
    """Only a complete ClamAV OK verdict is clean; errors fail closed."""
    with connect() as sock:
        sock.settimeout(TIMEOUT)
        sock.sendall(b'zINSTREAM\0')
        remaining = size
        while remaining:
            chunk = stream.read(min(CHUNK_BYTES, remaining))
            if not chunk:
                raise ValueError('truncated body')
            if len(chunk) > remaining:
                raise ValueError('invalid length')
            sock.sendall(struct.pack('!I', len(chunk)) + chunk)
            remaining -= len(chunk)
        sock.sendall(struct.pack('!I', 0))
        response = bytearray()
        while b'\0' not in response:
            chunk = sock.recv(256)
            if not chunk or len(response) + len(chunk) > 1024:
                raise ValueError('invalid scanner response')
            response.extend(chunk)
        result, tail = bytes(response).split(b'\0', 1)
        if tail:
            raise ValueError('unexpected scanner response')
        if result == b'stream: OK':
            return True
        if result.startswith(b'stream: ') and result.endswith(b' FOUND'):
            return False
        raise ValueError('scanner unavailable or limit exceeded')


def connect_clamd():
    # Only the internal, unexposed ClamAV service is reachable from this adapter.
    return socket.create_connection(('clamav', 3310), timeout=3)


class Handler(BaseHTTPRequestHandler):
    protocol_version = 'HTTP/1.0'
    def log_message(self, *_):
        # Do not log paths, addresses, headers, document names or contents.
        pass

    def reply(self, status, data):
        payload = json.dumps(data).encode('ascii')
        self.send_response(status)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Content-Length', str(len(payload)))
        self.send_header('Connection', 'close')
        self.end_headers()
        self.wfile.write(payload)
        self.close_connection = True

    def do_POST(self):
        if self.path != '/scan':
            return self.reply(404, {'error': 'not found'})
        secret = self.server.scanner_token
        supplied = self.headers.get('Authorization', '').encode('utf-8')
        if not hmac.compare_digest(supplied, b'Bearer ' + secret):
            return self.reply(401, {'error': 'unauthorized'})
        if self.headers.get('Content-Type') != 'application/octet-stream' or self.headers.get('Transfer-Encoding'):
            return self.reply(415, {'error': 'unsupported body'})
        lengths = self.headers.get_all('Content-Length', [])
        if len(lengths) != 1 or not lengths[0].isascii() or not lengths[0].isdigit() or len(lengths[0]) > 10:
            return self.reply(400, {'error': 'invalid length'})
        size = int(lengths[0])
        if not 0 < size <= MAX_BYTES:
            return self.reply(413, {'error': 'invalid size'})
        if not SLOTS.acquire(blocking=False):
            return self.reply(503, {'error': 'busy'})
        try:
            self.connection.settimeout(TIMEOUT)
            clean = scan_stream(self.rfile, size, self.server.clamd_connect)
        except (OSError, ValueError):
            return self.reply(503, {'error': 'scan unavailable'})
        finally:
            SLOTS.release()
        self.reply(200, {'clean': clean})


def main():
    token = os.environ.get('FILE_SCANNER_TOKEN', '').encode('utf-8')
    if len(token) < 32:
        raise SystemExit('FILE_SCANNER_TOKEN must be at least 32 bytes')
    server = ThreadingHTTPServer(('0.0.0.0', 8080), Handler)
    server.scanner_token = token
    server.clamd_connect = connect_clamd
    server.serve_forever()



import io
import unittest
import struct

class FakeClamd:
    def __init__(self, response):
        self.response = response
        self.sent = bytearray()
    def __enter__(self): return self
    def __exit__(self, *_): pass
    def settimeout(self, _): pass
    def sendall(self, value): self.sent.extend(value)
    def recv(self, _):
        if isinstance(self.response, Exception): raise self.response
        data, self.response = self.response, b''
        return data

class ScannerTests(unittest.TestCase):
    def test_clean(self):
        scanner = FakeClamd(b'stream: OK\0')
        self.assertTrue(scan_stream(io.BytesIO(b'fake text'), 9, lambda: scanner))
        self.assertEqual(scanner.sent, b'zINSTREAM\0' + struct.pack('!I', 9) + b'fake text' + bytes(4))
    def test_detected(self):
        scanner = FakeClamd(b'stream: Test-Signature FOUND\0')
        self.assertFalse(scan_stream(io.BytesIO(b'fake'), 4, lambda: scanner))
    def test_refuse_errors(self):
        for response in [b'stream: Size limit exceeded ERROR\0', b'OK\0', b'', b'stream: OK', b'stream: OK\0junk', TimeoutError()]:
            with self.subTest(response=response):
                with self.assertRaises((ValueError, OSError)):
                    scan_stream(io.BytesIO(b'fake'), 4, lambda: FakeClamd(response))
    def test_refuse_truncated_upload(self):
        with self.assertRaises(ValueError):
            scan_stream(io.BytesIO(b'fake'), 5, lambda: FakeClamd(b'stream: OK\0'))
    def test_streams_in_chunks(self):
        body = b'x' * 70000
        scanner = FakeClamd(b'stream: OK\0')
        self.assertTrue(scan_stream(io.BytesIO(body), len(body), lambda: scanner))
        self.assertEqual(scanner.sent[:14], b'zINSTREAM\0' + struct.pack('!I', 65536))
        self.assertEqual(scanner.sent[-4:], bytes(4))


# Integration against the HTTP adapter, with the ClamAV socket replaced.
import http.client
import threading
from http.server import ThreadingHTTPServer

class HTTPTests(unittest.TestCase):
    def setUp(self):
        self.server = ThreadingHTTPServer(('127.0.0.1', 0), Handler)
        self.server.scanner_token = b'test-only-key-not-production-12345'
        self.server.clamd_connect = lambda: FakeClamd(b'stream: OK\0')
        self.thread = threading.Thread(target=self.server.serve_forever, daemon=True)
        self.thread.start()
    def tearDown(self):
        self.server.shutdown(); self.server.server_close(); self.thread.join()
    def request(self, token=True, body=b'fake text', media='application/octet-stream'):
        h = {'Content-Type': media}
        if token: h['Authorization'] = 'Bearer ' + self.server.scanner_token.decode()
        connection = http.client.HTTPConnection('127.0.0.1', self.server.server_port, timeout=3)
        try:
            connection.request('POST','/scan',body=body,headers=h)
            r=connection.getresponse(); return r.status, r.read()
        finally: connection.close()
    def test_auth_and_clean(self):
        self.assertEqual(self.request(token=False)[0],401)
        self.assertEqual(self.request(),(200,b'{"clean": true}'))
    def test_detected(self):
        self.server.clamd_connect = lambda: FakeClamd(b'stream: Sample FOUND\0')
        self.assertEqual(self.request(),(200,b'{"clean": false}'))
    def test_unavailable(self):
        self.server.clamd_connect = lambda: FakeClamd(TimeoutError())
        self.assertEqual(self.request()[0],503)
    def test_bad_body(self):
        self.assertEqual(self.request(body=b'')[0],413)
        self.assertEqual(self.request(media='text/plain')[0],415)


if __name__ == '__main__':
    import sys
    if sys.argv[1:] == ['--self-test']:
        unittest.main(argv=[sys.argv[0]])
    elif not sys.argv[1:]:
        main()
    else:
        raise SystemExit('Usage: scanner.py [--self-test]')
