
const traditional = document.documentElement.lang === "zh-Hant";
const tr = (sc, tc) => traditional ? tc : sc;
const main = document.querySelector("main");
const header = document.querySelector("header");
header.className = "guide-header";
const inner = document.createElement("div");
inner.className = "header-inner";
inner.append(...header.childNodes);
header.append(inner);
const hero = document.createElement("div");
hero.className = "hero";
const heroCopy = document.createElement("div");
heroCopy.className = "hero-copy";
const heading = main.querySelector("h1");
if (document.body.dataset.happySingle) {
  heroCopy.innerHTML = `<p class="hero-series">${tr("开心时光","開心時光")}</p>`;
}
heroCopy.insertAdjacentHTML("beforeend", `<p class="hero-slogan">${tr("听个笑话，开心一下。","聽個笑話，開心一下。")}</p><p class="hero-purpose">${tr("原创逗乐音频，点开就能听。","原創逗樂音頻，點開就能聽。")}</p>`);
if (document.body.dataset.happySingle) heroCopy.append(heading);
else heroCopy.prepend(heading);
hero.append(heroCopy);
hero.insertAdjacentHTML("beforeend", '<div class="radio" aria-hidden="true"><span class="speaker"><span class="signal"><i></i><i></i><i></i></span></span><span class="knob"></span></div>');
main.prepend(hero);
const toolbar = document.createElement("div");
toolbar.className = "library-actions";
toolbar.innerHTML = `<label class="continuous-label"><input id="continuous" type="checkbox" role="switch">${tr("连续播放","連續播放")}</label><button class="library-open" type="button" aria-haspopup="dialog">${tr("节目单","節目單")}</button>`;
hero.after(toolbar);
if (document.body.dataset.happySingle) toolbar.hidden = true;
let cardIndex = 0;
for (const card of main.querySelectorAll("article")) {
  const audio = card.querySelector("audio");
  const title = card.querySelector("h3");
  const metadata = card.querySelector("p");
  card.id = audio.getAttribute("src").split("/").pop().replace(".mp3","");
  const number = ++cardIndex;
  const seconds = [...metadata.textContent.matchAll(/(\d+)\s*(?:分|秒)/g)].map(m => Number(m[1]));
  const duration = seconds.length === 1 ? `0:${String(seconds[0]).padStart(2,"0")}` : `${seconds[0]}:${String(seconds[1]).padStart(2,"0")}`;
  const row = document.createElement("div");
  row.className = "episode-row";
  const summary = document.createElement("div");
  summary.append(title, metadata);
  row.append(summary);
  row.insertAdjacentHTML("beforeend", `<button class="listen" type="button" aria-controls="playback-${number}" aria-expanded="false"></button>`);
  card.prepend(row);
  card.insertAdjacentHTML("beforeend", `<div class="playback" id="playback-${number}" hidden>
    <div class="readout"><span class="status" role="status"></span><span class="time" data-duration="${duration}"></span></div>
    <input class="progress" type="range" min="0" step=".1" aria-label="${tr("播放进度","播放進度")}">
    <div class="seek-buttons"><button type="button" data-seek="-15">${tr("后退","後退")} 15 秒</button><button type="button" data-seek="15">${tr("快进","快進")} 15 秒</button></div></div>
    <div class="episode-footer"><span class="listen-count"></span><button class="share-episode" type="button">${tr("转发这集","轉發這集")}</button></div>`);
  audio.removeAttribute("controls");
}
document.body.insertAdjacentHTML("beforeend", `
<dialog class="library" aria-labelledby="library-title"><div class="library-inner">
<div class="library-head"><h2 id="library-title">${tr("节目单","節目單")}</h2><form method="dialog"><button autofocus>${tr("关闭","關閉")}</button></form></div><ul class="library-list"></ul></div></dialog>
<dialog class="library" id="share-dialog" aria-labelledby="share-title"><div class="library-inner">
<div class="library-head"><h2 id="share-title">开心时光</h2><form method="dialog"><button autofocus>${tr("关闭","關閉")}</button></form></div>
<p class="share-slogan">${tr("听个笑话，开心一下。","聽個笑話，開心一下。")}</p>
<p class="share-purpose">${tr("原创逗乐音频，点开就能听。","原創逗樂音頻，點開就能聽。")}</p>
<h3 id="share-episode-name"></h3><p id="share-description"></p>
<div class="wechat-preview"><div><strong class="card-title"></strong><p class="card-description"></p><small>dingge-guide.pages.dev</small></div><img class="card-cover" alt=""></div>
<div class="share-actions"><a id="share-open" class="happy-time-back">${tr("打开收听页","開啟收聽頁")}</a><button type="button" id="copy-link">${tr("复制链接","複製連結")}</button></div>
<details class="share-other"><summary>${tr("复制链接等其他方式","複製連結等其他方式")}</summary><label for="share-link">${tr("这集的链接","這集的連結")}</label><input id="share-link" readonly></details><p id="share-status" role="status"></p></div></dialog>`);
const hk = document.documentElement.lang === "zh-Hant";
const labels = hk ? {
  ready: "點此收聽", pause: "暫停", resume: "繼續收聽", replay: "再聽一次",
  loading: "載入中…", playing: "正在播放", paused: "已暫停", ended: "已播完",
  retry: "重試", error: "音訊暫時無法播放，請重試。"
} : {
  ready: "点此收听", pause: "暂停", resume: "继续收听", replay: "再听一次",
  loading: "加载中…", playing: "正在播放", paused: "已暂停", ended: "已播完",
  retry: "重试", error: "音频暂时无法播放，请重试。"
};
const cards = [...document.querySelectorAll(".happy-time-episode")];
let selected;
let action = 0;
let pageStopped = false;
const pageMedia = () => document.querySelectorAll('audio, video');
function stopPageMedia() {
  pageStopped = true;
  action++;
  pageMedia().forEach(media => { if (!media.paused) media.pause(); });
  selected?.dispatchEvent(new Event('playerchange'));
}
window.addEventListener('pagehide', stopPageMedia);
document.addEventListener('visibilitychange', () => { if (document.hidden) stopPageMedia(); });
document.addEventListener('play', event => {
  if (!(event.target instanceof HTMLMediaElement) || event.target.paused) return;
  if (document.hidden) { event.target.pause(); return; }
  if (event.target.tagName === 'VIDEO') pageStopped = true;
  pageMedia().forEach(media => { if (media !== event.target && !media.paused) media.pause(); });
}, true);

function clock(seconds) {
  const value = Math.floor(seconds || 0);
  return `${Math.floor(value / 60)}:${String(value % 60).padStart(2, "0")}`;
}

for (const card of cards) {
  const audio = card.querySelector("audio");
  const listen = card.querySelector(".listen");
  const panel = card.querySelector(".playback");
  const status = card.querySelector(".status");
  const progress = card.querySelector(".progress");
  const time = card.querySelector(".time");
  const seekButtons = [...card.querySelectorAll("[data-seek]")];
  const title = card.querySelector("h3").textContent;
  const durationText = time.dataset.duration;
  const [minutes, seconds] = durationText.split(":").map(Number);
  const displayedDuration = minutes * 60 + seconds;
  let failed = false;
  let loading = false;

  function render() {
    const active = selected === card;
    const playing = active && !audio.paused && !audio.ended;
    const label = failed ? labels.retry : playing ? labels.pause :
      audio.ended ? labels.replay : audio.currentTime ? labels.resume : labels.ready;
    listen.textContent = label;
    listen.setAttribute("aria-label", `${label} ${title}`);
    listen.setAttribute("aria-expanded", active);
    panel.hidden = !active;
    card.classList.toggle("active", active);
    card.classList.toggle("playing", playing && !loading);
    const nextStatus = failed ? labels.error : loading ? labels.loading : playing ?
      labels.playing : audio.ended ? labels.ended : audio.currentTime ? labels.paused : "";
    if (status.textContent !== nextStatus) status.textContent = nextStatus;
  }

  function syncProgress() {
    const canSeek = Number.isFinite(audio.duration) && audio.duration > 0;
    progress.disabled = !canSeek;
    for (const button of seekButtons) button.disabled = !canSeek;
    progress.max = canSeek ? audio.duration : 0;
    progress.value = audio.currentTime;
    const elapsed = audio.ended ? displayedDuration : Math.min(audio.currentTime, displayedDuration);
    const value = `${clock(elapsed)} / ${durationText}`;
    time.textContent = value;
    progress.setAttribute("aria-valuetext", value);
  }

  listen.addEventListener("click", async () => {
    if (document.hidden) return;
    pageStopped = false;
    const request = ++action;
    if (selected === card && !audio.paused && !audio.ended) {
      loading = false;
      audio.pause();
      render();
      return;
    }
    const previous = selected;
    selected = card;
    if (previous && previous !== card) {
      previous.querySelector("audio").pause();
      previous.dispatchEvent(new Event("playerchange"));
    }
    if (failed) audio.load();
    failed = false;
    loading = true;
    const playback = audio.play();
    render();
    try {
      await playback;
    } catch (error) {
      if (request === action && error.name !== "AbortError") failed = true;
    } finally {
      if (request === action || selected !== card) {
        loading = false;
        render();
      }
    }
  });
  card.addEventListener("playerchange", () => {
    loading = false;
    render();
  });
  for (const event of ["playing", "pause", "ended", "error"]) {
    audio.addEventListener(event, () => {
      loading = false;
      if (event === "error") failed = true;
      render();
    });
  }
  for (const event of ["loadedmetadata", "durationchange", "timeupdate", "seeking"]) {
    audio.addEventListener(event, syncProgress);
  }
  progress.addEventListener("input", () => { audio.currentTime = Number(progress.value); });
  for (const button of seekButtons) {
    button.addEventListener("click", () => {
      audio.currentTime = Math.min(audio.duration, Math.max(0, audio.currentTime + Number(button.dataset.seek)));
      syncProgress();
    });
  }
  audio.addEventListener("ended", () => {
    if (pageStopped || document.hidden || !document.querySelector("#continuous").checked || selected !== card) return;
    const next = cards[cards.indexOf(card) + 1];
    if (next) {
      next.querySelector(".listen").click();
      next.scrollIntoView({block: "nearest"});
    }
  });
  render();
  syncProgress();
}

const size = document.querySelector("#size");
const sizeKey = "happy-time-preview-large";
function setLarge(large) {
  document.documentElement.classList.toggle("large", large);
  size.setAttribute("aria-pressed", large);
}
try { setLarge(localStorage.getItem(sizeKey) === "true"); } catch {}
size.addEventListener("click", () => {
  const large = size.getAttribute("aria-pressed") !== "true";
  setLarge(large);
  try { localStorage.setItem(sizeKey, String(large)); } catch {}
});

const library = document.querySelector(".library");
const libraryOpen = document.querySelector(".library-open");
const libraryList = document.querySelector(".library-list");
libraryOpen.addEventListener("click", () => library.showModal());

for (const card of cards) {
  const entry = document.createElement("li");
  const choice = document.createElement("button");
  const details = document.createElement("small");
  const listen = card.querySelector(".listen");
  choice.type = "button";
  choice.className = "library-choice";
  choice.textContent = card.querySelector("h3").textContent;
  details.textContent = card.querySelector(".episode-row p").textContent;
  choice.append(details);
  entry.append(choice);
  libraryList.append(entry);
  choice.addEventListener("click", () => {
    library.close();
    listen.focus({preventScroll: true});
    const player = card.querySelector("audio");
    if (player.paused || player.ended) listen.click();
    card.scrollIntoView({block: "center"});
  });
}



const continuous = document.querySelector("#continuous");
const countsEndpoint = "https://dingge-happy-counts.elder-guide-notifications.workers.dev/counts";
let counts = null;
function showCounts() {
  for (const card of cards) {
    const value = counts && counts[card.id];
    card.querySelector(".listen-count").textContent = value === undefined || value === null ?
      (hk ? "收聽次數暫不可用" : "收听次数暂不可用") :
      (hk ? `已收聽 ${value} 次` : `已收听 ${value} 次`);
  }
}
async function updateCounts(play) {
  try {
    const response = await fetch(countsEndpoint, play ? {
      method: "POST", headers: {"Content-Type": "application/json"},
      body: JSON.stringify(play)
    } : {cache: "no-store"});
    if (!response.ok) throw new Error("Counts unavailable");
    const result = await response.json();
    counts = Object.fromEntries(Object.entries(result.counts).map(([id, total]) => [id, Math.max(total, counts?.[id] || 0)]));
    showCounts();
    return true;
  } catch {
    showCounts();
    return false;
  }
}
updateCounts();
for (const card of cards) {
  const audio = card.querySelector("audio");
  let heard = 0;
  let token = crypto.randomUUID();
  let counted = false;
  let lastTime;
  let lastWall;
  // 访问统计（Umami）：记开始播放和播完，只记集名，不记个人信息
  let v7Counted = false;
  audio.addEventListener("playing", () => { if (!v7Counted) { v7Counted = true; try { window.umami && window.umami.track("开心时光-播放", {集: title}); } catch {} } });
  audio.addEventListener("ended", () => { try { window.umami && window.umami.track("开心时光-播完", {集: title}); } catch {} v7Counted = false; });
  audio.addEventListener("playing", () => {
    lastTime = audio.currentTime;
    lastWall = performance.now();
  });
  audio.addEventListener("seeking", () => { lastTime = undefined; });
  audio.addEventListener("seeked", () => {
    lastTime = audio.currentTime;
    lastWall = performance.now();
  });
  audio.addEventListener("timeupdate", () => {
    const now = performance.now();
    const mediaDelta = audio.currentTime - lastTime;
    const wallDelta = (now - lastWall) / 1000;
    if (!audio.seeking && lastTime !== undefined && mediaDelta > 0 &&
        mediaDelta <= wallDelta * audio.playbackRate + .3) {
      heard += Math.min(mediaDelta / audio.playbackRate, wallDelta);
    }
    lastTime = audio.currentTime;
    lastWall = now;
    if (heard >= 10 && !counted) {
      counted = true;
      const play = {id: card.id, token};
      updateCounts(play).then(saved => {
        if (!saved) setTimeout(() => updateCounts(play), 3000);
      });
    }
  });
  audio.addEventListener("ended", () => {
    token = crypto.randomUUID();
    heard = 0;
    counted = false;
    lastTime = undefined;
  });
}
showCounts();
const shareDialog = document.querySelector("#share-dialog");
const shareLink = document.querySelector("#share-link");
const shareStatus = document.querySelector("#share-status");
let shareTitle = "";
let shareDescription = "";
const shareCards = [...cards];
for (const feature of main.querySelectorAll('.happy-time-video')) {
  if (!feature.querySelector('audio[src="happy-time-grandpas-fish.mp3"]')) continue;
  feature.id = "happy-time-grandpas-fish";
  feature.dataset.description = feature.previousElementSibling?.textContent.trim() || "";
  const action = document.createElement("div");
  action.className = "episode-footer";
  const button = document.createElement("button");
  button.type = "button";
  button.className = "share-episode";
  button.textContent = tr("转发这集","轉發這集");
  action.append(button);
  feature.append(action);
  shareCards.push(feature);
}
for (const card of shareCards) {
  // On the full list, show forwarding only after this episode has been opened.
  if (!document.body.dataset.happySingle) {
    const shareButton = card.querySelector(".share-episode");
    shareButton.hidden = true;
    const reveal = event => { if (!shareButton.contains(event.target)) shareButton.hidden = false; };
    card.addEventListener("click", reveal);
    for (const media of card.querySelectorAll("audio,video")) media.addEventListener("play", reveal);
  }
  card.querySelector(".share-episode").addEventListener("click", async () => {
    const url = new URL(`share-${card.id}${hk ? "-hk" : ""}.html`, 'https://dingge-guide.pages.dev/');
    shareLink.value = url.href;
    shareTitle = `${tr("开心时光","開心時光")}｜${card.querySelector("h3").textContent}`;
    shareDescription = card.dataset.description || "";
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({title: shareTitle, url: url.href});
        return;
      } catch (error) {
        if (error?.name === "AbortError") return;
      }
    }
    document.querySelector("#share-title").textContent = tr("开心时光", "開心時光");
    document.querySelector("#share-episode-name").textContent = card.querySelector("h3").textContent;
    document.querySelector("#share-description").textContent = shareDescription;
    document.querySelector("#share-open").href = url.href;
    for (const title of document.querySelectorAll(".card-title")) title.textContent = shareTitle;
    for (const description of document.querySelectorAll(".card-description")) description.textContent = tr("听个笑话，开心一下。原创逗乐音频，点开就能听。","聽個笑話，開心一下。原創逗樂音頻，點開就能聽。") + shareDescription;
    for (const image of document.querySelectorAll(".card-cover")) {
      image.src = card.id === "happy-time-grandpas-fish" ? "icon-512-hm.png" : `happy-slogan-${card.id}${hk ? "-hk" : ""}.png`;
      image.alt = shareTitle;
    }
    document.querySelector(".share-other").open = false;
    shareStatus.textContent = tr("无法打开系统分享，可复制链接。","無法開啟系統分享，可複製連結。");
    if (!shareDialog.open) shareDialog.showModal();
  });
}
document.querySelector("#copy-link").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(shareLink.value);
    shareStatus.textContent = hk ? "已複製連結" : "已复制链接";
  } catch {
    document.querySelector(".share-other").open = true;
    shareLink.focus();
    shareLink.select();
    shareStatus.textContent = hk ? "請複製上方已選取的連結" : "请复制上方已选取的链接";
  }
});
function locateEpisode() {
  const target = cards.find(card => "#" + card.id === location.hash);
  if (!target) return;
  target.querySelector(".listen").focus({preventScroll: true});
  target.scrollIntoView({block: "center"});
}
window.addEventListener("hashchange", locateEpisode);
window.addEventListener("load", () => requestAnimationFrame(locateEpisode));
locateEpisode();

// Keep the selected episode when switching between simplified and traditional.
document.querySelector("#language").addEventListener("click", event => {
  if (!location.hash) return;
  const link = new URL(event.currentTarget.href);
  link.hash = location.hash;
  event.currentTarget.href = link.href;
});
