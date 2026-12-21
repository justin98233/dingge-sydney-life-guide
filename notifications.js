'use strict';
// Do not preload the entire offline library in a regular mobile homepage tab.
const guideInstalled = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const touchGuideHome = document.documentElement.classList.contains('guide-home-page')
  && matchMedia('(max-width: 680px), (hover: none), (pointer: coarse)').matches;
if ('serviceWorker' in navigator && (guideInstalled || !touchGuideHome)) {
  const warmOffline = () => navigator.serviceWorker.ready.then(registration => {
    registration.active?.postMessage({type:'warm-guide-cache'});
  }).catch(() => {});
  warmOffline();
  navigator.serviceWorker.addEventListener('controllerchange', warmOffline);
}
// No permission prompt or subscription is created until the reader clicks.
(async function activityNotifications() {
  const panel=document.querySelector('#activity-notifications');
  if (!panel) return;
  const text=(sc,hk)=>document.documentElement.lang==='zh-Hant' ? hk : sc;
  const lang=document.documentElement.lang==='zh-Hant' ? 'hk' : 'sc';
  const status=panel.querySelector('[role="status"]');
  const form=panel.querySelector('form');
  const save=panel.querySelector('[data-save]');
  const stop=panel.querySelector('[data-stop]');
  const test=panel.querySelector('[data-test]');
  const eventId=panel.dataset.event;
  const area=panel.querySelector('select');
  const weekly=panel.querySelector('[name="weekly"]');
  const key='dingge-notifications-v1';
  const deadline=(ms)=>AbortSignal.timeout(ms);
  // Keep load failures at the top; place interaction feedback next to the button.
  const feedback=(sc,hk)=>{status.textContent=text(sc,hk);};
  let prefs={weekly:false,area:'',events:[],lang}, token, api, config;
  try {
    const cached=JSON.parse(localStorage.getItem(key)||'null');
    if (cached) { token=cached.token; prefs={...prefs,...cached.preferences,lang}; }
    if (!/^[a-f0-9]{64}$/.test(token||'')) token=Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');
    // Ensure management credentials can be kept before accepting a subscription.
    localStorage.setItem(key,JSON.stringify({token,preferences:prefs}));
    const settings=await fetch('push-config.json',{cache:'no-store',signal:deadline(12000)}).then(r=>{if(!r.ok)throw Error();return r.json();});
    if (!settings.apiBase) {
      status.textContent=text('自动通知尚未启用。现在可用活动页的“加到手机日历”提醒。','自動通知尚未啟用。現在可用活動頁的「加到手機日曆」提醒。');
      return;
    }
    const url=new URL(settings.apiBase);
    if (url.protocol!=='https:' && !['localhost','127.0.0.1'].includes(url.hostname)) throw Error();
    api=url.href.replace(/\/$/,'');
    config=await fetch(api+'/config',{cache:'no-store',signal:deadline(12000)}).then(r=>{if(!r.ok)throw Error();return r.json();});
    if (!config.ready) throw Error();
    const ios=/iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform==='MacIntel' && navigator.maxTouchPoints>1);
    const standalone=matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    if (/MicroMessenger/i.test(navigator.userAgent) || (ios && !standalone)) {
      status.textContent=text('请先把指南放到手机主屏幕，从桌面图标打开后再订阅提醒。','請先把指南放到手機主屏幕，從桌面圖標打開後再訂閱提醒。');
      panel.querySelector('[data-install]').hidden=false;
      return;
    }
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
      status.textContent=text('这部手机的浏览器暂不支持自动通知，请用活动页的手机日历提醒。','這部手機的瀏覽器暫不支援自動通知，請用活動頁的手機日曆提醒。'); return;
    }
    if (Notification.permission==='denied') {
      status.textContent=text('通知已被关闭。可到手机或浏览器的网站通知设置重新允许；也可以继续用日历提醒。','通知已被關閉。可到手機或瀏覽器的網站通知設定重新允許；也可以繼續用日曆提醒。');
    } else status.textContent='';
    if (Notification.permission!=='denied') status.textContent=text('正在准备手机提醒，首次打开请稍候…','正在準備手機提醒，首次開啟請稍候…');
    const registration=await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('Service worker unavailable')),30000))]);
    let subscription=await registration.pushManager.getSubscription();
    if (Notification.permission!=='denied') status.textContent='';
    if (!subscription && (prefs.weekly || prefs.events.length)) {
      prefs={weekly:false,area:prefs.area,events:[],lang};
      localStorage.setItem(key,JSON.stringify({token,preferences:prefs}));
      status.textContent=text('这部手机的订阅已失效，请重新开启。','這部手機的訂閱已失效，請重新開啟。');
    }
    if (area) {
      const chosen=prefs.area || new URL(location.href).searchParams.get('area') || localStorage.getItem('dingge-area-v1');
      if (Array.from(area.options).some(o=>o.value===chosen)) area.value=chosen;
      weekly.checked=prefs.weekly;
    }
    function refresh() {
      const selected=eventId && prefs.events.includes(eventId);
      save.textContent=eventId ? (selected ? text('取消这项提醒','取消這項提醒') : text('提醒我（前一天）','提醒我（前一天）')) : text('保存每周提醒设置','儲存每週提醒設定');
      stop.hidden=!(prefs.weekly || prefs.events.length);
      test.hidden=!(subscription && (prefs.weekly || prefs.events.length));
      const count=panel.querySelector('[data-followed]');
      if (count) count.textContent=text(`已选 ${prefs.events.length} 项活动提醒。`,`已選 ${prefs.events.length} 項活動提醒。`);
    }
    async function post(path,payload) {
      const r=await fetch(api+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(15000)});
      if (!r.ok) throw Object.assign(Error('Reminder request rejected'),{status:r.status});
      return r.json();
    }
    function publicKey(value) {
      const raw=atob(value.replace(/-/g,'+').replace(/_/g,'/'));
      return Uint8Array.from(raw,c=>c.charCodeAt(0));
    }
    async function persist(next) {
      if (!next.weekly && !next.events.length) {
        if (subscription) {
          const result=await post('/unsubscribe',{subscription:subscription.toJSON(),token});
          if (!result.keepPushSubscription) {await subscription.unsubscribe(); subscription=null;}
        }
      } else {
        const created=!subscription;
        subscription=subscription || await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:publicKey(config.publicKey)});
        try { await post('/subscribe',{subscription:subscription.toJSON(),token,preferences:next}); }
        catch(error) { if (created) {try {await subscription.unsubscribe();} catch {} subscription=null;} throw error; }
      }
      prefs=next;
      localStorage.setItem(key,JSON.stringify({token,preferences:prefs}));
      refresh();
    }
    form.hidden=false;
    form.addEventListener('submit', async event=>{
      event.preventDefault();
      if (eventId && panel.hidden) return;
      const next={...prefs,lang,events:[...prefs.events]};
      if (eventId) {
        next.events=next.events.includes(eventId) ? next.events.filter(id=>id!==eventId) : [...next.events,eventId];
        if (next.events.length>20) {status.textContent=text('最多关注 20 项活动，请先取消一项。','最多關注 20 項活動，請先取消一項。');return;}
      } else {next.weekly=weekly.checked;next.area=area.value;}
      if (next.weekly && !next.area) {status.textContent=text('请先选择你所在的地区。','請先選擇你所在的地區。');return;}
      form.after(status);
      save.disabled=true; stop.disabled=true;
      form.setAttribute('aria-busy','true');
      try {
        if ((next.weekly || next.events.length) && Notification.permission!=='granted') {
          if (Notification.permission==='denied') {
            feedback('浏览器已禁止这个网站发通知。请到网站权限里允许通知，或用「加到手机日历」。','瀏覽器已禁止這個網站發通知。請到網站權限裏允許通知，或用「加到手機日曆」。');
            return;
          }
          feedback('请在浏览器的通知提示中选「允许」。如果没看到提示，请检查地址栏旁的通知图标。','請在瀏覽器的通知提示中選「允許」。如果沒看到提示，請檢查網址列旁的通知圖示。');
          const permission=await Notification.requestPermission();
          if (permission!=='granted') {feedback('尚未允许通知，本次没有开启提醒。也可用「加到手机日历」。','尚未允許通知，本次沒有開啟提醒。也可用「加到手機日曆」。');return;}
        }
        feedback('正在保存提醒设置，请稍候…','正在儲存提醒設定，請稍候…');
        await persist(next);
        status.textContent=eventId ? (next.events.includes(eventId) ? text('已开启这项活动的提醒。','已開啟這項活動的提醒。') : text('已取消这项活动的提醒。','已取消這項活動的提醒。')) : (next.weekly ? text('已开启本区每周活动提醒。','已開啟本區每週活動提醒。') : text('已关闭每周提醒；单项活动提醒保留。','已關閉每週提醒；單項活動提醒保留。'));
      } catch (error) {
        if (error.status===503) feedback('提醒服务暂时无法接受订阅，本次没有开启。请用「加到手机日历」。','提醒服務暫時無法接受訂閱，本次沒有開啟。請用「加到手機日曆」。');
        else if (error.name==='NotAllowedError' || error.name==='NotSupportedError') feedback('浏览器未能开启自动通知。请检查网站通知权限，或用「加到手机日历」。','瀏覽器未能開啟自動通知。請檢查網站通知權限，或用「加到手機日曆」。');
        else feedback('未能确认保存提醒。请联网后重试，也可用「加到手机日历」。','未能確認儲存提醒。請連網後重試，也可用「加到手機日曆」。');
      }
      finally {form.removeAttribute('aria-busy');save.disabled=false;stop.disabled=false;}
    });
    stop.addEventListener('click',async()=>{
      save.disabled=true;stop.disabled=true;
      try {await persist({weekly:false,area:prefs.area,events:[],lang});status.textContent=text('已关闭这部手机的全部活动提醒。','已關閉這部手機的全部活動提醒。');}
      catch {status.textContent=text('未能完成退订，请联网后再试。','未能完成退訂，請連網後再試。');}
      finally {save.disabled=false;stop.disabled=false;}
    });
    test.addEventListener('click',async()=>{
      if (!subscription) return;
      test.disabled=true;
      try {
        await post('/test',{subscription:subscription.toJSON(),token});
        status.textContent=text('测试提醒已交给通知服务。请回到手机桌面检查是否收到；未收到时请检查手机通知设置。','測試提醒已交給通知服務。請回到手機桌面檢查是否收到；未收到時請檢查手機通知設定。');
      } catch {status.textContent=text('测试未能发送，请确认联网、提醒已开启，或等一分钟再试。','測試未能發送，請確認連網、提醒已開啟，或等一分鐘再試。');}
      finally {test.disabled=false;}
    });
    refresh();
  } catch {status.textContent=text('暂时无法连接提醒服务，请稍后再试。活动仍可正常查看。','暫時無法連接提醒服務，請稍後再試。活動仍可正常查看。');}
})();
