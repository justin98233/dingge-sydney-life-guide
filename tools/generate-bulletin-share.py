#!/usr/bin/env python3
"""Only run after the dated audio edition is approved. Keep older share pages unchanged."""
from pathlib import Path
from html import escape as esc
import json,re
root=Path(__file__).resolve().parent.parent
dpath=root/'bulletin-data.json'
data=json.loads(dpath.read_bytes())
date,num,src=(data[k] for k in ('date','number','audio'))
assert re.fullmatch(r'\d{4}-\d{2}-\d{2}',date)
key=date.replace('-','')
assert re.fullmatch(r'\d{1,5}',num) and re.fullmatch(r'bulletin-'+key+r'(?:-voice\d+)?\.mp3',src) and (root/src).is_file()
base='https://justin98233.github.io/dingge-sydney-life-guide/'
style='bulletin-share.css?v=1'
js='bulletin-share.js?v=1'
def page(hk):
    def t(s,h):return h if hk else s
    lang=t('zh-Hans','zh-Hant'); suff=t('','-hk')
    name='bulletin-audio-'+key+'-'+num+suff+'.html'
    url=base+name
    image=base+'bulletin-share-cover-20261208'+suff+'.png'
    logo='icon-512-20261208.png'
    title=t('世界新闻联播','世界新聞聯播')
    brand=t('叮哥长者生活指南','叮哥長者生活指南')
    year,month,day=map(int,date.split('-'))
    edition=f'{year} 年 {month} 月 {day} 日 · 第 {num} 期'
    title_full=title+' · '+edition
    text=t('叮哥中文播报。点开就能听这一期，不用注册。','叮哥中文播報。點開就能聽這一期，不用註冊。')
    dest=t('index.html','index-hk.html')
    send=t('发送给朋友','傳送給朋友')
    copy=t('复制本期链接','複製本期連結')
    markup=f'''<!doctype html>
<html lang="{lang}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(title_full)}</title><meta name="description" content="{esc(text)}">
<link rel="canonical" href="{url}"><link rel="icon" href="{logo}"><link rel="apple-touch-icon" href="{logo}">
<meta property="og:type" content="website"><meta property="og:site_name" content="{brand}">
<meta property="og:url" content="{url}"><meta property="og:title" content="{esc(title_full)}">
<meta property="og:description" content="{esc(text)}"><meta property="og:image" content="{image}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{brand} · {title}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="{image}">
<link rel="stylesheet" href="{style}"><script defer src="{js}"></script>
</head><body class="news-listen"><main>
<div class="news-brand"><img src="{logo}" width="56" height="56" alt="">{brand}</div>
<h1>{title}</h1><p class="meta"><time datetime="{date}">{esc(edition)}</time> · {t('悉尼时间','悉尼時間')}</p>
<p class="news-caption">{t('点播放，听这一期','點播放，聽這一期')}</p>
<audio controls preload="none" src="{src}" aria-label="{title}"></audio>
<div data-news-share="landing" data-share-title="{esc(title_full)}">
<div class="news-send-actions"><button type="button" data-news-send>{send}</button><button type="button" data-news-copy>{copy}</button></div>
<a href="{url}" data-news-url hidden>{title}</a>
<p data-news-status role="status"></p><input type="text" data-news-manual aria-label="{copy}" readonly hidden>
</div>
<p class="news-bottom"><a href="{dest}#dingge-bulletin">{t('回生活指南看新闻','回生活指南看新聞')}</a></p>
</main></body></html>
'''
    (root/name).write_text(markup,encoding='utf-8')
    return name
sc,hk=page(False),page(True)
data['share']=sc
dpath.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8')
print(sc,hk)
