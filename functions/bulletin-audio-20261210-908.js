// 测试：苹果短信抓链接预览时给大横幅；其他来访（含微信转发）拿网页原本的叮图。
const BANNER = 'https://dingge-guide.pages.dev/bulletin-share-cover-hm.png';

export async function onRequest({ request, next }) {
  const res = await next();
  const ua = request.headers.get('user-agent') || '';
  if (!/facebookexternalhit|Twitterbot/i.test(ua)) return res;
  const set = (value) => ({ element(el) { el.setAttribute('content', value); } });
  const out = new HTMLRewriter()
    .on('meta[property="og:image"]', set(BANNER))
    .on('meta[property="og:image:width"]', set('1200'))
    .on('meta[property="og:image:height"]', set('630'))
    .on('meta[name="twitter:image"]', set(BANNER))
    .transform(res);
  const headers = new Headers(out.headers);
  headers.set('cache-control', 'no-store');
  headers.delete('etag');
  return new Response(out.body, { status: out.status, headers });
}
