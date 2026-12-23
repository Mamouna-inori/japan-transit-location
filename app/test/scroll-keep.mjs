// スクロール保持テスト: 詳細シート開閉・自動更新再描画で
// 走行位置ペインのscrollTopが選択駅へリセットされないこと（モバイル相当）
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
const context = await browser.newContext({
  viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, proxy,
});
const page = await context.newPage();
await page.route('**/*', async (route) => {
  const url = route.request().url();
  if (url.startsWith(base) || url.startsWith('data:') || url.startsWith('blob:')) return route.continue();
  try {
    const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
    const body = Buffer.from(await r.arrayBuffer());
    await route.fulfill({ status: r.status, headers: { 'Access-Control-Allow-Origin': '*', 'Content-Type': r.headers.get('content-type') || 'application/json' }, body });
  } catch (e) { await route.abort(); }
});
let failures = 0;
const check = (name, ok, extra = '') => { console.log((ok ? 'OK  ' : 'FAIL') + ' ' + name + ' ' + extra); if (!ok) failures++; };

await page.goto(base + '?operator=tokyu', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__trainApp, null, { timeout: 20000 });
await page.evaluate(() => window.__trainApp.setView('location'));
await page.waitForFunction(() => document.querySelectorAll('#pane-location .train-card').length > 0, null, { timeout: 30000 });
await page.waitForTimeout(800);

// 列車カードに列車番号・ナンバリングを入れない（デザイン仕様）
const cardText = await page.$$eval('#pane-location .train-card', (els) => els.map((e) => e.textContent.trim()));
check('card has no train number', cardText.length > 0 && cardText.every((n) => !/\d{3,}/.test(n.replace(/\d+両/g, ''))), JSON.stringify(cardText.slice(0, 3)));

// 選択駅から離れた位置へスクロール
const before = await page.evaluate(() => {
  const pane = document.getElementById('pane-location');
  pane.scrollTop = Math.min(1800, pane.scrollHeight - pane.clientHeight - 10);
  return pane.scrollTop;
});
await page.waitForTimeout(300);
check('scrolled away', before > 600, 'scrollTop=' + before);

// 画面内に見えている列車カードをタップして詳細シートを開く
const tapped = await page.evaluate(() => {
  const pane = document.getElementById('pane-location');
  const pr = pane.getBoundingClientRect();
  const card = [...pane.querySelectorAll('.train-card')].find((c) => {
    const r = c.getBoundingClientRect();
    return r.top > pr.top + 80 && r.bottom < pr.bottom - 40;
  });
  if (!card) return false;
  card.click();
  return true;
});
check('tapped train card', tapped);
await page.waitForFunction(() => document.querySelector('.mui-sheet-paper .sheet-head'), null, { timeout: 15000 });
await page.waitForTimeout(1200);
const sheetNo = await page.evaluate(() => document.querySelector('.mui-sheet-paper .meta')?.textContent || '');
check('sheet train number grouped', !/\d{8}/.test(sheetNo), sheetNo.trim().slice(0, 60));
const duringSheet = await page.evaluate(() => document.getElementById('pane-location').scrollTop);
check('scroll kept while sheet open', Math.abs(duringSheet - before) < 5, `${before} -> ${duringSheet}`);

// シートを閉じる（history.back経由）→ 選択駅へ戻らないこと
await page.evaluate(() => window.closeSheet());
await page.waitForTimeout(900);
const afterClose = await page.evaluate(() => document.getElementById('pane-location').scrollTop);
check('scroll kept after sheet close', Math.abs(afterClose - before) < 5, `${before} -> ${afterClose}`);

// 自動更新（refresh）でも位置が保たれること
await page.evaluate(() => window.__trainApp.refresh(true));
await page.waitForTimeout(4000);
const afterRefresh = await page.evaluate(() => document.getElementById('pane-location').scrollTop);
check('scroll kept after refresh', Math.abs(afterRefresh - before) < 40, `${before} -> ${afterRefresh}`);

// スクロール操作中の再描画は保留されること（innerHTML差し替えで慣性が死なない）
const deferResult = await page.evaluate(async () => {
  const pane = document.getElementById('pane-location');
  const firstRow = pane.querySelector('.st-row');
  pane.dispatchEvent(new Event('touchmove', { bubbles: true }));
  pane.scrollTop += 120;
  pane.dispatchEvent(new Event('scroll', { bubbles: true }));
  window.__trainApp.refresh(true);
  await new Promise((r) => setTimeout(r, 600));
  const sameNodeDuringScroll = pane.querySelector('.st-row') === firstRow;
  await new Promise((r) => setTimeout(r, 3500));
  return { sameNodeDuringScroll, scrollTop: pane.scrollTop };
});
check('render deferred while scrolling', deferResult.sameNodeDuringScroll, JSON.stringify(deferResult));

// 発車案内: スクロール→展開→非同期読み込み→自動更新で先頭に戻らないこと
await page.evaluate(async () => { await window.__trainApp.setOperator('odakyu'); window.__trainApp.setView('depart'); });
await page.waitForFunction(() => document.querySelectorAll('#pane-depart .depart-card').length > 3, null, { timeout: 20000 });
await page.waitForTimeout(1000);
const depBefore = await page.evaluate(() => {
  const pane = document.getElementById('pane-depart');
  pane.scrollTop = Math.min(900, pane.scrollHeight - pane.clientHeight - 10);
  return pane.scrollTop;
});
await page.waitForTimeout(300);
const expandedTap = await page.evaluate(() => {
  const pane = document.getElementById('pane-depart');
  const pr = pane.getBoundingClientRect();
  const card = [...pane.querySelectorAll('.depart-card .depart-main')].find((c) => {
    const r = c.getBoundingClientRect();
    return r.top > pr.top + 60 && r.bottom < pr.bottom - 20;
  });
  if (!card) return false;
  card.click();
  return true;
});
check('depart card tapped', expandedTap);
await page.waitForTimeout(3500);
const depAfterExpand = await page.evaluate(() => document.getElementById('pane-depart').scrollTop);
check('depart scroll kept after expand+async', Math.abs(depAfterExpand - depBefore) < 60, `${depBefore} -> ${depAfterExpand}`);
await page.evaluate(() => window.__trainApp.refresh(true));
await page.waitForTimeout(5000);
const depAfterRefresh = await page.evaluate(() => document.getElementById('pane-depart').scrollTop);
check('depart scroll kept after refresh', Math.abs(depAfterRefresh - depBefore) < 80, `${depBefore} -> ${depAfterRefresh}`);
const depCount = await page.evaluate(() => document.querySelectorAll('#pane-depart .depart-card').length);
check('depart list count', depCount > 0, 'count=' + depCount);

await browser.close();
server.close();
console.log(failures ? `FAILURES: ${failures}` : 'ALL OK');
process.exit(failures ? 1 : 0);
