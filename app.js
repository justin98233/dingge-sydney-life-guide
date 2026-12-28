'use strict';
const one = selector => document.querySelector(selector);
const hk = document.documentElement.lang === 'zh-Hant';
const say = (sc, tc) => hk ? tc : sc;
// The static build resolves every local deadline in Australia/Sydney.
const ended = until => Boolean(until && Date.now() >= Number(until));
function normalize(text) {
  return text.normalize('NFKC').toLowerCase().replace(/[-_]/g,' ').replace(/\s+/g,' ').trim();
}
function showSchedule(container) {
  for (const slot of container.querySelectorAll('.slot')) slot.hidden = ended(slot.dataset.until);
  const expired = ended(container.dataset.expires);
  container.querySelector('.expired').hidden = !expired;
  for (const booking of container.querySelectorAll('[data-event-booking]')) booking.hidden = expired;
  const facts = container.querySelector('.facts');
  if (facts && container.matches('.detail[data-expires]:not([data-expires=""])')) facts.hidden = expired;
  const cal = container.querySelector('#addcal'); // “加到手机日历”：所有场次都结束后藏起来
  if (cal) cal.hidden = expired || Array.from(container.querySelectorAll('.slot')).every(slot => slot.hidden);
  return expired;
}
function watchDeadlines(render) {
  const deadlines = Array.from(document.querySelectorAll('[data-expires],[data-until]'),
    node => Number(node.dataset.until || node.dataset.expires)).filter(Boolean);
  let timer;
  function refresh() {
    clearTimeout(timer);
    const now = Date.now();
    render();
    const next = Math.min(...deadlines.filter(end => end > now));
    if (Number.isFinite(next)) timer = setTimeout(refresh,Math.min(next - now, 2147483647));
  }
  window.addEventListener('pageshow',refresh);
  document.addEventListener('visibilitychange',() => { if (!document.hidden) refresh(); });
  refresh();
}
if (!document.body.classList.contains('home-v7')) {
  const stopMedia = () => document.querySelectorAll('audio, video').forEach(media => {
    if (!media.paused) media.pause();
  });
  window.addEventListener('pagehide', stopMedia);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopMedia(); });
}
const savedKey = 'dingge-saved-v1';

function readSaved() {
  try {
    const value = JSON.parse(localStorage.getItem(savedKey) || '[]');
    return new Set(Array.isArray(value) ? value : []);
  } catch { return new Set(); }
}
const size = one('#size');
function setSize(large) {
  document.documentElement.classList.toggle('large', large);
  size.textContent = large ? say('标准字','標準字') : '大字';
  size.setAttribute('aria-pressed', String(large));
}
try { setSize(localStorage.getItem('large') === '1'); } catch { setSize(false); }
size.onclick = () => {
  const large = size.getAttribute('aria-pressed') !== 'true';
  setSize(large);
  try { localStorage.setItem('large',large ? '1' : '0'); } catch {}
};

function directory() {
  const cards = Array.from(document.querySelectorAll('.card'));
  const tabs = Array.from(document.querySelectorAll('[data-view]'));
  const places = Array.from(document.querySelectorAll('[data-place]'));
  const topicButtons = Array.from(document.querySelectorAll('[data-topic]'));
  const search = one('#search');
  const finderEngine = one('.tile-finder').dataset.engine;
  const answer = one('#finder-answer');
  const selfSearch = search.closest('details.other-search');
  let currentQuery, presetSearch, continuedQuery, continueForm;
  let featured = {cards:[],order:{},lookups:{}};
  try { featured = JSON.parse(one('#finder-editorial')?.textContent || 'null') || featured; } catch {}
  // 地区：选择记在本浏览器；条目的 data-areas 含 all 的（全国／全州通用）在任何地区都显示
  const areaKey = 'dingge-area-v1';
  const oldAreas = {'epping-carlingford':'ryde-eastwood'}; // 第 6 版早期的地区，现并入 Ryde·伊士活
  function readArea() {
    try {
      let saved = new URL(location.href).searchParams.get('area') || localStorage.getItem(areaKey);
      if (oldAreas[saved]) saved = oldAreas[saved];
      return (places.some(button => button.dataset.place === saved) || saved === 'all') ? saved : '';
    } catch { return ''; }
  }
  let area = readArea();
  // 功能：只用在“查服务”里；选择记在本浏览器；搜索时不受功能限制
  const topicKey = 'dingge-topic-v1';
  function readTopic() {
    try {
      const saved = localStorage.getItem(topicKey);
      return topicButtons.some(button => button.dataset.topic === saved) ? saved : 'all';
    } catch { return 'all'; }
  }
  let topic = readTopic();
  const inTopic = card => topic === 'all' || (card.dataset.topics || '').split(' ').includes(topic);
  const topicName = () => topic === 'all' ? '' : one('[data-topic="' + topic + '"]').textContent;
  const selectedPlace = () => places.find(button => button.dataset.place === area);
  const morePlaces = one('#more-places');
  const guideArea = () => selectedPlace()?.dataset.guideArea;
  const inArea = card => !guideArea() || card.dataset.areas.split(' ').some(a => a === 'all' || a === guideArea());
  const areaName = () => places.find(button => button.dataset.place === guideArea())?.dataset.guideName || '';
  function heading(view) {
    const name = areaName();
    if (view === 'events') return name ? name + say('的活动','的活動') : say('悉尼活动','悉尼活動');
    if (['health','care','travel'].includes(view)) return {health:say('看病健康','看病健康'),care:say('养老居家','養老居家'),travel:say('办事出行','辦事出行')}[view];
    if (view === 'benefits') return say('福利优惠','福利優惠');
    if (view === 'contacts') return name ? name + say('：找谁用中文问','：找誰用中文問') : say('找谁用中文问','找誰用中文問');
    if (view === 'services' && topic !== 'all') return say('查服务：','查服務：') + topicName();
    return {services:say('生活服务与健康资料','生活服務與健康資料'),saved:say('我的收藏','我的收藏'),faq:say('最常见的问题','最常見的問題')}[view];
  }
  const views = ['events','benefits','health','care','travel','services','contacts','faq','saved'];
  function render() {
    const route = location.hash.slice(1);
    const legacy = cards.find(card => card.dataset.id === route && card.querySelector('a'));
    if (legacy) { location.replace(legacy.querySelector('a').href); return; }
    const view = views.includes(route) ? route : 'events';
    if (views.includes(route)) one('.guide-results').open = true;
    const notice = one('#ryde-hours-notice');
    if (notice) notice.hidden = ended(notice.dataset.expires) || guideArea() !== 'ryde-eastwood' || view !== 'events';
    const query = normalize(search.value);
    const all = Boolean(query && view !== 'saved');
    const saved = readSaved();
    let count = 0;
    for (const card of cards) {
      const expired = showSchedule(card);
      const inView = ['benefits','health','care','travel'].includes(view)
        ? card.dataset.group === 'services' && (card.dataset.topics || '').split(' ').includes(view)
        : card.dataset.group === view && (view !== 'services' || inTopic(card));
      const eligible = view === 'saved' ? saved.has(card.dataset.id) && !(query && expired) : !expired && inArea(card) && (all || inView);
      const when = card.querySelector('.when');
      const slots = Array.from(when.querySelectorAll('.slot'));
      const dates = slots.length ? slots.filter(slot => !slot.hidden).map(slot => slot.textContent).join(' ') : when.textContent;
      const match = normalize(card.dataset.search + ' ' + dates);
      card.hidden = !eligible || !query.split(' ').every(word => match.includes(word));
      if (!card.hidden) count++;
    }
    for (const tab of tabs) {
      if (tab.dataset.view === view && !all) tab.setAttribute('aria-current','page');
      else tab.removeAttribute('aria-current');
    }
    for (const button of topicButtons) button.setAttribute('aria-pressed', String(button.dataset.topic === topic));
    const faqMode = view === 'faq' && !query;
    one('#faq').hidden = !faqMode; // “常见问题”页：问题和答案直接摆出来，隐藏搜索框和卡片列表
    one('.directory').classList.toggle('faq-mode', faqMode);
    for (const button of places) button.setAttribute('aria-pressed', String(button.dataset.place === area));
    const selected = selectedPlace();
    one('#extra-place-label').textContent = selected && morePlaces.contains(selected) ? ' · ' + selected.querySelector('span').textContent : '';
    one('#heading').textContent = all ? say('搜索结果','搜尋結果') : heading(view);
    one('#count').textContent = view === 'saved' ? say('收藏保存在当前浏览器。','收藏保存在目前的瀏覽器。') : count + say(' 条',' 條');
    one('#search-feedback').textContent = '';
    one('#empty').hidden = count !== 0 || faqMode;
    one('#empty').textContent = query ? say('指南暂未收录相关内容。找商家或地点，可以用下面的地图搜索。','指南暫未收錄相關內容。找商家或地點，可以用下面的地圖搜尋。')
      : view === 'saved' ? say('还没有收藏。打开一条内容，点“收藏这条”，下次就能在这里找到。','還沒有收藏。打開一條內容，點「收藏這條」，下次就能在這裏找到。')
      : say('这个地区暂时没有内容。可以点其他地点看看。','這個地區暫時沒有內容。可以點其他地點看看。');
    const language = one('#language');
    language.search = area ? '?area=' + encodeURIComponent(area) : '';
    language.hash = route === 'ai-help' || views.includes(route) ? route : '';
  }
  for (const tab of tabs) tab.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    search.value = '';
    if (tab.dataset.view === 'faq') return;
    const focusResults = () => { render(); one('#heading').focus(); };
    if (location.hash === tab.hash) focusResults();
    else window.addEventListener('hashchange', focusResults, {once:true});
  });
  for (const button of places) button.addEventListener('click', () => {
    area = button.dataset.place;
    try { localStorage.setItem(areaKey, area); } catch {}
    const url = new URL(location.href);
    if (url.searchParams.has('area')) {
      if (area) url.searchParams.set('area', area);
      else url.searchParams.delete('area');
      history.replaceState(null, '', url);
    }
    one('#area-message').textContent = '';
    if (presetSearch && search.value === presetSearch.value) search.value = '';
    presetSearch = undefined;
    currentQuery = undefined;
    if (answer) answer.hidden = true;
    if (morePlaces.open) {
      morePlaces.open = false;
      if (morePlaces.contains(button)) morePlaces.querySelector('summary').focus();
    }
    render();
  });
  const topicKeywords = {
    food: /中餐[馆館]|中式餐[厅廳]/,
    bakery: /麵包店|面包店|bakery/,
    groceries: /[华華]人超市|[亚亞]洲超市/,
    pharmacy: /[药藥]房|pharmacy/,
    toilet: /[卫衛]生[间間]|[厕廁]所|洗手[间間]|public toilet/,
    parking: /公共停[车車][场場]|public car park/,
    english: /英[语語].{0,5}[会會][话話]|英[语語]班/,
    digital: /[数數][码碼]班|[学學]用手[机機]|手[机機].{0,12}[协協]助|[电電][脑腦][课課]/,
    meals: /送餐|meals on wheels/,
    optical: /[验驗]光|配眼[镜鏡]|optometrist/,
    parks: /公[园園]|park walk/
  };
  function matchesTask(card, {key, text}) {
    if (!key) return normalize(text).split(' ').every(word => normalize(card.dataset.search).includes(word));
    if (key === 'events') return card.dataset.group === 'events';
    if (key === 'library') return card.dataset.group === 'contacts' && /[图圖][书書][馆館]|library|the learning space/i.test(card.querySelector('h3').textContent);
    if (key === 'interpreter') return card.dataset.id === 'interpreter';
    if (topicKeywords[key]) return topicKeywords[key].test(normalize(card.querySelector('h3').textContent));
    return (card.dataset.topics || '').split(' ').includes(key);
  }
  function showFinderAnswer(query) {
    const place = query.placeId ? places.find(button => button.dataset.place === query.placeId) : query.anyPlace ? null : selectedPlace();
    const names = place ? [place.dataset.mapPlace, place.querySelector('span').textContent].map(normalize) : [];
    const broadArea = !place || ['city', 'west'].includes(place.dataset.place);
    const matches = cards.filter(card => {
      if ((!card.dataset.finderSource && !card.querySelector('h3 a[href]')) || ended(card.dataset.expires) || (place && !card.dataset.areas.split(' ').some(a => a === 'all' || a === place.dataset.guideArea)) || !matchesTask(card, query)) return false;
      if (broadArea || card.dataset.areas.split(' ').includes('all')) return true;
      return names.some(name => normalize(card.dataset.finderLocal).includes(name));
    });
    const nearby = !matches.some(card => !card.dataset.areas.split(' ').includes('all')) && place && !broadArea
      && ['events', 'library', 'english', 'digital'].includes(query.key)
      ? cards.filter(card => !ended(card.dataset.expires) && card.dataset.areas.split(' ').includes(place.dataset.guideArea)
        && matchesTask(card, query) && !matches.includes(card)) : [];
    const now = Date.now();
    const plainWords = normalize(query.text).split(' ').filter(Boolean);
    const atPlace = (row, spot) => row.place === spot.dataset.place || (row.also || []).includes(spot.dataset.place);
    const local = featured.cards.filter(row => row.until > now && (query.key
      ? (!place || atPlace(row, place)) && row.tasks.includes(query.key)
      : (query.anyPlace || (place && atPlace(row, place))) && plainWords.every(word =>
        normalize([row.title,row.summary,row.address].join(' ')).includes(word))));
    const ranked = featured.order[(place?.dataset.place || '') + ':' + query.key] || [];
    const heading = one('#answer-heading');
    heading.textContent = query.manual ? query.label : (place?.querySelector('span').textContent || '悉尼') + ' · ' + query.label;
    const replacements = new Set(local.map(row => row.replaces).filter(Boolean));
    const rows = [...matches.filter(card => !replacements.has(card.dataset.id)), ...nearby].map(card => {
      const item = document.createElement('li');
      const title = document.createElement('h3');
      title.textContent = (nearby.includes(card) ? '附近 · ' : '') + card.querySelector('h3').textContent;
      const description = document.createElement('p');
      const when = card.querySelector('.when');
      const slots = Array.from(when.querySelectorAll('.slot'));
      const schedule = slots.length ? slots.filter(slot => !ended(slot.dataset.until)).map(slot => slot.textContent).join('、') : when.textContent;
      const shared = card.dataset.areas.split(' ').includes('all');
      description.textContent = [shared ? say('通用资料（请查看适用地区）','通用資料（請查看適用地區）') : '', card.querySelector('h3 + p').textContent, schedule].filter(Boolean).join(' · ');
      item.append(title, description);
      const cardLink = card.querySelector('h3 a[href]');
      if (cardLink) {
        const detail = document.createElement('a');
        detail.href = cardLink.getAttribute('href');
        detail.textContent = card.dataset.group === 'events'
          ? say('查看活动详情', '查看活動詳情')
          : say('查看中文详情', '查看中文詳情');
        detail.className = 'guide-finder-detail';
        item.append(detail);
      } else {
        const source = document.createElement('a');
        source.href = card.dataset.finderSource;
        source.rel = 'noreferrer';
        source.textContent = say('查看来源', '查看來源') + ' · ' + new URL(source.href).hostname;
        item.append(source);
      }
      return {id:card.dataset.id,shared,nearby:nearby.includes(card),item};
    });
    for (const row of local) {
      const item = document.createElement('li');
      const title = document.createElement('h3');
      title.textContent = row.title;
      const info = document.createElement('p');
      info.textContent = (row.confidence === 'needs-check' ? say('营业待确认 · ', '營業待確認 · ') : row.scope === 'nearby' ? say('附近选项 · ', '附近選項 · ') : '') + row.summary + ' · ' + row.address;
      const link = document.createElement('a');
      link.href = row.url;
      link.dataset.noTranslate = '';
      link.textContent = row.map ? say('看地图','看地圖') : say('查看原网页','查看原網頁');
      item.append(title,info);
      if (row.phone) {
        const call = document.createElement('a');
        call.href = 'tel:' + row.phone.replace(/[^0-9+]/g,'');
        call.textContent = say('打电话 ','打電話 ') + row.phone;
        item.append(call,document.createTextNode('　'));
      }
      if (row.details) {
        const detail = document.createElement('a');
        detail.href = row.details;
        detail.textContent = say('查看中文详情', '查看中文詳情');
        item.append(detail, document.createTextNode('　'));
      }
      item.append(link);
      rows.push({id:row.id,shared:false,item});
    }
    const rank = id => { const i = ranked.indexOf(id); return i < 0 ? Number.MAX_SAFE_INTEGER : i; };
    rows.sort((a,b) => Number(Boolean(a.nearby)) - Number(Boolean(b.nearby)) || rank(a.id) - rank(b.id) || Number(a.shared) - Number(b.shared));
    const shown = query.key === 'food' ? 10 : 5;
    one('#answer-list').replaceChildren(...rows.slice(0,shown).map(row => row.item));
    let rest = one('#finder-extra');
    if (!rest) {
      rest = document.createElement('div');
      rest.id = 'finder-extra';
      answer.append(rest);
    }
    rest.replaceChildren();
    if (rows.length > shown) {
      const details = document.createElement('details');
      const summary = document.createElement('summary');
      summary.textContent = say('查看更多本站资料','查看更多本站資料');
      const list = document.createElement('ul');
      list.append(...rows.slice(shown).map(row => row.item));
      details.append(summary,list);
      rest.append(details);
    }
    // Always leave one editable, opt-in search at the end; no filler card on misses.
    one('#answer-list').hidden = !rows.length;
    if (!continueForm || continuedQuery !== query) {
      continuedQuery = query;
      continueForm = document.createElement('form');
      continueForm.className = 'continue-search';
      continueForm.action = 'https://search.brave.com/ask';
      continueForm.method = 'get';
      continueForm.setAttribute('role', 'search');
      continueForm.setAttribute('aria-label', say('继续查找','繼續查找'));
      continueForm.setAttribute('aria-describedby', 'continue-search-note');
      const input = document.createElement('input');
      input.type = 'search';
      input.name = 'q';
      input.required = true;
      input.maxLength = 180;
      input.autocomplete = 'off';
      input.setAttribute('aria-label', say('继续查找的关键词','繼續查找的關鍵詞'));
      input.value = query.manual ? query.label : [(place?.dataset.mapPlace || 'Sydney'), query.label || query.text].join(' ');
      const button = document.createElement('button');
      button.type = 'submit';
      button.className = 'continue-submit';
      button.innerHTML = '<span class="entry-symbol" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg></span>';
      const caption = document.createElement('span');
      caption.className = 'continue-caption';
      const label = document.createElement('strong');
      label.textContent = say('继续查找','繼續查找');
      caption.append(label);
      button.append(caption);
      const note = document.createElement('p');
      note.id = 'continue-search-note';
      note.className = 'continue-search-note';
      note.textContent = say('帮您查找更多资料，重要信息请以官网为准。','幫您查找更多資料，重要資訊請以官網為準。');
      continueForm.append(input, button, note);
      continueForm.addEventListener('submit', event => {
        event.preventDefault();
        const value = input.value.trim();
        if (!value) return input.focus();
        const destination = new URL(continueForm.action);
        destination.searchParams.set('q', value);
        location.assign(destination.href);
      });
    }
    rest.append(continueForm);
    answer.hidden = false;
    return heading;
  }
  function openFinder(task, key, label = task) {
    if (!area) {
      one('#area-message').textContent = say('请先点一个地点。','請先點一個地點。');
      places[0].focus();
      return;
    }
    // Preset tasks always stay inside the Guide; external search is a separate opt-in.
    if (answer && key) {
      const picked = selectedPlace();
      currentQuery = {key, text: task, label, placeId: picked?.dataset.place};
      if (selfSearch) {
        const value = [picked?.dataset.mapPlace || 'Sydney', label].join(' ');
        presetSearch = {value, query:currentQuery};
        search.value = value;
        one('#search-feedback').textContent = '';
      }
      showFinderAnswer(currentQuery)?.focus();
      return;
    }
    const place = selectedPlace()?.dataset.mapPlace || 'Sydney';
    const brave = finderEngine !== 'chatgpt';
    const url = new URL(brave ? 'https://search.brave.com/ask' : 'https://chatgpt.com/');
    const instructions = say('请用简单中文回答，提供可核实的来源链接；地点类结果如支持请显示地图。不要编造，不确定请说明。',
      '請用淺白繁體中文回答，提供可核實的來源連結；地點類結果如支援請顯示地圖。不確定請説明。');
    url.searchParams.set('q', say('请联网搜索澳洲悉尼 ', '請聯網搜尋澳洲悉尼 ') + place + ' 的' + task + '。' + instructions);
    if (!brave) url.searchParams.set('hints', 'search');
    if (answer) {
      currentQuery = {key, text: task, label};
      const result = showFinderAnswer(currentQuery);
      if (result) {
        result.focus();
        return;
      }
      currentQuery = undefined;
    }
    location.assign(url.href);
  }
  for (const button of document.querySelectorAll('[data-ai-task]')) {
    button.addEventListener('click', () => openFinder(button.dataset.query, button.dataset.aiTask, button.textContent));
  }
  for (const button of topicButtons) button.addEventListener('click',() => {
    topic = button.dataset.topic;
    try { localStorage.setItem(topicKey,topic); } catch {}
    render();
  });
  one('#guide-search').addEventListener('submit', event => {
    event.preventDefault();
    const question = search.value.trim();
    if (!question) {
      one('#search-feedback').textContent = say('请先输入想找的内容。','請先輸入想找的內容。');
      return search.focus();
    }
    if (!answer) return openFinder(question);
    one('#search-feedback').textContent = '';
    if (presetSearch && question === presetSearch.value) {
      currentQuery = {...presetSearch.query, label: question, manual: true};
      showFinderAnswer(currentQuery)?.focus();
      return;
    }
    const text = question.replace(/^(?:(?:我想|我[该該]如何|[请請][帮幫]我|[帮幫]我)?(?:找|查)(?:一下)?|我想知道)\s*/, '').replace(/[。！？?！]+$/, '').trim() || question;
    const wanted = normalize(question);
    const placeAliases = {chatswood:['Chatwood','車士活','车士活'],epping:['伊平','埃平','Eping']};
    const requestedPlace = [...places].sort((a,b) => b.dataset.mapPlace.length - a.dataset.mapPlace.length).find(button =>
      [button.dataset.mapPlace, button.querySelector('span').textContent, ...(placeAliases[button.dataset.place] || [])].some(name => wanted.includes(normalize(name))));
    const aliases = {events:/活动|活動/,library:/[图圖][书書][馆館]|\blibrar(?:y|ies)\b/i,benefits:/福利|[补補][贴貼]/,
      health:/看[医醫]生|家庭[医醫]生|[诊診]所/,care:/[养養]老|居家照[护護]/,travel:/[办辦]事|出行/,interpreter:/口[译譯]|翻[译譯]/};
    const key = Object.keys({...topicKeywords,...aliases}).find(key => (aliases[key] || topicKeywords[key]).test(wanted));
    currentQuery = {key, text, label: question, anyPlace: !requestedPlace, placeId:requestedPlace?.dataset.place, manual:true};
    showFinderAnswer(currentQuery)?.focus();
  });
  search.addEventListener('input',render);
  window.addEventListener('hashchange',() => { search.value = ''; render(); });
  watchDeadlines(() => {
    render();
    if (currentQuery) showFinderAnswer(currentQuery);
  });
  window.addEventListener('storage',render);
  // 从介绍页等处带着 #events 之类打开首页时，直接滚到结果，免得停在顶部像没反应。
  if (views.includes(location.hash.slice(1))) {
    window.addEventListener('load', () => setTimeout(() => one('#heading').scrollIntoView(), 150), {once:true});
  }
}

function entry(detail) {
  const id = detail.dataset.id;
  const status = one('#message');
  const button = one('#save');
  const shareUrl = new URL(location.href);
  shareUrl.hash = '';
  shareUrl.search = '';
  function updateSaved() {
    const on = readSaved().has(id);
    button.textContent = on ? say('已收藏 · 取消','已收藏 · 取消') : say('收藏这条','收藏這條');
    button.setAttribute('aria-pressed',String(on));
  }
  button.onclick = () => {
    const saved = readSaved();
    if (saved.has(id)) saved.delete(id); else saved.add(id);
    try {
      localStorage.setItem(savedKey,JSON.stringify([...saved]));
      status.textContent = saved.has(id) ? say('已存到本浏览器的“我的收藏”。','已存到本瀏覽器的「我的收藏」。') : say('已取消收藏。','已取消收藏。');
    } catch { status.textContent = say('浏览器未能保存。可以点“发给朋友”留存链接。','瀏覽器未能儲存。可以點「發給朋友」留存連結。'); }
    updateSaved();
  };
  const eventReminder = one('#activity-notifications[data-event]');
  if (one('main > .back a[href$="#events"]')) {
    const info = detail.querySelector('section');
    const tools = detail.querySelector('.tools');
    const facts = detail.querySelector('.facts');
    const row = document.createElement('section');
    row.className = 'event-quick-actions';
    const heading = document.createElement('h2');
    heading.textContent = say('报名、提醒和收藏', '報名、提醒和收藏');
    row.append(heading);
    const actions = document.createElement('div');
    actions.className = 'actions';
    const help = document.createElement('p');
    help.className = 'meta';
    const go = (label, href, className = 'action') => {
      const link = document.createElement('a');
      link.className = className;
      link.textContent = label;
      link.setAttribute('href', href);
      return link;
    };
    const bookingLinks = Array.from(detail.querySelectorAll('a[data-event-booking]'));
    // At most one primary self-booking control; a help form is not a booking confirmation.
    const officialBooking = bookingLinks.find(link => link.protocol === 'https:' &&
      !['forms.gle','docs.google.com'].includes(link.hostname) &&
      /[报報]名|[预預][约約]/.test(link.textContent));
    const book = bookingLinks.find(link => link.protocol === 'tel:') || officialBooking;
    const noBooking = /[不无無免][用需]?[预預][约約]/.test(facts?.textContent || '');
    if (info) info.id = 'event-practical-info';
    let primary;
    if (book) {
      primary = go(book.protocol === 'tel:' ? say('电话预约','電話預約') : say('去主办方报名','到主辦方報名'),
        book.getAttribute('href'), 'action event-book-primary');
      primary.dataset.eventBooking = '';
      primary.dataset.noTranslate = '';
      help.textContent = say('到主办方完成预约，名额以主办方确认为准。', '到主辦方完成預約，名額以主辦方確認為準。');
    } else if (noBooking) {
      primary = document.createElement('span');
      primary.className = 'event-no-booking';
      primary.textContent = say('不用预约','不用預約');
    } else if (info) {
      primary = go(say('查看参加方式','查看參加方式'), '#event-practical-info', 'action event-book-primary');
      primary.dataset.eventBooking = '';
      primary.dataset.noTranslate = '';
    }
    if (primary) actions.append(primary);
    const reminderLink = eventReminder
      ? go(say('订阅活动提醒','訂閱活動提醒'), '#activity-notifications')
      : null;
    if (reminderLink) actions.append(reminderLink);
    actions.append(button);
    row.append(actions, help);
    detail.insertBefore(row, tools);
    status.classList.add('event-quick-status');
    row.append(status);
    for (const link of detail.querySelectorAll('section .actions a[href^="https://"]')) link.dataset.noTranslate = '';
    row.classList.add('is-short');
    const shareButton = one('#share'), calendar = one('#addcal');
    if (shareButton) actions.insertBefore(shareButton, reminderLink || button);
    if (calendar) actions.insertBefore(calendar, reminderLink || button);
    // 上面已有报名按钮，下面同一个链接不再列第二遍
    if (book) for (const link of bookingLinks) if (link.href === book.href) link.remove();
    if (eventReminder && reminderLink) {
      const unfold = () => eventReminder.classList.remove('is-folded');
      if (location.hash !== '#activity-notifications') eventReminder.classList.add('is-folded');
      reminderLink.textContent = say('活动提醒我','活動提醒我');
      reminderLink.addEventListener('click', unfold);
      window.addEventListener('hashchange', () => { if (location.hash === '#activity-notifications') unfold(); });
    }
    watchDeadlines(() => {
      const slots = Array.from(detail.querySelectorAll('.slot'));
      const over = ended(detail.dataset.expires) || (slots.length > 0 && slots.every(slot => ended(slot.dataset.until)));
      if (primary) primary.hidden = over;
      if (reminderLink) reminderLink.hidden = over;
      help.hidden = over || !help.textContent;
      heading.textContent = over ? say('收藏活动','收藏活動')
        : reminderLink ? say('报名、提醒和收藏', '報名、提醒和收藏') : say('参加和收藏', '參加和收藏');
    });
  }
  watchDeadlines(() => {
    const expired = showSchedule(detail);
    // A published page can outlive its last listed session.
    if (eventReminder) eventReminder.hidden = expired || Array.from(detail.querySelectorAll('.slot')).every(slot => slot.hidden);
  });
  updateSaved();
  window.addEventListener('storage',updateSaved);
  window.addEventListener('pageshow',updateSaved);
  setupGuideShare(one('#share'), shareUrl.href);
}
function setupGuideShare(button, url) {
  const panel = one('#share-options');
  const field = one('#share-url');
  const tip = one('#share-tip');
  const copy = one('#copy');
  if (!button || !panel || !field || !tip || !copy) return;
  const direct = one('#direct-copy');
  if (!direct) return;
  field.value = url;
  tip.setAttribute('role','status');
  copy.hidden = true;
  const slogan = say('帮你照顾老人，帮老人照顾自己。','幫你照顧老人，幫老人照顧自己。');
  function show(message, {manual=false}={}) {
    panel.hidden = false;
    button.setAttribute('aria-expanded','true');
    tip.textContent = message;
    tip.hidden = !message;
    field.hidden = !manual;
    const label = panel.querySelector('label[for="share-url"]');
    if (label) label.hidden = !manual;
  }
  button.setAttribute('aria-controls',panel.id);
  button.setAttribute('aria-expanded','false');
  button.onclick = async () => {
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({title:document.title,text:slogan,url});
        return;
      } catch (error) {
        if (error?.name === 'AbortError') return;
      }
    }
    show(say('无法打开系统分享，可复制链接。','無法開啟系統分享，可複製連結。'), {manual:true});
  };
  direct.onclick = async () => {
    let copied = false;
    try { await navigator.clipboard.writeText(field.value); copied = true; } catch {
      show(say('请选择并复制下方链接。','請選取並複製下方連結。'),{manual:true});
      field.focus(); field.select();
      try { copied = document.execCommand('copy'); } catch {}
    }
    if (copied) show(say('链接已复制。','連結已複製。'));
  };
  button.disabled = false;
  direct.disabled = false;
}
function sharePage(button) {
  const url = new URL(button.dataset.url || location.href);
  url.hash = ''; url.search = '';
  setupGuideShare(button,url.href);
}
const pageShare = one('#share-home, #share-about');
if (pageShare) sharePage(pageShare);
if (one('.cards')) directory();
if (one('.detail')) entry(one('.detail'));
const coverageDetail = one('[data-finder-detail-until]');
if (coverageDetail && ended(coverageDetail.dataset.finderDetailUntil)) {
  coverageDetail.querySelector('[data-finder-detail-expired]').hidden = false;
  coverageDetail.querySelector('[data-finder-detail-current]').hidden = true;
}


// ---------- 手机桌面 App（PWA）：离线缓存、没网提醒、安装按钮、加到日历 ----------
const inWeChatApp = /MicroMessenger/i.test(navigator.userAgent);
if ('serviceWorker' in navigator && (location.protocol === 'https:' || ['localhost','127.0.0.1'].includes(location.hostname))) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
}
(function offlineNotice() {
  const bar = document.createElement('p');
  bar.id = 'offline';
  bar.setAttribute('role', 'status');
  bar.textContent = say('现在没有网络，显示的是上次打开时保存的内容。打电话和查最新场次，要有信号才准。','現在沒有網絡，顯示的是上次打開時保存的內容。打電話和查最新場次，要有信號才準。');
  bar.hidden = navigator.onLine;
  document.body.prepend(bar);
  window.addEventListener('offline', () => { bar.hidden = false; });
  window.addEventListener('online', () => { bar.hidden = true; });
})();
const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
if (standalone) document.documentElement.classList.add('standalone');
const oldInstall = one('#install-home-link');
if (oldInstall) location.replace(oldInstall.href);

function setupHomeInstall(link) {
  const panel = one('#install-guide');
  const status = one('#install-msg');
  const nativeButton = one('#install-now');
  const agent = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/i.test(agent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const android = /Android/i.test(agent);
  let installed = standalone;
  let accepted = false;
  let installEvent;

  function device() {
    if (installed) return 'installed';
    if (accepted) return 'pending';
    if (inWeChatApp && (ios || android)) return 'wechat';
    if (ios) return /Version\/.*Safari\//.test(agent) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(agent) ? 'ios' : 'ios-browser';
    if (android && installEvent) return 'ready';
    return android ? 'android' : 'desktop';
  }

  function refresh() {
    const current = device();
    for (const block of panel.querySelectorAll('[data-device]')) block.hidden = block.dataset.device !== current;
  }
  function reveal() {
    one('#share-options').hidden = true;
    one('#share-home')?.setAttribute('aria-expanded','false');
    link.setAttribute('aria-expanded','true');
    panel.hidden = false;
    refresh();
  }
  function clearInstallFlag() {
    const url = new URL(location.href);
    if (!url.searchParams.has('install')) return;
    url.searchParams.delete('install');
    history.replaceState(history.state, '', url);
  }
  function close() {
    panel.hidden = true;
    link.setAttribute('aria-expanded','false');
    clearInstallFlag();
  }
  async function promptInstall() {
    const event = installEvent;
    if (!event) return;
    installEvent = null;
    nativeButton.disabled = true;
    try {
      await event.prompt();
      const choice = await event.userChoice;
      accepted = choice.outcome === 'accepted';
    } catch {
      status.textContent = say('请从浏览器菜单添加。','請從瀏覽器選單加入。');
    } finally {
      nativeButton.disabled = false;
      refresh();
    }
  }
  window.addEventListener('beforeinstallprompt', event => {
    if (!android || inWeChatApp) return;
    event.preventDefault();
    installEvent = event;
    refresh();
  });
  window.addEventListener('appinstalled', () => {
    installed = true;
    installEvent = null;
    status.textContent = '';
    refresh();
  });
  nativeButton.onclick = promptInstall;
  const freshGuide = () => new URL((hk ? 'index-hk.html' : 'index.html') + '?install=1', 'https://dingge-guide.pages.dev/').href;
  async function copyGuide(output) {
    const url = freshGuide();
    try {
      await navigator.clipboard.writeText(url);
      output.textContent = say('网址已复制。现在打开 Safari，粘贴到地址栏。','網址已複製。現在打開 Safari，貼到地址欄。');
    } catch {
      output.textContent = say('没复制成功，请在 Safari 地址栏输入：dingge-guide.pages.dev','沒複製成功，請在 Safari 地址欄輸入：dingge-guide.pages.dev');
    }
  }
  panel.querySelector('[data-copy-guide]')?.addEventListener('click', () => copyGuide(status));
  // 2026-12-09 换网址以前放的苹果桌面图标：从旧网址转来，底部会被系统工具栏挡住，要换新图标。
  const here = new URL(location.href);
  if (here.searchParams.has('oldicon')) {
    here.searchParams.delete('oldicon');
    history.replaceState(history.state, '', here);
    const note = document.createElement('section');
    note.className = 'old-icon-note';
    note.innerHTML = say(
      '<h2>这个桌面图标是旧的，请换一个新的</h2><p>用旧图标打开，页面最底下几行会被挡住。</p><ol><li>点下面的「复制指南网址」</li><li>打开 Safari（蓝色指南针图标），粘贴到地址栏</li><li>照着页面上的三步放到桌面</li></ol><button type="button">复制指南网址</button><p class="copy-msg" role="status"></p>',
      '<h2>這個桌面圖標是舊的，請換一個新的</h2><p>用舊圖標打開，頁面最底下幾行會被擋住。</p><ol><li>點下面的「複製指南網址」</li><li>打開 Safari（藍色指南針圖標），貼到地址欄</li><li>照着頁面上的三步放到桌面</li></ol><button type="button">複製指南網址</button><p class="copy-msg" role="status"></p>');
    note.querySelector('button').addEventListener('click', () => copyGuide(note.querySelector('.copy-msg')));
    one('main').prepend(note);
  }
  link.setAttribute('aria-expanded','false');
  link.onclick = event => {
    event.preventDefault();
    if (!panel.hidden) { close(); return; }
    reveal();
    if (device() === 'wechat' && /^https?:$/.test(location.protocol)) {
      const url = new URL(location.href);
      url.searchParams.set('install','1');
      history.replaceState(history.state,'',url);
    }
    if (device() === 'ready') promptInstall();
  };
  one('#close-install').onclick = () => { close(); link.focus(); };
  one('#share-home').addEventListener('click',close);
  if (new URL(location.href).searchParams.get('install') === '1') {
    reveal();
    if (device() !== 'wechat') clearInstallFlag();
    const show = () => setTimeout(() => {
      if (!panel.hidden) panel.scrollIntoView({block:'start',behavior:'instant'});
    }, 120);
    if (document.readyState === 'complete') show(); else window.addEventListener('load', show, {once:true});
  }
}
if (one('#home-install')) setupHomeInstall(one('#home-install'));
if (one('#addcal')) {
  one('#addcal').addEventListener('click', event => {
    if (inWeChatApp) { // 微信不让网页直接下载文件
      event.preventDefault();
      one('#message').textContent = say('微信里不能直接加到日历。请点右上角“···”，选“在浏览器打开”，再点这个按钮。','微信裡不能直接加到日曆。請點右上角「···」，選「在瀏覽器打開」，再點這個按鈕。');
    } else {
      one('#message').textContent = say('手机会问你要不要加入日历，点“添加”就好。日期时间以主办方最新通知为准。','手機會問你要不要加入日曆，點「添加」就好。日期時間以主辦方最新通知為準。');
    }
  });
}

// 外部网页默认翻成中文看（Justin 2026-11-24 要求）：用 Google 网页翻译（translate.goog）打开。
// 2026-12-10 Justin 定：链接旁不再放英文“看原文”，要看英文的人在打开的网页上切回原文。页脚开关可整体关掉。
// 2026-12-06 在真实 Chrome 复测：Services Australia、新州政府、My Aged Care、NDIS、Service NSW、Beyond Blue、
// Legal Aid NSW、死亡通知服务都能翻（之前“翻不动”是在内置浏览器里测的，那里不运行翻译脚本）。
(function autoTranslate() {
  const key = 'dingge-translate-v1';
  // 不翻译的：AI 工具和搜索、需要登录办理的 myGov、我们自己的登记表、已经是中文的平台、图片来源页
  const skipHosts = ['translate.goog','chatgpt.com','doubao.com','deepseek.com','duck.ai','search.brave.com',
    'commons.wikimedia.org','creativecommons.org','mygov.gov.au','my.gov.au','gwtp168.com','forms.gle','docs.google.com'];
  const skipPath = /zh-hans|zh-hant|chinese|中文|\.pdf($|\?)|translated-resources|\/languages/i;
  let on = true;
  try { on = localStorage.getItem(key) !== 'off'; } catch {}
  // 栏目切换会把语言链接补成完整网址。站内导航不交给外部翻译。
  const links = Array.from(document.querySelectorAll('a[href^="http"]'))
    .filter(link => link.origin !== location.origin && !link.hasAttribute('data-no-translate'));
  for (const a of links) a.dataset.orig = a.getAttribute('href');
  function translated(href) {
    const url = new URL(href);
    if (skipHosts.some(h => url.hostname === h || url.hostname.endsWith('.' + h))) return null;
    if (skipPath.test(url.pathname + url.search)) return null;
    const host = url.hostname.replace(/-/g,'--').replace(/\./g,'-') + '.translate.goog';
    const q = new URLSearchParams(url.search);
    q.set('_x_tr_sl','auto'); q.set('_x_tr_tl', hk ? 'zh-TW' : 'zh-CN'); q.set('_x_tr_hl', hk ? 'zh-TW' : 'zh-CN'); q.set('_x_tr_pto','wapp');
    return 'https://' + host + url.pathname + '?' + q.toString() + url.hash;
  }
  function apply() {
    for (const a of links) {
      const t = on ? translated(a.dataset.orig) : null;
      a.href = t || a.dataset.orig;
    }
    const box = document.querySelector('#auto-translate');
    if (box) box.checked = on;
  }
  apply();
  const box = document.querySelector('#auto-translate');
  if (box) box.addEventListener('change', () => {
    on = box.checked;
    try { localStorage.setItem(key, on ? 'on' : 'off'); } catch {}
    apply();
  });
})();
