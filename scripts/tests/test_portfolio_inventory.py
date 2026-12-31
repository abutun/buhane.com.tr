from collections import Counter
from hashlib import sha256
from html.parser import HTMLParser
from pathlib import Path
import re
import unittest


class InventoryParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.cards = {}
        self.map_links = []
        self.map_labels = {}
        self.stylesheets = []
        self.local_scripts = []
        self.hero_totals = []
        self.about_totals = []
        self.capture = None
        self.current_map = None
        self.map_label = None

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        classes = set(attrs.get("class", "").split())
        if "product-card" in classes:
            self.cards[attrs["data-product-id"]] = attrs["data-product-category"]
        if "map-product" in classes:
            self.map_links.append(attrs["href"])
            self.current_map = attrs["href"]
            self.map_labels[self.current_map] = {}
        if self.current_map and tag == "span":
            for label in ("map-product-name", "map-product-type"):
                if label in classes:
                    self.map_label = label
                    self.map_labels[self.current_map][label] = ""
        if tag == "link" and attrs.get("rel") == "stylesheet":
            self.stylesheets.append(attrs["href"])
        if tag == "script" and attrs.get("src", "").startswith("/"):
            self.local_scripts.append(attrs["src"])
        if tag == "dt":
            self.capture = ("dt", self.hero_totals)
        elif "stat-number" in classes:
            self.capture = (tag, self.about_totals)

    def handle_data(self, data):
        if self.current_map and self.map_label:
            self.map_labels[self.current_map][self.map_label] += data
        if self.capture and data.strip():
            self.capture[1].append(int(data.strip()))

    def handle_endtag(self, tag):
        if tag == "span":
            self.map_label = None
        elif tag == "a":
            self.current_map = None
        if self.capture and self.capture[0] == tag:
            self.capture = None


class PortfolioInventoryTests(unittest.TestCase):
    def test_bilingual_totals_and_product_categories_are_synchronized(self):
        root = Path(__file__).resolve().parents[2]
        for locale, page, base in (
            ("en", "index.html", "/products/"),
            ("tr", "tr/index.html", "/tr/urunler/"),
        ):
            with self.subTest(locale=locale):
                parser = InventoryParser()
                parser.feed((root / page).read_text(encoding="utf-8"))
                self.assertEqual(17, len(parser.cards))
                self.assertEqual(
                    Counter(app=6, game=6, saas=4, publication=1),
                    Counter(parser.cards.values()),
                )
                self.assertEqual("saas", parser.cards["mintropolis"])
                self.assertEqual("app", parser.cards["leaselore"])
                self.assertEqual([17, 6, 6, 5], parser.hero_totals)
                self.assertEqual(parser.hero_totals, parser.about_totals)
                self.assertEqual("game", parser.cards["kryovant"])
                self.assertEqual("app", parser.cards["shotidy"])
                self.assertEqual("saas", parser.cards["buhane-works"])
                expected_links = [f"{base}{slug}/" for slug in parser.cards]
                self.assertCountEqual(expected_links, parser.map_links)
                for href in expected_links:
                    self.assertTrue((root / href.lstrip("/") / "index.html").is_file(), href)

    def test_leaselore_map_tile_has_localized_name_and_app_label(self):
        root = Path(__file__).resolve().parents[2]
        for page, href, category in (
            ("index.html", "/products/leaselore/", "App"),
            ("tr/index.html", "/tr/urunler/leaselore/", "Uygulama"),
        ):
            with self.subTest(page=page):
                parser = InventoryParser()
                parser.feed((root / page).read_text(encoding="utf-8"))
                self.assertEqual(
                    {"map-product-name": "LeaseLore", "map-product-type": category},
                    parser.map_labels[href],
                )

    def assert_versioned_asset(self, path, name, extension):
        self.assertRegex(path, rf"^/{name}\.[0-9a-f]{{12}}\.{extension}$")
        asset = Path(__file__).resolve().parents[2] / path[1:]
        self.assertTrue(asset.is_file(), path)
        content = asset.read_bytes()
        digest = sha256(content).hexdigest()[:12]
        self.assertEqual(f"/{name}.{digest}.{extension}", path)
        return content

    def test_homepages_use_the_same_versioned_shared_stylesheet(self):
        root = Path(__file__).resolve().parents[2]
        shared_assets = None
        for page in ("index.html", "tr/index.html"):
            with self.subTest(page=page):
                parser = InventoryParser()
                parser.feed((root / page).read_text(encoding="utf-8"))
                self.assertEqual(1, len(parser.stylesheets), parser.stylesheets)
                self.assertEqual(1, len(parser.local_scripts), parser.local_scripts)
                assets = (parser.stylesheets[0], parser.local_scripts[0])
                if shared_assets is None:
                    shared_assets = assets
                self.assertEqual(shared_assets, assets)
                css = self.assert_versioned_asset(assets[0], "styles", "css")
                self.assert_versioned_asset(assets[1], "script", "js")
                imports = re.findall(r"""@import\s+url\(["']?(/tokens[^"')]+)["']?\)""", css.decode())
                self.assertEqual(1, len(imports), imports)
                self.assert_versioned_asset(imports[0], "tokens", "css")


if __name__ == "__main__":
    unittest.main()
