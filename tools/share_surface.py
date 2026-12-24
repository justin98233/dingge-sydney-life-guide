"""Idempotent shared-card release transform. Only affects pages with share controls."""
from pathlib import Path
import re

VERSION='20261224-card'
TAGS=f'<link rel="stylesheet" href="guide-share-panel.css?v={VERSION}"><script defer src="guide-share-panel.js?v={VERSION}"></script>'
ICON='<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 15V3m-4 4 4-4 4 4M8 10H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2h-2"/></svg>'
def transform(text,name):
    if not re.search(r'id="(?:share(?:-home|-about)?|v7-news-share)"|data-news-send|happy-player\.js',text):
        return text
    # Normalize previous common-panel tags rather than adding a second listener.
    text=re.sub(r'<link\b[^>]*href="guide-share-panel\.css(?:\?[^"]*)?"[^>]*>','',text)
    text=re.sub(r'<script\b[^>]*src="guide-share-panel\.js(?:\?[^"]*)?"[^>]*></script>','',text)
    assert '</head>' in text,name
    text=text.replace('</head>',TAGS+'</head>',1)
    # Preview clients are more reliable with a standard raster icon.
    if name.startswith('bulletin-audio-'):
        text=re.sub(r'<link rel="apple-touch-icon" href="[^"]+">','<link rel="apple-touch-icon" href="icon-512-hm.png">',text,count=1)
    if name in ('index.html','index-hk.html'):
        hk=name.endswith('-hk.html')
        label='轉發給朋友' if hk else '转发给朋友'
        url='https://dingge-guide.pages.dev/index-hk.html' if hk else 'https://dingge-guide.pages.dev/'
        # Retain the existing ID and only move the one public entry.
        match=re.search(r'<button\b[^>]*\bid="share-home"[^>]*>.*?</button>',text,re.S)
        assert match,name
        if 'dg-home-share' not in match.group(0):
            text=text[:match.start()]+text[match.end():]
            btn=f'<button id="share-home" type="button" class="primary dg-home-share" aria-label="{label}" title="{label}" disabled data-url="{url}">{ICON}<span>{label}</span></button>'
            text,n=re.subn(r'(<span id="welcome-status"[^>]*>.*?</span></div>)(</div></div>)',lambda m:m[1]+btn+m[2],text,count=1,flags=re.S)
            assert n==1,name
    return text

def apply(root):
    changed=[]
    for p in sorted(Path(root).glob('*.html')):
        text=p.read_text(encoding='utf-8')
        out=transform(text,p.name)
        if out!=text:
            p.write_text(out,encoding='utf-8')
            changed.append(p.name)
    return changed

if __name__=='__main__':
    import sys
    print('Changed:',len(apply(Path(sys.argv[1]))))
