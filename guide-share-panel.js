'use strict';
(() => {
  const hk = document.documentElement.lang === 'zh-Hant';
  const l = (a,b) => hk ? b : a;
  const origin = 'https://dingge-guide.pages.dev';
  const prefix = l('叮哥｜', '叮哥｜');
  const icon = origin + '/icon-512-hm.png';
  const coverHome = '/share-home-center-20261210' + (hk?'-hk':'') + '.png';
  const coverNews = '/bulletin-share-center-20261210' + (hk?'-hk':'') + '.png';
  const buttons = '#share-home,#share-about,#share,#v7-news-share,#v7-help-family,[data-news-send],.share-episode,.v7-short-page';
  const meta = key => document.querySelector('meta[property="og:'+key+'"]')?.content || '';
  function fixed(raw) {
    try {
      const url = new URL(raw, location.href);
      if (url.origin !== location.origin && url.origin !== origin) return null;
      if (url.origin === 'https://justin98233.github.io') {
        url.pathname = url.pathname.replace(/^\/dingge-sydney-life-guide(?=\/|$)/,'');
      }
      url.search = '';
      return new URL(url.pathname + url.hash, origin);
    } catch {return null;}
  }
  const sharedPage = () => fixed(meta('url') || location.href);
  function data(button) {
    let url, title = meta('title') || document.title, cover = meta('image') || coverHome;
    if (button.matches('[data-news-send],#v7-news-share')) {
      const raw = button.matches('#v7-news-share') ? document.querySelector('#v7-news-text')?.getAttribute('href') : button.closest('[data-news-share]')?.querySelector('[data-news-url]')?.getAttribute('href');
      if (!raw || raw === '#') return null;
      url = fixed(raw);
      const bits = url?.pathname.match(/\/bulletin-audio-\d{4}(\d{2})(\d{2})-(\d+)(?:-hk)?\.html$/);
      if (!bits) return null;
      title = prefix + l('世界新闻联播','世界新聞聯播') + ' · ' + Number(bits[1]) + '月' + Number(bits[2]) + '日';
      cover = coverNews;
    } else if (button.matches('.share-episode,.v7-short-page')) {
      const card = button.closest('[id^="happy-time-"]');
      const raw = button.matches('.v7-short-page') ? button.getAttribute('href') : card?.id ? '/share-' + card.id + (hk?'-hk':'') + '.html' : null;
      if (!raw) return null;
      url = fixed(raw);
      const id = url?.pathname.match(/^\/share-(happy-time-[a-z0-9-]+?)(?:-hk)?\.html$/)?.[1];
      if (!id) return null;
      const heading = card?.querySelector('h3')?.textContent?.trim() || button.getAttribute('aria-label')?.match(/《([^》]+)》/)?.[0] || title;
      title = l('开心时光','開心時光') + '｜' + heading;
      cover = id==='happy-time-grandpas-fish' ? icon : '/happy-slogan-' + id + (hk?'-hk':'') + '.png';
    } else if(button.matches('#v7-help-family')){
      url = fixed('/index' + (hk?'-hk':'') + '.html#lingqu');
      title = prefix + l('帮家人查福利','幫家人查福利');
    } else {
      url = button.dataset.url ? fixed(button.dataset.url) : sharedPage();
    }
    if (!url) return null;
    const art = fixed(cover)?.href || icon;
    return {url:url.href,title,art};
  }
  let current;
  let dialog;
  let card;
  let img;
  let hid;
  let sms;
  let status;
  let field;
  function showText(s){status.textContent=s;}
  function copyManually(msg) {
    showText(msg);
    field.hidden = false; field.value = current.url; field.focus(); field.select();
  }
  function create(){
    dialog = document.createElement('dialog');
    dialog.className='dg-rich-share';
    dialog.setAttribute('aria-labelledby','dg-rich-share-title');
    dialog.innerHTML = `<div class="dg-rich-main"><div class="dg-rich-head"><h2 id="dg-rich-share-title">${l('转发给朋友','轉發給朋友')}</h2><form method="dialog"><button type="submit">${l('关闭','關閉')}</button></form></div>
      <a class="dg-rich-card"><span class="dg-rich-art" aria-hidden="true"><span>叮</span><img alt=""></span><strong></strong></a>
      <div class="dg-rich-actions"><button type="button" data-dg-action="copy">${l('复制链接','複製連結')}</button><button type="button" data-dg-action="wechat">${l('发送至微信','傳送至微信')}</button><a data-dg-action="sms">${l('发送至短信','傳送至短訊')}</a></div>
      <p role="status" class="dg-rich-status"></p>
      <input class="dg-rich-url" type="url" readonly hidden aria-label="${l('要转发的链接','要轉發的連結')}"></div>`;
    document.body.append(dialog);
    card=dialog.querySelector('.dg-rich-card'); img=card.querySelector('img'); hid=card.querySelector('strong');
    sms=dialog.querySelector('[data-dg-action="sms"]'); status=dialog.querySelector('[role=status]'); field=dialog.querySelector('input');
    img.addEventListener('error',()=>{ if(img.getAttribute('src')!==icon) img.src=icon; else img.hidden=true; });
    dialog.querySelector('[data-dg-action="copy"]').addEventListener('click',async()=>{
      try{await navigator.clipboard.writeText(current.url);showText(l('链接已复制。','連結已複製。'));}
      catch{copyManually(l('请复制已选中的链接。','請複製已選取的連結。'));}
    });
    dialog.querySelector('[data-dg-action="wechat"]').addEventListener('click',async()=>{
      if(/MicroMessenger/i.test(navigator.userAgent)){
        if(sharedPage()?.href===current.url) showText(l('请点微信右上角「···」→「发送给朋友」。','請點微信右上角「···」→「傳送給朋友」。'));
        else showText(l('请先点上面的卡片打开内容，再用微信右上角「···」转发。','請先點上面的卡片開啟內容，再用微信右上角「···」轉發。'));
        return;
      }
      if(typeof navigator.share==='function'){
        showText(l('请在系统菜单里选择「发送到微信」。','請在系統選單選擇「傳送到微信」。'));
        try{await navigator.share({url:current.url});return;}
        catch(e){if(e?.name==='AbortError')return;}
      }
      showText(l('没有打开微信分享。请复制链接，在微信里粘贴。','沒有開啟微信分享。請複製連結，在微信貼上。'));
    });
  }
  document.addEventListener('click',e=>{
    const control=e.target.closest?.(buttons);
    if(!control || control.disabled)return;
    e.preventDefault();e.stopImmediatePropagation();
    const candidate=data(control);
    if(!candidate){
      let hint=control.parentElement.querySelector('[data-dg-share-wait]');
      if(!hint){hint=document.createElement('span'); hint.dataset.dgShareWait='';hint.setAttribute('role','status');control.after(hint);}
      hint.textContent=l('内容还在加载，请稍后再点。','內容還在載入，請稍後再點。');
      return;
    }
    try {
      if (control.id === 'v7-news-share') window.umami?.track?.('听-发给朋友');
      if (control.id === 'v7-help-family') window.umami?.track?.('领-让子女帮办');
    } catch {}
    current=candidate;
    const prev=control.parentElement.querySelector('[data-dg-share-wait]');if(prev)prev.remove();
    if(!dialog)create();
    field.hidden=true; field.value=''; showText('');
    img.hidden=false;img.src=current.art;
    hid.textContent=current.title;card.href=current.url;
    const apple=/iPhone|iPad|iPod|Macintosh/i.test(navigator.userAgent);
    sms.href='sms:'+(apple?'&':'?')+'body='+encodeURIComponent(current.url);
    if(!dialog.open)dialog.showModal();
  },true);
})();
