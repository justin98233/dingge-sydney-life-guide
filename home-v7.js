'use strict';
/* 首页改版（2026-12-12，第一批）：今日一句、换地方弹层＋搜索、上次找的、点击统计。
   只做加法：地点／事情按钮仍由 app.js 管；这里不改它们的逻辑，只在外面加一层。 */
(() => {
  const hk = document.documentElement.lang === 'zh-Hant';
  const say = (sc, tc) => hk ? tc : sc;
  const $ = (selector, root = document) => root.querySelector(selector);
  const track = (name, data) => { try { if (window.umami && window.umami.track) window.umami.track(name, data); } catch {} };
  const store = {
    get(key, fallback) { try { const value = JSON.parse(localStorage.getItem(key)); return value == null ? fallback : value; } catch { return fallback; } },
    set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} }
  };

  // Detached Audio objects don't emit play events on the document. Give both
  // native and detached players the same handoff and route-exit signals.
  const startViewMedia = player => document.dispatchEvent(new CustomEvent('dingge:media-start', {detail: player}));
  const leaveViewMedia = () => document.dispatchEvent(new Event('dingge:media-exit'));
  const watchViewMedia = (player, stop) => {
    document.addEventListener('dingge:media-start', event => { if (event.detail !== player) stop(); });
    document.addEventListener('dingge:media-exit', stop);
  };
  const pauseNativeMedia = except => {
    document.querySelectorAll('audio, video').forEach(media => { if (media !== except && !media.paused) media.pause(); });
  };
  document.addEventListener('play', event => {
    if (event.target instanceof HTMLMediaElement) startViewMedia(event.target);
  }, true);
  document.addEventListener('dingge:media-start', event => pauseNativeMedia(event.detail));
  document.addEventListener('dingge:media-exit', () => pauseNativeMedia(null));
  window.addEventListener('pagehide', leaveViewMedia);
  document.addEventListener('visibilitychange', () => { if (document.hidden) leaveViewMedia(); });

  /* ---------- 1. 问候、温暖的话、天气卡与要闻卡（点一下翻页） ---------- */
  const greetingEl = $('#v7-greeting');
  const dayLine = $('#v7-dayline');
  const warmEl = $('#v7-warm');
  const flipWeather = $('#v7-flip-weather');

  let homeBrief = null;
  let homeGreeting = null;
  let publishedHomeIssue = null;
  let refreshCompactUpdates = () => {};
  let loadingHomeIssue = true;
  function sydneyNow() {
    try {
      const parts = new Intl.DateTimeFormat('en-AU', {
        timeZone: 'Australia/Sydney', year: 'numeric', hour: 'numeric', hourCycle: 'h23', month: 'numeric', day: 'numeric', weekday: 'short'
      }).formatToParts(new Date());
      const pick = type => parts.find(part => part.type === type)?.value;
      const week = {Sun: '日', Mon: '一', Tue: '二', Wed: '三', Thu: '四', Fri: '五', Sat: '六'}[pick('weekday')];
      return {iso: [pick('year'),pick('month').padStart(2,'0'),pick('day').padStart(2,'0')].join('-'), hour: Number(pick('hour')) % 24, month: Number(pick('month')), day: Number(pick('day')), week};
    } catch { return null; }
  }
  let now = sydneyNow();
  let warmClips = [];
  function drawGreeting() {
    warmClips = [];
    if (!now) { if (warmEl) warmEl.hidden = true; return; }
    if (dayLine) dayLine.textContent = now.month + '月' + now.day + '日 星期' + now.week;
    if (greetingEl) greetingEl.textContent = now.hour < 12 ? '早上好！' : now.hour < 18 ? '下午好！' : '晚上好！';
    try {
      const lib = JSON.parse($('#v7-warm-data').textContent);
      const season = [12, 1, 2].includes(now.month) ? 'summer' : now.month <= 5 ? 'autumn' : now.month <= 8 ? 'winter' : 'spring';
      const extra = (now.week === '六' || now.week === '日') ? lib.weekend : now.week === '一' ? lib.monday : '';
      const slot = now.day % lib[season].length;
      warmEl.textContent = homeGreeting && homeGreeting.date === now.iso ? homeGreeting.text : [lib[season][slot], extra].filter(Boolean).join(' ');
      warmClips = ['warm-' + season + '-' + slot];
      if (extra) warmClips.push(now.week === '一' ? 'warm-monday' : 'warm-weekend');
    } catch { warmEl.hidden = true; }
  }
  drawGreeting();

  // 翻页卡：只在点的时候翻，不自动轮播（老人读到一半不会被换走）
  function makeFlip(el, initialPages) {
    let pages = initialPages;
    let index = 0;
    const tag = $('.v7-flip-tag', el), text = $('.v7-flip-text', el), count = $('.v7-flip-count', el);
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    function paint() {
      const page = pages[index];
      tag.textContent = page.tag;
      tag.classList.toggle('v7-flip-tag-dark', !!page.dark);
      text.replaceChildren(document.createTextNode(page.text));
      if (page.href) {
        const link = document.createElement('a');
        link.href = page.href;
        link.textContent = ' ' + say('去听 ›', '去聽 ›');
        text.append(link);
      }
      count.textContent = pages.length > 1 ? (index + 1) + '/' + pages.length : '';
    }
    function next() {
      if (pages.length < 2) return;
      index = (index + 1) % pages.length;
      if (still) { paint(); return; }
      el.classList.add('v7-flipping');
      setTimeout(paint, 250);
      setTimeout(() => el.classList.remove('v7-flipping'), 520);
    }
    el.addEventListener('click', event => { if (!event.target.closest('a')) next(); });
    el.addEventListener('keydown', event => {
      if ((event.key === 'Enter' || event.key === ' ') && !event.target.closest('a')) { event.preventDefault(); next(); }
    });
    // Rotate only in view. Pause while a reader focuses, hovers, or is on another page.
    if (!still && typeof IntersectionObserver !== 'undefined') {
      let inView = false;
      let autoTimer;
      const cancel = () => clearTimeout(autoTimer);
      const schedule = () => {
        cancel();
        if (!inView || document.hidden || el.matches(":focus-visible") ||
            Boolean(el.querySelector(":focus-visible")) || el.matches(':hover') && matchMedia('(hover:hover)').matches) return;
        autoTimer = setTimeout(() => {
          if (inView && !document.hidden && !el.hidden && !el.closest('[hidden]')) next();
          schedule();
        }, el.id === 'v7-flip-weather' ? 8000 : 10500);
      };
      new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; schedule(); }, { threshold: .7 }).observe(el);
      ['blur','pointerleave','click'].forEach(name => el.addEventListener(name,schedule));
      ['focusin','pointerenter'].forEach(name => el.addEventListener(name,cancel));
      document.addEventListener('visibilitychange',schedule);
    }
    paint();
    return {set(newPages) { pages = newPages; index = 0; paint(); }, get pages() { return pages; }};
  }

  // 首页要闻只从线上已发布的当期数据取前两条，不读草稿、不另编。
  const topNews = $('#v7-topnews');
  const archive = 'bulletin-archive' + (hk ? '-hk' : '') + '.html';
  const homeAudio = topNews ? new Audio() : null;
  const mobileInput = () => matchMedia('(hover: none), (pointer: coarse)').matches;
  const audioStatus = $('#v7-home-audio-status');
  function announceAudio(message) { if (audioStatus) audioStatus.textContent = message; }
  const pointsPlay = $('[data-points-play]');
  const homeNewsLinks = [...document.querySelectorAll('[data-home-news-play],[data-points-play]')];
  if (homeAudio) {
    homeAudio.preload = 'none';
    const idle = () => homeNewsLinks.forEach(link => {
      link.classList.remove('is-home-playing');
      link.removeAttribute('aria-label');
    });
    function stopHomeAudio() { homeAudio.pause(); idle(); }
    homeAudio.addEventListener('pause', idle);
    homeAudio.addEventListener('ended', () => { idle(); announceAudio(''); });
    homeAudio.addEventListener('error', () => {
      idle();
      announceAudio(say('音频暂时无法播放，可点「今日要闻」阅读。', '音頻暫時無法播放，可點「今日要聞」閱讀。'));
    });
    document.addEventListener('dingge:welcome-play', stopHomeAudio);
    document.addEventListener('dingge:preview-play', stopHomeAudio);
    watchViewMedia(homeAudio, stopHomeAudio);
    for (const link of homeNewsLinks) link.addEventListener('click', event => {
      if (document.hidden || !(link === pointsPlay || mobileInput() || event.pointerType === 'touch') || event.defaultPrevented ||
          event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (loadingHomeIssue) {
        announceAudio(say('正在读取今日新闻，请稍后再点播放。', '正在讀取今日新聞，請稍後再點播放。'));
        return;
      }
      const current = sydneyNow();
      if (!publishedHomeIssue || !current || publishedHomeIssue.date !== current.iso) {
        stopHomeAudio();
        location.assign(publishedHomeIssue?.href || archive);
        return;
      }
      if (!publishedHomeIssue.audio) { location.assign(publishedHomeIssue.href); return; }
      if (!homeAudio.paused) { stopHomeAudio(); announceAudio(''); return; }
      startViewMedia(homeAudio);
      document.dispatchEvent(new Event('dingge:home-bulletin-play'));
      const source = new URL(publishedHomeIssue.audio, location.href).href;
      if (homeAudio.src !== source) homeAudio.src = source;
      homeAudio.play().then(() => {
        if (homeAudio.paused) return;
        homeNewsLinks.forEach(el => {
          el.classList.add('is-home-playing');
          el.setAttribute('aria-label', say('暂停今日世界新闻', '暫停今日世界新聞'));
        });
        announceAudio(say('正在播放今日新闻。再点一下可暂停。', '正在播放今日新聞。再點一下可暫停。'));
        track('听-播放');
      }).catch(err => {
        if (err?.name === 'AbortError') return;
        idle();
        announceAudio(say('音频暂时无法播放，可点「今日要闻」阅读。', '音頻暫時無法播放，可點「今日要聞」閱讀。'));
      });
    });
  }
  if (topNews) {
    fetch('bulletin-data.json', {cache: 'no-cache'}).then(r => {
      if (!r.ok) throw new Error('bulletin');
      return r.json();
    }).then(data => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(data.date || '') || !/^\d+$/.test(data.number || '')) return;
      const compact = data.date.replace(/-/g,'');
      if (data.share !== 'bulletin-audio-' + compact + '-' + data.number + '.html') return;
      const href = hk ? data.share.replace(/\.html$/,'-hk.html') : data.share;
      const [, month, day] = data.date.split('-');
      const audioFile = typeof data.audio === 'string' && new RegExp('^bulletin-' + compact + '(?:-[a-zA-Z0-9]+)*[.]mp3$').test(data.audio) ? data.audio : null;
      const publishedAt = typeof data.publishedAt === 'string' && data.publishedAt.startsWith(data.date + 'T') && Number.isFinite(Date.parse(data.publishedAt))
        ? data.publishedAt : data.date;
      publishedHomeIssue = {date: data.date, publishedAt, href, audio: audioFile};
      const updated = $('#dg-updated');
      if (updated && data.date > updated.dataset.date) {
        updated.dataset.date = data.date;
        updated.textContent = '最近更新：' + data.date.split('-').map(Number).map((n, i) => n + '年月日'[i]).join('');
      }
      const rows = (hk ? data.hk : data.sc);
      if (!Array.isArray(rows)) return;
      const selected = rows.slice(0, 2);
      if (selected.length !== 2 || !selected.every(r => Array.isArray(r) && typeof r[2] === 'string' && r[2].trim())) return;
      const items = selected.map((item, index) => {
        const li = document.createElement('li');
        const heading = document.createElement('h3');
        heading.textContent = item[2];
        const link = document.createElement('a');
        link.href = href;
        link.className = 'v7-points-story';
        const number = document.createElement('span');
        number.className = 'dg-point-number';
        number.textContent = index + 1;
        link.append(number, heading);
        li.append(link);
        return li;
      });
      const listEl = $('#v7-topnews-list');
      const statusEl = $('#v7-topnews-edition');
      const readLink = $('#v7-topnews-listen');
      const row = $('#v7-new-listen');
      const door = $('.v7-door[data-news-door]');
      let runtime = '';
      if (door && audioFile) {
        const meta = new Audio();
        meta.preload = 'metadata';
        meta.addEventListener('loadedmetadata', () => {
          if (!Number.isFinite(meta.duration) || publishedHomeIssue?.href !== href) return;
          const seconds = Math.round(meta.duration);
          runtime = ' · ' + Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2,'0');
          updateDoor();
        }, {once:true});
        meta.src = audioFile;
      }
      function updateDoor() {
        if (!door) return;
        door.href = href;
        const fresh = sydneyNow()?.iso === data.date;
        $('.v7-door-cap',door).textContent = (fresh && audioFile ? say('听','聽') : fresh ? '' : Number(month)+'月'+Number(day)+'日 · ') + '第'+data.number+'期' + (fresh ? runtime : '');
      }
      listEl.replaceChildren(...items);
      function markEditionDate() {
        const current = sydneyNow();
        if (current) { now = current; drawGreeting(); }
        const today = current?.iso === data.date;
        refreshCompactUpdates();
        listEl.hidden = !today;
        if (row) row.classList.toggle('dg-fresh-issue', today);
        $('#v7-topnews-title').textContent = today ? Number(month) + '月' + Number(day) + '日' + say('要点', '要點') : say('今日要点', '今日要點');
        statusEl.hidden = today;
        statusEl.textContent = today ? '' : say('今日尚未更新', '今日尚未更新');
        const lastDate = Number(month) + '月' + Number(day) + '日';
        const olderText = say('查看最近一期（', '查看最近一期（') + lastDate + '）';
        readLink.href = today ? href : archive;
        readLink.textContent = today ? say('读这一期 ›','讀這一期 ›') : say('查看往期 ›','查看往期 ›');
        $('#v7-points-hint').hidden = !today;
        readLink.hidden = today;
        $('#v7-points-archive').hidden = !today;
        pointsPlay.hidden = !(today && audioFile);
        updateDoor();
        if (row) {
          if (!mobileInput()) {
            const label = say('今天的新鲜事，点进去看一下','今天的新鮮事，點進去看一下');
            row.dataset.idle = today ? label : olderText;
            if (!row.dataset.armed && !row.classList.contains('is-playing')) $('small',row).textContent = row.dataset.idle;
          }
          row.href = href;
          $('strong', row).textContent = say('世界新闻', '世界新聞') + (today ? ' 第 ' + data.number + ' 期' : say(' · 今日尚未更新', ' · 今日尚未更新'));
          if (mobileInput()) $('small', row).textContent = today && audioFile
            ? say('点一下，听今天的新闻','點一下，聽今天的新聞')
            : today ? say('点进去看今日新闻','點進去看今日新聞') : say('今日尚未更新 · ','今日尚未更新 · ') + olderText;
        }
      }
      markEditionDate();
      window.addEventListener('pageshow', markEditionDate);
      document.addEventListener('visibilitychange', () => { if (!document.hidden) markEditionDate(); });
      const briefStem = 'home-brief-' + compact + '-' + data.number;
      if ([briefStem + '.mp3', briefStem + '-wx1.mp3'].includes(data.homeBrief)) {
        homeBrief = {date: data.date, audio: data.homeBrief};
        const copy = data.homeGreeting?.[hk ? 'hk' : 'sc'];
        if (typeof copy === 'string' && copy.trim() && copy.length <= 180 && !/[<>]/.test(copy)) {
          homeGreeting = {date:data.date,text:copy};
          now = sydneyNow();
          drawGreeting();
        }
      }
    }).catch(() => {}).finally(() => {
      loadingHomeIssue = false;
      refreshCompactUpdates();
      if (!publishedHomeIssue) $('#v7-topnews-edition').textContent = say('今日要闻暂未加载','今日要聞暫未載入');
      if (!homeAudio || homeAudio.paused) announceAudio('');
    });
  }

  // 天气（Open-Meteo，悉尼，免费免 key）：今天、明天、后天三页；取不到整张卡不显示
  const weatherWord = code => {
    if (code === 0) return '晴';
    if (code === 1) return say('大致晴', '大致晴');
    if (code === 2) return say('多云', '多雲');
    if (code === 3) return say('阴', '陰');
    if (code === 45 || code === 48) return say('有雾', '有霧');
    if (code >= 51 && code <= 57) return '毛毛雨';
    if (code >= 80 && code <= 82) return say('阵雨', '陣雨');
    if (code >= 61 && code <= 67) return '下雨';
    if ((code >= 71 && code <= 77) || code === 85 || code === 86) return '有雪';
    if (code >= 95) return '雷雨';
    return '';
  };
  const rainy = code => (code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95;
  // 提醒只用固定句子＋天气数字，不让 AI 自由写（见《今日问候自动化》）
  function reminder(d) {
    if (d.rainProb >= 50 || rainy(d.code)) return say('可能下雨，带把伞，路滑慢走。', '可能下雨，帶把傘，路滑慢走。');
    if (d.max >= 30) return say('天很热，多喝水，中午少出门。', '天很熱，多喝水，中午少出門。');
    if (d.wind >= 40) return say('风大，出门注意安全。', '風大，出門注意安全。');
    if (d.min <= 10) return say('偏冷，早晚记得加衣服。', '偏冷，早晚記得加衣服。');
    if (d.uv >= 8) return say('太阳毒，出门戴帽子。', '太陽毒，出門戴帽子。');
    return say('天气不错，出门走走，晒晒太阳。', '天氣不錯，出門走走，晒晒太陽。');
  }
  async function loadWeather() {
    const cacheKey = 'dingge-v7-weather3';
    const cached = store.get(cacheKey, null);
    const stamp = Date.now();
    if (cached && stamp - cached.t < 30 * 60 * 1000 && cached.day === (now ? now.day : '')) return cached.d;
    const url = 'https://api.open-meteo.com/v1/forecast?latitude=-33.8688&longitude=151.2093'
      + '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max,wind_speed_10m_max'
      + '&timezone=Australia%2FSydney&forecast_days=3';
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    try {
      const response = await fetch(url, {signal: controller.signal});
      if (!response.ok) throw new Error('weather ' + response.status);
      const daily = (await response.json()).daily;
      const days = [0, 1, 2].map(i => ({
        code: daily.weather_code[i], max: Math.round(daily.temperature_2m_max[i]), min: Math.round(daily.temperature_2m_min[i]),
        rainProb: daily.precipitation_probability_max[i] ?? 0, uv: daily.uv_index_max[i] ?? 0, wind: daily.wind_speed_10m_max[i] ?? 0
      }));
      if (!days.every(d => [d.code, d.max, d.min].every(Number.isFinite))) throw new Error('weather data');
      store.set(cacheKey, {t: stamp, day: now ? now.day : '', d: days});
      return days;
    } finally { clearTimeout(timer); }
  }
  if (flipWeather && now) {
    loadWeather().then(days => {
      const labels = [say('今天', '今天'), say('明天', '明天'), say('后天', '後天')];
      const pages = days.map((d, i) => ({
        tag: labels[i],
        text: say('悉尼 ', '悉尼 ') + d.min + '–' + d.max + '° ' + weatherWord(d.code) + say('。', '。') + reminder(d)
      }));
      makeFlip(flipWeather, pages);
      flipWeather.hidden = false;
      flipHint.hidden = false;
    }).catch(() => { /* 取不到天气：这张卡不显示，不留空框 */ });
  }


  /* ---------- 1b. 点头像：播同日同一期短播；缺音频则只播不含日期的季节问候和可用天气 ---------- */
  const avatar = $('#welcome-play');
  const avatarStatus = $('#welcome-status');
  if (avatar && avatarStatus && now) {
    const idleText = say('听叮哥说两句', '聽叮哥說兩句');
    const player = new Audio();      // 整段只用一个播放器：手机上点一下之后，后面几段才能接着播
    let list = [];
    let step = 0;
    let running = false;
    let waitingWeather = false;
    let pendingWeather = false;
    let token = 0;
    const wxKey = code => code === 0 ? 'clear' : code === 1 ? 'mostly' : code === 2 ? 'cloudy' : (code === 45 || code === 48) ? 'fog'
      : (code >= 51 && code <= 57) ? 'drizzle' : (code >= 80 && code <= 82) ? 'showers' : (code >= 61 && code <= 67) ? 'rain' : code >= 95 ? 'storm' : 'overcast';
    const tipKey = d => (d.rainProb >= 50 || rainy(d.code)) ? 'rain' : d.max >= 30 ? 'hot' : d.wind >= 40 ? 'wind' : d.min <= 10 ? 'cold' : d.uv >= 8 ? 'uv' : 'fine';
    const clip = key => 'daily/' + key + '.mp3?v=' + (key.startsWith('warm-') ? 'c2-warm1' : 'me1');   // 2026-12-12 换成 Justin 自己的声音；再换声音时改这个版本号，手机才会重新下载
    function ui(on) {
      avatar.setAttribute('aria-pressed', on ? 'true' : 'false');
      $('#dg-listen')?.setAttribute('aria-pressed', on ? 'true' : 'false');
      avatar.setAttribute('aria-label', on ? say('停止播放叮哥的话', '停止播放叮哥的話') : say('播放叮哥的话', '播放叮哥的話'));
      avatarStatus.textContent = on ? say('再点一下停止', '再點一下停止') : idleText;
    }
    function stop() {
      token++; running = false; waitingWeather = false; pendingWeather = false; player.pause(); ui(false);
    }
    function playNext(my) {
      if (my !== token) return;
      if (step >= list.length) { if (pendingWeather) { waitingWeather = true; return; } stop(); return; }
      player.src = list[step++];
      player.play().catch(() => failAndFallback(my));
    }
    function failAndFallback(my) {
      if (my !== token) return;
      // 片段读不出来：退回原来的欢迎词，不让点头像没反应
      const old = $('#welcome-audio');
      stop();
      if (old) { avatarStatus.textContent = say('声音未加载，请稍后再试', '聲音未載入，請稍後再試'); }
    }
    player.addEventListener('ended', () => { if (running) playNext(token); });
    player.addEventListener('error', () => failAndFallback(token));
    document.addEventListener('click', event => {
      if (document.hidden || !event.target.closest('#welcome-play,#dg-listen')) return;
      event.stopImmediatePropagation();
      event.preventDefault();
      if (running) { stop(); return; }
      now = sydneyNow();
      if (!now) return;
      drawGreeting();
      running = true;
      const my = ++token;
      ui(true);
      avatar.classList.remove('welcome-wave'); void avatar.offsetWidth; avatar.classList.add('welcome-wave');
      startViewMedia(player);
      document.dispatchEvent(new Event('dingge:welcome-play'));
      step = 0;
      if (homeBrief && homeBrief.date === now.iso) {
        list = [homeBrief.audio + '?v=short2'];
        playNext(my);
        return;
      }
      list = warmClips.map(clip); // no date/weekday splice and never play an older issue as today
      if (!list.length) { stop(); return; }
      const weatherClips = loadWeather().then(days => {
        const d = days[0];
        return [clip('wx-' + wxKey(d.code)), clip('max-' + Math.max(-5, Math.min(50, d.max))), clip('tip-' + tipKey(d)), clip('close')];
      }).catch(() => [clip('close')]);
      pendingWeather = true;
      playNext(my);
      weatherClips.then(more => {
        if (my !== token) return;
        list = list.concat(more);
        pendingWeather = false;
        if (waitingWeather) { waitingWeather = false; playNext(my); }
      });
    }, true);
    // The full bulletin uses a DOM audio element; cancel the separate avatar player and its pending weather request.
    const bulletinAudio = $('#bulletin-audio');
    if (bulletinAudio) {
      bulletinAudio.addEventListener('play', () => { if (running) stop(); });
      document.addEventListener('dingge:welcome-play', () => { if (!bulletinAudio.paused) bulletinAudio.pause(); });
    }
    document.addEventListener('dingge:home-bulletin-play', () => { if (running) stop(); });
    watchViewMedia(player, () => { if (running) stop(); });
    avatar.addEventListener('animationend', () => avatar.classList.remove('welcome-wave'));
  }

  /* ---------- 2. 换地方弹层＋搜索 ---------- */
  const sheet = $('#v7-sheet');
  let closeAbandonedPlaceSheet = () => {};
  if (sheet) {
    const openButton = $('#v7-place-open');
    const closeButton = $('#v7-sheet-close');
    const input = $('#v7-place-search');
    const note = $('#v7-place-note');
    const moreDetails = $('#more-places');
    const nameEl = $('#v7-place-name');
    const tiles = Array.from(sheet.querySelectorAll('[data-place]'));
    let pendingTask = null;
    let opener = null;

    // 每个地点能搜到的别名和邮编（邮编是公开信息；没有自己按钮的郊区并到所属大区）
    const EXTRA = {
      chatswood: '2067 chatswood 车士活 車士活 北岸',
      'ryde-eastwood': '2122 2112 2113 2114 eastwood ryde marsfield macquarie denistone 伊士活 莱德 萊德',
      'georges-river': '2220 2217 2209 2222 2218 2221 hurstville kogarah beverly penshurst allawah carss 好市围 好市圍 乔治河 喬治河',
      'inner-west': '2134 burwood 宝活 寶活 内西 內西',
      city: '2000 sydney cbd haymarket 市中心 禧市',
      west: '2150 2154 2166 2144 parramatta castle cabramatta auburn 西区 西區',
      epping: '2121', carlingford: '2118', strathfield: '2135', campsie: '2194', ashfield: '2131', rhodes: '2138',
      haymarket: '2000', parramatta: '2150', 'castle-hill': '2154', cabramatta: '2166', ryde: '2112', auburn: '2144'
    };
    const haystack = new Map(tiles.map(tile => [tile, (tile.textContent + ' ' + (tile.dataset.mapPlace || '') + ' ' + (tile.dataset.guideName || '') + ' ' + (EXTRA[tile.dataset.place] || '')).toLowerCase()]));

    function filterTiles() {
      const words = input.value.toLowerCase().split(/[\s,，、]+/).filter(Boolean);
      let shown = 0;
      let shownInMore = 0;
      for (const tile of tiles) {
        const match = !words.length || words.every(word => haystack.get(tile).includes(word));
        tile.hidden = !match;
        if (match) { shown++; if (moreDetails.contains(tile)) shownInMore++; }
      }
      if (words.length && !shown) {
        for (const tile of tiles) tile.hidden = false;
        note.textContent = say('这一带还没收录，先选附近的。', '這一帶還沒收錄，先選附近的。');
      } else {
        note.textContent = '';
        if (words.length && shownInMore) moreDetails.open = true;
      }
    }
    input.addEventListener('input', filterTiles);

    function labelOf(tile) { return tile ? tile.querySelector('span').textContent : ''; }
    const pressed = () => sheet.querySelector('[data-place][aria-pressed="true"]');
    function syncBar() {
      const tile = pressed();
      nameEl.textContent = tile ? labelOf(tile) : say('还没选', '還沒選');
      openButton.textContent = (tile ? say('换地方', '換地方') : say('选地方', '選地方')) + ' ›';
      renderRecent();
    }
    new MutationObserver(syncBar).observe(sheet, {subtree: true, attributes: true, attributeFilter: ['aria-pressed']});

    function trapKeys(event) {
      if (event.key === 'Escape') { closeSheet(); return; }
      if (event.key !== 'Tab') return;
      const focusable = Array.from(sheet.querySelectorAll('button, input, summary, a[href]')).filter(el => !el.hidden && el.offsetParent !== null);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
    function openSheet(fromButton, message) {
      opener = fromButton || openButton;
      input.value = '';
      filterTiles();
      note.textContent = message || '';
      sheet.hidden = false;
      document.documentElement.classList.add('v7-sheet-open');
      document.addEventListener('keydown', trapKeys);
      $('#v7-sheet-title').focus();
    }
    function closeSheet(restoreFocus = true) {
      sheet.hidden = true;
      document.documentElement.classList.remove('v7-sheet-open');
      document.removeEventListener('keydown', trapKeys);
      pendingTask = null;
      if (restoreFocus && opener) opener.focus({preventScroll: true});
    }
    closeAbandonedPlaceSheet = () => closeSheet(false);
    openButton.addEventListener('click', () => openSheet(openButton));
    closeButton.addEventListener('click', closeSheet);
    sheet.addEventListener('click', event => { if (event.target === sheet) closeSheet(); });

    // 选好地点后自动关掉；如果是因为点了某件事才弹出来的，选完接着帮他找
    sheet.addEventListener('click', event => {
      if (!event.target.closest('[data-place]')) return;
      const task = pendingTask;
      pendingTask = null;
      sheet.hidden = true;
      document.documentElement.classList.remove('v7-sheet-open');
      document.removeEventListener('keydown', trapKeys);
      if (task) task.click();
      else openButton.focus({preventScroll: true});
    });

    // 没选地点就点了“事情”：弹出地点选择，不再只是一行小字
    document.addEventListener('click', event => {
      const task = event.target.closest('[data-ai-task]');
      if (!task || pressed()) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      openSheet(task, say('先选您在哪一带，再帮您找。', '先選您在哪一帶，再幫您找。'));
      pendingTask = task;
    }, true);

    /* ---------- 3. 上次找的（最近 3 次，只存在本机） ---------- */
    const recentKey = 'dingge-v7-recent';
    const recentBox = $('#v7-recent');
    const recentList = $('#v7-recent-list');
    function renderRecent() {
      if (!recentBox) return;
      const rows = store.get(recentKey, []).filter(row => row && $('[data-place="' + row.p + '"]', sheet) && $('[data-ai-task="' + row.t + '"]'));
      recentList.replaceChildren(...rows.map(row => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'v7-chip';
        button.dataset.p = row.p;
        button.dataset.t = row.t;
        button.textContent = '↺ ' + labelOf($('[data-place="' + row.p + '"]', sheet)) + '·' + $('[data-ai-task="' + row.t + '"]').textContent.trim();
        return button;
      }));
      recentBox.hidden = !rows.length;
    }
    document.addEventListener('click', event => {
      const task = event.target.closest('[data-ai-task]');
      const tile = pressed();
      if (!task || !tile) return;
      const rows = store.get(recentKey, []).filter(row => !(row.p === tile.dataset.place && row.t === task.dataset.aiTask));
      rows.unshift({p: tile.dataset.place, t: task.dataset.aiTask});
      store.set(recentKey, rows.slice(0, 3));
      renderRecent();
      track('找事情', {地点: tile.dataset.place, 事情: task.dataset.aiTask});
    });
    recentList.addEventListener('click', event => {
      const chip = event.target.closest('.v7-chip');
      if (!chip) return;
      const tile = $('[data-place="' + chip.dataset.p + '"]', sheet);
      if (tile && !(pressed() && pressed() === tile)) tile.click();
      const task = $('[data-ai-task="' + chip.dataset.t + '"]');
      if (task) task.click();
      track('上次找的');
    });

    window.addEventListener('load', syncBar);
    syncBar();
  }

  /* ---------- 3b. 首页／进门视图：首页只放问候、合作位、四扇门、今天有什么新的、有事打这里；
     点进某一扇门，才显示对应的老内容，顶上出现横向目录 ---------- */
  const main = $('main.guide-home');
  if (main) {
    const groups = {
      find: ['#v7-find', '#finder-answer', '.guide-home>.other-search', '.guide-home>a.orange-entry', '#family'],
      listen: ['#dingge-bulletin', '.guide-home>.program-reminder-entry'],
      results: ['.guide-home>.guide-results']
    };
    for (const [name, selectors] of Object.entries(groups)) {
      for (const el of document.querySelectorAll(selectors.join(','))) el.classList.add('v7-grp-' + name);
    }
    const tabs = $('#v7-tabs');
    const tools = $('#guide-tools');
    let syncToolsPosition = () => {};
    if (tools && tabs) {
      const jump = document.createElement('button');
      jump.type = 'button';
      jump.className = 'dg-tools-jump';
      jump.setAttribute('aria-controls','guide-tools');
      jump.textContent = say('常用工具 ↓','常用工具 ↓');
      const scrollToTools = () => {
        if (sheet && !sheet.hidden) return;
        document.documentElement.classList.remove('v7-sheet-open');
        tools.focus({preventScroll:true});
        tools.scrollIntoView({block:'end',inline:'nearest',behavior:'instant'});
      };
      const updates = $('.v7-new-list', main);
      let afterUpdates;
      if (updates) {
        afterUpdates = jump.cloneNode(true);
        afterUpdates.textContent = say('往下看 · 常用工具 ↓','往下看 · 常用工具 ↓');
        updates.after(afterUpdates);
        afterUpdates.addEventListener('click', scrollToTools);
      }
      tabs.after(jump);
      jump.addEventListener('click', scrollToTools);

      const mobile = window.matchMedia('(max-width:680px), (hover:none) and (pointer:coarse)');
      const news = updates?.closest('.v7-news');
      if (news?.parentElement === main && tools.parentElement === main) {
        const homePosition = document.createComment('guide-tools-footer');
        tools.before(homePosition);
        const intro = $('.intro-key', tools);
        const introPosition = document.createComment('guide-intro');
        intro?.before(introPosition);
        const footerIntro = document.createElement('section');
        footerIntro.className = 'home-utilities dg-four-tools';
        const introRow = document.createElement('div');
        introRow.className = 'family-actions';
        footerIntro.append(introRow);
        let moved = false;
        const candidates = [...updates.querySelectorAll(':scope > .v7-new-row[data-dg-kind]')];
        if (intro && candidates.length) {
          const first = document.createElement('a');
          first.className = 'v7-new-row dg-first-visit';
          first.href = intro.href;
          const badge = document.createElement('b');
          badge.className = 'v7-new-mark';
          badge.setAttribute('aria-hidden','true');
          badge.textContent = '初';
          const title = document.createElement('strong');
          title.textContent = say('第一次来？看看怎么用','第一次來？看看怎麼用');
          const copy = document.createElement('span');
          copy.className = 'v7-new-text';
          copy.append(title);
          const arrow = $('.v7-new-go', candidates[0])?.cloneNode(true);
          first.append(badge,copy);
          if (arrow) first.append(arrow);
          refreshCompactUpdates = () => {
            const compact = mobile.matches && main.dataset.view === 'home';
            if (!compact) {
              if (first.isConnected) {
                first.remove();
                for (const row of candidates) {
                  row.style.removeProperty('display');
                  updates.append(row);
                }
              }
              return;
            }
            const date = sydneyNow()?.iso;
            const ranked = candidates.flatMap(row => {
              const published = row.id === 'v7-new-listen' ? publishedHomeIssue?.publishedAt : row.dataset.dgUpdated;
              if (!date || typeof published !== 'string' || published.slice(0,10) !== date) return [];
              if (published === date) return [{row,time:0}];
              // Explicit dates are local Sydney publication timestamps, not page mtime.
              const time = Date.parse(published);
              return Number.isFinite(time) && time <= Date.now() ? [{row,time}] : [];
            }).sort((a,b) => b.time - a.time).slice(0,2).map(x => x.row);
            const keep = new Set(ranked);
            for (const row of candidates) {
              if (keep.has(row)) row.style.removeProperty('display');
              else row.style.display = 'none';
            }
            const desired = [...ranked,first];
            if (desired.some((row,i) => updates.children[i] !== row)) {
              for (const row of [...desired,...candidates.filter(row => !keep.has(row))]) updates.append(row);
            }
          };
          // The former footer link becomes the fixed third mobile row.
          footerIntro.style.display = 'none';
        }
        syncToolsPosition = () => {
          const shouldMove = false; // 2026-12-28：放到桌面固定在页底
          if (moved === shouldMove) { refreshCompactUpdates(); return; }
          moved = shouldMove;
          if (shouldMove) {
            news.before(tools);
            if (intro) {
              homePosition.before(footerIntro);
              introRow.append(intro);
            }
          } else {
            homePosition.after(tools);
            if (intro) introPosition.after(intro);
            footerIntro.remove();
          }
          jump.style.display = shouldMove ? 'none' : '';
          if (afterUpdates) afterUpdates.style.display = shouldMove ? 'none' : '';
          refreshCompactUpdates();
        };
        if (mobile.addEventListener) mobile.addEventListener('change', syncToolsPosition);
        else if (mobile.addListener) mobile.addListener(syncToolsPosition);
      }

      const installLink = $('#home-install', tools);
      const installGuide = $('#install-guide', tools);
      if (installLink && installGuide) {
        installLink.addEventListener('click', () => {
          if (!window.matchMedia('(max-width:680px), (hover:none) and (pointer:coarse)').matches) return;
          requestAnimationFrame(() => {
            const instructions = $('[data-device=ios]:not([hidden])', installGuide);
            if (installGuide.hidden || !instructions) return;
            installGuide.setAttribute('tabindex', '-1');
            installGuide.focus({preventScroll:true});
            const topInset = tabs.getBoundingClientRect().height + (window.visualViewport?.offsetTop || 0);
            window.scrollBy({top:installGuide.getBoundingClientRect().top - topInset - 8,behavior:'instant'});
          });
        });
      }
    }
    const appViews = ['events', 'benefits', 'health', 'care', 'travel', 'services', 'contacts', 'faq', 'saved'];
    const viewOf = hash => {
      const h = hash.replace(/^#/, '');
      if (!h) return 'home';
      if (['find', 'v7-find', 'finder', 'family', 'ai-help', 'search'].includes(h)) return 'find';
      if (h === 'lingqu') return 'ling';
      if (h === 'enjoy' || h === 'joy') return 'enjoy';
      if (['listen', 'dingge-bulletin', 'bulletin'].includes(h)) return 'listen';
      if (appViews.includes(h)) return 'results';
      return 'home';
    };
    const ORDER = ['home', 'find', 'ling', 'listen', 'enjoy'];
    const posOf = v => v === 'results' ? 2 : Math.max(0, ORDER.indexOf(v));
    const HASH = {find: '#find', ling: '#lingqu', listen: '#listen', enjoy: '#enjoy'};
    const NEXT = {find: ['ling', '「领」福利'], ling: ['listen', '「听」新闻'], results: ['listen', '「听」新闻'], listen: ['enjoy', '「享」开心'], enjoy: ['find', '「找」办事']};
    const next = document.createElement('button');
    next.type = 'button'; next.id = 'v7-next'; next.className = 'v7-next'; next.hidden = true;
    main.append(next);
    next.addEventListener('click', () => { const t = NEXT[main.dataset.view]; if (t) location.hash = HASH[t[0]]; });
    let slideTimer;
    function applyView(scroll) {
      const view = viewOf(location.hash);
      const before = main.dataset.view || 'home';
      if (before !== view) leaveViewMedia();
      main.dataset.view = view;
      syncToolsPosition();
      const dir = Math.sign(posOf(view) - posOf(before));
      if (dir && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        main.dataset.slide = dir > 0 ? 'r' : 'l';
        clearTimeout(slideTimer);
        slideTimer = setTimeout(() => { delete main.dataset.slide; }, 450);
      }
      const nx = NEXT[view];
      next.hidden = !nx;
      if (nx) next.textContent = say('下一块：' + nx[1] + ' ›', '下一塊：' + nx[1] + ' ›');
      if (tabs) {
        tabs.hidden = view === 'home';
        for (const link of tabs.querySelectorAll('[data-tab]')) {
          const current = view === 'results' && location.hash === '#benefits' ? 'ling' : view;
          if (link.dataset.tab === current) link.setAttribute('aria-current', 'page'); else link.removeAttribute('aria-current');
        }
      }
      const art = $('#dg-view-art');
      if (art) {
        const pic = {'#events':'events','#benefits':'benefits','#health':'health','#care':'care','#travel':'travel'}[location.hash];
        art.hidden = !pic;
        if (pic) art.src = 'art-' + pic + '.svg';
      }
      if (scroll) window.scrollTo(0, 0);
      const target = location.hash === '#family' ? $('#family') : location.hash === '#search' ? $('details.other-search') : null;
      if (target) {
        target.open = true;
        requestAnimationFrame(() => {
          window.scrollBy({top: target.getBoundingClientRect().top - (tabs?.getBoundingClientRect().height || 0) - 12, behavior: 'instant'});
          $('summary', target)?.focus({preventScroll: true});
        });
      }
    }
    function restoreScrollState() {
      const root = document.documentElement;
      if (!sheet || sheet.hidden) root.classList.remove('v7-sheet-open');
      else if (main.dataset.view !== 'find') {
        // A phone can go back while the location dialog is still open.
        closeAbandonedPlaceSheet();
      }
    }
    // 页底“搜／家人”：地址没变时（收起后再点一次）也要重新打开
    main.addEventListener('click', event => {
      const link = event.target.closest('.dg-end a[href="#search"],.dg-end a[href="#family"]');
      if (link && link.getAttribute('href') === location.hash) { event.preventDefault(); applyView(false); }
    });
    window.addEventListener('hashchange', () => { applyView(true); restoreScrollState(); });
    window.addEventListener('pageshow', event => { if (event.persisted) applyView(false); restoreScrollState(); });
    applyView(false);
    restoreScrollState();
  }

  /* ---------- 3c. 左右划切换（设计稿：手指左右划也能换） ---------- */
  if (main) {
    const SWIPE = ['find', 'ling', 'listen', 'enjoy'];
    const HASHES = {find: '#find', ling: '#lingqu', listen: '#listen', enjoy: '#enjoy'};
    let tx = 0, ty = 0, tracking = false;
    main.addEventListener('touchstart', event => {
      const view = main.dataset.view;
      tracking = view !== 'home' && event.touches.length === 1 && !event.target.closest('input, textarea, audio, .v7-sheet-backdrop');
      if (tracking) { tx = event.touches[0].clientX; ty = event.touches[0].clientY; }
    }, {passive: true});
    main.addEventListener('touchend', event => {
      if (!tracking) return;
      tracking = false;
      const dx = event.changedTouches[0].clientX - tx, dy = event.changedTouches[0].clientY - ty;
      if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      const view = main.dataset.view === 'results' ? 'ling' : main.dataset.view;
      const i = SWIPE.indexOf(view) + (dx < 0 ? 1 : -1);
      if (i >= 0 && i < SWIPE.length) location.hash = HASHES[SWIPE[i]];
    }, {passive: true});
  }

  /* ---------- 3c2. “领”：3 个问题、按“我是谁”看、三种帮法（只推荐先看哪几页，不判断资格） ---------- */
  const quizOpen = $('#v7-quiz-open');
  if (quizOpen) {
    const pool = id => $('#v7-ling-pool [data-id="' + id + '"]');
    const fill = (box, ids) => box.replaceChildren(...ids.map(pool).filter(Boolean).map(node => node.cloneNode(true)));
    const quiz = $('#v7-quiz'), result = $('#v7-quiz-result'), list = $('#v7-quiz-list');
    let answers = {};
    const NEED = {
      money: ['age-pension', 'concession-cards', 'nsw-seniors-card'],
      health: ['medicare-safety-net', 'public-dental', 'nsw-spectacles'],
      bills: ['nsw-energy-rebates', 'seniors-transport', 'nsw-seniors-card', 'concession-cards'],
      help: ['support-at-home']
    };
    function recommend(a) {
      let ids = [...NEED[a.need]];
      if (a.need === 'help' && a.who === 'parent') ids.push('help-parents-home-care');
      if (a.who === 'new') ids.unshift('parents-arrival', 'newly-arrived-waiting');
      else if (a.time === 'short') ids.unshift('newly-arrived-waiting');
      return [...new Set(ids)].slice(0, 5);
    }
    function resetQuiz() {
      answers = {};
      for (const q of quiz.querySelectorAll('.v7-q')) { q.hidden = q.dataset.q !== 'who'; for (const b of q.querySelectorAll('button')) b.removeAttribute('aria-pressed'); }
      result.hidden = true;
    }
    quizOpen.addEventListener('click', () => {
      const open = quiz.hidden;
      quiz.hidden = !open;
      quizOpen.setAttribute('aria-expanded', String(open));
      if (open) { resetQuiz(); track('领-3个问题'); }
    });
    quiz.addEventListener('click', event => {
      const button = event.target.closest('.v7-opts button');
      if (!button) return;
      const q = button.closest('.v7-q');
      answers[q.dataset.q] = button.dataset.v;
      for (const b of q.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b === button));
      const order = ['who', 'time', 'need'];
      const nextQ = order[order.indexOf(q.dataset.q) + 1];
      if (nextQ) { const el = quiz.querySelector('[data-q="' + nextQ + '"]'); el.hidden = false; el.scrollIntoView({block: 'nearest', behavior: 'smooth'}); return; }
      fill(list, recommend(answers));
      result.hidden = false;
      result.scrollIntoView({block: 'nearest', behavior: 'smooth'});
      track('领-3个问题-出结果', answers);
    });
    $('#v7-quiz-again').addEventListener('click', () => { resetQuiz(); quiz.scrollIntoView({block: 'start', behavior: 'smooth'}); });

    const WHO = {
      elder: ['age-pension', 'nsw-seniors-card', 'concession-cards', 'support-at-home'],
      kids: ['child-care-subsidy', 'family-tax-benefit', 'preschool-nsw'],
      health: ['medicare-safety-net', 'public-dental', 'nsw-spectacles', 'concession-cards'],
      bills: ['nsw-energy-rebates', 'seniors-transport', 'concession-cards'],
      parents: ['parents-arrival', 'newly-arrived-waiting'],
      after: ['legal-planning', 'after-death', 'help-parents-plan-ahead']
    };
    const whoBox = $('#v7-who-result'), whoList = $('#v7-who-list'), whoTitle = $('#v7-who-title');
    for (const button of document.querySelectorAll('.v7-who')) button.addEventListener('click', () => {
      for (const b of document.querySelectorAll('.v7-who')) b.setAttribute('aria-pressed', String(b === button));
      whoTitle.textContent = $('strong', button).textContent + say(' · 先看这几页', ' · 先看這幾頁');
      fill(whoList, WHO[button.dataset.who]);
      whoBox.hidden = false;
      whoBox.scrollIntoView({block: 'nearest', behavior: 'smooth'});
      track('领-我是谁', {谁: button.dataset.who});
    });
    $('#v7-help-self').addEventListener('click', () => { $('#ling-more').open = true; $('#v7-ling-list-title').scrollIntoView({behavior: 'smooth', block: 'start'}); track('领-自己办'); });
    const family = $('#v7-help-family');
    nativeShareWithFallback(family, () => ({
      title: document.title,
      url: new URL('index' + (hk ? '-hk' : '') + '.html#lingqu', location.href).href
    }), () => track('领-让子女帮办'));
  }

  /* ---------- 3c3. “享”页：一两分钟乐一乐，页内直接播放（一次只播一条） ---------- */
  const shorts = Array.from(document.querySelectorAll('.v7-short'));
  if (shorts.length) {
    const player = new Audio();
    let current = null;
    const setIcon = (button, playing) => { $('b', button).textContent = playing ? '❚❚' : '▶'; button.classList.toggle('is-playing', playing); };
    const stopAll = () => { for (const b of shorts) setIcon(b, false); };
    player.addEventListener('ended', () => { stopAll(); current = null; });
    player.addEventListener('pause', () => stopAll());
    player.addEventListener('error', () => { stopAll(); current = null; });
    watchViewMedia(player, () => { player.pause(); stopAll(); });
    for (const button of shorts) button.addEventListener('click', () => {
      button.closest('.v7-short-row')?.classList.add('is-opened');
      if (document.hidden) return;
      if (current === button && !player.paused) { player.pause(); return; }
      stopAll();
      if (current !== button) { player.src = button.dataset.audio; current = button; }
      startViewMedia(player);
      player.play().then(() => {
        if (current !== button || player.paused) return;
        setIcon(button, true); track('享-播放', {集: button.dataset.title});
      }).catch(() => { if (current === button && player.paused) stopAll(); });
    });
  }

  function nativeShareWithFallback(button, getPayload, onTap) {
    const hint = document.createElement('span');
    hint.setAttribute('role', 'status');
    const backup = document.createElement('button');
    backup.type = 'button';
    backup.textContent = say('复制链接', '複製連結');
    const field = document.createElement('input');
    field.type = 'url'; field.readOnly = true; field.style.maxWidth = '100%';
    field.setAttribute('aria-label', say('要分享的链接', '要分享的連結'));
    hint.hidden = backup.hidden = field.hidden = true;
    button.after(hint, backup, field);
    const show = msg => { hint.hidden = false; hint.textContent = msg; };
    backup.addEventListener('click', async () => {
      const payload = getPayload();
      if (!payload) return;
      try {
        await navigator.clipboard.writeText(payload.url);
        field.hidden = true;
        show(say('链接已复制。', '連結已複製。'));
      } catch {
        field.value = payload.url; field.hidden = false;
        field.focus(); field.select();
        show(say('请复制下方链接。', '請複製下方連結。'));
      }
    });
    button.addEventListener('click', async (event) => {
      if (button.tagName === 'A') event.preventDefault();
      const payload = getPayload();
      if (!payload) {
        show(say('链接还在加载，请稍后再点。', '連結還在載入，請稍後再點。'));
        return;
      }
      hint.hidden = backup.hidden = field.hidden = true;
      onTap?.();
      if (typeof navigator.share === 'function') {
        try { await navigator.share(payload); return; }
        catch (error) { if (error?.name === 'AbortError') return; }
      }
      backup.hidden = false;
      show(say('无法打开系统分享，可复制链接。', '無法開啟系統分享，可複製連結。'));
    });
    return () => { hint.hidden = true; };
  }

  for (const link of document.querySelectorAll('.v7-short-page')) {
    const url = new URL(link.href, location.href);
    if (!/^share-happy-time-[a-z0-9-]+\.html$/.test(url.pathname.split('/').pop())) continue;
    const title = (link.getAttribute('aria-label') || link.textContent).match(/《([^》]+)》/)?.[1];
    if (title) {
      link.setAttribute('aria-label', say('转发《', '轉發《') + title + '》');
      nativeShareWithFallback(link, () => ({title: say('开心时光', '開心時光') + '｜' + title, url: url.href}));
    }
  }

  /* ---------- 3d. “听”页的大播放卡：播放最新一期世界新闻 ---------- */
  const newsPlay = $('#v7-news-play');
  if (newsPlay) {
    const fill = $('#v7-news-fill'), title = $('#v7-news-title'), text = $('#v7-news-text'), share = $('#v7-news-share');
    const audio = new Audio();
    let ready = false, shareUrl = '', shareTitle = '';
    const clearShareLoading = nativeShareWithFallback(share, () => shareUrl ? {title: shareTitle, url: shareUrl} : null, () => track('听-发给朋友'));
    fetch('bulletin-data.json', {cache: 'no-cache'}).then(r => r.ok ? r.json() : Promise.reject()).then(d => {
      audio.preload = 'metadata';
      audio.src = d.audio;
      ready = true;
      title.textContent = say('第 ' + d.number + ' 期', '第 ' + d.number + ' 期');
      const page = hk ? d.share.replace(/\.html$/, '-hk.html') : d.share;
      text.href = page;
      shareUrl = new URL(page, location.href).href;
      shareTitle = say('叮哥｜世界新闻联播', '叮哥｜世界新聞聯播') + ' · ' + title.textContent;
      clearShareLoading();
    }).catch(() => { newsPlay.disabled = true; });
    audio.addEventListener('loadedmetadata', () => {
      if (Number.isFinite(audio.duration)) title.textContent += ' · ' + say('约 ', '約 ') + Math.max(1, Math.round(audio.duration / 60)) + say(' 分钟', ' 分鐘');
    });
    audio.addEventListener('timeupdate', () => { if (audio.duration) fill.style.width = Math.min(100, audio.currentTime / audio.duration * 100) + '%'; });
    const reset = () => { newsPlay.textContent = '▶'; newsPlay.setAttribute('aria-label', say('播放最新一期世界新闻', '播放最新一期世界新聞')); };
    audio.addEventListener('ended', () => { reset(); fill.style.width = '0'; });
    audio.addEventListener('pause', reset);
    watchViewMedia(audio, () => { audio.pause(); reset(); });
    newsPlay.addEventListener('click', () => {
      if (!ready || document.hidden) return;
      if (audio.paused) {
        startViewMedia(audio);
        audio.play().then(() => {
          if (audio.paused) return;
          newsPlay.textContent = '❚❚'; newsPlay.setAttribute('aria-label', say('暂停', '暫停')); track('听-播放');
        }).catch(() => {});
      }
      else audio.pause();
    });

  }

  /* ---------- 4. 点击统计（Umami 事件；页面上写好 data-umami-event 的不重复记） ---------- */
  document.addEventListener('dingge:welcome-play', () => track('今日一句播放'));
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (!link || link.dataset.umamiEvent) return;
    const href = link.getAttribute('href') || '';
    if (/^tel:/i.test(href)) track('打电话', {号码: href.slice(4)});
    else if (/google\.[a-z.]+\/maps|maps\.apple\.com|\/maps\//i.test(href)) track('怎么去');
  });

  /* 宣传区：滑到时口号横着打出来；离开再回来会重放 */
  const promo = $('.dg-promo');
  if (promo && 'IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    promo.classList.add('dp-ready');
    new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio >= .55) promo.classList.add('dp-in');
      else if (!entry.isIntersecting) promo.classList.remove('dp-in');
    }, {threshold: [0, .55]}).observe(promo);
  }
})();
