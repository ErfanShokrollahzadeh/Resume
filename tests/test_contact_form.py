"""Check that all contact-form versions use one shared, valid delivery handler."""
from html.parser import HTMLParser
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]
PAGES = [
    ROOT / prefix / name
    for prefix in ("", "dark", "ltr", "ltr/dark")
    for name in ("contact.html", "one-page.html")
] + [ROOT / "index.html", ROOT / "index-en.html"]


class Page(HTMLParser):
    def __init__(self, source):
        super().__init__()
        self.forms = []
        self.active = None
        self.scripts = []
        self.styles = []
        self.feed(source)

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "form" and "data-contact-form" in attrs:
            self.active = (attrs, [])
            self.forms.append(self.active)
        elif self.active is not None:
            self.active[1].append((tag, attrs))
        if tag == "script" and attrs.get("src"):
            self.scripts.append(attrs["src"])
        if tag == "link" and attrs.get("href"):
            self.styles.append(attrs["href"])

    def handle_endtag(self, tag):
        if tag == "form":
            self.active = None


class ContactFormTests(unittest.TestCase):
    def test_all_form_versions(self):
        for path in PAGES:
            with self.subTest(page=path.relative_to(ROOT)):
                source = path.read_text(encoding="utf-8")
                page = Page(source)
                self.assertEqual(len(page.forms), 1)
                attrs, tags = page.forms[0]
                self.assertEqual(attrs.get("method"), "post")
                self.assertNotIn("data-toggle", attrs)
                fields = {a["name"]: a for tag, a in tags
                          if tag in ("input", "textarea") and "name" in a}
                for name in ("name", "email", "message"):
                    self.assertIn(name, fields)
                    self.assertIn("required", fields[name])
                    self.assertIn("maxlength", fields[name])
                self.assertEqual(fields["email"].get("type"), "email")
                self.assertIn("website", fields)
                self.assertEqual(sum("data-contact-status" in a for _, a in tags), 1)
                self.assertTrue(any(tag == "button" and a.get("type") == "submit"
                                    for tag, a in tags))
                handlers = [s for s in page.scripts if s.endswith("/contact-form.js")]
                styles = [s for s in page.styles if s.endswith("/contact-form.css")]
                self.assertEqual(len(handlers), 1)
                self.assertEqual(len(styles), 1)
                self.assertTrue((path.parent / handlers[0]).is_file())
                self.assertTrue((path.parent / styles[0]).is_file())
                self.assertNotIn("your-backend-endpoint", source)
                self.assertNotIn("emailjs.sendForm", source)

    def test_legacy_php_handler_removed(self):
        common = (ROOT / "assets/js/common.js").read_text()
        self.assertNotIn("assets/php/form-contact.php", common)
        self.assertFalse((ROOT / "js/main.js").exists())


if __name__ == "__main__":
    unittest.main()
