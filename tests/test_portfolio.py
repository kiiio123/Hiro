import base64
import json
import re
import struct
import unittest
from html.parser import HTMLParser

from studio import build


class Elements(HTMLParser):
    def __init__(self, content):
        super().__init__()
        self.tags = []
        self.feed(content)

    def handle_starttag(self, tag, attrs):
        self.tags.append((tag, dict(attrs)))

    def values(self, name):
        return [item[name] for _, item in self.tags if name in item]


class PortfolioTest(unittest.TestCase):
    def test_shop(self):
        shop = build.render_shop("shop@example.com")
        self.assertNotIn("{{", shop)
        parsed = Elements(shop)
        ids = parsed.values("id")
        self.assertEqual(len(ids), len(set(ids)))
        self.assertEqual(parsed.values("data-email"), ["shop@example.com"])
        self.assertIn("mailto:shop@example.com", parsed.values("href"))
        self.assertEqual(parsed.values("data-id"), [p[0] for p in build.PRODUCTS])
        self.assertEqual([int(p) for p in parsed.values("data-price")], [299900, 199900, 499900])
        self.assertEqual(sum(int(p) for p in parsed.values("data-price")), 999700)
        for name in ["", "a@b", "x@y.co?body=abc", '"x"@test.com']:
            with self.assertRaises(ValueError):
                build.render_shop(name)

    def test_links_and_resources(self):
        home = build.render(email=build.EMAIL)
        shop = build.render_shop()
        self.assertIn("tienda.html", Elements(home).values("href"))
        for page in [home, shop]:
            doc = Elements(page)
            for path in doc.values("src") + doc.values("href") + doc.values("data-src"):
                if path.startswith(("https:", "mailto:")):
                    continue
                name, _, anchor = path.partition("#")
                if name:
                    self.assertTrue((build.OUTPUT / name).is_file(), path)
                if anchor:
                    target = Elements(home) if name == "index.html" else doc
                    self.assertIn(anchor, target.values("id"), path)
            for target in doc.values("aria-labelledby") + doc.values("aria-controls"):
                self.assertIn(target, doc.values("id"))

    def test_languages(self):
        data = json.loads((build.SOURCE / "languages.json").read_text(encoding="utf-8"))
        self.assertTrue({"C++", "C#", "TypeScript", "Python", "SQL", "JavaScript"} <= {item["label"] for item in data})
        home = build.render()
        for item in data:
            self.assertIn(f'data-file="{item["file"]}"', home)
        self.assertEqual(home.count('aria-pressed="true"'), 1)

    def test_3d_mesh(self):
        js = (build.OUTPUT / "studio" / "geometry.js").read_text(encoding="ascii")
        encoded = re.fullmatch(r'window.hiroMesh="([A-Za-z0-9+/=]+)"', js.strip())
        data = base64.b64decode(encoded[1], validate=True)
        faces = list(struct.iter_unpack("<BB12h", data))
        self.assertGreater(len(faces), 4000)
        self.assertEqual({f[0] for f in faces}, set(range(5)))
        self.assertEqual({f[1] for f in faces}, set(range(9)))
        self.assertLess(max(abs(v) for f in faces for v in f[2:]), 30000)


if __name__ == "__main__":
    unittest.main()
