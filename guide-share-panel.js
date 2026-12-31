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
  // og:url intentionally omits fragments. For family benefits compare the live
  // browser location instead, and treat the two Simplified homepage routes as equal.
  const routeKey = raw => {
    const u = fixed(raw);
    if (!u) return '';
    return (u.pathname === '/' ? '/index.html' : u.pathname) + u.hash;
  };
  const currentHere = url => routeKey(location.href) === routeKey(url);
  const slogan = l('帮你照顾老人，帮老人照顾自己。','幫你照顧老人，幫老人照顧自己。');
  const newsDesc = l('悉尼、澳洲、中国和全球要闻。叮哥中文播报，点开收听。','悉尼、澳洲、中國和全球要聞。叮哥中文播報，點開收聽。');
  const happyDesc = l('听个笑话，开心一下。原创逗乐音频，点开就能听。','聽個笑話，開心一下。原創逗樂音頻，點開就能聽。');
  function data(button) {
    let url, title = meta('title') || document.title, cover = meta('image') || coverHome, description = meta('description') || slogan;
    if (button.matches('[data-news-send],#v7-news-share')) {
      const raw = button.matches('#v7-news-share') ? document.querySelector('#v7-news-text')?.getAttribute('href') : button.closest('[data-news-share]')?.querySelector('[data-news-url]')?.getAttribute('href');
      if (!raw || raw === '#') return null;
      url = fixed(raw);
      const bits = url?.pathname.match(/\/bulletin-audio-\d{4}(\d{2})(\d{2})-(\d+)(?:-hk)?\.html$/);
      if (!bits) return null;
      title = prefix + l('世界新闻联播','世界新聞聯播') + ' · ' + Number(bits[1]) + '月' + Number(bits[2]) + '日';
      cover = coverNews; description = newsDesc;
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
      description = currentHere(url.href) ? (meta('description') || happyDesc) : happyDesc + (card?.dataset.description || '');
    } else if(button.matches('#v7-help-family')){
      url = fixed('/index' + (hk?'-hk':'') + '.html#lingqu');
      title = prefix + l('帮家人查福利','幫家人查福利');
      description = l('养老金、优惠卡和居家服务，从这里查。','養老金、優惠卡和居家服務，從這裏查。');
    } else {
      url = button.dataset.url ? fixed(button.dataset.url) : sharedPage();
    }
    if (!url) return null;
    const art = fixed(cover)?.href || icon;
    return {url:url.href,title,description,art};
  }
  let current;
  let dialog;
  let card;
  let img;
  let hid;
  let desc;
  let sms;
  let status;
  let field;
  function showText(s){status.textContent=s;}
  function showSteps(head, steps){
    const title=document.createElement('strong'); title.textContent=head;
    const list=document.createElement('span'); list.className='dg-rich-steps';
    steps.forEach((step,i)=>{
      const row=document.createElement('span'), no=document.createElement('b');
      no.textContent=i+1; row.append(no,step); list.append(row);
    });
    status.replaceChildren(title,list);
    status.scrollIntoView({block:'nearest'});
  }
  // Use the previously approved title, summary and URL payload, not an
  // image attachment: recipients must be able to tap through to the content.
  // Apple's share sheet lists WeChat only when it receives a URL and nothing
  // else (checked on macOS 2026-12-28). Title and cover come from the page itself.
  const isApple = () => /iPhone|iPad|iPod|Macintosh/i.test(navigator.userAgent);
  const payload = () => isApple() ? {url:current.url} : {title:current.title,text:current.description,url:current.url};
  const inWeChat = () => /MicroMessenger/i.test(navigator.userAgent);
  // iPads report Macintosh but have touch.
  const isDesktop = () => !/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) && !(navigator.maxTouchPoints > 1);
  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch {}
    const area = document.createElement('textarea');
    area.value = text; area.readOnly = true; area.style.cssText = 'position:fixed;top:0;opacity:0';
    (dialog?.open ? dialog : document.body).append(area);
    area.select();
    let done = false;
    try { done = document.execCommand('copy'); } catch {}
    area.remove();
    return done;
  }
  function openDesktopWeChat() {
    const frame = document.createElement('iframe');
    frame.hidden = true; frame.src = 'weixin://';
    document.body.append(frame);
    setTimeout(() => frame.remove(), 2000);
  }
  async function desktopWeChat() {
    const copied = current.title + '\n' + current.url;
    if (!await copyText(copied)) { copyManually(l('请复制已选中的链接，再到微信里粘贴。','請複製已選取的連結，再到微信貼上。')); return; }
    showSteps(l('已复制好，还差三步：','已複製好，還差三步：'), [
      l('网页上方弹出小框，点「打开」。','網頁上方彈出小框，點「開啟」。'),
      l('没看到微信窗口？点一下电脑下方的微信图标。','沒看到微信視窗？點一下電腦下方的微信圖示。'),
      l('选一位朋友，粘贴，再点发送。','選一位朋友，貼上，再點傳送。')
    ]);
    openDesktopWeChat();
  }
  async function systemShare(kind) {
    if (typeof navigator.share !== 'function') return 'unsupported';
    showText(kind==='sms'
      ? l('请在系统分享菜单选择「信息／短信」。','請在系統分享選單選擇「訊息／短訊」。')
      : l('请在系统分享菜单选择微信。','請在系統分享選單選擇微信。'));
    try { await navigator.share(payload()); return 'opened'; }
    catch(e) { return e?.name==='AbortError' ? 'cancelled' : 'unsupported'; }
  }
  function copyManually(msg) {
    showText(msg);
    field.hidden = false; field.value = current.url; field.focus(); field.select();
  }
  function create(){
    dialog = document.createElement('dialog');
    dialog.className='dg-rich-share';
    dialog.setAttribute('aria-labelledby','dg-rich-share-title');
    dialog.innerHTML = `<div class="dg-rich-main"><div class="dg-rich-head"><h2 id="dg-rich-share-title">${l('转发给朋友','轉發給朋友')}</h2><form method="dialog"><button type="submit">${l('关闭','關閉')}</button></form></div>
      <a class="dg-rich-card"><span class="dg-rich-art" aria-hidden="true"><span>叮</span><img alt=""></span><span class="dg-rich-copy"><strong></strong><small></small></span></a>
      <div class="dg-rich-actions"><button type="button" data-dg-action="copy">${l('复制链接','複製連結')}</button><button type="button" data-dg-action="wechat">${l('发送至微信','傳送至微信')}</button><a data-dg-action="sms">${l('发送至短信','傳送至短訊')}</a></div>
      <p role="status" class="dg-rich-status"></p>
      <input class="dg-rich-url" type="url" readonly hidden aria-label="${l('要转发的链接','要轉發的連結')}"></div>`;
    document.body.append(dialog);
    card=dialog.querySelector('.dg-rich-card'); img=card.querySelector('img'); hid=card.querySelector('strong'); desc=card.querySelector('small');
    sms=dialog.querySelector('[data-dg-action="sms"]'); status=dialog.querySelector('[role=status]'); field=dialog.querySelector('input');
    img.addEventListener('error',()=>{ if(img.getAttribute('src')!==icon) img.src=icon; else img.hidden=true; });
    dialog.querySelector('[data-dg-action="copy"]').addEventListener('click',async()=>{
      if(await copyText(current.url)) showText(l('链接已复制。','連結已複製。'));
      else copyManually(l('请复制已选中的链接。','請複製已選取的連結。'));
    });
    dialog.querySelector('[data-dg-action="wechat"]').addEventListener('click',async()=>{
      if(inWeChat()){
        if(currentHere(current.url)) showText(l('请点微信右上角「···」→「发送给朋友」。','請點微信右上角「···」→「傳送給朋友」。'));
        else showText(l('请先点上面的卡片打开内容，再用微信右上角「···」转发。','請先點上面的卡片開啟內容，再用微信右上角「···」轉發。'));
        return;
      }
      if (isDesktop()) { await desktopWeChat(); return; }
      if(await systemShare('wechat') !== 'unsupported') return;
      showText(l('没有打开微信分享。请复制链接，在微信里粘贴。','沒有開啟微信分享。請複製連結，在微信貼上。'));
    });
    // Prefer the native rich-link flow for Messages. Keep a direct composer
    // link on devices without Web Share, and never send to a chosen contact.
    sms.addEventListener('click',async e=>{
      if (inWeChat() || typeof navigator.share !== 'function') return;
      e.preventDefault();
      const outcome=await systemShare('sms');
      if(outcome==='unsupported') location.href=sms.href;
    });
  }
  // One tap opens the device's own share sheet. The panel is only a fallback.
  const canShareDirectly = () => typeof navigator.share === 'function' && !inWeChat() && (isApple() || !isDesktop());
  let sharing = false;
  const desktopCovers = new Map();
  const sharesDesktopCover = control => isDesktop() && isApple() &&
    control.matches('#share-home,[data-news-send],#v7-news-share') &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({files:[new File([], 'dingge-cover.png', {type:'image/png'})]});

  function desktopCover(entry) {
    if (desktopCovers.has(entry.art)) return desktopCovers.get(entry.art);
    const coverURL = new URL(entry.art);
    const sitePath = location.origin === 'https://justin98233.github.io' ? '/dingge-sydney-life-guide' : '';
    const sameSiteCover = new URL(sitePath + coverURL.pathname + coverURL.search, location.origin);
    const loading = fetch(sameSiteCover).then(async response => {
      if (!response.ok) throw new Error('Cover unavailable');
      const blob = await response.blob();
      if (blob.type !== 'image/png' || !blob.size) throw new Error('Cover is not PNG');
      return new File([blob], 'dingge-cover.png', {type:'image/png'});
    }).catch(() => { desktopCovers.delete(entry.art); return null; });
    desktopCovers.set(entry.art, loading);
    return loading;
  }

  // Preload the cover so opening the share sheet can use the original click.
  const desktopFiles = new Map();
  for (const control of document.querySelectorAll('#share-home,[data-news-send]')) {
    if (!sharesDesktopCover(control)) continue;
    const entry = data(control);
    if (entry) desktopCover(entry).then(file => { if (file) desktopFiles.set(entry.art,file); });
  }
  async function shareDirectly(control) {
    if (sharing) return;
    sharing = true;
    try {
      if (!sharesDesktopCover(control)) { await navigator.share(payload()); return; }
      const entry = current;
      const files = [desktopFiles.get(entry.art) || await desktopCover(entry)].filter(Boolean);
      if (!files.length || !navigator.canShare({files})) {
        showDesktopShareNotice(control,l('图片暂时无法转发，请稍后再试。','圖片暫時無法轉發，請稍後再試。'));
        return;
      }
      if (navigator.userActivation && !navigator.userActivation.isActive) {
        desktopFiles.set(entry.art, files[0]);
        showDesktopShareNotice(control,l('图片已准备好，请再点一次转发。','圖片已準備好，請再點一次轉發。'));
        return;
      }
      await navigator.share({files});
    }
    catch(e) {
      if (e?.name === 'AbortError' || e?.name === 'InvalidStateError') return;
      if (sharesDesktopCover(control)) {
        showDesktopShareNotice(control,l('系统未能打开图片分享，请稍后再试。','系統未能開啟圖片分享，請稍後再試。'));
      } else openPanel();
    }
    finally { sharing = false; }
  }
  function showDesktopShareNotice(control,message) {
    const hint = document.createElement('span');
    hint.dataset.dgShareWait = '';
    hint.setAttribute('role','status');
    hint.textContent = message;
    control.after(hint);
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
    if (canShareDirectly()) shareDirectly(control);
    else openPanel();
  },true);
  function openPanel() {
    if(!dialog)create();
    field.hidden=true; field.value=''; showText('');
    img.hidden=false;img.src=current.art;
    hid.textContent=current.title;desc.textContent=current.description;card.href=current.url;
    sms.href='sms:'+(isApple()?'&':'?')+'body='+encodeURIComponent(current.url);
    if(!dialog.open)dialog.showModal();
    if (isDesktop() && !inWeChat()) {
      const opened = current, copyButton = dialog.querySelector('[data-dg-action="copy"]');
      copyText(opened.title + '\n' + opened.url).then(done => {
        if (current !== opened || !dialog.open) return;
        copyButton.hidden = done;
        if (done) showText(l('已经复制好了。打开微信，选朋友，粘贴就行。','已經複製好了。打開微信，選朋友，貼上就行。'));
        else copyManually(l('请按 Command+C（或 Ctrl+C）复制，再到微信里粘贴。','請按 Command+C（或 Ctrl+C）複製，再到微信貼上。'));
      });
    }
    if (inWeChat() && currentHere(current.url)) showText(l('请点微信右上角「···」→「发送给朋友」。','請點微信右上角「···」→「傳送給朋友」。'));
  }
})();
