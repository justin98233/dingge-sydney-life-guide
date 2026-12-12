'use strict';
(() => {
  const button = document.querySelector('#welcome-play');
  const audio = document.querySelector('#welcome-audio');
  const status = document.querySelector('#welcome-status');
  if (!button || !audio || !status) return;
  const hk = document.documentElement.lang === 'zh-Hant';
  const say = (sc, tc) => hk ? tc : sc;
  // The opening animation is silent; speech only starts after a deliberate tap.
  const greetingTimer = setTimeout(() => {
    if (!document.hidden && button.getAttribute('aria-pressed') !== 'true') {
      button.classList.add('welcome-wave');
    }
  }, 1400);
  function reset() {
    button.setAttribute('aria-pressed', 'false');
    button.setAttribute('aria-label', say('播放叮哥的话', '播放叮哥的話'));
    status.textContent = say('点头像，听我说几句', '點頭像，聽我說幾句');
  }
  button.addEventListener('click', () => {
    clearTimeout(greetingTimer);
    if (button.getAttribute('aria-pressed') === 'true') {
      audio.pause();
      audio.currentTime = 0;
      reset();
      return;
    }
    start();
  });
  function start() {
    document.dispatchEvent(new Event('dingge:welcome-play'));
    button.classList.remove('welcome-wave');
    void button.offsetWidth;
    button.classList.add('welcome-wave');
    button.setAttribute('aria-pressed', 'true');
    button.setAttribute('aria-label', say('停止播放叮哥的话', '停止播放叮哥的話'));
    status.textContent = say('再点一下停止', '再點一下停止');
    audio.currentTime = 0;
    // Manual playback stays directly within the tap event; never block page controls.
    audio.play().catch(() => {
      reset();
      status.textContent = say('暂时播不了，请再点一次', '暫時播不了，請再點一次');
    });
  }
  button.addEventListener('animationend', () => button.classList.remove('welcome-wave'));
  audio.addEventListener('ended', reset);
  audio.addEventListener('pause', reset);
  audio.addEventListener('error', () => {
    reset();
    status.textContent = say('声音未加载，请稍后再试', '聲音未載入，請稍後再試');
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      clearTimeout(greetingTimer);
      audio.pause();
      audio.currentTime = 0;
      reset();
    }
  });
})();
