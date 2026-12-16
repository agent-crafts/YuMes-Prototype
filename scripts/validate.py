from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit, unquote

root = Path(__file__).resolve().parents[1]
errors = []

class References(HTMLParser):
    def __init__(self, page):
        super().__init__()
        self.page = page

    def handle_starttag(self, tag, attrs):
        for key, value in attrs:
            if key not in ("src", "href") or not value:
                continue
            url = urlsplit(value)
            if url.scheme or url.netloc or not url.path:
                continue
            if url.path.startswith("/"):
                errors.append(f"{self.page}: root-relative reference {value}")
                continue
            target = (self.page.parent / unquote(url.path)).resolve()
            if not target.is_relative_to(root) or not target.exists():
                errors.append(f"{self.page}: missing reference {value}")

pages = [root / "index.html", *sorted((root / "pages").rglob("*.html"))]
for page in pages:
    References(page).feed(page.read_text(encoding="utf-8"))
if errors:
    raise SystemExit("\n".join(errors))
print(f"Validated local references in {len(pages)} HTML pages.")
