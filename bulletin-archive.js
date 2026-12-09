(() => {
  const page = document.querySelector('[data-archive-lang]');
  const hk = page.dataset.archiveLang === 'hk';
  const status = document.querySelector('#archive-status');
  const list = document.querySelector('#archive-list');
  const messages = hk
    ? ['近 30 天暫無往期。', '暫時載入不了往期，請稍後重試。', '閱讀或收聽']
    : ['近 30 天暂无往期。', '暂时载入不了往期，请稍后重试。', '阅读或收听'];
  const syd = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Australia/Sydney', year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts(new Date());
  const today = ['year','month','day'].map(k => syd.find(p => p.type === k).value).join('-');
  const dayNumber = value => Date.parse(value + 'T00:00:00Z') / 86400000;
  const end = dayNumber(today);
  fetch('bulletin-archive.json', { cache: 'no-store' }).then(r => {
    if (!r.ok) throw new Error('archive');
    return r.json();
  }).then(({ current, issues }) => {
    if (!current || !Array.isArray(issues)) throw new Error('index');
    const rows = issues.filter(row => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(row.date) || !/^\d{2,5}$/.test(row.number)) return false;
      const offset = end - dayNumber(row.date);
      return offset >= 0 && offset < 30 && !(row.date === current.date && row.number === current.number);
    }).sort((a, b) => b.date.localeCompare(a.date) || Number(b.number) - Number(a.number));
    status.textContent = rows.length ? '' : messages[0];
    for (const { date, number } of rows) {
      const [y,m,d] = date.split('-').map(Number);
      const item = document.createElement('li');
      const link = document.createElement('a');
      link.style.cssText = 'display:flex;align-items:center;min-height:44px';
      link.href = 'bulletin-audio-' + date.replace(/-/g, '') + '-' + number + (hk ? '-hk' : '') + '.html';
      link.textContent = y + ' 年 ' + m + ' 月 ' + d + ' 日 · 第 ' + number + ' 期 · ' + messages[2];
      item.append(link);
      list.append(item);
    }
  }).catch(() => { status.textContent = messages[1]; });
})();
