// 直通ピル遷移・路線選択・メトロ403非波及のDOM検証（外部APIはモック）
// 使い方: npm run build && node test/through-dom.mjs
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
const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
await context.addInitScript(() => {
  localStorage.setItem('odakyuM3.jrSel', JSON.stringify({ screen: '43', stationCode: 1527, dir: 'down' }));
  localStorage.setItem('odakyuM3.operator', JSON.stringify('jr'));
});
const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e.message || e)));
await page.route('**/*', async (route) => {
  const url = route.request().url();
  if (url.startsWith(base) || url.startsWith('data:') || url.startsWith('blob:')) return route.continue();
  if (url.includes('firestore.googleapis.com')) {
    return route.fulfill({ status: 403, contentType: 'application/json',
      headers: { 'Access-Control-Allow-Origin': '*' }, body: '{"error":{"status":"PERMISSION_DENIED"}}' });
  }
  return route.fulfill({ status: 200, contentType: 'application/json',
    headers: { 'Access-Control-Allow-Origin': '*' }, body: '{}' });
});

const results = [];
const check = (name, ok, extra = '') => { results.push({ name, ok }); console.log(name, ok ? 'OK' : 'NG', extra); };

await page.goto(base + '?operator=jr', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__trainApp, null, { timeout: 30000 });
await page.waitForTimeout(2500);
await page.evaluate(() => window.__trainApp.setView('location'));
await page.waitForTimeout(800);

/* 1. 埼京線画面の相鉄ピル（羽沢・西谷・二俣川）がボタンになっている */
const pills = await page.evaluate(() =>
  [...document.querySelectorAll('#pane-location [data-through]')].map((b) => b.textContent.trim()));
check('埼京43 直通ピル', pills.some((t) => t.includes('相鉄本線（横浜方面）'))
  && pills.some((t) => t.includes('相鉄新横浜線（新横浜・東急線方面）')) && pills.some((t) => t.includes('いずみ野線')), pills.join(' / '));

/* 2. 西谷ピル→相鉄本線・横浜へ遷移 */
await page.evaluate(() => {
  const b = [...document.querySelectorAll('#pane-location [data-through]')]
    .find((x) => x.textContent.includes('相鉄本線（横浜方面）'));
  b.click();
});
await page.waitForTimeout(2000);
let state = await page.evaluate(() => ({
  ...window.__trainApp.getState(),
  loc: document.getElementById('pane-location').textContent,
}));
check('西谷→相鉄横浜遷移', state.operator === 'sotetsu' && state.view === 'location'
  && state.subtitle.includes('横浜'), `${state.operator} ${state.subtitle}`);

/* 3. 相鉄本線・二俣川ピル→いずみ野線・湘南台 */
await page.evaluate(() => {
  const b = [...document.querySelectorAll('#pane-location [data-through]')]
    .find((x) => x.textContent.includes('いずみ野線（湘南台方面）'));
  b.click();
});
await page.waitForTimeout(1500);
state = await page.evaluate(() => ({ ...window.__trainApp.getState() }));
check('二俣川→いずみ野線湘南台', state.operator === 'sotetsu' && state.subtitle.includes('湘南台'), state.subtitle);

/* 4. 路線選択画面→路線変更→駅選択は選択路線のみ */
await page.evaluate(() => window.__trainApp.showLines());
await page.waitForTimeout(800);
let linesText = await page.evaluate(() => document.getElementById('pane-lines').textContent);
check('路線選択画面（相鉄3路線）', linesText.includes('相鉄本線') && linesText.includes('いずみ野線')
  && linesText.includes('新横浜線（東急・相鉄直通）') && linesText.includes('現在の路線のまま表示'));
await page.evaluate(() => {
  const items = [...document.querySelectorAll('#pane-lines .MuiListItemButton-root, #pane-lines [role="button"]')];
  const t = items.find((x) => x.textContent.includes('相鉄本線'));
  t?.click();
});
await page.waitForTimeout(1200);
state = await page.evaluate(() => ({
  ...window.__trainApp.getState(),
  stations: document.getElementById('pane-stations').textContent,
}));
check('路線変更→駅選択（本線のみ）', state.view === 'stations'
  && state.stations.includes('横浜') && !state.stations.includes('湘南台'), state.view);

/* 5. メトロ403: エラー表示＋再試行、駅一覧・路線一覧は開ける、他事業者へ戻れる */
await page.evaluate(() => window.__trainApp.setOperator('metro'));
await page.waitForTimeout(2500);
await page.evaluate(() => window.__trainApp.setView('location'));
await page.waitForTimeout(800);
let metro = await page.evaluate(() => ({
  loc: document.getElementById('pane-location').textContent,
  retry: !!document.querySelector('#pane-location [data-retry]'),
}));
check('メトロ403エラー表示＋再試行', metro.loc.includes('取得できませんでした') && metro.retry);
await page.evaluate(() => window.__trainApp.setView('stations'));
await page.waitForTimeout(800);
metro = await page.evaluate(() => ({ stations: document.getElementById('pane-stations').textContent }));
check('メトロ403でも駅一覧表示', metro.stations.includes('渋谷') && metro.stations.includes('浅草'));
await page.evaluate(() => window.__trainApp.showLines());
await page.waitForTimeout(800);
metro = await page.evaluate(() => ({ lines: document.getElementById('pane-lines').textContent }));
check('メトロ403でも路線一覧表示', metro.lines.includes('銀座線') && metro.lines.includes('千代田線'));
await page.evaluate(() => window.__trainApp.setOperator('jr'));
await page.waitForTimeout(2000);
state = await page.evaluate(() => ({
  ...window.__trainApp.getState(),
  loc: document.getElementById('pane-location').textContent,
}));
check('メトロ403後にJRへ復帰', state.operator === 'jr' && state.loc.includes('羽沢横浜国大'), state.subtitle);

/* 6. 会社選択→複数路線会社は路線選択へ */
await page.evaluate(() => window.__trainApp.showHome());
await page.waitForTimeout(800);
await page.evaluate(() => {
  const cards = [...document.querySelectorAll('#pane-home button')];
  cards.find((x) => x.textContent.includes('西武鉄道'))?.click();
});
await page.waitForTimeout(2500);
state = await page.evaluate(() => ({
  ...window.__trainApp.getState(),
  lines: document.getElementById('pane-lines').textContent,
}));
check('会社選択→路線選択（西武）', state.operator === 'seibu' && state.view === 'lines'
  && state.lines.includes('池袋線') && state.lines.includes('新宿線'), `${state.operator} ${state.view}`);

console.log('page errors:', errors.slice(0, 5));
const failed = results.filter((r) => !r.ok);
console.log(failed.length ? `FAILED: ${failed.map((f) => f.name).join(',')}` : 'ALL OK');
await browser.close();
server.close();
process.exit(failed.length ? 1 : 0);
