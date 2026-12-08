'use strict';
(() => {
  const hk=document.documentElement.lang==='zh-Hant';
  const t=(s,h)=>hk?h:s;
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
      if(url.origin!==location.origin||!/\/bulletin-audio-\d{8}-\d+(?:-hk)?\.html$/.test(url.pathname))return;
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
    if(/MicroMessenger/i.test(navigator.userAgent)){
      status.textContent=group.dataset.newsShare==='landing'
        ? t('点微信右上角「···」，再选「发送给朋友」。','點微信右上角「···」，再選「傳送給朋友」。')
        : t('先打开下方的本期收听页，再点微信右上角「···」转发。','先開啟下方的本期收聽頁，再點微信右上角「···」轉發。');
      return;
    }
    if(typeof navigator.share==='function'){
      try{await navigator.share({title:group.dataset.shareTitle,text:group.dataset.shareTitle+'\n'+t('帮你照顾老人，帮老人照顾自己。','幫你照顧老人，幫老人照顧自己。'),url:url.href});return;}
      catch(error){if(error?.name==='AbortError')return;}
    }
    status.textContent=t('浏览器没有打开分享菜单。可以复制本期链接，再发给朋友。','瀏覽器沒有開啟分享選單。可以複製本期連結，再傳給朋友。');
  });
})();
