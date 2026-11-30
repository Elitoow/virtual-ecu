from html.parser import HTMLParser
from pathlib import Path
import sys
from urllib.parse import urlparse

ROOT = Path(sys.argv[1] if len(sys.argv) > 1 else ".").resolve()
HTML_FILES = ["index.html", "lab.html", "module.html", "simulator.html", "tune.html"]

class Assets(HTMLParser):
    def __init__(self):
        super().__init__()
        self.references = []
    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        for key in ("src", "href"):
            value = attrs.get(key)
            if not value:
                continue
            parsed = urlparse(value)
            if parsed.scheme or parsed.netloc:
                continue
            if key == "href" and Path(parsed.path).suffix.lower() not in {".css", ".js", ".svg", ".ico", ".webmanifest"}:
                continue
            self.references.append((tag, key, parsed.path))

missing = []
for name in HTML_FILES:
    page = ROOT / name
    if not page.is_file():
        missing.append(f"missing page: {name}")
        continue
    parser = Assets()
    parser.feed(page.read_text(encoding="utf-8"))
    for tag, attr, ref in parser.references:
        target = (page.parent / ref).resolve()
        if not target.is_relative_to(ROOT) or not target.is_file():
            missing.append(f"{name}: {tag} {attr} -> {ref}")
if missing:
    print("Static asset integrity failed:")
    for item in missing:
        print(f"- {item}")
    raise SystemExit(1)
print(f"Static asset integrity passed: {len(HTML_FILES)} pages checked under {ROOT}")
