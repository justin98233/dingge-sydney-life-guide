"use strict";
const hk = document.documentElement.lang === "zh-Hant";
const t = (sc, tc) => hk ? tc : sc;
const apiBase = "https://elder-guide-reminders.elder-guide-notifications.workers.dev/programs";
const storageKey = "dingge-programs-v1";
const dialog = document.querySelector("#settings");
const form = document.querySelector("#preferences");
const feedback = document.querySelector("#feedback");
const formStatus = document.querySelector("#form-status");
const connection = document.querySelector("#connection");
let credentials = {};
let preferences = {channels: [], frequency: "daily", hour: 9, lang: hk ? "hk" : "sc"};
let enrolled = false;
let subscription;
let registration;
let config;
let supported = false;

function storeCredentials() {
  localStorage.setItem(storageKey, JSON.stringify(credentials));
}
async function api(path, body) {
  const response = await fetch(apiBase + path, {
    method: "POST", headers: {"Content-Type": "application/json"},
    body: JSON.stringify({token: credentials.token, subscription: subscription?.toJSON(), ...body}),
    signal: AbortSignal.timeout(20000)
  });
  const result = await response.json();
  if (!response.ok) throw Object.assign(new Error(result.error || "Request failed"), {status: response.status});
  return result;
}
function name(channel) {
  return channel === "news" ? t("世界新闻联播", "世界新聞聯播") : t("开心时光", "開心時光");
}
function render() {
  const names = preferences.channels.map(name).join("、");
  document.querySelector("#summary").textContent = names ?
    names + " · " + (preferences.frequency === "daily" ?
      t(`每天 ${String(preferences.hour).padStart(2, "0")}:00 汇总（悉尼时间）`, `每天 ${String(preferences.hour).padStart(2, "0")}:00 匯總（悉尼時間）`) :
      t("有新一期就提醒", "有新一期就提醒")) :
    enrolled ? t("栏目提醒已关闭。", "欄目提醒已關閉。") : t("这部手机还没订阅栏目提醒。", "這部手機還沒訂閱欄目提醒。");
  document.querySelector("#cancel").hidden = !names;
  document.querySelector("#edit").textContent = names ? t("修改订阅", "修改訂閱") : t("选择我要的提醒", "選擇我要的提醒");
  document.querySelector("#phone-test").hidden = !enrolled;
  document.querySelector("#verify-cancel").hidden = !enrolled || Boolean(names);
  for (const button of document.querySelectorAll("[data-test]")) button.disabled = !preferences.channels.includes(button.dataset.test);
  document.querySelector("#pilot-field").hidden = enrolled;
  document.querySelector(".save").textContent = enrolled ? t("保存手机提醒设置", "儲存手機提醒設定") : t("开启手机提醒", "開啟手機提醒");
}
function openSettings(channel) {
  for (const value of ["news", "happy"]) form.elements[value].checked = preferences.channels.includes(value) || value === channel;
  form.elements.frequency.value = preferences.frequency;
  form.elements.hour.value = preferences.hour;
  form.elements.pilotCode.value = credentials.pilotCode || "";
  document.querySelector("#hour-row").hidden = preferences.frequency !== "daily";
  formStatus.textContent = "";
  dialog.showModal();
}
for (const button of document.querySelectorAll("[data-subscribe]")) button.addEventListener("click", () => openSettings(button.dataset.subscribe));
document.querySelector("#edit").addEventListener("click", () => openSettings());
document.querySelector("#close").addEventListener("click", () => dialog.close());
form.addEventListener("change", () => {
  document.querySelector("#hour-row").hidden = form.elements.frequency.value !== "daily";
});
function errorText(error) {
  if (error.status === 403) return t("测试码不正确，或试点已绑定另一部手机。请核对测试码。", "測試碼不正確，或試點已綁定另一部手機。請核對測試碼。");
  if (error.status === 409) return t("这部手机的管理凭证不一致，请告诉我，先保留现有订阅。", "這部手機的管理憑證不一致，請告訴我，先保留現有訂閱。");
  if (error.status === 429) return t("操作较快，请过几秒再试。", "操作較快，請過幾秒再試。");
  if (error.status === 410) return t("手机订阅已失效，请重新开启提醒。", "手機訂閱已失效，請重新開啟提醒。");
  if (error.name === "NotAllowedError") return t("尚未允许通知。请在 iPhone 通知设置里允许指南通知，再回来重试。", "尚未允許通知。請在 iPhone 通知設定裏允許指南通知，再回來重試。");
  return t("未能确认操作结果，请联网后重试。", "未能確認操作結果，請連網後重試。");
}
form.addEventListener("submit", async event => {
  event.preventDefault();
  if (!supported) {
    formStatus.textContent = t("请从 iPhone 主屏幕的指南图标打开这个页面，再开启通知。", "請從 iPhone 主屏幕的指南圖示開啟這個頁面，再開啟通知。");
    return;
  }
  const channels = ["news", "happy"].filter(channel => form.elements[channel].checked);
  if (!channels.length) {
    formStatus.textContent = t("请至少选一个栏目；关闭后可用「取消栏目提醒」。", "請至少選一個欄目；關閉後可用「取消欄目提醒」。");
    return;
  }
  if (!enrolled && !/^[0-9]{8}$/.test(form.elements.pilotCode.value.trim())) {
    formStatus.textContent = t("请输入8位手机测试码。", "請輸入8位手機測試碼。");
    return;
  }
  const button = form.querySelector("[type=submit]");
  button.disabled = true;
  try {
    if (Notification.permission !== "granted") {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") throw Object.assign(new Error("Permission"), {name: "NotAllowedError"});
    }
    if (!subscription) {
      const decoded = atob(config.publicKey.replace(/-/g, "+").replace(/_/g, "/"));
      subscription = await registration.pushManager.subscribe({userVisibleOnly: true, applicationServerKey: Uint8Array.from(decoded, char => char.charCodeAt(0))});
    }
    credentials.pilotCode = form.elements.pilotCode.value.trim() || credentials.pilotCode;
    storeCredentials();
    const result = await api("/subscribe", {
      pilotCode: credentials.pilotCode,
      preferences: {channels, frequency: form.elements.frequency.value, hour: Number(form.elements.hour.value), lang: hk ? "hk" : "sc"}
    });
    preferences = result.preferences;
    enrolled = result.enrolled;
    render();
    dialog.close();
    feedback.textContent = t("手机订阅已保存。下面可以分别发送测试提醒。", "手機訂閱已儲存。下面可以分別傳送測試提醒。");
  } catch (error) { formStatus.textContent = errorText(error); }
  finally { button.disabled = false; }
});
document.querySelector("#cancel").addEventListener("click", async event => {
  const button = event.currentTarget;
  button.disabled = true;
  try {
    const result = await api("/cancel");
    preferences = result.preferences;
    enrolled = result.enrolled;
    render();
    feedback.textContent = t("两个栏目的提醒已关闭，活动提醒单独保留。可以点下面的按钮验证后台已停止。", "兩個欄目的提醒已關閉，活動提醒單獨保留。可以點下面的按鈕驗證後台已停止。");
  } catch (error) { feedback.textContent = errorText(error); }
  finally { button.disabled = false; }
});
for (const button of document.querySelectorAll("[data-test]")) button.addEventListener("click", async () => {
  button.disabled = true;
  try {
    const result = await api("/test", {channel: button.dataset.test});
    document.querySelector("#test-status").textContent = result.sent ?
      t("通知服务已接受这条测试提醒。请回到手机桌面或锁屏，确认是否收到。", "通知服務已接受這條測試提醒。請回到手機桌面或鎖屏，確認是否收到。") :
      t("这个栏目已关闭，后台没有发送提醒。", "這個欄目已關閉，後台沒有傳送提醒。");
  } catch (error) { document.querySelector("#test-status").textContent = errorText(error); }
  finally { render(); }
});
document.querySelector("#verify-cancel").addEventListener("click", async event => {
  const button = event.currentTarget;
  button.disabled = true;
  try {
    const news = await api("/test", {channel: "news"});
    const happy = await api("/test", {channel: "happy"});
    document.querySelector("#test-status").textContent = !news.sent && !happy.sent ?
      t("后台已确认两个栏目都停止发送。", "後台已確認兩個欄目都停止傳送。") :
      t("当前设置仍有开启的栏目，请重新读取设置。", "目前設定仍有開啟的欄目，請重新讀取設定。");
  } catch (error) { document.querySelector("#test-status").textContent = errorText(error); }
  finally { button.disabled = false; }
});
async function initialize() {
  for (const button of document.querySelectorAll("[data-subscribe],#edit")) button.disabled = true;
  try {
    credentials = JSON.parse(localStorage.getItem(storageKey) || "{}");
    if (!/^[a-f0-9]{64}$/.test(credentials.token || "")) {
      credentials.token = Array.from(crypto.getRandomValues(new Uint8Array(32)), byte => byte.toString(16).padStart(2, "0")).join("");
      storeCredentials();
    }
    const fromLink = new URLSearchParams(location.hash.slice(1)).get("pilot");
    if (/^[0-9]{8}$/.test(fromLink || "")) {
      credentials.pilotCode = fromLink;
      storeCredentials();
      history.replaceState(null, "", location.pathname + location.search);
    }
    config = await fetch(apiBase + "/config", {cache: "no-store", signal: AbortSignal.timeout(15000)}).then(response => {
      if (!response.ok) throw Error("Config unavailable");
      return response.json();
    });
    if (!config.ready) throw Error("Not ready");
    const ios = /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
    if (/MicroMessenger/i.test(navigator.userAgent) || (ios && !standalone)) {
      document.querySelector("#install-help").hidden = false;
      connection.textContent = t("请从主屏幕的指南图标打开，才能开启 iPhone 通知。", "請從主屏幕的指南圖示開啟，才能開啟 iPhone 通知。");
      render();
      return;
    }
    if (!ios) {
      connection.textContent = t("这轮先用 iPhone 测试，请从手机桌面的指南图标打开。", "這輪先用 iPhone 測試，請從手機桌面的指南圖示開啟。");
      render();
      return;
    }
    if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) throw Error("Unsupported browser");
    await navigator.serviceWorker.register("sw.js", {scope: "./"});
    registration = await Promise.race([navigator.serviceWorker.ready, new Promise((_, reject) => setTimeout(() => reject(Error("Service worker unavailable")), 30000))]);
    subscription = await registration.pushManager.getSubscription();
    supported = true;
    if (subscription) {
      const result = await api("/status");
      preferences = result.preferences;
      enrolled = result.enrolled;
    }
    connection.textContent = Notification.permission === "denied" ?
      t("手机通知已关闭，请到 iPhone 通知设置允许指南通知。", "手機通知已關閉，請到 iPhone 通知設定允許指南通知。") :
      t("手机通知服务已准备好。请选择栏目并开启。", "手機通知服務已準備好。請選擇欄目並開啟。");
    connection.classList.toggle("ok", Notification.permission !== "denied");
    render();
    const channel = new URL(location.href).searchParams.get("channel");
    if (["news", "happy"].includes(channel)) openSettings(channel);
  } catch {
    connection.textContent = t("暂时无法准备手机通知。请确认联网，并从指南桌面图标重新打开。", "暫時無法準備手機通知。請確認聯網，並從指南桌面圖示重新開啟。");
    render();
  } finally {
    for (const button of document.querySelectorAll("[data-subscribe],#edit")) button.disabled = false;
  }
}
initialize();
