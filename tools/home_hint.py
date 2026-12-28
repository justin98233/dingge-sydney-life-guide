"""每页的返回入口（2026-12-28 Justin 定，取代 12-25 的“点这里回到主页”）。可重复执行。

顶上：名字下面“返回主页”“返回上一页”；页面最底下：小字“返回上一页”“回到主页”。
首页本身只在切到找、领、听、享或结果时显示。
单独使用：python3 tools/home_hint.py [网站目录]
"""
import re
import sys
from pathlib import Path

VERSION = "20261228-four2"
TAGS = f'<link rel="stylesheet" href="home-hint.css?v={VERSION}"><script defer src="page-back.js?v={VERSION}"></script>'
NAME = r"(叮哥长者生活指南|叮哥長者生活指南)"
HEADER_BRAND = re.compile(r'(<header>\s*<a class="brand[^"]*"[^>]*>(?:<b class="mark"[^>]*>叮</b>|<img[^>]*>))' + NAME + r"</a>")
NEWS_BRAND = re.compile(r'(<a class="news-brand"[^>]*>\s*<img[^>]*>)' + NAME + r"</a>")
HOME_BRAND = re.compile(r'(<a class="brand" href="index(?:-hk)?\.html"><img class="wordmark[^>]*>)</a>')
HINT = re.compile(r'<small class="home-hint">[^<]*</small>')
BRAND = re.compile(r'<a class="(?:brand|news-brand)\b[^"]*"[^>]*>(?:(?!</a>).)*?<small class="home-hint">[^<]*</small>(?:</span>)?</a>', re.S)


def transform(html, name=""):
    if "</head>" not in html or 'class="dg-back"' in html:
        return html
    hk = "zh-Hant" in html[:400] or name.endswith("-hk.html")
    t = lambda a, b: b if hk else a
    home = t("index.html", "index-hk.html")
    hint = f'<small class="home-hint">{t("返回主页", "返回主頁")}</small>'
    if 'class="home-hint"' in html:
        html = HINT.sub(hint, html, count=1)
    else:
        wrap = lambda m: f'{m[1]}<span class="brand-text">{m[2]}{hint}</span></a>'
        new, n = HEADER_BRAND.subn(wrap, html, count=1)
        if not n:
            new, n = NEWS_BRAND.subn(wrap, html, count=1)
        if not n:
            new, n = HOME_BRAND.subn(lambda m: f"{m[1]}{hint}</a>", html, count=1)
        if not n:
            return html
        html = new
    back = f'<a class="dg-back" href="{home}" data-dg-back>{t("返回上一页", "返回上一頁")}</a>'
    html, n = BRAND.subn(lambda m: f'<div class="dg-brandbox">{m[0]}{back}</div>', html, count=1)
    assert n == 1, name
    foot = (f'<p class="dg-foot-nav"><a href="{home}" data-dg-back>{t("返回上一页", "返回上一頁")}</a>'
            f'<a href="{home}">{t("回到主页", "回到主頁")}</a></p>')
    for mark in ('<div class="dg-mobile-scroll-end">', "</footer>", "</main>"):
        i = html.rfind(mark)
        if i >= 0:
            html = html[:i] + foot + html[i:]
            break
    html = re.sub(r'<link rel="stylesheet" href="home-hint\.css[^"]*">', "", html)
    return html.replace("</head>", TAGS + "</head>", 1)


if __name__ == "__main__":
    root = Path(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).resolve().parents[1])
    for page in sorted(root.glob("*.html")):
        old = page.read_text(encoding="utf-8")
        new = transform(old, page.name)
        if new != old:
            page.write_text(new, encoding="utf-8")
