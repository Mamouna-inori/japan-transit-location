// 画面遷移・状態不整合の網羅監査（外部APIはモック）
// 使い方: npm run build && node test/nav-audit.mjs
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

const results = [];
const check = (name, ok, extra = '') => {
  results.push({ name, ok });
  if (!ok) console.log('NG', name, extra);
};
let failMode = false; // true: 外部API全失敗
async function newPage(viewport, init) {
  const context = await browser.newContext({ viewport });
  await context.addInitScript(() => {
    window.__intervals = 0;
    const si = window.setInterval.bind(window);
    const ci = window.clearInterval.bind(window);
    const live = new Set();
    window.setInterval = (...a) => { const id = si(...a); live.add(id); window.__intervals = live.size; return id; };
    window.clearInterval = (id) => { live.delete(id); window.__intervals = live.size; return ci(id); };
  });
  if (init) await context.addInitScript(init);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message || e)));
  await page.route('**/*', async (route) => {
    const url = route.request().url();
    if (url.startsWith(base) || url.startsWith('data:') || url.startsWith('blob:')) return route.continue();
    if (failMode) return route.fulfill({ status: 500, contentType: 'application/json',
      headers: { 'Access-Control-Allow-Origin': '*' }, body: '{"error":"mock fail"}' });
    let body = '{}';
    if (url.includes('/master/data')) {
      const stations = [];
      for (let i = 1; i <= 47; i++) stations.push({ station_code: String(i).padStart(3, '0'), station_name: '小田原駅' + i, station_kana: '', line_code: 1, station_numbering: 'OH' + String(i).padStart(2, '0') });
      for (let i = 51; i <= 66; i++) stations.push({ station_code: String(i).padStart(3, '0'), station_name: '江ノ島駅' + i, station_kana: '', line_code: 3, station_numbering: 'OE' + String(i - 50).padStart(2, '0') });
      for (let i = 71; i <= 77; i++) stations.push({ station_code: String(i).padStart(3, '0'), station_name: '多摩駅' + i, station_kana: '', line_code: 2, station_numbering: 'OT' + String(i - 70).padStart(2, '0') });
      body = JSON.stringify({ stations });
    } else if (url.includes('position.json')) {
      const pos = [];
      for (let i = 1; i <= 97; i++) pos.push({ ID: 'E' + String(i).padStart(3, '0'), name: '京王駅' + i });
      body = JSON.stringify({ pos });
    } else if (url.includes('ikisaki.json')) {
      body = JSON.stringify({ ikisaki: [] });
    }
    return route.fulfill({ status: 200, contentType: 'application/json',
      headers: { 'Access-Control-Allow-Origin': '*' }, body });
  });
  return { context, page, errors };
}
const state = (page) => page.evaluate(() => ({
  ...window.__trainApp.getState(),
  active: [...document.querySelectorAll('.pane.active')].map((p) => p.id),
  paneText: Object.fromEntries(['depart','location','stations','more','home','lines']
    .map((v) => [v, document.getElementById('pane-' + v)?.textContent?.trim().length || 0])),
  intervals: window.__intervals,
}));
const settle = (page, ms = 350) => page.waitForTimeout(ms);

/* ===== 1. 初回起動=会社選択、記憶後は前回事業者 ===== */
{
  const { context, page, errors } = await newPage({ width: 390, height: 844 });
  await page.goto(base, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__trainApp, null, { timeout: 30000 });
  await settle(page, 1500);
  let s = await state(page);
  check('初回起動は会社選択', s.view === 'home' && s.active.join() === 'pane-home', JSON.stringify(s));
  check('モバイルはボトムナビ表示', await page.evaluate(() =>
    !!document.getElementById('navbar') && getComputedStyle(document.getElementById('navbar')).display !== 'none'));
  // 会社選択→路線選択→駅選択→発車案内（小田急）
  await page.evaluate(() => {
    [...document.querySelectorAll('#pane-home button')]
      .find((x) => x.textContent.includes('小田急'))?.click();
  });
  await settle(page, 1200);
  s = await state(page);
  check('初回 小田急選択→路線選択 or 発車', ['lines','depart'].includes(s.view), s.view);
  if (s.view === 'lines') {
    await page.evaluate(() => {
      [...document.querySelectorAll('#pane-lines [role="button"], #pane-lines .MuiListItemButton-root')]
        .find((x) => x.textContent.includes('小田原線'))?.click();
    });
    await settle(page, 1200);
    s = await state(page);
    check('路線選択→駅選択/発車', ['stations','depart'].includes(s.view) && s.paneText[s.view] > 20, s.view);
  }
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__trainApp, null, { timeout: 30000 });
  await settle(page, 1500);
  s = await state(page);
  check('再起動は前回事業者を記憶（会社選択を強制しない）',
    s.operator === 'odakyu' && s.view !== 'home', `${s.operator} ${s.view}`);
  check('初回系 pageerrorなし', errors.length === 0, errors.join(' | '));
  await context.close();
}

/* ===== 2. 全事業者×全画面 ===== */
const OPS = ['odakyu','keio','jr','toei','sotetsu','seibu','keisei','keikyu','tx','yokohama','metro','tokyu','tobu','jrwest','keihan','kintetsu','meitetsu','jrhokkaido'];
{
  const { context, page, errors } = await newPage({ width: 1280, height: 900 }, () => {
    localStorage.setItem('odakyuM3.operator', JSON.stringify('odakyu'));
  });
  await page.goto(base + '?operator=odakyu', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__trainApp, null, { timeout: 30000 });
  await settle(page, 1500);
  check('PCは2ペイン（発車+位置同時表示）', await page.evaluate(() => {
    const d = document.getElementById('pane-depart'), l = document.getElementById('pane-location');
    return getComputedStyle(d).display !== 'none' && getComputedStyle(l).display !== 'none';
  }));
  for (const op of OPS) {
    await page.evaluate((o) => window.__trainApp.setOperator(o), op);
    await settle(page, 450);
    for (const view of ['depart','location','stations','more','lines','home','depart']) {
      if (view === 'home') await page.evaluate(() => window.__trainApp.showHome());
      else if (view === 'lines') await page.evaluate(() => window.__trainApp.showLines());
      else await page.evaluate((v) => window.__trainApp.setView(v), view);
      await settle(page, 150);
      const s = await state(page);
      const expectPane = 'pane-' + view;
      check(`${op}/${view} アクティブ単一`, s.active.length >= 1 && s.active.includes(expectPane),
        s.active.join(','));
      check(`${op}/${view} 空白でない`, s.paneText[view] > 10, `len=${s.paneText[view]}`);
      check(`${op}/${view} 事業者維持`, s.operator === op, s.operator);
    }
  }
  // 往復を高速に繰り返しても空白化・タイマー多重が起きない
  await page.evaluate(() => window.__trainApp.setAuto(true));
  for (let i = 0; i < 3; i++) {
    for (const op of OPS) await page.evaluate((o) => window.__trainApp.setOperator(o), op);
  }
  await settle(page, 2000);
  let s = await state(page);
  check('高速往復後も空白でない', s.paneText.depart > 10 && s.paneText.location > 10,
    JSON.stringify(s.paneText));
  check('タイマー多重なし（自動更新ONで1本）', s.intervals <= 1, `intervals=${s.intervals}`);
  await page.evaluate(() => window.__trainApp.setAuto(false));
  await settle(page, 200);
  s = await state(page);
  check('自動更新OFFでタイマー停止', s.intervals === 0, `intervals=${s.intervals}`);
  check('全事業者巡回 pageerrorなし', errors.length === 0, errors.slice(0, 3).join(' | '));
  await context.close();
}

/* ===== 3. 全路線: 路線選択→駅選択（選択路線のみ）→駅選択→発車 ===== */
{
  const { context, page, errors } = await newPage({ width: 1280, height: 900 }, () => {
    localStorage.setItem('odakyuM3.operator', JSON.stringify('odakyu'));
  });
  await page.goto(base + '?operator=odakyu', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__trainApp, null, { timeout: 30000 });
  await settle(page, 1200);
  let lineCount = 0;
  for (const op of OPS.filter((o) => o !== 'tx')) {
    await page.evaluate((o) => window.__trainApp.setOperator(o), op);
    await settle(page, 450);
    await page.evaluate(() => window.__trainApp.showLines());
    await settle(page, 300);
    const n = await page.evaluate(() =>
      document.querySelectorAll('#pane-lines .MuiListItemButton-root').length);
    for (let i = 0; i < n; i++) {
      lineCount++;
      await page.evaluate(() => window.__trainApp.showLines());
      await settle(page, 200);
      const label = await page.evaluate((idx) => {
        const items = [...document.querySelectorAll('#pane-lines .MuiListItemButton-root')];
        const t = items[idx]?.textContent?.trim().slice(0, 30) || '';
        items[idx]?.click();
        return t;
      }, i);
      await settle(page, 450);
      const s = await state(page);
      check(`${op} 路線[${i}] ${label} →駅/発車`, ['stations','depart','location'].includes(s.view)
        && s.paneText[s.view] > 10, `${s.view} len=${s.paneText[s.view]}`);
      if (s.view === 'stations') {
        // 駅を選ぶ→方向候補チップ→発車案内へ
        /* 方向候補チップが出るまで待つ（MUIマウント待ち。前路線のpickerOpen残留で
           閉じてしまった場合は再クリックする） */
        let choice = [];
        for (let attempt = 0; attempt < 4 && !choice.length; attempt++) {
          await page.evaluate(() => {
            const items = [...document.querySelectorAll('#pane-stations .MuiListItemButton-root')];
            items[items.length - 1]?.click();
          });
          await settle(page, 300);
          choice = await page.evaluate(() => {
            const chips = [...document.querySelectorAll('#pane-stations .MuiChip-root')]
              .filter((c) => !c.textContent.includes('My駅'));
            return chips.map((c) => c.textContent.trim());
          });
        }
        await page.evaluate(() => {
          const chips = [...document.querySelectorAll('#pane-stations .MuiChip-root')]
            .filter((c) => !c.textContent.includes('My駅'));
          chips[0]?.click();
        });
        check(`${op} 路線[${i}] 方向候補あり`, choice.length > 0, choice.join('/'));
        await settle(page, 350);
        const s2 = await state(page);
        check(`${op} 路線[${i}] 駅選択→発車`, s2.view === 'depart' && s2.paneText.depart > 10,
          `${s2.view} ${s2.subtitle}`);
      }
    }
  }
  console.log('lines checked:', lineCount);
  check('全路線巡回 pageerrorなし', errors.length === 0, errors.slice(0, 3).join(' | '));
  await context.close();
}

/* ===== 4. 方向切替・終端駅・テーマ/自動更新の永続化 ===== */
{
  const { context, page, errors } = await newPage({ width: 390, height: 844 }, () => {
    localStorage.setItem('odakyuM3.operator', JSON.stringify('odakyu'));
  });
  await page.goto(base + '?operator=odakyu', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__trainApp, null, { timeout: 30000 });
  await settle(page, 1500);
  // 方向チップを全部押して空白化しない
  const chips = await page.evaluate(() =>
    [...document.querySelectorAll('#pane-depart [data-mui] button, #pane-depart .dir, #pane-depart button')]
      .map((b) => b.textContent.trim()).filter((t) => t.includes('方面')));
  for (const label of [...new Set(chips)]) {
    await page.evaluate((t) => {
      [...document.querySelectorAll('#pane-depart button')]
        .find((b) => b.textContent.trim() === t)?.click();
    }, label);
    await settle(page, 700);
    const s = await state(page);
    check(`小田急 方向「${label}」空白でない`, s.paneText.depart > 10, s.subtitle);
  }
  await page.evaluate(() => { window.__trainApp.cycleTheme(); window.__trainApp.setAuto(true); });
  await settle(page, 300);
  const before = await state(page);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__trainApp, null, { timeout: 30000 });
  await settle(page, 1200);
  const after = await state(page);
  check('テーマ永続化', after.themePref === before.themePref, `${before.themePref}->${after.themePref}`);
  check('自動更新永続化', after.autoRefresh === true && after.intervals === 1,
    `auto=${after.autoRefresh} intervals=${after.intervals}`);
  check('方向系 pageerrorなし', errors.length === 0, errors.join(' | '));
  await context.close();
}

/* ===== 5. エラー時表示と復帰 ===== */
{
  failMode = true;
  const { context, page, errors } = await newPage({ width: 390, height: 844 }, () => {
    localStorage.setItem('odakyuM3.operator', JSON.stringify('odakyu'));
  });
  await page.goto(base + '?operator=odakyu', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__trainApp, null, { timeout: 30000 });
  await settle(page, 2500);
  let s = await state(page);
  check('取得失敗でも空白でない', s.paneText.depart > 10 && s.paneText.location > 10,
    JSON.stringify(s.paneText));
  const hasRetry = await page.evaluate(() =>
    !!document.querySelector('[data-retry]') ||
    document.body.textContent.includes('再試行') ||
    document.body.textContent.includes('取得できません'));
  check('取得失敗でエラー/再試行導線', hasRetry);
  failMode = false;
  await page.evaluate(() => window.__trainApp.refresh(true));
  await settle(page, 2000);
  s = await state(page);
  check('復帰後は描画される', s.paneText.depart > 10, `len=${s.paneText.depart}`);
  check('エラー系 pageerrorなし', errors.length === 0, errors.join(' | '));
  await context.close();
}

/* ===== 6. ブラウザ戻る（履歴） ===== */
{
  const { context, page } = await newPage({ width: 390, height: 844 }, () => {
    localStorage.setItem('odakyuM3.operator', JSON.stringify('odakyu'));
  });
  await page.goto(base + '?operator=odakyu', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__trainApp, null, { timeout: 30000 });
  await settle(page, 1200);
  await page.evaluate(() => window.__trainApp.setView('location'));
  await settle(page, 400);
  await page.evaluate(() => window.__trainApp.showHome());
  await settle(page, 400);
  await page.goBack().catch(() => {});
  await settle(page, 600);
  const s = await page.evaluate(() => window.__trainApp?.getState?.() || null).catch(() => null);
  check('ブラウザ戻るでアプリ内前画面へ', !!s && s.view === 'location', s ? s.view : 'page gone');
  await context.close();
}

const failed = results.filter((r) => !r.ok);
console.log(`checks: ${results.length}, failed: ${failed.length}`);
if (failed.length) console.log('FAILED:', failed.map((f) => f.name).join(' / '));
console.log(failed.length ? 'AUDIT NG' : 'ALL OK');
await browser.close();
server.close();
process.exit(failed.length ? 1 : 0);
