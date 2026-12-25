#!/usr/bin/env python3
"""Only run after the dated audio edition is approved. Keep older share pages unchanged."""
from pathlib import Path
from html import escape as esc
import json,re
from runpy import run_path
transform = run_path(str(Path(__file__).with_name("share_surface.py")))["transform"]
root=Path(__file__).resolve().parent.parent
dpath=root/'bulletin-data.json'
data=json.loads(dpath.read_bytes())
date,num,src=(data[k] for k in ('date','number','audio'))
assert re.fullmatch(r'\d{4}-\d{2}-\d{2}',date)
key=date.replace('-','')
assert re.fullmatch(r'\d{1,5}',num) and re.fullmatch(r'bulletin-'+key+r'(?:-voice\d+)?\.mp3',src) and (root/src).is_file()
base='https://dingge-guide.pages.dev/'  # 2026-12-09 起对外网址
style='bulletin-share.css?v=20261210b' 
js='bulletin-share.js?v=20261210b'

SLOGAN=('帮你照顾老人，帮老人照顾自己。','幫你照顧老人，幫老人照顧自己。')
def stories(hk,dest):
    """默认只列标题，点开该条再读摘要与来源，收听优先。"""
    t=lambda a,b:b if hk else a
    items=data['hk' if hk else 'sc']
    rows=''.join(f'<li><details class="news-story"><summary><span class="news-number" aria-hidden="true">{i}</span><h3>{esc(x[2])}（{esc(x[0])} · {sum(x[4])} 分）</h3></summary><div class="news-story-detail"><p>{esc(x[3])}</p><p class="news-src">{esc(x[0])} · {esc(x[5])} · <a href="{esc(x[6])}">{t("看原文","看原文")}</a></p></div></details></li>' for i,x in enumerate(items,1))
    return f'<section class="news-stories"><h2>{t("本期新闻标题","本期新聞標題")}</h2><p class="news-list-hint">{t("想多了解哪一条？点标题展开。","想多了解哪一條？點標題展開。")}</p><ol>{rows}</ol></section>'

def more(hk,dest):
    """收听页底部：标志、口号和回到指南的入口，方便朋友直接进首页。"""
    t=lambda a,b:b if hk else a
    about=t('about.html','about-hk.html'); ai=t('ai-tools.html','ai-tools-hk.html')
    wm=t('wm-title-sc-hm2.svg','wm-title-hk-hm2.svg')
    return f'''<section class="news-more"><div class="news-more-brand"><img src="brand-logo-hm.svg" width="64" height="64" alt=""><img class="news-wm" src="{wm}" alt="{t('叮哥长者生活指南','叮哥長者生活指南')}"></div>
<p class="news-slogan">{t(*SLOGAN).replace("，","，<br>")}</p><p class="news-more-lead">{t('新闻听完了，生活里的事也来找一找。查本地活动、找生活服务，帮家人办事。免费，不用注册。','新聞聽完了，生活裏的事也來找一找。查本地活動、找生活服務，幫家人辦事。免費，不用註冊。')}</p>
<a class="news-go primary" href="{dest}">{t('打开叮哥长者生活指南','打開叮哥長者生活指南')}</a>
<div class="news-entries"><a href="{t('bulletin-archive.html','bulletin-archive-hk.html')}"><b>{t('查看','查看')}</b>{t('往期','往期')}</a><a href="{dest}#search"><b>{t('搜','搜')}</b>{t('我想要的','我想要的')}</a><a href="{ai}"><b>{t('找','找')}</b>{t('AI办事','AI辦事')}</a><a href="{dest}#family"><b>{t('给','給')}</b>{t('家人办事','家人辦事')}</a></div>
<p class="news-about"><a href="{about}">{t('第一次用？先看介绍','第一次用？先看介紹')}</a></p></section>'''
from runpy import run_path as _run
home_hint=_run(str(__import__('pathlib').Path(__file__).resolve().parent/'home_hint.py'))['transform']
def page(hk):
    def t(s,h):return h if hk else s
    lang=t('zh-Hans','zh-Hant'); suff=t('','-hk')
    name='bulletin-audio-'+key+'-'+num+suff+'.html'
    url=base+name
    # 2026-12-10 定（Justin 短信、微信手机确认）：一张横幅两用，叮居中。短信显示整张；Safari 分享到微信只裁中间方块，正好是叮。
    cover=image=base+'bulletin-share-center-20261210'+suff+'.png'
    logo='brand-logo-hm.svg'
    title=t('世界新闻联播','世界新聞聯播')
    brand=t('叮哥长者生活指南','叮哥長者生活指南')
    year,month,day=map(int,date.split('-'))
    edition=f'{year} 年 {month} 月 {day} 日 · 第 {num} 期'
    title_full=f'叮哥｜{title} · {month}月{day}日'
    title_sms=title_full  # 2026-12-10 定：短信、微信同一个标题
    text=t('悉尼、澳洲、中国和全球要闻。叮哥中文播报，点开收听。','悉尼、澳洲、中國和全球要聞。叮哥中文播報，點開收聽。')
    dest=t('index.html','index-hk.html')
    send=t('发送给朋友','傳送給朋友')
    copy=t('复制本期链接','複製本期連結')
    markup=f'''<!doctype html>
<html lang="{lang}"><head>
<meta charset="utf-8"><script>if(location.hostname==="justin98233.github.io")location.replace("https://dingge-guide.pages.dev"+location.pathname.replace(/^\\/dingge-sydney-life-guide/,"")+location.search+location.hash)</script><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(title_full)}</title><meta name="description" content="{esc(text)}">
<link rel="canonical" href="{url}"><link rel="icon" href="{logo}"><link rel="apple-touch-icon" href="{logo}">
<meta property="og:type" content="website"><meta property="og:site_name" content="{brand}">
<meta property="og:url" content="{url}"><meta property="og:title" content="{esc(title_sms)}">
<meta property="og:description" content="{esc(text)}"><meta property="og:image" content="{cover}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{brand} · {title}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="{image}">
<link rel="stylesheet" href="{style}"><script defer src="{js}"></script>
</head><body class="news-listen"><main>
<a class="news-brand" href="{dest}"><img src="{logo}" width="56" height="56" alt="">{brand}</a>
<h1>{title}</h1><p class="meta"><time datetime="{date}">{esc(edition)}</time> · {t('悉尼时间','悉尼時間')}</p>
<p class="news-caption">{t('点播放，听这一期','點播放，聽這一期')}</p>
<audio controls preload="none" src="{src}" aria-label="{title}"></audio>
<div data-news-share="landing" data-share-title="{esc(title_sms)}">
<div class="news-send-actions"><button type="button" data-news-send>{send}</button><button type="button" data-news-copy>{copy}</button></div>
<a href="{url}" data-news-url hidden>{title}</a>
<p data-news-status role="status"></p><input type="text" data-news-manual aria-label="{copy}" readonly hidden>
</div>
<a class="news-guide-invite" href="{dest}"><img src="{logo}" width="36" height="36" alt=""><span><strong>{t('打开叮哥长者生活指南','打開叮哥長者生活指南')} →</strong><small>{t('找本地活动、生活服务，也帮家人办事','找本地活動、生活服務，也幫家人辦事')}</small></span></a>
{stories(hk,dest)}{more(hk,dest)}
</main></body></html>
'''
    (root/name).write_text(home_hint(transform(markup,name),name),encoding='utf-8')
    return name
sc,hk=page(False),page(True)
data['share']=sc
dpath.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8')
# The date index contains only editions explicitly released by the publisher.
# Do not call this generator on a draft in a production checkout.
archive = root/'bulletin-archive.json'
if archive.exists():
    index = json.loads(archive.read_text(encoding='utf-8'))
    row = dict(date=date, number=num)
    entries = [item for item in index['issues'] if item['date'] != date or item['number'] != num]
    entries.append(row)
    entries.sort(key=lambda item: (item['date'], int(item['number'])), reverse=True)
    index = dict(current=entries[0], issues=entries)
    archive.write_text(json.dumps(index, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
print(sc,hk)
