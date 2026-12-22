// 离线缓存：页面“先网络、失败用缓存”；字体等静态文件“先缓存、再网络”。
// 照片放在单独的 fox-album-img 缓存里，升级版本时不删除；“我的 → 保存全部照片”也写进这个缓存。收藏不经过这里。
// 同一个 github.io 域名下还有别的 app，大家的缓存在同一处，所以只清理本 app 自己的旧版本（名字前缀相同的）。
const CACHE = 'fox-album-v2';
const IMG = 'fox-album-img';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/apple-touch-icon.png',
  './fonts/lxgwwenkaigbscreen/result.min.css', './fonts/lxgwwenkaimonogbscreen/result.min.css'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('fox-album-') && k !== CACHE && k !== IMG).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    event.respondWith(fetch(req).then((res) => {
      const copy = res.clone(); caches.open(CACHE).then((c) => c.put('./index.html', copy)); return res;
    }).catch(() => caches.match('./index.html').then((r) => r || caches.match('./'))));
    return;
  }
  const store = url.pathname.includes('/img/') ? IMG : CACHE;
  event.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(store).then((c) => c.put(req, copy)); }
    return res;
  })));
});
