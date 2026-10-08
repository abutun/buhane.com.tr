from html.parser import HTMLParser
from pathlib import Path
import unittest

from scripts.preview_status import valid_query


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
                pages.append(parser)
        self.assertEqual(pages[0].ids, pages[1].ids)
        self.assertEqual(pages[0].scripts, pages[1].scripts)

    def test_homepages_link_to_localized_status(self):
        root = Path(__file__).resolve().parents[2]
        for page, route in (("index.html", "/status/"), ("tr/index.html", "/tr/status/")):
            self.assertIn(f'href="{route}"', (root / page).read_text(encoding="utf-8"))

    def test_preview_proxy_bounds_and_allowlist(self):
        for query in ("days=30", "days=1&page=0&size=100", "monitorId=cosmic-meta-api&page=1000"):
            self.assertTrue(valid_query(query), query)
        for query in ("days=31", "days=0", "page=1001", "size=101", "days=1&days=30", "url=https://example.com", "monitorId=../../secrets", "size=-1"):
            self.assertFalse(valid_query(query), query)


if __name__ == "__main__":
    unittest.main()
