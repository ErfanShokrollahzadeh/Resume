"""Static regression checks for every version of the work-sample gallery.

Run from the project root: python3 -m unittest discover -s tests
"""
from html.parser import HTMLParser
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]
VERSIONS = ("", "dark", "ltr", "ltr/dark")
WORK_PAGES = [ROOT / version / name for version in VERSIONS
              for name in ("works.html", "works_v2.html", "one-page.html")]
HOME_PAGES = [ROOT / name for name in ("index.html", "index-en.html")]


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.path = path
        self.tags = []
        self.feed(path.read_text(encoding="utf-8"))

    def handle_starttag(self, tag, attrs):
        self.tags.append((tag, dict(attrs)))

    def images(self):
        for tag, attrs in self.tags:
            if tag != "img":
                continue
            classes = attrs.get("class", "").split()
            if ("gallery-grid__image" in classes
                    or "work-sample-image" in classes
                    or (self.path == ROOT / "works_v2.html"
                        and "header__photo-img" not in classes)):
                yield attrs


class PortfolioPerformanceTests(unittest.TestCase):
    def test_gallery_images_load_progressively(self):
        for path in WORK_PAGES + HOME_PAGES:
            with self.subTest(page=path.relative_to(ROOT)):
                page = Page(path)
                images = list(page.images())
                self.assertTrue(images)
                eager_count = (0 if path in HOME_PAGES or path.name == "one-page.html"
                               else 2 if path.name == "works_v2.html" else 3)
                for index, attrs in enumerate(images):
                    self.assertEqual(attrs.get("loading"),
                                     "eager" if index < eager_count else "lazy")
                    self.assertEqual(attrs.get("decoding"), "async")
                    self.assertGreater(int(attrs.get("width", 0)), 0)
                    self.assertGreater(int(attrs.get("height", 0)), 0)
                    self.assertNotIn("lazyload", attrs.get("class", "").split())
                    preview = path.parent / attrs["src"]
                    self.assertTrue(preview.is_file(), preview)
                    if "data-zoom-src" in attrs:
                        self.assertIn("data-zoom", attrs)
                        original = path.parent / attrs["data-zoom-src"]
                        self.assertTrue(original.is_file(), original)
                        self.assertLess(preview.stat().st_size, original.stat().st_size)

    def test_no_fullscreen_preloader_on_work_pages(self):
        for path in WORK_PAGES:
            with self.subTest(page=path.relative_to(ROOT)):
                self.assertFalse(any("preloader" in attrs.get("class", "").split()
                                     for _, attrs in Page(path).tags))

    def test_video_downloads_deferred(self):
        for path in WORK_PAGES + HOME_PAGES:
            with self.subTest(page=path.relative_to(ROOT)):
                tags = Page(path).tags
                videos = [attrs for tag, attrs in tags if tag == "video"]
                if not videos:
                    continue
                self.assertTrue(any(tag == "script"
                                    and attrs.get("src", "").endswith("/portfolio-video.js")
                                    and (path.parent / attrs["src"]).is_file()
                                    for tag, attrs in tags))
                for attrs in videos:
                    self.assertEqual(attrs.get("preload"), "none")
                    self.assertIn("controls", attrs)
                    self.assertIn("data-preview-on-scroll", attrs)
                    if attrs.get("poster"):
                        self.assertTrue((path.parent / attrs["poster"]).is_file())
                for tag, attrs in tags:
                    if tag == "source" and attrs.get("type") == "video/mp4":
                        self.assertTrue((path.parent / attrs["src"]).is_file())


if __name__ == "__main__":
    unittest.main()
