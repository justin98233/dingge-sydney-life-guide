/* 首页「新中式宣纸」的小交互（2026-12-21）：天气／要闻切换、气温数字滚动、点门盖章、说话时边缘发光。
   只管外观，不碰数据：天气和要闻仍由 home-v7.js 取。 */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mouseHover = matchMedia('(hover: hover) and (pointer: fine)');
  const compact = matchMedia('(max-width: 680px)');
  const desktopFX = () => mouseHover.matches && !compact.matches;
  const isTouch = e => e?.pointerType === 'touch' || !mouseHover.matches;
  if (!document.body.classList.contains('home-v7')) return;

  // Homepage entrances are local, once per visit, and only when visible.
  const home = $('.guide-home');
  const seen = new WeakSet();
  function oneEntrance(el, name, at = .4) {
    if (!el || still || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || entry.intersectionRatio < at || document.hidden ||
          home?.dataset.view !== 'home' || seen.has(el)) return;
      seen.add(el);
      el.classList.add(name);
      observer.disconnect();
      if (name !== 'dg-wheel-in') setTimeout(() => el.classList.remove(name), 1150);
      // The reel also returns to the exact same resting value when its animation ends.
      else setTimeout(() => el.classList.remove(name), 1200);
    }, {threshold: at});
    observer.observe(el);
  }
  oneEntrance($('header .brand .wm-title'), 'dg-word-in');
  oneEntrance($('.v7-partner-card'), 'dg-silk-in', .65);
  oneEntrance($('.v7-new-list'), 'dg-pages-in', .52);

  const fw = $('#v7-flip-weather');
  // Record the actual Sydney forecast digits first. The visual reel starts and ends on that value.
  const box = $('#xzs-temp'), roll = $('#xzs-roll');
  function drawTemp() {
    const text = fw && $('.v7-flip-text', fw) ? $('.v7-flip-text', fw).textContent : '';
    const m = text.match(/(\d+)\s*[–-]\s*(\d+)°\s*([^。]+)。?(.*)/);
    if (!m || !box || !roll || box.dataset.done) return;
    box.dataset.done = '1';
    $('#xzs-temp-title').textContent = '悉尼今天' + m[3].trim();
    $('#xzs-temp-sub').textContent = '最低 ' + m[1] + '°' + (m[4] ? '。' + m[4].trim() : '');
    roll.setAttribute('aria-label', m[2] + ' 度');
    roll.replaceChildren();
    [...m[2]].forEach((d, i) => {
      const win = document.createElement('span'); win.className = 'xzs-digit'; win.setAttribute('aria-hidden', 'true');
      const col = document.createElement('span'); col.className = 'xzs-col';
      for (let k = 0; k < 20; k++) { const c = document.createElement('span'); c.textContent = k % 10; col.append(c); }
      col.style.setProperty('--dg-wheel-start', (-Number(d)) + 'em');
      col.style.setProperty('--dg-wheel-end', (-(10 + Number(d))) + 'em');
      col.style.setProperty('--dg-wheel-delay', (i * 55) + 'ms');
      win.append(col); roll.append(win);
    });
    const deg = document.createElement('span'); deg.textContent = '°'; deg.setAttribute('aria-hidden', 'true'); roll.append(deg);
    box.hidden = false;
    oneEntrance(box, 'dg-wheel-in', .6);
  }
  if (fw) { new MutationObserver(drawTemp).observe(fw, {attributes: true, childList: true, subtree: true, characterData: true}); drawTemp(); }

  // 3. 点门盖章（页内切换，不拖慢）
  if (!still && desktopFX()) document.querySelectorAll('.v7-door').forEach(a => a.addEventListener('click', () => {
    const ch = $('.v7-door-mark', a); if (!ch) return;
    const fx = document.createElement('div'); fx.className = 'xzs-doorfx'; fx.setAttribute('aria-hidden', 'true');
    fx.innerHTML = '<span></span>'; fx.firstChild.textContent = ch.textContent;
    document.body.append(fx); setTimeout(() => fx.remove(), 900);
  }));

  // 4. 叮哥说话时，屏幕边缘发朱砂光
  const play = $('#welcome-play');
  if (play && !still && desktopFX()) {
    const edge = document.createElement('div'); edge.className = 'xzs-edge'; edge.hidden = true; edge.setAttribute('aria-hidden', 'true'); document.body.append(edge);
    new MutationObserver(() => { edge.hidden = play.getAttribute('aria-pressed') !== 'true'; }).observe(play, {attributes: true, attributeFilter: ['aria-pressed']});
  }

  // 6. 鼠标光斑、面板反光和页面微转：跟着鼠标走；鼠标不动或在手机上，光自己漂
  if (!still && desktopFX()) {
    const root = document.documentElement;
    const spot = document.createElement('div'); spot.className = 'xzs-spot'; spot.setAttribute('aria-hidden', 'true'); document.body.append(spot);
    let px = 50, py = 30, cx = 50, cy = 30, last = -1e9, raf = 0;
    addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; px = Math.max(0, Math.min(100, e.clientX / innerWidth * 100)); py = Math.max(0, Math.min(100, e.clientY / innerHeight * 100)); last = performance.now(); }, {passive: true});
    addEventListener('pointerleave', () => { last = -1e9; });
    const loop = now => {
      const t = now / 2000, idle = now - last > 2500;
      const tx = idle ? 50 + 34 * Math.sin(t * .62) : px, ty = idle ? 32 + 24 * Math.sin(t * .47 + 1.2) : py;
      cx += (tx - cx) * .07; cy += (ty - cy) * .07;
      root.style.setProperty('--mx', (cx / 100 * innerWidth).toFixed(0) + 'px');
      root.style.setProperty('--my', (cy / 100 * innerHeight).toFixed(0) + 'px');
      root.style.setProperty('--bgx', (100 - cx).toFixed(1) + '%');
      root.style.setProperty('--ry', ((cx - 50) * .05).toFixed(2) + 'deg');
      root.style.setProperty('--rx', ((50 - cy) * .03).toFixed(2) + 'deg');
      raf = requestAnimationFrame(loop);
    };
    const start = () => { if (!raf) raf = requestAnimationFrame(loop); };
    const stop = () => { cancelAnimationFrame(raf); raf = 0; };
    document.addEventListener('visibilitychange', () => document.hidden ? stop() : start());
    start();
  }

  // 7. 速度分层：循环动画平时放慢到约 4 成；鼠标碰到或手指按住的那一块加速到明显
  if (!still && desktopFX() && document.getAnimations) {
    const SLOW = .4, FAST = 2.4;
    const hot = '.v7-hero,.v7-door,.v7-partner-card,.v7-new-list,.v7-sos .v7-call,.xzs-temp,.xzs-flips,.v7-topnews';
    const setRate = (anims, r) => anims.forEach(a => { try { a.updatePlaybackRate(r); } catch (e) { a.playbackRate = r; } });
    const slowAll = () => setRate(document.getAnimations().filter(a => a.effect && a.effect.getTiming().iterations === Infinity && !a.__hot), SLOW);
    setTimeout(slowAll, 600); setTimeout(slowAll, 3000); setInterval(slowAll, 8000);
    const inside = el => document.getAnimations().filter(a => a.effect && a.effect.target && el.contains(a.effect.target));
    let cur = null;
    const enter = el => { if (cur === el) return; leave(); cur = el; inside(el).forEach(a => { if (a.effect.getTiming().iterations === Infinity) { a.__hot = 1; a.updatePlaybackRate(FAST); } }); };
    const leave = () => { if (!cur) return; inside(cur).forEach(a => { a.__hot = 0; if (a.effect.getTiming().iterations === Infinity) a.updatePlaybackRate(SLOW); }); cur = null; };
    document.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const el = e.target.closest && e.target.closest(hot); if (el) enter(el); else leave(); }, {passive: true});
    document.addEventListener('pointerup', () => setTimeout(leave, 900), {passive: true});
    document.addEventListener('pointercancel', leave, {passive: true});
  }

  // 8. 「今天有什么新的」：点一下先听一句话（叮哥／逗叔／萍姐各有各的声音），再点一下进去
  //    听＝片头音乐＋叮哥一句；享＝逗叔一句＋《对口供》开头 5 秒；领＝萍姐一句。录音都是固定的小文件。
  (() => {
    const rows = [...document.querySelectorAll('.v7-new-row[data-preview]')];
    if (!rows.length) return;
    const audio = new Audio(); audio.preload = 'none';
    let active = null, guard = 0, playToken = 0;
    const hk = /-hk\.html/.test(location.pathname);
    const T = (sc, tc) => hk ? tc : sc;
    rows.forEach(r => {
      if (isTouch() && r.dataset.preview !== 'preview-pension.mp3') return;
      const sub = r.querySelector('small'); r.dataset.hint = r.dataset.hint || '点一下，听一听';
      const go = r.querySelector('.v7-new-go'); if (go) go.dataset.icon = 'play';
      if (sub) sub.textContent = r.dataset.hint === '点进去看一下' ? T('点进去看一下', '點進去看一下') : T('点一下，听 5 秒', '點一下，聽 5 秒');
      r.dataset.idle = sub ? sub.textContent : '';
    });
    function stop(row, armed) {
      ++playToken; clearTimeout(guard); audio.pause();
      if (!row) return;
      row.classList.remove('is-playing');
      const go = row.querySelector('.v7-new-go'); if (go) go.dataset.icon = armed ? 'arrow' : 'play';
      const sub = row.querySelector('small'); if (sub) sub.textContent = armed ? T('再点一下，进去看', '再點一下，進去看') : row.dataset.idle;
      row.dataset.armed = armed ? '1' : '';
    }
    const leavePreview = () => { if (active) stop(active, false); active = null; };
    document.addEventListener('dingge:media-exit', leavePreview);
    document.addEventListener('dingge:media-start', e => { if (e.detail !== audio) leavePreview(); });
    rows.forEach(row => row.addEventListener('click', async e => {
      if (document.hidden) return;
      if (isTouch(e) && row.dataset.preview !== 'preview-pension.mp3') {
        if (active) stop(active, false);
        return;
      }
      if (row.dataset.armed === '1' && !row.classList.contains('is-playing')) return;   // 已经听过：这一下就是进去
      e.preventDefault();
      if (active === row && row.classList.contains('is-playing')) { stop(row, true); return; }
      if (active && active !== row) stop(active, false);
      const request = ++playToken;
      document.dispatchEvent(new CustomEvent('dingge:media-start', {detail: audio}));
      document.dispatchEvent(new Event('dingge:preview-play'));
      const w = document.querySelector('#welcome-audio'); if (w) w.pause();
      active = row;
      row.classList.add('is-playing');
      const go = row.querySelector('.v7-new-go'); if (go) go.dataset.icon = 'stop';
      const sub = row.querySelector('small'); if (sub) sub.textContent = T('正在说…', '正在說…');
      audio.src = row.dataset.preview; audio.currentTime = 0;
      try { await audio.play(); } catch (err) { if (request === playToken) stop(row, true); return; }
      if (request !== playToken || audio.paused) return;
      guard = setTimeout(() => { if (request === playToken) stop(row, true); }, 14000);   // 保险：最长 14 秒
    }));
    document.addEventListener('dingge:home-bulletin-play', () => { if (active) stop(active, false); });
    document.addEventListener('dingge:welcome-play', () => { if (active) stop(active, false); });
    audio.addEventListener('ended', () => { if (active) stop(active, true); });
  })();

  // 5. 背景墨晕
  if (!still && desktopFX()) ['a', 'b'].forEach(k => { const d = document.createElement('i'); d.className = 'xzs-blob xzs-blob-' + k; d.setAttribute('aria-hidden', 'true'); document.body.prepend(d); });
})();
