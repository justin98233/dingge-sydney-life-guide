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
/* 2026-12-28 收听页播放器：大圆按钮＋会动的进度条。脚本或样式没到位时，保留浏览器自带的播放条。
   Safari 会先运行脚本、样式后到，所以没到位就等样式和整页载入后再试（2026-12-28）。 */
(() => {
  function build(){
  const audio=document.querySelector('body.news-listen main>audio[controls]');
  if(!audio)return;
  const hk=document.documentElement.lang==='zh-Hant', t=(s,h)=>hk?h:s;
  const box=document.createElement('div');
  box.className='np';
  const bars=Array.from({length:32},(_,i)=>{
    const h=Math.round(34+30*Math.abs(Math.sin(i*1.7))+34*Math.abs(Math.sin(i*.63+1)));
    return `<i style="--h:${h}%;--d:${-(i*137%900)}ms"></i>`;
  }).join('');
  box.innerHTML=`<button type="button" class="np-play"><b aria-hidden="true"></b></button><div class="np-side"><p class="np-say"></p><div class="np-track"><div class="np-bars" aria-hidden="true">${bars}</div><span class="np-dot" aria-hidden="true"></span><input type="range" min="0" max="1000" value="0" step="1" disabled aria-label="${t('播放进度，可以拖动','播放進度，可以拖動')}"></div><p class="np-time"><span>0:00</span><span></span></p></div>`;
  audio.before(box);
  if(!getComputedStyle(box).getPropertyValue('--np-ready')){box.remove();return;}
  const $=q=>box.querySelector(q), button=$('.np-play'), say=$('.np-say'), range=$('input');
  const [past,total]=box.querySelectorAll('.np-time span'), list=[...box.querySelectorAll('.np-bars i')];
  const clock=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
  let failed=false, starting=false;
  function draw(){
    const length=Number.isFinite(audio.duration)?audio.duration:0, part=length?Math.min(1,audio.currentTime/length):0;
    const on=!audio.paused&&!audio.ended;
    box.classList.toggle('is-on',on);
    box.style.setProperty('--p',part);
    list.forEach((bar,i)=>bar.classList.toggle('past',(i+.5)/list.length<=part));
    range.disabled=!length;
    range.value=Math.round(part*1000);
    range.setAttribute('aria-valuetext',clock(audio.currentTime)+' / '+clock(length));
    past.textContent=clock(audio.currentTime);
    total.textContent=length?clock(length):'';
    button.setAttribute('aria-label',on?t('停一停','停一停'):t('播放新闻','播放新聞'));
    const words=failed?t('没放出来，再点一次','沒放出來，再點一次')
      :starting?t('马上就来……','馬上就來……')
      :on?t('正在播，点一下停','正在播，點一下停')
      :audio.ended?t('播完了，再听一遍','播完了，再聽一遍')
      :audio.currentTime>0?t('点一下，接着听','點一下，接著聽')
      :t('点这里，听新闻','點這裡，聽新聞');
    if(say.textContent!==words)say.textContent=words;
  }
  button.addEventListener('click',()=>{
    if(!audio.paused&&!audio.ended){audio.pause();return;}
    if(failed||audio.error)audio.load();
    failed=false;starting=true;draw();
    audio.play().catch(error=>{starting=false;failed=error?.name!=='AbortError';draw();});
  });
  range.addEventListener('input',()=>{
    if(!Number.isFinite(audio.duration))return;
    audio.currentTime=range.value/1000*audio.duration;draw();
  });
  for(const type of ['play','pause','ended','timeupdate','seeked','loadedmetadata','durationchange'])audio.addEventListener(type,()=>{if(type==='pause')starting=false;draw();});
  audio.addEventListener('playing',()=>{starting=false;failed=false;draw();});
  audio.addEventListener('waiting',()=>{starting=true;draw();});
  audio.removeAttribute('controls');
  audio.hidden=true;
  audio.preload='metadata';
  const caption=document.querySelector('.news-caption');
  if(caption)caption.hidden=true;
  draw();
  }
  build();
  document.querySelector('link[href*="bulletin-share.css"]')?.addEventListener('load',build);
  window.addEventListener('load',build);
})();
