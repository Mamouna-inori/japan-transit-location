// 世代ずれ初期化失敗の回帰テスト
// 使い方: npm run build && node test/sw-recovery.mjs
// 1) SWがindex参照assetsまでプリキャッシュし、オフライン再読み込みでも初期化できる
// 2) engineチャンクが404（削除済み旧世代参照）でも自動で読み直して回復し、無限リロードしない
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  let file = path.join(root, decodeURIComponent(url.pathname));
  if (url.pathname.endsWith('/')) file = path.join(file, 'index.html');
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
    res.end(data);
  });
});
await new Promise((r) => server.listen(0, r));
const base = `http://127.0.0.1:${server.address().port}/`;
const exe = process.env.CHROMIUM_PATH
  || `${process.env.HOME}/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome`;
const browser = await chromium.launch({ executablePath: exe });
let failures = 0;
const check = (name, ok, extra = '') => {
  console.log(`${ok ? 'OK' : 'NG'} ${name} ${extra}`);
  if (!ok) failures += 1;
};
const blockExternal = async (page) => {
  await page.route('**/*', (route) => {
    const url = route.request().url();
    if (url.startsWith(base) || url.startsWith('data:') || url.startsWith('blob:')) return route.continue();
    return route.abort();
  });
};

// 1) SWプリキャッシュ＋オフライン再読み込み
{
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  await blockExternal(page);
  await page.goto(base, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => !!window.__trainApp, null, { timeout: 20000 }).catch(() => {});
  check('通常起動でエンジン初期化', await page.evaluate(() => !!window.__trainApp));
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForTimeout(1500);
  const cacheInfo = await page.evaluate(async () => {
    const keys = await caches.keys();
    const urls = [];
    for (const k of keys) {
      const c = await caches.open(k);
      for (const req of await c.keys()) urls.push(new URL(req.url).pathname);
    }
    return { keys, urls };
  });
  check('SWキャッシュ存在', cacheInfo.keys.some((k) => /^train-location-shell-v\d+$/.test(k)), cacheInfo.keys.join(','));
  check('assetsプリキャッシュ', cacheInfo.urls.some((u) => /\/assets\/index-[^/]+\.js$/.test(u))
    && cacheInfo.urls.some((u) => /\/assets\/engine-[^/]+\.js$/.test(u)), cacheInfo.urls.filter((u) => u.includes('/assets/')).join(','));
  await context.setOffline(true);
  await page.reload({ waitUntil: 'domcontentloaded' }).catch(() => {});
  await page.waitForFunction(() => !!window.__trainApp, null, { timeout: 20000 }).catch(() => {});
  const offlineOk = await page.evaluate(() => !!window.__trainApp
    && !document.body.textContent.includes('初期化に失敗しました'));
  check('オフライン再読み込みでも初期化', offlineOk);
  await context.close();
}

// 2) engine 404 → 自動回復（SWなしで世代ずれを再現）
{
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  const page = await context.newPage();
  let engineHits = 0;
  await page.route('**/*', (route) => {
    const url = route.request().url();
    if (/\/assets\/engine-[^/]+\.js/.test(url)) {
      engineHits += 1;
      if (engineHits === 1) return route.fulfill({ status: 404, body: 'not found' });
      return route.continue();
    }
    if (url.startsWith(base) || url.startsWith('data:') || url.startsWith('blob:')) return route.continue();
    return route.abort();
  });
  await page.goto(base, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => !!window.__trainApp, null, { timeout: 20000 }).catch(() => {});
  check('engine404から自動回復', await page.evaluate(() => !!window.__trainApp), `engineHits=${engineHits}`);
  check('回復クエリがURLから消える', !page.url().includes('reload='), page.url());
  check('無限リロードしない', engineHits <= 3, `engineHits=${engineHits}`);
  await context.close();
}

await browser.close();
server.close();
console.log(failures ? `FAILED ${failures}` : 'ALL OK');
process.exit(failures ? 1 : 0);
