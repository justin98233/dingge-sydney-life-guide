"""Mobile homepage document-flow end marker; no desktop or inner-page changes."""
from pathlib import Path
import re

STYLE = '''<style id="dg-mobile-scroll-end-style">
.dg-mobile-scroll-end{display:none}
@media (max-width:680px){
  body.home-v7:has(.guide-home[data-view="home"]){padding-bottom:0}
  body.home-v7 .guide-home[data-view="home"]{padding-bottom:0}
  body.home-v7 .guide-home[data-view="home"]>.dg-mobile-scroll-end{
    display:block;box-sizing:border-box;position:relative;flex:none;clear:both;
    min-height:144px;min-height:max(144px,calc(112px + env(safe-area-inset-bottom,0px)));
    margin:16px 0 0;padding:10px 0 0;border-top:1px solid #d6be96;
    text-align:center;color:#715937;font-size:.78rem;line-height:1.45;
    transform:none;overflow:visible;pointer-events:none;
  }
}
</style>'''

def transform(text,name):
    if name not in ("index.html","index-hk.html"):
        return text
    text=re.sub(r'<style id="dg-mobile-scroll-end-style">.*?</style>','',text,flags=re.S)
    text=re.sub(r'<div class="dg-mobile-scroll-end"[^>]*>.*?</div>','',text,flags=re.S)
    label="已到頁底" if name.endswith("-hk.html") else "已到页底"
    assert text.count("</main>")==1 and "</head>" in text
    return text.replace("</head>",STYLE+"</head>",1).replace("</main>",f'<div class="dg-mobile-scroll-end" aria-hidden="true">{label}</div></main>',1)

if __name__ == "__main__":
    for name in ("index.html","index-hk.html"):
        p=Path(name);p.write_text(transform(p.read_text(),name))
