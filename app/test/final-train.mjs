// 行き先別最終列車「最終列車です。」の判定テスト
// 使い方: npm run build && node test/final-train.mjs
// 判定は行先名一致ではなく到達可能性で行う。
// 例: 清澄白河ゆきの最後でも後続に押上ゆきがあれば最終とは出さない。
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
const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
await context.addInitScript(() => localStorage.setItem('odakyuM3.operator', JSON.stringify('odakyu')));
const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e.message || e)));

// 小田急モック: 町田・小田原方面の終電間際
// 各停相模大野 → 急行小田原 → 各停相模大野（最終）
// 期待: 1本目は後続が相模大野に着けるので最終でない。
//       急行小田原と最後の各停相模大野が最終。
const stationNames = { '001': '新宿', '002': '代々木上原', '011': '成城学園前', '015': '登戸',
  '018': '町田', '023': '新百合ヶ丘', '028': '相模大野', '036': '大和', '040': '海老名', '047': '小田原' };
const stations = [];
for (let i = 1; i <= 47; i++) {
  const c = String(i).padStart(3, '0');
  stations.push({ station_code: c, station_name: stationNames[c] || '駅' + i,
    station_kana: '', line_code: 1, station_numbering: 'OH' + String(i).padStart(2, '0') });
}
const sched = (code, type, typeName, dest, sec, n) => ({
  train_code: code, train_type: type, train_type_name: typeName,
  final_destination_name: dest, departure_time: sec, departure_number: n,
  home_no: '3', number_of_cars: 10, estimate_delay: 0,
});
await page.route('**/*', async (route) => {
  const url = route.request().url();
  if (url.startsWith(base) || url.startsWith('data:') || url.startsWith('blob:')) return route.continue();
  let body = '{}';
  if (url.includes('/master/data')) body = JSON.stringify({ stations });
  else if (url.includes('/trains/schedules/depart')) {
    body = JSON.stringify({ schedules: [
      sched('1001', 7, '各駅停車', '相模大野', 24 * 3600 + 10 * 60, 1),
      sched('1002', 2, '急行', '小田原', 24 * 3600 + 20 * 60, 2),
      sched('1003', 7, '各駅停車', '相模大野', 24 * 3600 + 30 * 60, 3),
    ] });
  } else if (url.includes('/service/status_detail')) {
    body = JSON.stringify({ hp_title: '運行情報', hp_status: '' });
  } else if (url.includes('/service/status/')) body = JSON.stringify({ status: [] });
  else if (url.includes('/romancecars')) body = JSON.stringify({ trains: [], schedules: [] });
  else if (url.includes('/trains')) body = JSON.stringify({ trains: [] });
  return route.fulfill({ status: 200, contentType: 'application/json',
    headers: { 'Access-Control-Allow-Origin': '*' }, body });
});
await page.clock.setFixedTime(new Date('2026-12-23T23:50:00+09:00'));
await page.goto(base + '?station_code=018&direction_code=2', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__trainApp?.audit?.finalTrainFlags, null, { timeout: 30000 });
await page.waitForTimeout(2500);

let failed = 0;
const check = (name, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  console.log(name, ok ? 'OK' : `NG got=${JSON.stringify(got)} want=${JSON.stringify(want)}`);
  if (!ok) failed++;
};

// 単体ケース（半蔵門線: 神保町→大手町→三越前→水天宮前→清澄白河→住吉→錦糸町→押上）
const unit = await page.evaluate(() => {
  const f = window.__trainApp.audit.finalTrainFlags;
  const names = ['渋谷', '表参道', '青山一丁目', '永田町', '半蔵門', '九段下', '神保町',
    '大手町', '三越前', '水天宮前', '清澄白河', '住吉', '錦糸町', '押上〈スカイツリー前〉'];
  const stIdx = names.indexOf('神保町');
  return {
    // 清澄白河ゆきの後に押上ゆき → 清澄白河ゆきは最終でない、押上ゆきが最終
    kiyosumiThenOshiage: f([{ dest: '清澄白河' }, { dest: '押上〈スカイツリー前〉' }], names, stIdx, 1, 23 * 60),
    // 清澄白河ゆきが本当に最後 → 最終
    kiyosumiLast: f([{ dest: '押上〈スカイツリー前〉' }, { dest: '清澄白河' }], names, stIdx, 1, 23 * 60),
    // 後続が清澄白河を通過確定（急行等）→ 清澄白河ゆきは最終
    passingLater: f([{ dest: '清澄白河' },
      { dest: '押上〈スカイツリー前〉', passes: () => true }], names, stIdx, 1, 23 * 60),
    // 後続の停車可否が不明 → 誤表示を避けて出さない
    unknownLater: f([{ dest: '清澄白河' },
      { dest: '押上〈スカイツリー前〉', passes: () => null }], names, stIdx, 1, 23 * 60),
    // 後続が手前終着（水天宮前ゆき）→ 清澄白河ゆきは最終
    shortLater: f([{ dest: '清澄白河' }, { dest: '水天宮前' }], names, stIdx, 1, 23 * 60),
    // 画面外行先（東武動物公園ゆき）の後に画面内終着 → 最終
    offScreenDest: f([{ dest: '東武動物公園' }, { dest: '押上〈スカイツリー前〉' }], names, stIdx, 1, 23 * 60),
    // 画面外行先の後に別の画面外行先 → 分岐不明なので出さない
    offScreenBoth: f([{ dest: '東武動物公園' }, { dest: '久喜' }], names, stIdx, 1, 23 * 60),
    // 上り（添字減少）: 渋谷ゆきの後に中央林間ゆき（画面外）→ 出さない／逆は最終
    upDir: f([{ dest: '渋谷' }, { dest: '中央林間' }], names, stIdx, -1, 23 * 60),
    upDirLast: f([{ dest: '中央林間' }, { dest: '渋谷' }], names, stIdx, -1, 23 * 60),
  };
});
check('清澄白河ゆき→押上ゆき', unit.kiyosumiThenOshiage, [false, true]);
check('押上ゆき→清澄白河ゆき(最後)', unit.kiyosumiLast, [true, true]);
check('後続が通過確定', unit.passingLater, [true, true]);
check('後続の停車不明', unit.unknownLater, [false, true]);
check('後続が手前終着', unit.shortLater, [true, true]);
check('画面外行先→画面内終着', unit.offScreenDest, [true, true]);
check('画面外行先→別の画面外行先', unit.offScreenBoth, [false, true]);
check('上り 渋谷ゆき→中央林間ゆき', unit.upDir, [false, true]);
check('上り 中央林間ゆき→渋谷ゆき(最後)', unit.upDirLast, [true, true]);

// 翌朝初電（夜間停泊）の誤判定防止（2026-12-23 中央線日野 0:37、
// 東京停泊中 5:57頃発 快速高尾行471Tに最終表示が出た件）
// 中央線: 東京→神田→…→日野→豊田→八王子→高尾（添字増加=下り）
const jr = await page.evaluate(() => {
  const f = window.__trainApp.audit.finalTrainFlags;
  const names = ['東京', '神田', '御茶ノ水', '四ツ谷', '新宿', '中野', '三鷹',
    '立川', '日野', '豊田', '八王子', '高尾'];
  const stIdx = names.indexOf('日野');
  const now0037 = 24 * 60 + 37; // 0:37 = 1477
  return {
    // 当日終電 0:30高尾行 の後に停泊初電 5:57高尾行（JR表記1797）
    lastThenStabled: f([{ dest: '高尾', depMin: 1470 },
      { dest: '高尾', depMin: 1797, preDepart: true }], names, stIdx, 1, now0037),
    // 停泊初電だけが残っている（終電後）
    stabledOnly: f([{ dest: '高尾', depMin: 1797, preDepart: true }],
      names, stIdx, 1, now0037),
    // 時計表記357（GEN/都営/京王補完・小田急5:57発）でも翌朝扱い
    clockMorning: f([{ dest: '高尾', depMin: 1470 },
      { dest: '高尾', depMin: 357 }], names, stIdx, 1, now0037),
    clockMorningOnly: f([{ dest: '高尾', depMin: 357 }], names, stIdx, 1, now0037),
    // 終電間際 23:30現在: 相模大野相当（豊田止まり）の後に高尾行
    // → 豊田止まりは最終でなく、高尾行が最終（本来の最終表示を維持）
    beforeLast: f([{ dest: '豊田', depMin: 1420 }, { dest: '高尾', depMin: 1430 }],
      names, stIdx, 1, 23 * 60 + 30),
    // 24時超表記の当日深夜終電は現在時刻によらず当日扱い
    afterMidnightNotation: f([{ dest: '高尾', depMin: 1470 }],
      names, stIdx, 1, 26 * 60 + 30),
    // 朝4:30現在、5:57発は当日の初電（翌日扱いにしない）。
    // 後続の高尾行があれば最終でない
    morningFirst: f([{ dest: '豊田', depMin: 357 }, { dest: '高尾', depMin: 380 }],
      names, stIdx, 1, 4 * 60 + 30),
    // 昼間（11:42現在・11:58発）は最終判定が成立しても表示しない
    daytime: f([{ dest: '高尾', depMin: 718 }], names, stIdx, 1, 11 * 60 + 42),
    // 22:00ちょうどからは表示する
    at22: f([{ dest: '高尾', depMin: 1430 }], names, stIdx, 1, 22 * 60),
    before22: f([{ dest: '高尾', depMin: 1430 }], names, stIdx, 1, 21 * 60 + 59),
  };
});
check('終電→停泊初電: 終電のみ最終', jr.lastThenStabled, [true, false]);
check('停泊初電のみ: 最終でない', jr.stabledOnly, [false]);
check('終電→翌朝初電(時計表記): 終電のみ最終', jr.clockMorning, [true, false]);
check('翌朝初電のみ(時計表記): 最終でない', jr.clockMorningOnly, [false]);
check('終電間際: 本来の最終に表示', jr.beforeLast, [false, true]);
check('24時超表記は当日終電', jr.afterMidnightNotation, [true]);
check('朝4:30は22時前なので最終表示なし', jr.morningFirst, [false, false]);
check('昼間11:42は最終表示なし', jr.daytime, [false]);
check('22:00からは最終表示あり', jr.at22, [true]);
check('21:59は最終表示なし', jr.before22, [false]);

// 乗り換え推奨の矛盾防止: 最終列車（noOnward）では推奨文を出さない
const guide = await page.evaluate(() => {
  const g = window.__trainApp.audit.branchGuideText;
  const line = { stations: [
    ['DT01', '', '渋谷', '', '田園都市線'], ['DT02', '', '池尻大橋', '', '田園都市線'],
    ['DT03', '', '三軒茶屋', '', '田園都市線']] };
  return {
    normal: g('tokyu', line, 2, 'up', { dest: '渋谷' }),
    noOnward: g('tokyu', line, 2, 'up', { dest: '渋谷' }, { noOnward: true }),
  };
});
check('渋谷止まり通常は乗換推奨あり', guide.normal.includes('半蔵門線は渋谷駅でお乗り換えです'), true);
check('最終列車では乗換推奨なし', guide.noOnward, '渋谷止まりです。');

// 実画面（小田急モック発車案内）
const cards = await page.evaluate(() =>
  [...document.querySelectorAll('#pane-depart .depart-card')].map((c) => c.textContent.replace(/\s+/g, ' ')));
console.log('depart cards:', cards);
check('発車案内カード数', cards.length, 3);
check('1本目 各停相模大野は最終でない', cards[0]?.includes('最終列車です。'), false);
check('2本目 急行小田原は最終', cards[1]?.includes('最終列車です。'), true);
check('3本目 各停相模大野は最終', cards[2]?.includes('最終列車です。'), true);
await page.screenshot({ path: '/tmp/final-train-odakyu.png' });

console.log('page errors:', errors.slice(0, 5));
console.log(failed || errors.length ? `FAILED ${failed}` : 'ALL OK');
await browser.close();
server.close();
process.exit(failed || errors.length ? 1 : 0);
