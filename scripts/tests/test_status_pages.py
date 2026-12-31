from html.parser import HTMLParser
from http.server import ThreadingHTTPServer
from pathlib import Path
import threading
import unittest
from urllib.request import urlopen

from scripts.preview_status import PreviewHandler, valid_query


class PageParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = []
        self.links = []
        self.scripts = []
        self.api = None

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if "id" in attrs:
            self.ids.append(attrs["id"])
        if tag == "link":
            self.links.append(attrs)
        if tag == "script" and "src" in attrs:
            self.scripts.append(attrs)
        if tag == "body":
            self.api = attrs.get("data-status-api")


class StatusPageTests(unittest.TestCase):
    def test_bilingual_status_documents_share_controls_and_assets(self):
        root = Path(__file__).resolve().parents[2]
        pages = []
        for path, canonical in (
            ("status/index.html", "https://buhane.com.tr/status/"),
            ("tr/status/index.html", "https://buhane.com.tr/tr/status/"),
        ):
            with self.subTest(path=path):
                parser = PageParser()
                parser.feed((root / path).read_text(encoding="utf-8"))
                self.assertEqual(len(set(parser.ids)), len(parser.ids))
                self.assertEqual("https://api.cosmicmeta.io/public", parser.api)
                self.assertEqual([canonical], [item["href"] for item in parser.links if item.get("rel") == "canonical"])
                self.assertEqual({"en", "tr", "x-default"}, {item["hreflang"] for item in parser.links if item.get("rel") == "alternate"})
                self.assertEqual("module", parser.scripts[0]["type"])
                self.assertEqual(".js", Path(parser.scripts[0]["src"].split("?", 1)[0]).suffix)
                self.assertTrue((root / parser.scripts[0]["src"].split("?", 1)[0].lstrip("/")).is_file())
                pages.append(parser)
        self.assertEqual(pages[0].ids, pages[1].ids)
        self.assertEqual(pages[0].scripts, pages[1].scripts)

    def test_browser_module_import_uses_javascript_extension(self):
        root = Path(__file__).resolve().parents[2]
        client = (root / "status/status.js").read_text(encoding="utf-8")
        self.assertIn("from './model.js?", client)
        self.assertNotIn(".mjs", client)
        self.assertTrue((root / "status/model.js").is_file())

    def test_homepages_link_to_localized_status(self):
        root = Path(__file__).resolve().parents[2]
        for page, route in (("index.html", "/status/"), ("tr/index.html", "/tr/status/")):
            self.assertIn(f'href="{route}"', (root / page).read_text(encoding="utf-8"))

    def test_preview_proxy_bounds_and_allowlist(self):
        for query in ("days=30", "days=1&page=0&size=100", "monitorId=cosmic-meta-api&page=1000"):
            self.assertTrue(valid_query(query), query)
        for query in ("days=31", "days=0", "page=1001", "size=101", "days=1&days=30", "url=https://example.com", "monitorId=../../secrets", "size=-1"):
            self.assertFalse(valid_query(query), query)


class StrictMimePreviewTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = ThreadingHTTPServer(("127.0.0.1", 0), PreviewHandler)
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()
        cls.origin = f"http://127.0.0.1:{cls.server.server_port}"

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()
        cls.thread.join(timeout=2)

    def test_preview_mirrors_production_mjs_mime(self):
        handler = object.__new__(PreviewHandler)
        self.assertEqual("application/octet-stream", handler.guess_type("unsupported.mjs"))

    def test_localized_module_graph_has_javascript_mime_under_nosniff(self):
        for route in ("/status/", "/tr/status/"):
            with self.subTest(route=route):
                with urlopen(self.origin + route, timeout=3) as response:
                    parser = PageParser()
                    parser.feed(response.read().decode("utf-8"))
                for asset in (parser.scripts[0]["src"], "/status/model.js?v=20261008-mimefix"):
                    with urlopen(self.origin + asset, timeout=3) as response:
                        self.assertIn(response.headers.get_content_type(), {"text/javascript", "application/javascript"})
                        self.assertEqual("nosniff", response.headers.get("X-Content-Type-Options"))
                        self.assertTrue(response.read())


if __name__ == "__main__":
    unittest.main()
