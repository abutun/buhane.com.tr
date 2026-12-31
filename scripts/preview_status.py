"""Loopback-only static preview with a bounded proxy for the public status API."""

import argparse
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import re
from urllib.error import HTTPError, URLError
from urllib.parse import parse_qs, urlsplit
from urllib.request import Request, urlopen


ROOT = Path(__file__).resolve().parents[1]
API = "https://api.cosmicmeta.io/public"
PREFIX = "/__status-api"
ROUTES = re.compile(r"^/status(?:/monitors(?:/[a-zA-Z0-9_.-]+)?|/incidents)?$")
MAX_RESPONSE = 2 * 1024 * 1024


def valid_query(query):
    params = parse_qs(query, keep_blank_values=True)
    if set(params) - {"days", "page", "size", "monitorId"}:
        return False
    for key, maximum in (("days", 30), ("page", 1000), ("size", 100)):
        if key not in params:
            continue
        values = params[key]
        if len(values) != 1 or not values[0].isdigit():
            return False
        if not (0 if key == "page" else 1) <= int(values[0]) <= maximum:
            return False
    if "monitorId" in params and (
        len(params["monitorId"]) != 1 or not re.fullmatch(r"[a-zA-Z0-9_.-]+", params["monitorId"][0])
    ):
        return False
    return True


class PreviewHandler(SimpleHTTPRequestHandler):
    fixture_dir = None
    # Mirror the deployed host so .mjs cannot silently work only in local preview.
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, ".mjs": "application/octet-stream"}

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def end_headers(self):
        self.send_header("X-Content-Type-Options", "nosniff")
        super().end_headers()

    def reply(self, code, body, content_type):
        self.send_response(code)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        parsed = urlsplit(self.path)
        if parsed.path.startswith(PREFIX):
            route = parsed.path.removeprefix(PREFIX)
            if not ROUTES.fullmatch(route) or not valid_query(parsed.query):
                self.reply(400, b'{"error":"Invalid preview request"}', "application/json")
                return
            if self.fixture_dir:
                self.serve_fixture(route, parsed.query)
                return
            request = Request(API + route + ("?" + parsed.query if parsed.query else ""),
                              headers={"Accept": "application/json", "User-Agent": "Buhane-status-preview/1.0"})
            try:
                with urlopen(request, timeout=10) as response:
                    body = response.read(MAX_RESPONSE + 1)
                    if len(body) > MAX_RESPONSE:
                        raise ValueError("Response too large")
                self.reply(200, body, "application/json; charset=utf-8")
            except (HTTPError, URLError, TimeoutError, ValueError):
                self.reply(503, b'{"error":"Status data unavailable"}', "application/json")
            return
        if parsed.path in {"/status/", "/tr/status/"}:
            html = (ROOT / parsed.path.lstrip("/") / "index.html").read_bytes()
            html = html.replace(b'data-status-api="https://api.cosmicmeta.io/public"',
                                b'data-status-api="/__status-api"')
            self.reply(200, html, "text/html; charset=utf-8")
            return
        super().do_GET()

    def serve_fixture(self, route, query):
        params = parse_qs(query)
        if route == "/status":
            filename = "overview-" + params.get("days", ["30"])[0] + ".json"
        elif route == "/status/incidents":
            filename = "incidents-" + params.get("monitorId", ["all"])[0] + "-" + params.get("page", ["0"])[0] + ".json"
        else:
            filename = "detail-" + route.rsplit("/", 1)[-1] + "-" + params.get("days", ["30"])[0] + ".json"
        try:
            raw = (self.fixture_dir / filename).read_bytes()
            payload = json.loads(raw)
            if payload.get("preview_http_status"):
                self.reply(payload["preview_http_status"], b'{"error":"Test response"}', "application/json")
            else:
                self.reply(200, raw, "application/json")
        except (FileNotFoundError, ValueError):
            self.reply(503, b'{"error":"Missing test fixture"}', "application/json")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=8767)
    parser.add_argument("--fixture-dir", type=Path, help="Explicit test fixtures instead of live API data")
    args = parser.parse_args()
    PreviewHandler.fixture_dir = args.fixture_dir
    server = ThreadingHTTPServer(("127.0.0.1", args.port), PreviewHandler)
    print(f"Status preview: http://127.0.0.1:{args.port}/status/", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
