'use strict';
(() => {
  const root = document.querySelector('#dingge-bulletin');
  if (!root) return;
  const hk = document.documentElement.lang === 'zh-Hant';
  const tr = (sc, tc) => hk ? tc : sc;
  const showDate = (date) => {
    const [y,m,d] = date.split('-').map(Number);
    return y + ' 年 ' + m + ' 月 ' + d + ' 日';
  };
  const node = (tag, text, cls) => {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    if (cls) el.className = cls;
    return el;
  };
  const local = (s) => root.querySelector(s);
  const list = local('#bulletin-list');
  const edition = local('#bulletin-edition');
  const status = local('#bulletin-status');
  const play = local('#bulletin-play');
  const audio = local('#bulletin-audio');
  const fold = local('#bulletin-fold');
  fold.addEventListener('toggle', () => { if (!fold.open && !audio.paused) audio.pause(); });
  const city = local('#bulletin-city');
  const cityStatus = local('#bulletin-city-status');
  const cityList = local('#bulletin-city-list');
  const cityManual = local('#bulletin-city-manual');
  const cityEndpoint = root.dataset.cityEndpoint || '';
  const cityGo = local('#bulletin-city-go');
  cityGo.hidden = !cityEndpoint;
  let pending, requestId = 0;

  function aiLink(terms, freshness = false) {
    const u = new URL('https://search.brave.com/ask');
    u.searchParams.set('q', freshness
      ? terms + ' 近三天最重要的五条本地新闻。排除无关地区和重复报道，注明具体日期、媒体和原文链接。找不到五条不要凑数。'
      : terms + '。请找最新报道和原始出处，注明日期。');
    return u.href;
  }

  function ext(label, url) {
    try {
      const link = new URL(url);
      if (link.protocol !== 'https:' || link.username || link.password) return null;
      const a = node('a', label);
      a.href = link.href;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      return a;
    } catch { return null; }
  }

  function publishUI(data) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(data.date || '') || !/^\d+$/.test(data.number || '')) throw new Error('edition');
    const rows = (hk ? data.hk : data.sc);
    if (!Array.isArray(rows) || !rows.length || rows.length > 10) throw new Error('rows');
    const today = new Intl.DateTimeFormat('en-CA', {timeZone:'Australia/Sydney',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
    const dateStr = ['year','month','day'].map(k => today.find(p => p.type === k).value).join('-');
    edition.textContent = tr('第 ', '第 ') + data.number + tr(' 期 · ', ' 期 · ') + showDate(data.date) + tr(' · 悉尼时间', ' · 悉尼時間');
    status.textContent = data.date === dateStr ? '' : tr('最近一期','最近一期');
    local('#bulletin-stories-toggle').textContent = tr('查看本期新闻（','查看本期新聞（') + rows.length + tr(' 条）',' 條）');
    rows.forEach(([area,topic,title,summary,scores,freshness,url,detail],i) => {
      const item = node('li','','bulletin-item');
      const outer = node('details');
      const h = node('summary');
      const text = node('span');
      text.append(node('span',area + ' · ' + topic,'bulletin-label'),node('strong',title + '（' + area + ' · ' + scores.reduce((a,b) => a+b,0) + ' 分）','bulletin-title'));
      h.style.gridTemplateColumns = '1.8rem minmax(0,1fr)';
      h.append(node('span',String(i + 1).padStart(2,'0'),'bulletin-rank'),text);
      const body = node('div','','bulletin-story');
      body.append(node('p',summary));
      if (detail) body.append(node('p',detail));
      body.append(node('p',freshness,'bulletin-meta'));
      const links = node('div','','bulletin-source');
      const original = ext(tr('查看原文','查看原文'),url);
      if (original) { original.className = 'bulletin-original'; links.append(original); } // 点开时由 bulletin-share.js 换成中文翻译
      links.append(ext(tr('继续查这条 · AI搜索','繼續查這條 · AI搜尋'),aiLink(title)));
      body.append(links,node('p',tr('评分：影响 ','評分：影響 ') + scores[0] + tr(' · 新意 ',' · 新意 ') + scores[1] + tr(' · 时效 ',' · 時效 ') + scores[2] + tr(' · 收获 ',' · 收穫 ') + scores[3],'bulletin-meta'));
      outer.append(h,body);
      item.append(outer);
      list.append(item);
    });
    if (typeof data.audio === 'string' && /^bulletin-\d{8}(?:-voice\d+)?\.mp3$/.test(data.audio)) {
      play.disabled = false;
      const share = local('#bulletin-share');
      const shareName = 'bulletin-audio-' + data.date.replace(/-/g,'') + '-' + data.number + '.html';
      if (share && data.share === shareName) {
        share.querySelector('[data-news-url]').href = hk ? shareName.replace(/\.html$/,'-hk.html') : shareName;
        share.dataset.shareTitle = tr('世界新闻联播','世界新聞聯播') + ' · ' + showDate(data.date) + ' · 第 ' + data.number + ' 期';
        share.hidden = false;
      }
      const label = tr('▶ 听新闻','▶ 聽新聞');
      play.textContent = label;
      play.addEventListener('click', () => {
        audio.hidden = false;
        if (!audio.getAttribute('src')) audio.src = data.audio;
        if (!audio.paused) { audio.pause(); return; }
        audio.play().catch(() => { local('#bulletin-audio-status').textContent = tr('没有开始播放，可以试一下下面的播放键。','沒有開始播放，可以試試下面的播放鍵。'); });
      });
      audio.addEventListener('play', () => {play.textContent=tr('暂停播报','暫停播報'); local('#bulletin-audio-status').textContent=''; const welcome=document.querySelector('#welcome-audio'); if (welcome && !welcome.paused) welcome.pause();});
      audio.addEventListener('pause',() => {play.textContent=label;});
      audio.addEventListener('ended',() => {play.textContent=label;});
      document.querySelector('#welcome-audio')?.addEventListener('play', () => {if (!audio.paused) audio.pause();});
    } else {
      local('#bulletin-audio-status').textContent = tr('这期没有音频，可以展开看文字。','這期沒有音頻，可以展開看文字。');
    }
  }

  function savedCity() {
    try { return localStorage.getItem('dingge-bulletin-city') || ''; } catch { return ''; }
  }
  const saved = savedCity();
  if ([...city.options].some(o => o.value === saved)) city.value = saved;
  // Restoring a choice never contacts the search provider until the reader clicks.
  function isoDate(val) {
    const date = new Date(val);
    return Number.isFinite(date.getTime()) ? new Intl.DateTimeFormat(hk?'zh-HK':'zh-CN',{month:'numeric',day:'numeric',timeZone:'Australia/Sydney'}).format(date) : '';
  }
  async function searchCity() {
    const selected = city.selectedOptions[0];
    const key = selected?.value || '';
    const name = selected?.textContent.trim() || '';
    try { localStorage.setItem('dingge-bulletin-city',key); } catch {}
    pending?.abort();
    const myId = ++requestId;
    cityList.replaceChildren();
    cityManual.hidden = true;
    if (!key) { cityStatus.textContent = ''; return; }
    cityManual.href = aiLink(name, true);
    if (!cityEndpoint) {
      cityStatus.textContent = tr('已选城市。点下方去 AI 即时搜索；结果在搜索页打开。','已選城市。點下方去 AI 即時搜尋；結果在搜尋頁打開。');
      cityManual.hidden = false;
      return;
    }
    cityStatus.textContent = tr('正在查询','正在查詢') + name + '…';
    const controller = new AbortController();
    pending = controller;
    const timer = setTimeout(() => controller.abort(),12000);
    try {
      const u = new URL(cityEndpoint);
      u.searchParams.set('city',key);
      const r = await fetch(u.href,{signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer'});
      if (!r.ok) throw new Error('city');
      const obj = await r.json();
      if (obj.city !== key || !Array.isArray(obj.items)) throw new Error('city response');
      if (requestId !== myId) return;
      for (const item of obj.items.slice(0,5)) {
        const title = typeof item.title==='string' ? item.title.slice(0,170) : '';
        const publisher = typeof item.publisher==='string' ? item.publisher.slice(0,85) : '';
        const a = title ? ext(title,item.url) : null;
        if (!a) continue;
        const li = node('li');
        const indexed = isoDate(item.indexedAt);
        const date = indexed ? indexed + tr(' 收录', ' 收錄') : '';
        li.append(a,node('span',[publisher,date].filter(Boolean).join(' · '),'city-domain'));
        cityList.append(li);
      }
      const n = cityList.children.length;
      cityStatus.textContent = n
        ? name + tr(' · 近三天找到 ', ' · 近三天找到 ') + n + tr(' 条相关报道。这是即时搜索结果，未按早报规则逐条核实。',' 條相關報道。這是即時搜尋結果，未按早報規則逐條核實。')
        : tr('暂没找到够相关的本地新闻，不拿其他城市的消息凑数。','暫未找到足夠相關的本地新聞，不拿其他城市的消息湊數。');
      cityManual.hidden = false;
    } catch {
      if (requestId !== myId) return;
      cityStatus.textContent = tr('即时来源暂时没有响应。你可以点下面的 AI 搜索继续。','即時來源暫時沒有回應。你可以點下面的 AI 搜尋繼續。');
      cityManual.hidden = false;
    } finally { clearTimeout(timer); }
  }
  city.addEventListener('change', searchCity);
  cityGo.addEventListener('click',searchCity);
  if (city.value && !cityEndpoint) searchCity();

  fetch('bulletin-data.json',{cache:'no-cache',credentials:'same-origin'})
    .then(r => {if (!r.ok) throw new Error('edition fetch');return r.json();})
    .then(publishUI)
    .catch(() => {status.textContent=tr('暂时读不到本期新闻，请稍后重试。','暫時讀不到本期新聞，請稍後重試。');});
})();
