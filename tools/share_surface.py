"""Idempotent shared-card release transform. Only affects pages with share controls."""
from pathlib import Path
import re

VERSION='20261228-direct'
TAGS=f'<link rel="stylesheet" href="guide-share-panel.css?v={VERSION}"><script defer src="guide-share-panel.js?v={VERSION}"></script>'
HOME_BUTTON_STYLE='<style id="dg-home-share-raised">body.home-v7 .v7-hero-text #share-home.dg-home-share{min-height:44px;padding:3px 11px;margin:0 0 2px;border:1px solid #b45e24!important;border-radius:12px;background:linear-gradient(180deg,#fff5dd 0%,#fbd4a4 53%,#efae66 100%)!important;box-shadow:0 3px 0 #b5692d,0 5px 8px #623f252b,inset 0 1px 0 #fff9e9!important;color:#6b3014!important;font-weight:750;transform:translateY(0)}body.home-v7 .v7-hero-text #share-home.dg-home-share:active{transform:translateY(2px);box-shadow:0 1px 0 #b5692d,inset 0 1px 3px #a9622840!important}body.home-v7 .v7-hero-text #share-home.dg-home-share:disabled{cursor:wait;opacity:.8}body.home-v7 .guide-home .dg-four-tools .family-actions .dg-footer-utilities>#home-install{display:inline-flex;justify-content:center;align-items:center;min-width:132px;max-width:100%;min-height:48px;padding:5px 18px!important;margin:0 0 3px;border:1px solid #b45e24!important;border-radius:12px!important;background:linear-gradient(180deg,#fff5dd 0%,#fbd4a4 53%,#efae66 100%)!important;box-shadow:0 3px 0 #b5692d,0 5px 8px #623f252b,inset 0 1px 0 #fff9e9!important;color:#6b3014!important;text-decoration:none;cursor:pointer;white-space:nowrap}body.home-v7 .guide-home .dg-four-tools .family-actions .dg-footer-utilities>#home-install:active{transform:translateY(2px);box-shadow:0 1px 0 #b5692d,inset 0 1px 3px #a9622840!important}body.home-v7 .guide-home .dg-four-tools .family-actions .dg-footer-utilities>#home-install:focus-visible{outline:2px solid #a54a20;outline-offset:2px}</style>'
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
        text=re.sub(r'<style id="dg-home-share-raised">.*?</style>','',text,flags=re.S)
        text=text.replace('</head>',HOME_BUTTON_STYLE+'</head>',1)
        hk=name.endswith('-hk.html')
        # Share link stays tappable; recipient app decides rich preview rendering.
        # Explicit image dimensions and card metadata help desktop link unfurlers.
        text=re.sub(r'<(?:meta|link)\b[^>]*data-dg-home-preview="1"[^>]*>','',text)
        cover='https://dingge-guide.pages.dev/share-home-center-20261210'+('-hk' if hk else '')+'.png'
        brand='叮哥長者生活指南' if hk else '叮哥长者生活指南'
        preview_tags=(f'<meta data-dg-home-preview="1" property="og:site_name" content="{brand}">'
                      f'<meta data-dg-home-preview="1" property="og:image:width" content="1200">'
                      f'<meta data-dg-home-preview="1" property="og:image:height" content="630">'
                      f'<meta data-dg-home-preview="1" property="og:image:type" content="image/png">'
                      f'<meta data-dg-home-preview="1" property="og:image:alt" content="{brand}">'
                      f'<meta data-dg-home-preview="1" name="twitter:card" content="summary_large_image">'
                      f'<meta data-dg-home-preview="1" name="twitter:image" content="{cover}">')
        text=text.replace('</head>',preview_tags+'</head>',1)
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
