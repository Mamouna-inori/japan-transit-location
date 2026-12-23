// 実データ描画＋事業者切替往復テスト（Playwright Chromium）
// 使い方: npm run build && node test/smoke.mjs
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
console.log('serving', root, 'at', base);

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
// VM内Chromiumから外部APIへ直接出られない環境向け: Node側fetch（環境プロキシ経由）で中継
await page.route('**/*', async (route) => {
  const url = route.request().url();
  if (url.startsWith(base) || url.startsWith('data:') || url.startsWith('blob:')) {
    return route.continue();
  }
  try {
    // 京急・TXのWorker中継ルートは未デプロイのため、smokeでは上流へ直接中継して
    // フロント側の取得・描画を検証する（Worker自体の検証ではない）
    let fetchUrl = url;
    const u = new URL(url);
    if (u.pathname === '/keikyu/train') fetchUrl = 'https://app-kq.net/api/train';
    else if (u.pathname === '/keikyu/status') fetchUrl = 'https://app-kq.net/api/serviceStatus/ekitan';
    else if (u.pathname.startsWith('/keikyu/timetable/'))
      fetchUrl = 'https://app-kq.net/api/locationTimetable/' + u.pathname.split('/').pop();
    else if (u.pathname === '/tx/trains') fetchUrl = 'https://external-data.tx-app.com/tid/trains.json?' + Date.now();
    else if (u.pathname === '/tx/status') fetchUrl = 'https://external-data.tx-app.com/status.json';
    else if (u.pathname.startsWith('/tx/stops/')) {
      const [, , , date, no] = u.pathname.split('/');
      fetchUrl = `https://external-data.tx-app.com/stop_stations/${date}/${no}.json?${Date.now()}`;
    }
    if (u.pathname.startsWith('/tobu/line/')) {
      // 東武Workerルート未デプロイ時の中継: worker.js の parseTobu を流用して上流HTMLをJSON化
      const code = u.pathname.split('/').pop();
      const up = await fetch('https://static.tobuspapp.jp/html/operation_tobupo/' + code + '.html',
        { headers: { 'User-Agent': 'Mozilla/5.0' } });
      const src = fs.readFileSync(path.join(root, 'worker.js'), 'utf8');
      const parseTobu = eval(src.slice(src.indexOf('function parseTobu'),
        src.indexOf('async function handleTobu')) + ';parseTobu');
      return route.fulfill({ status: 200, contentType: 'application/json',
        headers: { 'Access-Control-Allow-Origin': '*' },
        body: JSON.stringify(parseTobu(await up.text())) });
    }
    // 他地域事業者Workerルート未デプロイ時の中継（公式上流へ直接／HTMLはworker.jsパーサ流用）
    const workerSrc = () => fs.readFileSync(path.join(root, 'worker.js'), 'utf8');
    const relay = async (upstream) => {
      const up = await fetch(upstream, { headers: { 'User-Agent': 'Mozilla/5.0' } });
      return route.fulfill({ status: up.status, contentType: 'application/json',
        headers: { 'Access-Control-Allow-Origin': '*' }, body: await up.text() });
    };
    let m;
    if ((m = u.pathname.match(/^\/jrwest\/line\/([a-z0-9]+)$/)))
      return relay('https://www.train-guide.westjr.co.jp/api/v3/' + m[1] + '.json');
    if ((m = u.pathname.match(/^\/jrwest\/traffic\/([a-z]+)$/)))
      return relay('https://www.train-guide.westjr.co.jp/api/v3/area_' + m[1] + '_trafficinfo.json');
    if ((m = u.pathname.match(/^\/jrhokkaido\/line\/(\d{2})$/)))
      return relay('https://www3.jrhokkaido.co.jp/trainlocation/json/location/now/location_' + m[1] + '_now.json');
    if ((m = u.pathname.match(/^\/jrhokkaido\/daiya\/(\d{2})$/)))
      return relay('https://www3.jrhokkaido.co.jp/webunkou/json/daiya/daiya_' + m[1] + '.json');
    if (u.pathname === '/jrhokkaido/departures') {
      const station = u.searchParams.get('station');
      const senkus = ['00','02','05','06','07','09','10','11','12','13','14','15','17','19'];
      const all = await Promise.all(senkus.map(async (senku) => {
        try {
          const up = await fetch('https://www3.jrhokkaido.co.jp/webunkou/json/daiya/daiya_' + senku + '.json',
            { headers: { 'User-Agent': 'Mozilla/5.0' } });
          return (await up.json()).today || [];
        } catch (e) { return []; }
      }));
      const departures = [];
      for (const daiya of all) for (const tr of daiya) {
        const stops = tr.stations || [];
        const i = stops.findIndex((x) => String(x.key) === station);
        if (i < 0 || i === stops.length - 1) continue;
        departures.push({ time: String(stops[i].time || '').slice(0, 5),
          destKey: tr.shuEkiKey || '', no: String(tr.cbango || ''), start: i === 0 });
      }
      departures.sort((a, b) => a.time.localeCompare(b.time));
      return route.fulfill({ status: 200, contentType: 'application/json',
        headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({ departures }) });
    }
    if (u.pathname === '/keihan/position')
      return relay('https://www.keihan.co.jp/zaisen-up/trainPositionList.json');
    if (u.pathname === '/keihan/stops' || u.pathname === '/keihan/departures') {
      const up = await fetch('https://www.keihan.co.jp/zaisen-up/startTimeList.json',
        { headers: { 'User-Agent': 'Mozilla/5.0' } });
      const data = await up.json();
      const trains = (data.TrainInfo || []).map((t) => ({ wdf: String(t.wdfBlockNo),
        stops: (t.diaStationInfoObjects || []).map((x) => ({
          num: 'KH' + String(x.stationNumber).slice(0, 2),
          name: x.stationNameJp, time: x.stationDepTime })) }));
      let body;
      if (u.pathname === '/keihan/stops') {
        const rec = trains.find((t) => t.wdf === u.searchParams.get('wdf'));
        body = { stops: rec ? rec.stops : [] };
      } else {
        const station = u.searchParams.get('station');
        const out = [];
        for (const t of trains) {
          const i = t.stops.findIndex((x) => x.num === station && /^\d{2}:\d{2}$/.test(x.time));
          if (i < 0 || i === t.stops.length - 1) continue;
          const dest = t.stops[t.stops.length - 1];
          const destNo = +dest.num.slice(2);
          out.push({ time: t.stops[i].time, dest: dest.name, destNum: dest.num,
            up: destNo >= 51 ? false : destNo > +station.slice(2) });
        }
        body = { departures: out.sort((a, b) => a.time.localeCompare(b.time)) };
      }
      return route.fulfill({ status: 200, contentType: 'application/json',
        headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(body) });
    }
    if ((m = u.pathname.match(/^\/meitetsu\/line\/([A-Z0-9]+)$/))) {
      const up = await fetch('https://top.meitetsu.co.jp/trainlocation/TrainRunningPosition' + m[1] + '.aspx',
        { headers: { 'User-Agent': 'Mozilla/5.0' } });
      const src = workerSrc();
      const parseMeitetsu = eval(src.slice(src.indexOf('function parseMeitetsu'),
        src.indexOf('async function handleMeitetsu')) + ';parseMeitetsu');
      return route.fulfill({ status: 200, contentType: 'application/json',
        headers: { 'Access-Control-Allow-Origin': '*' },
        body: JSON.stringify(parseMeitetsu(await up.text())) });
    }
    if ((m = u.pathname.match(/^\/kintetsu\/line\/(\d{2})$/))) {
      const up = await fetch('https://tid.kintetsu.co.jp/LocationWeb/trainlocationinfoweb' + m[1] + '.html',
        { headers: { 'User-Agent': 'Mozilla/5.0' } });
      const src = workerSrc();
      const parseKintetsu = eval(src.slice(src.indexOf('function parseKintetsu'),
        src.indexOf('async function handleKintetsu')) + ';parseKintetsu');
      return route.fulfill({ status: 200, contentType: 'application/json',
        headers: { 'Access-Control-Allow-Origin': '*' },
        body: JSON.stringify(parseKintetsu(await up.text())) });
    }
    const res = await fetch(fetchUrl, { headers: { 'User-Agent': 'Mozilla/5.0' } });
    const body = Buffer.from(await res.arrayBuffer());
    await route.fulfill({
      status: res.status,
      contentType: res.headers.get('content-type') || 'application/json',
      headers: { 'Access-Control-Allow-Origin': '*' },
      body,
    });
  } catch (e) {
    await route.abort();
  }
});
const errors = [];
page.on('pageerror', (e) => errors.push(String(e.message || e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

await page.goto(base + '?operator=odakyu', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__trainApp, null, { timeout: 30000 });
await page.waitForTimeout(6000);

const results = [];
for (const op of ['odakyu', 'keio', 'jr', 'toei', 'sotetsu', 'seibu', 'keisei', 'keikyu', 'tx', 'yokohama', 'metro', 'tokyu','tobu', 'jrwest', 'keihan', 'kintetsu', 'meitetsu', 'jrhokkaido', 'odakyu', 'jr', 'odakyu']) {
  await page.evaluate((o) => window.__trainApp.setOperator(o), op);
  await page.waitForTimeout(2500);
  const info = await page.evaluate(() => {
    const t = (id) => document.getElementById(id)?.textContent?.trim() || '';
    return {
      depart: t('pane-depart'), loc: t('pane-location'),
      cards: document.querySelectorAll('#pane-depart .depart-card').length,
      pos: document.querySelector('#pane-depart .depart-pos')?.textContent?.trim() || '',
      title: document.getElementById('appTitle')?.textContent || '',
    };
  });
  const ok = info.depart.length > 20 && info.loc.length > 20 && !info.depart.includes('読み込んでいます');
  results.push({ op, ok });
  console.log(op, ok ? 'OK' : 'NG', info.title, 'depart', info.depart.length,
    'loc', info.loc.length, 'cards', info.cards, 'pos:', info.pos.slice(0, 60));
}

// 詳細シート
await page.evaluate(() => window.__trainApp.setView('location'));
await page.waitForTimeout(1000);
const card = await page.$('#pane-location .train-card[data-train]');
if (card) {
  await card.click();
  await page.waitForTimeout(3000);
  const dlg = await page.evaluate(() =>
    document.querySelector('.MuiDialog-root')?.textContent?.trim() || '');
  console.log('sheet:', dlg.length > 20 ? 'OK' : 'NG', dlg.slice(0, 80));
  results.push({ op: 'sheet', ok: dlg.length > 20 });
  await page.evaluate(() => window.closeDialog?.());
} else console.log('sheet: SKIP (no train card)');

// 方面保持: 小田急 下り選択→駅タップで下り維持を確認
const dirCheck = await page.evaluate(async () => {
  const before = document.querySelector('#pane-depart .dir')?.textContent || '';
  const row = document.querySelector('#pane-location [data-pick="018"]');
  if (row) row.click();
  await new Promise((r) => setTimeout(r, 2500));
  const after = document.querySelector('#pane-depart .dir')?.textContent || '';
  return { before, after };
});
console.log('direction:', dirCheck);

console.log('state:', await page.evaluate(() => JSON.stringify(window.__trainApp.getState())));
console.log('page errors:', errors.slice(0, 5));
const failed = results.filter((r) => !r.ok);
console.log(failed.length ? `FAILED: ${failed.map((f) => f.op).join(',')}` : 'ALL OK');
await browser.close();
server.close();
process.exit(failed.length ? 1 : 0);
