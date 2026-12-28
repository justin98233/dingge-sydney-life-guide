'use strict';
/* 2026-12-28 “放到桌面”分步演示（苹果手机 Safari）。步骤依据苹果官方说明；画面是示意图。 */
(() => {
  const places=document.querySelectorAll('[data-install-demo]');
  if(!places.length)return;
  const hk=document.documentElement.lang==='zh-Hant', t=(s,h)=>hk?h:s;
  const svg=(d,w=2)=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const share=svg('<path d="M12 15V3m-4 4 4-4 4 4M8 10H5.5v11h13V10H16"/>'), down=svg('<path d="m5 9 7 7 7-7"/>',2.6), plus=svg('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.5v7M8.5 12h7"/>');
  const icon='<img src="apple-touch-icon-hm.png" alt="" width="60" height="60">';
  const page=`<div class="id-site"><p>${icon}<b>${t('叮哥长者生活指南','叮哥長者生活指南')}</b></p><u></u><u></u><s></s><s></s></div>`;
  const row=(name,mark='',hit='')=>`<li class="${hit}"><span>${name}</span><em>${mark}</em></li>`;
  const home=t('添加到主屏幕','加至主畫面'), add=t('添加','加入');
  const steps=[
    {en:'Share',say:t('点底下的「共享」箭头','點底下的「分享」箭頭'),tip:t('没看到箭头？点网址旁边的 ≡ 或 ⋯，再点「共享」。','沒看到箭頭？點網址旁邊的 ≡ 或 ⋯，再點「分享」。'),
     view:page+`<div class="id-bar"><i>${svg('<path d="m15 5-7 7 7 7"/>')}</i><i>${svg('<path d="m9 5 7 7-7 7"/>')}</i><i class="hit">${share}</i><i>${svg('<path d="M12 6c-3-2-6-2-8-1v13c2-1 5-1 8 1 3-2 6-2 8-1V5c-2-1-5-1-8 1zm0 0v13"/>')}</i><i>${svg('<rect x="4" y="8" width="12" height="12" rx="2"/><path d="M8 8V4h12v12h-4"/>')}</i></div>`},
    {en:'View More',say:t('点向下的小箭头','點向下的小箭頭'),tip:t('没有这个箭头，就用手指往上滑。','沒有這個箭頭，就用手指往上滑。'),
     view:page+`<div class="id-sheet"><p>${icon}<b>${t('长者指南','長者指南')}</b></p><div class="id-round"><span><i></i>${t('拷贝','拷貝')}</span><span><i></i>${t('书签','書籤')}</span><span><i></i>${t('稍后读','稍後讀')}</span><span><i class="hit">${down}</i>${t('更多','更多')}</span></div></div>`},
    {en:'Add to Home Screen',say:t(`点「${home}」`,`點「${home}」`),tip:t('还是没有？滑到最底下，点「编辑操作」把它加进来。','還是沒有？滑到最底下，點「編輯動作」把它加進來。'),
     view:page+`<div class="id-sheet tall"><ul>${row(t('拷贝','拷貝'))}${row(t('添加书签','加入書籤'))}${row(t('在网页中查找','在網頁中尋找'))}${row(home,plus,'hit')}${row(t('标记','標示'))}</ul></div>`},
    {en:'Add',say:t(`点右上角「${add}」`,`點右上角「${add}」`),tip:t('「作为网页 App 打开」要开着，是绿色的。','「開啟為網頁 App」要開着，是綠色的。'),
     view:`<div class="id-add"><p><span>✕</span><b>${home}</b><strong class="hit">${add}</strong></p><div>${icon}<b>${t('长者指南','長者指南')}</b></div><div><span>${t('作为网页 App 打开','開啟為網頁 App')}</span><em class="id-on"></em></div></div>`},
    {en:'',say:t('好了！以后点这个「叮」就能打开','好了！以後點這個「叮」就能打開'),tip:t('在手机桌面上找橙色的「叮」。','在手機桌面上找橙色的「叮」。'),
     view:`<div class="id-desk"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><span class="hit">${icon}<b>${t('长者指南','長者指南')}</b></span></div>`}
  ];
  const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
  for(const place of places){
    place.className='id-demo';
    place.innerHTML=`<div class="id-phone" aria-hidden="true"><div class="id-screen"></div></div><div class="id-text"><p class="id-count"></p><div class="id-words"><p class="id-say"></p><p class="id-en"></p><p class="id-tip"></p></div><div class="id-keys"><button type="button" data-go="-1">${t('上一步','上一步')}</button><button type="button" data-go="1">${t('下一步','下一步')}</button><button type="button" data-auto></button></div></div>`;
    const $=q=>place.querySelector(q), auto=$('[data-auto]'), text=$('.id-text');
    let at=0, playing=!calm, seen=false, timer=0;
    const plan=()=>{clearTimeout(timer);if(playing&&seen)timer=setTimeout(()=>{at=(at+1)%steps.length;draw();},at===steps.length-1?6000:4500);};
    function draw(){
      const step=steps[at];
      $('.id-screen').innerHTML=step.view;
      $('.id-count').textContent=at===steps.length-1?t('完成','完成'):t(`第 ${at+1} 步，共 ${steps.length-1} 步`,`第 ${at+1} 步，共 ${steps.length-1} 步`);
      $('.id-say').textContent=step.say;$('.id-tip').textContent=step.tip;
      $('.id-en').textContent=step.en?t('英文手机：','英文手機：')+step.en:'';
      $('[data-go="-1"]').disabled=at===0;$('[data-go="1"]').disabled=at===steps.length-1;
      auto.textContent=playing?t('停一下','停一下'):t('自动播放','自動播放');
      text.setAttribute('aria-live',playing?'off':'polite');
      plan();
    }
    place.addEventListener('click',event=>{
      const key=event.target.closest('button');if(!key)return;
      if(key.dataset.go){playing=false;at=Math.max(0,Math.min(steps.length-1,at+Number(key.dataset.go)));}
      else{playing=!playing;if(playing&&at===steps.length-1)at=0;}
      draw();
    });
    new IntersectionObserver(list=>{const now=list[list.length-1].isIntersecting;if(now===seen)return;seen=now;plan();},{threshold:.4}).observe(place);
    draw();
  }
})();
