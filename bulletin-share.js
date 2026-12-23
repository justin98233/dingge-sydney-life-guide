'use strict';
(() => {
  const hk=document.documentElement.lang==='zh-Hant';
  const t=(s,h)=>hk?h:s;
  if (document.querySelector('[data-news-share="landing"]')) {
    const stopMedia = () => document.querySelectorAll('audio, video').forEach(media => {
      if (!media.paused) media.pause();
    });
    window.addEventListener('pagehide', stopMedia);
    document.addEventListener('visibilitychange', () => { if (document.hidden) stopMedia(); });
  }
  // 新闻的“看原文”先出中文翻译（Justin 2026-12-10）；想看英文，在打开的网页上切回原文。
  // 本来是中文的网站和 PDF 直接打开；页脚关掉过“自动翻译”的人也直接打开。
  const NEWS_LINK='.news-src a, a.bulletin-original';
  function toChinese(a){
    try{
      if(localStorage.getItem('dingge-translate-v1')==='off')return;
    }catch{}
    let url;
    try{url=new URL(a.href);}catch{return;}
    if(url.protocol!=='https:'||url.origin===location.origin)return;
    if(/(^|\.)(cn|cctv\.com|xinhuanet\.com|translate\.goog)$/.test(url.hostname))return;
    if(/zh-hans|zh-hant|chinese|\.pdf($|\?)|translated-resources|\/languages/i.test(url.pathname+url.search))return;
    const host=url.hostname.replace(/-/g,'--').replace(/\./g,'-')+'.translate.goog';
    const q=new URLSearchParams(url.search);
    const to=hk?'zh-TW':'zh-CN';
    q.set('_x_tr_sl','auto');q.set('_x_tr_tl',to);q.set('_x_tr_hl',to);q.set('_x_tr_pto','wapp');
    a.href='https://'+host+url.pathname+'?'+q.toString()+url.hash;
  }
  document.querySelectorAll(NEWS_LINK).forEach(toChinese);
  // 首页的新闻链接是后来才生成的，点下去的那一刻再换
  for(const type of ['pointerdown','click'])document.addEventListener(type,(event)=>{
    const a=event.target.closest?.(NEWS_LINK);
    if(a)toChinese(a);
  },true);
  document.addEventListener('click',async (event)=>{
    const control=event.target.closest('[data-news-send],[data-news-copy]');
    if(!control)return;
    const group=control.closest('[data-news-share]');
    const link=group?.querySelector('[data-news-url]');
    const status=group?.querySelector('[data-news-status]');
    if(!group||!link||!status||group.hidden)return;
    let url;
    try {
      url=new URL(link.href);
      if((url.origin!==location.origin && url.origin!=='https://dingge-guide.pages.dev')||!/\/bulletin-audio-\d{8}-\d+(?:-hk)?\.html$/.test(url.pathname))return;
    }catch{return;}
    if(control.hasAttribute('data-news-copy')){
      try{
        await navigator.clipboard.writeText(url.href);
        status.textContent=t('链接已复制，可以发给朋友。','連結已複製，可以傳給朋友。');
      }catch{
        const field=group.querySelector('[data-news-manual]');
        field.hidden=false;field.value=url.href;field.focus();field.select();
        status.textContent=t('请复制下面的链接。','請複製下面的連結。');
      }
      return;
    }
    if(typeof navigator.share==='function'){
      try{await navigator.share({title:group.dataset.shareTitle,text:t('帮你照顾老人，帮老人照顾自己。','幫你照顧老人，幫老人照顧自己。'),url:url.href});return;}
      catch(error){if(error?.name==='AbortError')return;}
    }
    status.textContent=t('无法打开系统分享，可复制本期链接。','無法開啟系統分享，可複製本期連結。');
  });
})();
