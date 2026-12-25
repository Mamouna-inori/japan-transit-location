// Service Worker: アプリシェルのみキャッシュ。API応答は鮮度優先でキャッシュしない。
const CACHE = "train-location-shell-v85";
const SHELL = [
  "./",
  "index.html",
  "config.js",
  "numbering-data.js",
  "odakyu-numbering-data.js",
  "jr-numbering-data.js",
  "extra-numbering-data.js",
  "new-numbering-data.js",
  "other-numbering-data-1.js",
  "other-numbering-data-2.js",
  "other-numbering-data-3.js",
  "other-numbering-data-4.js",
  "other-numbering-data-5.js",
  "other-numbering-data-6.js",
  "other-numbering-data-7.js",
  "other-numbering-data-8.js",
  "other-numbering-data-9.js",
  "other-numbering-data-10.js",
  "other-numbering-data-11.js",
  "other-numbering-data-12.js",
  "other-numbering-data-13.js",
  "other-numbering-data-14.js",
  "other-numbering-data-15.js",
  "other-numbering-data-16.js",
  "other-numbering-data-17.js",
  "west-numbering-data-1.js",
  "west-numbering-data-2.js",
  "west-numbering-data-3.js",
  "west-numbering-data-4.js",
  "west-numbering-data-5.js",
  "route-icon-data.js",
  "jr-screens-data.js",
  "manifest.webmanifest",
  "icon.svg",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(SHELL.map((u) => new Request(u, { cache: "no-cache" })))).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  // 同一オリジンのGET以外（APIプロキシ・京王API等）はネットワーク優先・素通し
  if (event.request.method !== "GET" || url.origin !== self.location.origin) return;
  const path = url.pathname.split("/").pop();
  const isShell = SHELL.includes(path) || event.request.mode === "navigate"
    || /\.(?:js|css|svg|webmanifest)$/.test(path);
  if (!isShell) return;
  event.respondWith(
    fetch(event.request, { cache: "no-cache" })
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(event.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(event.request, { ignoreSearch: true })
        .then((hit) => hit || caches.match("index.html")))
  );
});
