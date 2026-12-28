'use strict';
/* 返回上一页：从本站别的页过来就退回去；朋友转来的链接直接打开、没有上一页时，去主页。 */
(() => {
  let steps = 0;
  const count = () => { try { steps = Number(sessionStorage.getItem('dg-steps') || 0) + 1; sessionStorage.setItem('dg-steps', steps); } catch { steps = history.length; } };
  count();
  window.addEventListener('hashchange', count);
  document.addEventListener('click', event => {
    const link = event.target.closest?.('[data-dg-back]');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey) return;
    const can = window.navigation && typeof navigation.canGoBack === 'boolean' ? navigation.canGoBack : steps > 1 && history.length > 1;
    if (!can) return;
    event.preventDefault();
    history.back();
  });
})();
