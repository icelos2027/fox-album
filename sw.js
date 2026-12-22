// 离线缓存：页面先走网络（拿到最新版），断网时用缓存；页面用到的字体在第一次打开时全部存好。
// VERSION、FONTS 两行由脚本按内容写入，不要手改（改完页面运行 reading/wenkai/refresh.py）。
// 同一个 github.io 域名下还有别的 app，它们的缓存也在这里，所以只清理本 app 自己的旧版本（前缀相同的）。
const PREFIX = 'fox-album-';
const VERSION = '71976745b3';
const FONTS = ["body-0.woff2", "body-10.woff2", "body-11.woff2", "body-12.woff2", "body-13.woff2", "body-14.woff2", "body-15.woff2", "body-16.woff2", "body-166.woff2", "body-17.woff2", "body-18.woff2", "body-19.woff2", "body-2.woff2", "body-21.woff2", "body-256.woff2", "body-257.woff2", "body-26.woff2", "body-27.woff2", "body-28.woff2", "body-29.woff2", "body-3.woff2", "body-30.woff2", "body-31.woff2", "body-32.woff2", "body-33.woff2", "body-35.woff2", "body-4.woff2", "body-5.woff2", "body-6.woff2", "body-7.woff2", "body-8.woff2", "body-9.woff2", "mono-0.woff2"];
const CACHE = PREFIX + VERSION;
const IMG = 'fox-album-img'; // 照片单独放，升级时不删；“我的 → 保存全部照片”也写进这里
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icons/apple-touch-icon.png', 'icons/icon-192.png', 'fonts/ui.css', ...FONTS.map(f => 'fonts/' + f)];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIX) && k !== CACHE && k !== IMG).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (!url.pathname.startsWith(new URL(self.registration.scope).pathname)) return;
  if (req.mode === 'navigate' || url.pathname.endsWith('.html')) {
    e.respondWith(fetch(req).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(req, c)); } return r; })
      .catch(() => caches.match(req, { cacheName: CACHE }).then(r => r || caches.match('./', { cacheName: CACHE }))));
    return;
  }
  const store = url.pathname.includes('/img/') ? IMG : CACHE;
  e.respondWith(caches.match(req, { cacheName: store }).then(hit => hit || fetch(req).then(r => {
    if (r.ok) { const c = r.clone(); caches.open(store).then(x => x.put(req, c)); }
    return r;
  })));
});
