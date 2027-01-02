// Service Worker: アプリシェルのみキャッシュ。API応答は鮮度優先でキャッシュしない。
const CACHE = "train-location-shell-v111";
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

/* 世代ずれ対策（2026-12-26）:
   pushのたびにハッシュ付きassets名が変わり旧assetsが削除されるため、
   HTTP/CDNキャッシュに残った旧index.htmlが削除済みengine-*.jsを参照して
   「Failed to fetch dynamically imported module」になることがあった。
   対策として (1) install時にindex.htmlが参照するassetsも含めて一式を
   プリキャッシュし、揃わなければ新SWを有効化しない（旧世代で動き続ける）、
   (2) ハッシュ付きassetsは不変なのでキャッシュ優先で旧世代キャッシュからも
   返す、(3) 旧世代キャッシュを2世代分残す、(4) ネットワークが404でも
   キャッシュがあればそちらを返す。 */
const KEEP_GENERATIONS = 3; // 現行＋旧2世代

async function precache() {
  const cache = await caches.open(CACHE);
  // index.htmlを常にネットワークから取り、その世代のassets名を拾う
  const indexRes = await fetch(new Request("index.html", { cache: "no-store" }));
  if (!indexRes.ok) throw new Error("index fetch failed: " + indexRes.status);
  const html = await indexRes.clone().text();
  const assets = [...html.matchAll(/(?:src|href)="\.\/(assets\/[^"]+)"/g)].map((m) => m[1]);
  if (!assets.length) throw new Error("no assets in index.html");
  // engine等の遅延チャンクはindex.htmlに出ないため、index JS内の参照も拾う
  for (const asset of [...assets]) {
    if (!asset.endsWith(".js")) continue;
    const jsRes = await fetch(new Request(asset, { cache: "no-cache" }));
    if (!jsRes.ok) throw new Error("asset fetch failed: " + asset);
    const js = await jsRes.text();
    for (const m of js.matchAll(/["'](?:\.\/)?([A-Za-z]+-[A-Za-z0-9_-]+\.js)["']/g)) {
      const chunk = "assets/" + m[1];
      if (!assets.includes(chunk)) assets.push(chunk);
    }
  }
  // 一式が揃うまで有効化しない。1つでも404ならinstall失敗＝旧SWが残る
  await cache.addAll([...SHELL, ...assets].map((u) => new Request(u, { cache: "no-cache" })));
  await cache.put("index.html", indexRes);
}

self.addEventListener("install", (event) => {
  event.waitUntil(precache().then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => {
        const gens = keys
          .map((k) => [k, Number((k.match(/^train-location-shell-v(\d+)$/) || [])[1])])
          .filter(([, v]) => Number.isFinite(v))
          .sort((a, b) => b[1] - a[1]);
        const keep = new Set(gens.slice(0, KEEP_GENERATIONS).map(([k]) => k));
        keep.add(CACHE);
        return Promise.all(keys.filter((k) => !keep.has(k)).map((k) => caches.delete(k)));
      })
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  // 同一オリジンのGET以外（APIプロキシ・京王API等）はネットワーク優先・素通し
  if (event.request.method !== "GET" || url.origin !== self.location.origin) return;
  const path = url.pathname.split("/").pop();
  const isAsset = /\/assets\/[^/]+$/.test(url.pathname);
  const isShell = SHELL.includes(path) || event.request.mode === "navigate"
    || /\.(?:js|css|svg|webmanifest)$/.test(path);
  if (!isShell && !isAsset) return;

  if (isAsset) {
    // ハッシュ付きassetsは内容不変。旧世代キャッシュにあればネットワークへ
    // 行かず返し、削除済みファイルへの404で初期化が落ちるのを防ぐ
    event.respondWith(
      caches.match(event.request, { ignoreSearch: true }).then((hit) => hit || fetch(event.request, { cache: "no-cache" })
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((cache) => cache.put(event.request, copy));
          }
          return res;
        }))
    );
    return;
  }

  event.respondWith(
    fetch(event.request, { cache: "no-cache" })
      .then(async (res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(event.request, copy));
          return res;
        }
        // 404等でもキャッシュがあればそちらで動かす（世代ずれ・伝播中対策）
        const hit = await caches.match(event.request, { ignoreSearch: true })
          || (event.request.mode === "navigate" ? await caches.match("index.html") : null);
        return hit || res;
      })
      .catch(() => caches.match(event.request, { ignoreSearch: true })
        .then((hit) => hit || caches.match("index.html")))
  );
});
