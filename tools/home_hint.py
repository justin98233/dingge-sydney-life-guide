"""页眉“点这里回到主页”提示（2026-12-25 Justin 定）。可重复执行；首页本身只在切到找、领、听、享时显示。

单独使用：python3 tools/home_hint.py [网站目录]
"""
import re
import sys
from pathlib import Path

CSS = '<link rel="stylesheet" href="home-hint.css?v=20261225">'
TEXT = {False: "点这里回到主页", True: "點這裡回到主頁"}
NAME = r"(叮哥长者生活指南|叮哥長者生活指南)"
HEADER_BRAND = re.compile(r'(<header>\s*<a class="brand[^"]*"[^>]*>(?:<b class="mark"[^>]*>叮</b>|<img[^>]*>))' + NAME + r"</a>")
NEWS_BRAND = re.compile(r'(<a class="news-brand"[^>]*>\s*<img[^>]*>)' + NAME + r"</a>")
HOME_BRAND = re.compile(r'(<a class="brand" href="index(?:-hk)?\.html"><img class="wordmark[^>]*>)</a>')


def transform(html, name=""):
    if 'class="home-hint"' in html or "</head>" not in html:
        return html
    hint = f'<small class="home-hint">{TEXT["zh-Hant" in html[:400] or name.endswith("-hk.html")]}</small>'
    wrap = lambda m: f'{m[1]}<span class="brand-text">{m[2]}{hint}</span></a>'
    new, n = HEADER_BRAND.subn(wrap, html, count=1)
    if not n:
        new, n = NEWS_BRAND.subn(wrap, html, count=1)
    if not n:
        new, n = HOME_BRAND.subn(lambda m: f"{m[1]}{hint}</a>", html, count=1)
    return new.replace("</head>", CSS + "</head>", 1) if n else html


if __name__ == "__main__":
    root = Path(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).resolve().parents[1])
    for page in sorted(root.glob("*.html")):
        old = page.read_text(encoding="utf-8")
        new = transform(old, page.name)
        if new != old:
            page.write_text(new, encoding="utf-8")
