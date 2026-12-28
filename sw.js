// 离线缓存（自动生成，别手改）。版本：20261228145204
// 页面、脚本、样式：先联网取最新，没网才用上次保存的；图片：先用保存的。
const CACHE = 'dingge-20261228145204';
const CORE = ["install-demo.js", "install-qr.svg", "page-back.js", "home-tidy.css", "guide-entry.css", "about-hk.html", "about-v2.css", "about.html", "ai-chatgpt.png", "ai-deepseek.png", "ai-doubao.png", "ai-provider-links.css", "ai-tools-hk.html", "ai-tools.html", "app.js", "apple-touch-icon-hm.png", "art-banner.svg", "art-benefits.svg", "art-care.svg", "art-events.svg", "art-health.svg", "art-home.svg", "art-mountains.svg", "art-street.svg", "art-travel.svg", "art-tulou.svg", "brand-logo-20261208.svg", "brand-logo-hm.svg", "brand-logo.png", "bulletin-archive-hk.html", "bulletin-archive.html", "bulletin-archive.js", "bulletin-audio-20261207-01-hk.html", "bulletin-audio-20261207-01.html", "bulletin-audio-20261208-02-hk.html", "bulletin-audio-20261208-02.html", "bulletin-audio-20261209-03-hk.html", "bulletin-audio-20261209-03.html", "bulletin-audio-20261210-04-hk.html", "bulletin-audio-20261210-04.html", "bulletin-audio-20261211-05-hk.html", "bulletin-audio-20261211-05.html", "bulletin-audio-20261212-06-hk.html", "bulletin-audio-20261212-06.html", "bulletin-share.css", "bulletin-share.js", "bulletin.css", "bulletin.js", "business-hk.html", "business.css", "business.html", "business.js", "cal-aged-care-advice-burwood-hk.ics", "cal-aged-care-advice-burwood.ics", "cal-care-finder-burwood-hk.ics", "cal-care-finder-burwood.ics", "cal-cass-settlement-parramatta-hk.ics", "cal-cass-settlement-parramatta.ics", "cal-cha-chat-parramatta-hk.ics", "cal-cha-chat-parramatta.ics", "cal-community-connect-burwood-hk.ics", "cal-community-connect-burwood.ics", "cal-english-georges-river-hk.ics", "cal-english-georges-river.ics", "cal-forms-help-redfern-smcs-hk.ics", "cal-forms-help-redfern-smcs.ics", "cal-forms-help-ultimo-cass-hk.ics", "cal-forms-help-ultimo-cass.ics", "cal-games-burwood-hk.ics", "cal-games-burwood.ics", "cal-lifeline-connect-hk.ics", "cal-lifeline-connect.ics", "cal-lunar-new-year-hk.ics", "cal-lunar-new-year.ics", "cal-parramatta-mandarin-ai-dec14-hk.ics", "cal-parramatta-mandarin-ai-dec14.ics", "cal-services-australia-burwood-hk.ics", "cal-services-australia-burwood.ics", "cal-settlement-burwood-hk.ics", "cal-settlement-burwood.ics", "cal-tea-chat-ultimo-hk.ics", "cal-tea-chat-ultimo.ics", "cal-tech-assist-burwood-hk.ics", "cal-tech-assist-burwood.ics", "cal-west-ryde-dementia-cantonese-jan19-hk.ics", "cal-west-ryde-dementia-cantonese-jan19.ics", "dingge-welcome-20261207.mp3", "finder-entry.js", "guide-active-creative-kids-hk.html", "guide-active-creative-kids.html", "guide-after-death-hk.html", "guide-after-death.html", "guide-age-pension-hk.html", "guide-age-pension.html", "guide-aged-care-advice-burwood-hk.html", "guide-aged-care-advice-burwood.html", "guide-aged-care-hk.html", "guide-aged-care-rights-hk.html", "guide-aged-care-rights.html", "guide-aged-care.html", "guide-ai-seniors-carlingford-hk.html", "guide-ai-seniors-carlingford.html", "guide-bone-hk.html", "guide-bone.html", "guide-care-finder-burwood-hk.html", "guide-care-finder-burwood.html", "guide-carer-payment-hk.html", "guide-carer-payment.html", "guide-carer-respite-hk.html", "guide-carer-respite.html", "guide-cass-settlement-parramatta-hk.html", "guide-cass-settlement-parramatta.html", "guide-cha-chat-parramatta-hk.html", "guide-cha-chat-parramatta.html", "guide-child-care-subsidy-hk.html", "guide-child-care-subsidy.html", "guide-child-dental-hk.html", "guide-child-dental.html", "guide-choir-darling-square-hk.html", "guide-choir-darling-square.html", "guide-christmas-concert-hk.html", "guide-christmas-concert.html", "guide-community-connect-burwood-hk.html", "guide-community-connect-burwood.html", "guide-concession-cards-hk.html", "guide-concession-cards.html", "guide-csfa-hk.html", "guide-csfa.html", "guide-digital-hk.html", "guide-digital.html", "guide-disability-support-pension-hk.html", "guide-disability-support-pension.html", "guide-elder-abuse-hk.html", "guide-elder-abuse.html", "guide-election-desk-burwood-hk.html", "guide-election-desk-burwood.html", "guide-energy-rebate-hk.html", "guide-energy-rebate.html", "guide-english-georges-river-hk.html", "guide-english-georges-river.html", "guide-english-hk.html", "guide-english.html", "guide-fall-plan-hk.html", "guide-fall-plan.html", "guide-falls-hk.html", "guide-falls.html", "guide-family-mediation-hk.html", "guide-family-mediation.html", "guide-family-tax-benefit-hk.html", "guide-family-tax-benefit.html", "guide-festival-money-hk.html", "guide-festival-money.html", "guide-forms-help-redfern-smcs-hk.html", "guide-forms-help-redfern-smcs.html", "guide-forms-help-ultimo-cass-hk.html", "guide-forms-help-ultimo-cass.html", "guide-games-burwood-hk.html", "guide-games-burwood.html", "guide-gcaa-health-hk.html", "guide-gcaa-health.html", "guide-help-parents-home-care-hk.html", "guide-help-parents-home-care.html", "guide-help-parents-plan-ahead-hk.html", "guide-help-parents-plan-ahead.html", "guide-interpreter-hk.html", "guide-interpreter.html", "guide-learn-tech-hk.html", "guide-learn-tech.html", "guide-legal-planning-hk.html", "guide-legal-planning.html", "guide-lifeline-connect-hk.html", "guide-lifeline-connect.html", "guide-lifeline-hk.html", "guide-lifeline.html", "guide-lunar-new-year-hk.html", "guide-lunar-new-year.html", "guide-magic-of-christmas-hk.html", "guide-magic-of-christmas.html", "guide-mahjong-hk.html", "guide-mahjong.html", "guide-mandarin-computer-parramatta-hk.html", "guide-mandarin-computer-parramatta.html", "guide-medicare-safety-net-hk.html", "guide-medicare-safety-net.html", "guide-memory-worry-hk.html", "guide-memory-worry.html", "guide-mental-gp-plan-hk.html", "guide-mental-gp-plan.html", "guide-mental-support-hk.html", "guide-mental-support.html", "guide-mindful-mornings-hk.html", "guide-mindful-mornings.html", "guide-music-darling-square-hk.html", "guide-music-darling-square.html", "guide-mygov-chatswood-hk.html", "guide-mygov-chatswood.html", "guide-ndis-hk.html", "guide-ndis.html", "guide-new-aged-care-act-hk.html", "guide-new-aged-care-act.html", "guide-newly-arrived-waiting-hk.html", "guide-newly-arrived-waiting.html", "guide-nsw-energy-rebates-hk.html", "guide-nsw-energy-rebates.html", "guide-nsw-seniors-card-hk.html", "guide-nsw-seniors-card.html", "guide-nsw-spectacles-hk.html", "guide-nsw-spectacles.html", "guide-parental-leave-pay-hk.html", "guide-parental-leave-pay.html", "guide-parramatta-mandarin-ai-dec14-hk.html", "guide-parramatta-mandarin-ai-dec14.html", "guide-portrait.jpg", "guide-preschool-nsw-hk.html", "guide-preschool-nsw.html", "guide-public-dental-hk.html", "guide-public-dental.html", "guide-rent-assistance-hk.html", "guide-rent-assistance.html", "guide-rental-help-hk.html", "guide-rental-help.html", "guide-scam-help-hk.html", "guide-scam-help.html", "guide-school-help-hk.html", "guide-school-help.html", "guide-school-travel-hk.html", "guide-school-travel.html", "guide-seniors-transport-hk.html", "guide-seniors-transport.html", "guide-services-australia-burwood-hk.html", "guide-services-australia-burwood.html", "guide-settlement-burwood-hk.html", "guide-settlement-burwood.html", "guide-social-circle-hk.html", "guide-social-circle.html", "guide-support-at-home-hk.html", "guide-support-at-home.html", "guide-tea-chat-ultimo-hk.html", "guide-tea-chat-ultimo.html", "guide-tech-assist-burwood-hk.html", "guide-tech-assist-burwood.html", "guide-techie-surry-hills-hk.html", "guide-techie-surry-hills.html", "guide-toll-relief-hk.html", "guide-toll-relief.html", "guide-visitor-companion-hk.html", "guide-visitor-companion.html", "guide-wednesday-hk.html", "guide-wednesday.html", "guide-wellness-travel-hk.html", "guide-wellness-travel.html", "guide-west-ryde-dementia-cantonese-jan19-hk.html", "guide-west-ryde-dementia-cantonese-jan19.html", "guide-youth-allowance-hk.html", "guide-youth-allowance.html", "happy-player.css", "happy-player.js", "happy-time-hk.html", "happy-time.css", "happy-time.html", "happy-time.js", "header-v4.css", "home-layout.css", "home-v7.css", "home-v7.js", "icon-192-hm.png", "icon-512-hm.png", "index-hk.html", "index.html", "install-hk.html", "install.html", "loan-demo-hk.html", "loan-demo.html", "loan-inbox-hk.html", "loan-inbox.html", "loan-records-hk.html", "loan-records.html", "manifest-hk.webmanifest", "manifest.webmanifest", "notifications.js", "parents-arrival-hk.html", "parents-arrival.html", "park.jpg", "partner-hk.html", "partner.html", "program-reminders-hk.html", "program-reminders.css", "program-reminders.html", "program-reminders.js", "qr-hk.html", "qr.html", "referrals.css", "referrals.js", "research.html", "share-happy-time-bring-a-plate-hk.html", "share-happy-time-bring-a-plate.html", "share-happy-time-laixin-01-hk.html", "share-happy-time-laixin-01.html", "share-happy-time-sanjuban-sydney-xmas-hk.html", "share-happy-time-sanjuban-sydney-xmas.html", "share-happy-time-sports-dishes-01-hk.html", "share-happy-time-sports-dishes-01.html", "share-happy-time-xiaopin-duikougong-hk.html", "share-happy-time-xiaopin-duikougong.html", "share-happy-time-yum-cha-hk.html", "share-happy-time-yum-cha.html", "style.css", "title-font.css", "welcome.js", "wm-biaozhun-hk-2.svg", "wm-biaozhun-hk-hm.svg", "wm-biaozhun-hk.svg", "wm-biaozhun-sc-hm.svg", "wm-biaozhun-sc.svg", "wm-dazi-hm.svg", "wm-dazi.svg", "wm-fanti-2.svg", "wm-fanti-hm.svg", "wm-fanti.svg", "wm-finder-ding-framed2.svg", "wm-finder-hk.svg", "wm-finder-sc.svg", "wm-finder-white-hm.svg", "wm-jianti-hm.svg", "wm-jianti.svg", "wm-title-hk-2.svg", "wm-title-hk-hm2.svg", "wm-title-hk.svg", "wm-title-sc-hm2.svg", "wm-title-sc.svg", "wm-verb-gei-hk-2.svg", "wm-verb-gei-hk-hm.svg", "wm-verb-gei-hk.svg", "wm-verb-gei-hm.svg", "wm-verb-gei.svg", "wm-verb-sou-hm.svg", "wm-verb-sou.svg", "wm-verb-ting-hk-2.svg", "wm-verb-ting-hk-hm.svg", "wm-verb-ting-hk.svg", "wm-verb-ting-hm.svg", "wm-verb-ting.svg", "wm-verb-zhao-hm.svg", "wm-verb-zhao.svg", "about-v2.css?v=4", "header-v4.css?v=15", "finder-entry.js?v=2", "style.css?v=20261210b", "home-layout.css?v=unified-brand-v6", "app.js?v=20261210b", "welcome.js?v=6", "bulletin.css?v=4", "bulletin.js?v=20261210b", "bulletin-share.css?v=20261210b", "bulletin-share.js?v=20261210b", "happy-time.css?v=xiang-color", "home-v7.css?v=20261214-brief4", "home-v7.js?v=20261214-brief4", "cal-age-pension-talk-chatswood-hk.ics", "cal-age-pension-talk-chatswood.ics", "cal-chinese-painting-ultimo-hk.ics", "cal-chinese-painting-ultimo.ics", "cal-fan-painting-ryde-hk.ics", "cal-fan-painting-ryde.ics", "cal-flower-lantern-eastwood-hk.ics", "cal-flower-lantern-eastwood.ics", "cal-goat-calligraphy-eastwood-hk.ics", "cal-goat-calligraphy-eastwood.ics", "cal-heat-relief-movies-hurstville-hk.ics", "cal-heat-relief-movies-hurstville.ics", "cal-lunar-new-year-hurstville-hk.ics", "cal-lunar-new-year-hurstville.ics", "cal-mahjong-green-square-hk.ics", "cal-mahjong-green-square.ics", "cal-medicare-mandarin-chatswood-hk.ics", "cal-medicare-mandarin-chatswood.ics", "cal-paper-quilling-west-ryde-hk.ics", "cal-paper-quilling-west-ryde.ics", "cal-sydney-lunar-streets-hk.ics", "cal-sydney-lunar-streets.ics", "cal-tea-ceremony-ryde-hk.ics", "cal-tea-ceremony-ryde.ics", "cal-tech-help-burwood-hk.ics", "cal-tech-help-burwood.ics", "cal-tech-savvy-cantonese-chatswood-hk.ics", "cal-tech-savvy-cantonese-chatswood.ics", "cal-west-ryde-dementia-mandarin-jan12-hk.ics", "cal-west-ryde-dementia-mandarin-jan12.ics", "guide-age-pension-talk-chatswood-hk.html", "guide-age-pension-talk-chatswood.html", "guide-chinese-painting-ultimo-hk.html", "guide-chinese-painting-ultimo.html", "guide-fan-painting-ryde-hk.html", "guide-fan-painting-ryde.html", "guide-flower-lantern-eastwood-hk.html", "guide-flower-lantern-eastwood.html", "guide-goat-calligraphy-eastwood-hk.html", "guide-goat-calligraphy-eastwood.html", "guide-heat-relief-movies-hurstville-hk.html", "guide-heat-relief-movies-hurstville.html", "guide-lunar-new-year-hurstville-hk.html", "guide-lunar-new-year-hurstville.html", "guide-mahjong-green-square-hk.html", "guide-mahjong-green-square.html", "guide-medicare-mandarin-chatswood-hk.html", "guide-medicare-mandarin-chatswood.html", "guide-paper-quilling-west-ryde-hk.html", "guide-paper-quilling-west-ryde.html", "guide-sydney-lunar-streets-hk.html", "guide-sydney-lunar-streets.html", "guide-tea-ceremony-ryde-hk.html", "guide-tea-ceremony-ryde.html", "guide-tech-help-burwood-hk.html", "guide-tech-help-burwood.html", "guide-tech-savvy-cantonese-chatswood-hk.html", "guide-tech-savvy-cantonese-chatswood.html", "guide-west-ryde-dementia-mandarin-jan12-hk.html", "guide-west-ryde-dementia-mandarin-jan12.html"];
self.addEventListener('push', event => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch {}
  const home = new URL('index.html', self.registration.scope);
  let target = home;
  try {
    const url = new URL(data.url, home);
    if (url.origin === home.origin && url.pathname.startsWith(new URL(self.registration.scope).pathname)) target = url;
  } catch {}
  event.waitUntil(self.registration.showNotification(data.title || '生活指南活動提醒', {
    body: data.body || '打開生活指南查看活動。', icon: 'icon-192-hm.png', badge: 'icon-192-hm.png',
    tag: data.tag || 'guide-update', data: {url: target.href}
  }));
});
self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow(event.notification.data.url));
});
const STARTUP = ['index.html', 'index-hk.html', 'style.css', 'app.js', 'notifications.js', 'brand-logo-hm.svg', 'icon-192-hm.png', 'icon-512-hm.png'];
self.addEventListener('install', event => {
  const fresh = STARTUP.map(path => new Request(new URL(path, self.registration.scope), {cache: 'reload'}));
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(fresh)).then(() => self.skipWaiting()));
});
let warming;
self.addEventListener('message', event => {
  if (event.data?.type !== 'warm-guide-cache') return;
  if (!warming) {
    warming = caches.open(CACHE).then(cache => Promise.allSettled(CORE.map(async path => {
      if (!await cache.match(path)) await cache.add(path);
    }))).finally(() => { warming = null; });
  }
  event.waitUntil(warming);
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('dingge-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;  // 统计脚本等外部请求不管
  if (/\/(?:bulletin-\d{8}(?:-voice\d+)?|home-brief-\d{8}-\d+(?:-wx1)?|guide-mygov-forgot-password)\.mp3$/.test(url.pathname)) return; // Stream audio with the browser's native Range handling.
  if (url.pathname.endsWith('/bulletin-data.json')) {
    event.respondWith(bulletinLatest(req));
    return;
  }
  const fresh = req.mode === 'navigate' || /\.(html|js|css|ics|webmanifest)$/.test(url.pathname) || url.pathname.endsWith('/');
  event.respondWith(fresh ? networkFirst(req) : cacheFirst(req));
});
async function bulletinLatest(req) {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(req, {cache:'no-cache'});
    if (res.ok) {
      try { await cache.put(req, res.clone()); } catch {}
      return res;
    }
  } catch {}
  return (await cache.match(req, {ignoreSearch:true})) || new Response('', {status:503});
}
async function networkFirst(req) {
  const cache = await caches.open(CACHE);
  try {
    // Force revalidation even when a previous release sent a long HTTP-cache lifetime.
    const res = await fetch(req, {cache: 'no-cache'});
    if (res && res.ok) {
      try { await cache.put(req, res.clone()); } catch {}
    }
    return res;
  } catch (error) {
    const hit = await cache.match(req, {ignoreSearch: true});
    if (hit) return hit;
    if (req.mode === 'navigate') {
      const isTraditional = new URL(req.url).pathname.endsWith('/index-hk.html');
      const home = await cache.match(isTraditional ? 'index-hk.html' : 'index.html');
      if (home) return home;
    }
    throw error;
  }
}
async function cacheFirst(req) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(req, {ignoreSearch: true});
  if (hit) return hit;
  const res = await fetch(req);
  if (res && res.ok) cache.put(req, res.clone());
  return res;
}
