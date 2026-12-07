'use strict';
(() => {
  const button = document.querySelector('#voice-search');
  const input = document.querySelector('#search');
  const status = document.querySelector('#voice-status');
  const help = document.querySelector('#voice-help');
  if (!button || !input || !status || !help) return;
  const hk = document.documentElement.lang === 'zh-Hant';
  const say = (sc, tc) => hk ? tc : sc;
  const label = button.querySelector('span');
  let active = null;
  let timer;
  let heard = false;
  let finishing = false;
  function reset(engine) {
    if (active !== engine) return;
    clearTimeout(timer);
    active = null;
    finishing = false;
    button.setAttribute('aria-pressed', 'false');
    label.textContent = say('语音输入', '語音輸入');
  }
  function fallback(message) {
    status.textContent = message;
    help.hidden = false;
  }
  function stop() {
    if (!active) return;
    const engine = active;
    reset(engine);
    engine.abort();
  }
  document.querySelector('#voice-keyboard').addEventListener('click', () => input.focus());
  button.addEventListener('click', () => {
    if (active) {
      if (finishing) return;
      const engine = active;
      finishing = true;
      clearTimeout(timer);
      label.textContent = say('正在转文字', '正在轉文字');
      status.textContent = say('已结束收音，正在整理文字……', '已結束收音，正在整理文字……');
      // stop() asks for a final transcript; abort() discards the captured speech.
      timer = setTimeout(() => {
        if (active !== engine) return;
        stop();
        if (heard) status.textContent = say('已填入。您可以修改，再点“搜索”。', '已填入。您可以修改，再點「搜尋」。');
        else fallback(say('没有收到转写文字。若从iPhone桌面图标打开，请改用Safari直接打开试试，或用键盘麦克风。',
          '沒有收到轉寫文字。若從iPhone桌面圖示打開，請改用Safari直接打開試試，或用鍵盤麥克風。'));
      }, 8000);
      try { engine.stop(); } catch { stop(); fallback(say('未能结束识别，请用键盘麦克风。', '未能結束識別，請用鍵盤麥克風。')); }
      return;
    }
    help.hidden = true;
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!window.isSecureContext) {
      fallback(say('这个预览地址不能使用网页麦克风。请用正式HTTPS网址，或使用下方键盘麦克风。',
        '這個預覽網址不能使用網頁麥克風。請用正式HTTPS網址，或使用下方鍵盤麥克風。'));
      return;
    }
    if (!Recognition) {
      fallback(/MicroMessenger/i.test(navigator.userAgent)
        ? say('当前微信页面不支持网页语音识别，请在Safari或Chrome打开，或用键盘麦克风。', '目前微信頁面不支援網頁語音識別，請在Safari或Chrome打開，或用鍵盤麥克風。')
        : say('这个浏览器不提供网页语音识别。请使用Safari或Chrome，或使用下方键盘麦克风。', '這個瀏覽器不提供網頁語音識別。請使用Safari或Chrome，或使用下方鍵盤麥克風。'));
      return;
    }
    let engine;
    try { engine = new Recognition(); } catch {
      fallback(say('语音识别无法启动，请用下方键盘麦克风。', '語音識別無法啟動，請用下方鍵盤麥克風。'));
      return;
    }
    const greeting = document.querySelector('#welcome-audio');
    if (greeting && !greeting.paused) greeting.pause();
    active = engine;
    heard = false;
    finishing = false;
    engine.lang = 'zh-CN';
    engine.continuous = false;
    engine.interimResults = true;
    button.setAttribute('aria-pressed', 'true');
    label.textContent = say('取消语音', '取消語音');
    status.textContent = say('正在启动语音，请允许浏览器使用麦克风……', '正在啟動語音，請允許瀏覽器使用麥克風……');
    // Recognition can stall without either onstart or onerror; give a useful exit.
    timer = setTimeout(() => {
      if (active !== engine) return;
      stop();
      fallback(say('语音服务没有连上。请检查网络、麦克风及语音权限；iPhone也可用Safari直接打开或键盘麦克风。',
        '語音服務沒有連上。請檢查網絡、麥克風及語音權限；iPhone也可用Safari直接打開或鍵盤麥克風。'));
    }, 12000);
    engine.onstart = () => {
      if (active !== engine) return;
      clearTimeout(timer);
      label.textContent = say('停止语音', '停止語音');
      status.textContent = say('正在听，请说您想找的内容……', '正在聽，請說您想找的內容……');
      timer = setTimeout(() => {
        if (active !== engine) return;
        stop();
        fallback(say('这次没有收到文字，请再试一次，或使用键盘麦克风。', '這次沒有收到文字，請再試一次，或使用鍵盤麥克風。'));
      }, 20000);
    };
    engine.onresult = event => {
      if (active !== engine) return;
      const results = Array.from(event.results || []);
      const words = results.map(result => result[0]?.transcript || '').join('').trim();
      if (!words) return;
      heard = true;
      input.value = words.slice(0,120);
      input.dispatchEvent(new Event('input', {bubbles:true}));
      if (results.some(result => result.isFinal === false)) {
        status.textContent = say('正在听，文字已显示；说完可点“停止语音”。', '正在聽，文字已顯示；說完可點「停止語音」。');
        return;
      }
      status.textContent = say('已填入。您可以修改，再点“搜索”。', '已填入。您可以修改，再點「搜尋」。');
      reset(engine);
      try { engine.stop(); } catch {}
      input.focus();
    };
    engine.onerror = event => {
      if (active !== engine) return;
      reset(engine);
      const messages = {
        'not-allowed': say('麦克风或语音权限未获允许。请到浏览器的网站设置和系统设置允许麦克风／语音识别，再重试。', '麥克風或語音權限未獲允許。請到瀏覽器的網站設定和系統設定允許麥克風／語音識別，再重試。'),
        'service-not-allowed': say('浏览器不允许使用语音服务。可换用Safari或Chrome，或使用键盘麦克风。', '瀏覽器不允許使用語音服務。可換用Safari或Chrome，或使用鍵盤麥克風。'),
        'audio-capture': say('没有找到可用麦克风，请检查是否被其他应用占用，或使用键盘麦克风。', '沒有找到可用麥克風，請檢查是否被其他應用程式佔用，或使用鍵盤麥克風。'),
        'network': say('语音识别服务连接失败。请检查网络，或使用键盘麦克风。', '語音識別服務連線失敗。請檢查網絡，或使用鍵盤麥克風。'),
        'no-speech': say('没有听清，请再点一次后说话，或使用键盘麦克风。', '沒有聽清，請再點一次後說話，或使用鍵盤麥克風。')
      };
      fallback(messages[event.error] || say('这次未能识别，请再试一次，或使用键盘麦克风。', '這次未能識別，請再試一次，或使用鍵盤麥克風。'));
    };
    engine.onend = () => {
      if (active !== engine) return;
      reset(engine);
      if (heard) status.textContent = say('已填入。您可以修改，再点“搜索”。', '已填入。您可以修改，再點「搜尋」。');
      else fallback(say('语音已结束，还没有收到文字。若从iPhone桌面图标打开，请改用Safari直接打开试试，或用键盘麦克风。', '語音已結束，還沒有收到文字。若從iPhone桌面圖示打開，請改用Safari直接打開試試，或用鍵盤麥克風。'));
    };
    try { engine.start(); } catch {
      reset(engine);
      fallback(say('语音启动失败，请检查权限，或使用键盘麦克风。', '語音啟動失敗，請檢查權限，或使用鍵盤麥克風。'));
    }
  });
  document.querySelector('.other-search').addEventListener('toggle', event => {
    if (!event.currentTarget.open) stop();
  });
  document.addEventListener('dingge:welcome-play', () => {
    if (!active) return;
    stop();
    status.textContent = say('已停止语音输入，听完欢迎词后可再试。', '已停止語音輸入，聽完歡迎詞後可再試。');
  });
  window.addEventListener('pagehide', stop);
})();
