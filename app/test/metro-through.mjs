// 東京メトロ直通系統の実データ描画テスト（Playwright Chromium）
// 使い方: npm run build && node test/metro-through.mjs
// 朝の実データで、直通区間の駅・列車が同一画面に繋がって表示されるか確認する。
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
const proxyUrl = process.env.https_proxy || process.env.HTTPS_PROXY;
const proxy = proxyUrl ? (() => {
  const u = new URL(proxyUrl);
  return { server: `${u.protocol}//${u.host}`, username: decodeURIComponent(u.username), password: decodeURIComponent(u.password), bypass: '127.0.0.1,localhost' };
})() : undefined;
const browser = await chromium.launch({ executablePath: exe });
const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, proxy });
const page = await context.newPage();
await page.route('**/*', async (route) => {
  const url = route.request().url();
  if (url.startsWith(base) || url.startsWith('data:') || url.startsWith('blob:')) return route.continue();
  try {
    const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
    const body = Buffer.from(await res.arrayBuffer());
    await route.fulfill({ status: res.status,
      contentType: res.headers.get('content-type') || 'application/json',
      headers: { 'Access-Control-Allow-Origin': '*' }, body });
  } catch { await route.abort(); }
});
const errors = [];
page.on('pageerror', (e) => errors.push(String(e.message || e)));

await page.goto(base + '?operator=metro', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__trainApp?.audit?.metroLines, null, { timeout: 30000 });
await page.waitForTimeout(3000);

const lines = await page.evaluate(() =>
  window.__trainApp.audit.metroLines().map((l) => ({
    id: l.id, name: l.name, stations: l.stations.length,
    first: l.stations[0][2], last: l.stations[l.stations.length - 1][2],
  })));
console.log('metro systems:');
for (const l of lines) console.log(`  ${l.id} ${l.name} ${l.first}〜${l.last} (${l.stations}駅)`);

const expect = {
  chiyoda: ['伊勢原', '取手'],
  tozai: ['三鷹', '津田沼'],
  'yurakucho-seibu': ['飯能', '新木場'],
  'fukutoshin-seibu': ['飯能', '元町・中華街'],
  'fukutoshin': ['森林公園', '元町・中華街'],
  'yurakucho': ['森林公園', '新木場'],
  'hibiya': ['中目黒', '東武動物公園'],
  'hanzomon': ['中央林間', '東武動物公園'],
  'namboku': ['日吉', '浦和美園'],
  'chiyoda-branch': ['綾瀬', '北綾瀬'],
};
let failed = 0;
for (const [id, [first, last]] of Object.entries(expect)) {
  const l = lines.find((x) => x.id === id);
  const ok = l && l.first === first && l.last === last;
  console.log(id, ok ? 'OK' : `NG (${l?.first}〜${l?.last})`);
  if (!ok) failed++;
}

// 各系統を実際に開いて、直通区間の駅と列車カードが出るか確認
for (const id of ['chiyoda', 'tozai', 'yurakucho-seibu', 'fukutoshin-seibu']) {
  await page.evaluate((lineId) => {
    localStorage.setItem('odakyuM3.metroSel',
      JSON.stringify({ line: lineId, station: '__none__', dir: 'down' }));
  }, id);
  // 選択駅は系統の中央駅に寄せるため、路線選択経由で開く
  await page.evaluate(async (lineId) => {
    const lines2 = window.__trainApp.audit.metroLines();
    const line = lines2.find((l) => l.id === lineId);
    const mid = line.stations[Math.floor(line.stations.length / 2)];
    localStorage.setItem('odakyuM3.metroSel',
      JSON.stringify({ line: lineId, station: mid[0], dir: 'down' }));
    location.reload();
  }, id);
  await page.waitForFunction(() => window.__trainApp, null, { timeout: 30000 });
  await page.waitForTimeout(6000);
  const info = await page.evaluate(() => {
    const loc = document.getElementById('pane-location');
    const dep = document.getElementById('pane-depart');
    return {
      subtitle: document.getElementById('appSubtitle')?.textContent || '',
      rows: loc?.querySelectorAll('.st-row').length || 0,
      cards: loc?.querySelectorAll('.train-card').length || 0,
      segs: [...(loc?.querySelectorAll('.seg-label') || [])].map((e) => e.textContent),
      departCards: dep?.querySelectorAll('.depart-card').length || 0,
      locText: loc?.textContent || '',
    };
  });
  const ok = info.rows > 10 && info.cards > 0 && info.segs.length >= 2;
  console.log(id, ok ? 'OK' : 'NG', info.subtitle,
    `駅${info.rows} 列車カード${info.cards} 発車${info.departCards} 区間[${info.segs.join('/')}]`);
  if (!ok) failed++;
}
console.log('page errors:', errors.slice(0, 5));
console.log(failed || errors.length ? `FAILED ${failed}` : 'ALL OK');
await browser.close();
server.close();
process.exit(failed || errors.length ? 1 : 0);
