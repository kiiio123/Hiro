import re
import unittest
from html.parser import HTMLParser
from studio import build


class Document(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.tags = []
        self.feed(html)

    def handle_starttag(self, tag, attrs):
        self.tags.append((tag, dict(attrs)))

    def values(self, attr):
        return [attrs[attr] for _, attrs in self.tags if attr in attrs]


class StudioTest(unittest.TestCase):
    def setUp(self):
        self.html = build.render()
        self.doc = Document(self.html)

    def test_template(self):
        self.assertNotIn("{{", self.html)
        self.assertEqual(sum(tag == "h1" for tag, attrs in self.doc.tags), 1)
        ids = self.doc.values("id")
        self.assertEqual(len(ids), len(set(ids)))
        for href in self.doc.values("href"):
            if href.startswith("#"):
                self.assertIn(href[1:], ids)
        for target in self.doc.values("aria-controls") + self.doc.values("aria-labelledby"):
            self.assertIn(target, ids)

    def test_assets(self):
        paths = self.doc.values("src") + self.doc.values("href") + self.doc.values("data-src")
        for path in paths:
            if path.startswith("studio/"):
                file = build.OUTPUT / path
                self.assertTrue(file.is_file(), path)
                self.assertGreater(file.stat().st_size, 10)
        sheet = build.OUTPUT / "studio" / "site.css"
        for font in re.findall(r"url\((fonts/[^)]+)\)", sheet.read_text(encoding="utf-8")):
            self.assertEqual((sheet.parent / font).read_bytes()[:4], b"wOF2")
        for tag, attrs in self.doc.tags:
            if tag == "img":
                self.assertIn("alt", attrs)

    def test_demos_and_services(self):
        js = (build.OUTPUT / "studio" / "site.js").read_text(encoding="utf-8")
        for slug, brand, _, service, *_ in build.PROJECTS:
            self.assertEqual(self.doc.values("data-open").count(slug), 2)
            self.assertIn(f"{slug}: {{", js)
            self.assertIn(f"title: '{brand}', service: '{service}'", js)
            self.assertIn(f"<option>{service}</option>", self.html)
            self.assertIn(service, self.doc.values("data-service"))

    def test_contact_modes(self):
        self.assertIn('data-phone="" data-email=""', self.html)
        self.assertNotIn("mailto:", self.html)
        self.assertNotIn("wa.me/", self.html)
        configured = build.render("573000000000", "hello@example.com")
        self.assertIn('href="https://wa.me/573000000000"', configured)
        self.assertIn('href="mailto:hello@example.com"', configured)
        for phone, email in [("+570", ""), ("", "test@"), ("", "a@a.co\nline"), ("", 'x"@a.co')]:
            with self.assertRaises(ValueError):
                build.render(phone, email)


if __name__ == "__main__":
    unittest.main()
