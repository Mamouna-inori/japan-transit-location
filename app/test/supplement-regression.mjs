// 終電補完の回帰テスト（2026-12-28 修正分）
// 使い方: npm run build && node test/supplement-regression.mjs
// メトロ方向選択 / exhaustive証明 / 京成添字 / HTML時刻表パース /
// 次発型（相鉄・西武・阪神）の最終表示モックを確認する。
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
let failures = 0;
const check = (name, cond, extra = '') => {
  console.log((cond ? 'OK  ' : 'NG  ') + name + (extra ? ' ' + extra : ''));
  if (!cond) failures++;
};

/* ===== Worker HTML時刻表パーサ（実HTML構造のフィクスチャ） ===== */
{
  const worker = fs.readFileSync(path.join(root, 'worker.js'), 'utf8');
  const start = worker.indexOf('function htmlTextOf(html) {');
  const end = worker.indexOf('async function handleTimetable(request, url) {');
  const htmlTimetableText = new Function(
    worker.slice(start, end) + '; return htmlTimetableText;')();

  // 横浜市営 ekitan 型: 時行 + data-dest、後ろに反対方向表が続く
  const yokohama = `<table>
    <tr><td>22</td><td><ul>
      <li data-tr-type="普通" data-dest="あざみ野"><span class="time-min">24</span></li>
      <li data-tr-type="普通" data-dest="あざみ野"><span class="time-min">39</span></li></ul></td></tr>
    <tr><td>23</td><td><ul>
      <li data-tr-type="快速" data-dest="あざみ野"><span class="time-min">02</span></li>
      <li data-tr-type="普通" data-dest="あざみ野"><span class="time-min">55</span></li></ul></td></tr>
    <tr><td>00</td><td><ul>
      <li data-tr-type="普通" data-dest="あざみ野"><span class="time-min">57</span></li></ul></td></tr>
    <tr><td>22</td><td><ul>
      <li data-tr-type="普通" data-dest="湘南台"><span class="time-min">16</span></li></ul></td></tr>
    </table>`;
  const y = htmlTimetableText(yokohama, '0');
  check('yokohama hour rows', y.entries.length === 5
    && y.entries[0].time === '22:24' && y.entries[2].time === '23:02'
    && y.entries[4].time === '00:57'
    && y.entries.every((e) => !e.raw.includes('湘南台')),
    JSON.stringify(y.entries));

  // 京急型: syasyubox + 凡例。凡例の「10」を時と誤認しない
  const keikyu = `<div>行き先 羽−羽田空港 ／ 浦−浦賀 備考</div><table>
    <tr><th>種別</th><td><span class="syasyu1001"><span class="min1001">10</span>普通</span>
    <span class="syasyu1003"><span class="min1003">10</span>特急</span></td></tr>
    <tr><th class="side01">22</th><td>
      <div class="syasyubox syasyu1001"><a>浦<br><span>02</span></a></div>
      <div class="syasyubox syasyu1003"><a>羽<br><span>09</span></a></div></td></tr>
    <tr><th class="side01">23</th><td>
      <div class="syasyubox syasyu1003"><a>A 羽<br><span>35</span></a></div></td></tr>
    <tr><th class="side01">0</th><td>
      <div class="syasyubox syasyu1001"><a>浦<br><span>59</span></a></div></td></tr>
    </table>`;
  const k = htmlTimetableText(keikyu, '0');
  check('keikyu syasyubox', k.entries.length === 4
    && k.entries[0].time === '22:02' && k.entries[0].raw === '普通 浦賀'
    && k.entries[1].raw === '特急 羽田空港'
    && k.entries.every((e) => +e.time.slice(0, 2) <= 27),
    JSON.stringify(k.entries));

  // 東武型: diagramBody + 平日/土曜/日曜列。dwで列を選ぶ
  const tobu = `<div>中 = 中央林間 、 無印 = 浅草
    <span class="d_04">普通</span>、<span class="d_18">準急</span></div>
    <ul><li class="diagramBody"><div class="time">05</div>
    <div class="weekday "><div class="parallelClockDisp"><nobr>
      <span class="d_04">10</span><span class="top_mark"></span></nobr></div>
    <div class="parallelClockDisp"><nobr>
      <span class="d_18">35</span><span class="top_mark">中</span></nobr></div></div>
    <div class="saturday "><div class="parallelClockDisp"><nobr>
      <span class="d_04">12</span><span class="top_mark"></span></nobr></div></div>
    <div class="holiday "><div class="parallelClockDisp"><nobr>
      <span class="d_04">14</span><span class="top_mark"></span></nobr></div></div>
    </li></ul>`;
  const t0 = htmlTimetableText(tobu, '0');
  const t1 = htmlTimetableText(tobu, '1');
  check('tobu diagram weekday', t0.entries.length === 2
    && t0.entries[0].raw === '普通 浅草' && t0.entries[1].raw === '準急 中央林間',
    JSON.stringify(t0.entries));
  check('tobu diagram saturday', t1.entries.length === 1
    && t1.entries[0].time === '05:12', JSON.stringify(t1.entries));

  // ゴミ時刻（34:xx等）は返さない
  const garbage = `<div>34:10 51:20 5:21 普通 成田空港 25:10 普通 京成高砂</div>`;
  const g = htmlTimetableText(garbage, '0');
  check('garbage times dropped', g.entries.every((e) => +e.time.slice(0, 2) <= 27)
    && g.entries.some((e) => e.time === '05:21'),
    JSON.stringify(g.entries));
}

/* ===== engine（ブラウザ内 audit 経由） ===== */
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
const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e.message || e)));
await page.goto(base, { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__trainApp?.audit?.parseMetroTimetable,
  null, { timeout: 30000 });

const result = await page.evaluate(() => {
  const A = window.__trainApp.audit;
  const out = {};
  const item = (dirName, dest, time) => ({
    line: { directions: [{ name: dirName }] },
    timetables: [{ active: true, operations: [{ time: '2027-01-04T' + time + ':00+09:00', type: '各駅停車', train_no: 'A1', destinations: [dest] }] }],
  });
  // 千代田線直通画面・綾瀬: 北綾瀬/我孫子をマージ、代々木上原は反対方向
  const chiyoda = A.metroLines().find((l) => l.id === 'chiyoda');
  const ayaseIdx = chiyoda.stations.findIndex((s) => s[2] === '綾瀬');
  const json = { timetable_items: [
    item('代々木上原', '代々木上原', '23:50'),
    item('北綾瀬', '北綾瀬', '23:55'),
    item('我孫子', '我孫子', '23:58'),
  ] };
  out.chiyodaDown = A.parseMetroTimetable(json,
    { line: chiyoda, stIdx: ayaseIdx, dir: 'down', stationName: '綾瀬', numbering: 'C19' })
    .map((e) => e.dest);
  out.chiyodaUp = A.parseMetroTimetable(json,
    { line: chiyoda, stIdx: ayaseIdx, dir: 'up', stationName: '綾瀬', numbering: 'C19' })
    .map((e) => e.dest);
  // 半蔵門線直通画面・押上: 方向名は渋谷/東武動物公園（終端は中央林間）
  const hanzomon = A.metroLines().find((l) => l.id === 'hanzomon');
  const oshiageIdx = hanzomon.stations.findIndex((s) => s[2] === '押上');
  const json2 = { timetable_items: [
    item('渋谷', '中央林間', '23:50'), item('東武動物公園', '久喜', '23:55'),
  ] };
  out.hanzomonUp = A.parseMetroTimetable(json2,
    { line: hanzomon, stIdx: oshiageIdx, dir: 'up', stationName: '押上', numbering: 'Z14' })
    .map((e) => e.dest);
  out.hanzomonDown = A.parseMetroTimetable(json2,
    { line: hanzomon, stIdx: oshiageIdx, dir: 'down', stationName: '押上', numbering: 'Z14' })
    .map((e) => e.dest);
  // 大江戸線・都庁前: 3方向（練馬・光が丘/六本木・大門/飯田橋・両国）
  const oedoLine = { id: 1, stations: [
    ['E28', 'E28', '都庁前'], ['E01', 'E01', '新宿西口'], ['E12', 'E12', '両国'],
    ['E20', 'E20', '大門'], ['E27', 'E27', '新宿'], ['E28', 'E28', '都庁前'],
    ['E35', 'E35', '練馬'], ['E38', 'E38', '光が丘'],
  ] };
  const json3 = { timetable_items: [
    item('練馬・光が丘', '光が丘', '23:50'),
    item('六本木・大門', '都庁前', '23:52'),
    item('飯田橋・両国', '光が丘', '23:54'),
  ] };
  out.oedoDown = A.parseMetroTimetable(json3,
    { line: oedoLine, stIdx: 0, dir: 'down', stationName: '都庁前', numbering: 'E28' })
    .map((e) => e.time);
  out.oedoUp = A.parseMetroTimetable(json3,
    { line: oedoLine, stIdx: 0, dir: 'up', stationName: '都庁前', numbering: 'E28' })
    .map((e) => e.time);
  // exhaustive証明
  const P = A.supplementProof;
  out.proof = {
    dirMismatch: P({ fullSource: true, fetchOk: true, rawCount: 0, futureCount: 0, rawTimes: [], nowMin: 23 * 60 }),
    afterLast: P({ fullSource: true, fetchOk: true, rawCount: 200, futureCount: 0, rawTimes: ['05:10', '23:55'], nowMin: 24 * 60 + 30 }),
    brokenParse: P({ fullSource: true, fetchOk: true, rawCount: 300, futureCount: 0, rawTimes: ['05:10', '05:59'], nowMin: 23 * 60 }),
    fetchFail: P({ fullSource: true, fetchOk: false, rawCount: 200, futureCount: 3, rawTimes: ['23:55'], nowMin: 23 * 60 }),
    sotetsuFull: P({ fetchOk: true, nextTrainLimit: 7, rawCount: 7, rawTimes: ['23:50'], nowMin: 23 * 60 + 40 }),
    sotetsuUnder: P({ fetchOk: true, nextTrainLimit: 7, rawCount: 6, rawTimes: ['23:50'], nowMin: 23 * 60 + 40 }),
    sotetsuNextDay: P({ fetchOk: true, nextTrainLimit: 7, rawCount: 7, rawTimes: ['23:55', '05:10'], nowMin: 23 * 60 + 50 }),
    seibuFull: P({ fetchOk: true, nextTrainLimit: 4, rawCount: 4, rawTimes: ['23:50'], nowMin: 23 * 60 + 40 }),
    hanshinUnder: P({ fetchOk: true, nextTrainLimit: 4, rawCount: 3, rawTimes: ['23:50'], nowMin: 23 * 60 + 40 }),
  };
  // 京成 青砥 -> 254-8
  const keiseiMain = A.genLines('keisei').find((l) => l.id === 'main');
  const aoto = keiseiMain.stations.find((s) => s[2] === '青砥');
  out.keiseiAoto = A.keiseiMainEkitanIdx(keiseiMain, aoto);
  // 相鉄/西武 最終表示モック: 後続が着ける行先は最終にしない
  out.finalMock = A.finalTrainFlags(
    [{ dest: '大和', depMin: 23 * 60 + 50 }, { dest: '海老名', depMin: 23 * 60 + 55 },
     { dest: '大和', depMin: 24 * 60 + 5 }],
    ['横浜', '西谷', '二俣川', '大和', '海老名'], 2, 1, 23 * 60 + 40);
  return out;
});
console.log(JSON.stringify(result, null, 1));
check('chiyoda ayase down merges kita-ayase+abiko',
  result.chiyodaDown.join(',') === '北綾瀬,我孫子');
check('chiyoda ayase up only yoyogi-uehara',
  result.chiyodaUp.join(',') === '代々木上原');
check('hanzomon oshiage up', result.hanzomonUp.join(',') === '中央林間');
check('hanzomon oshiage down', result.hanzomonDown.join(',') === '久喜');
check('oedo tochomae down merges branch+loop',
  result.oedoDown.join(',') === '23:50,23:54');
check('oedo tochomae up loop only', result.oedoUp.join(',') === '23:52');
check('proof dir mismatch false', result.proof.dirMismatch === false);
check('proof after last true', result.proof.afterLast === true);
check('proof broken parse false', result.proof.brokenParse === false);
check('proof fetch fail false', result.proof.fetchFail === false);
check('proof sotetsu at limit false', result.proof.sotetsuFull === false);
check('proof sotetsu under limit true', result.proof.sotetsuUnder === true);
check('proof sotetsu next-day true', result.proof.sotetsuNextDay === true);
check('proof seibu at limit false', result.proof.seibuFull === false);
check('proof hanshin under limit true', result.proof.hanshinUnder === true);
check('keisei aoto ekitan idx 8', result.keiseiAoto === 8, 'got ' + result.keiseiAoto);
check('final mock', JSON.stringify(result.finalMock) === '[false,true,true]');
check('no page errors', errors.length === 0, errors.join('; '));

await browser.close();
server.close();
console.log(failures ? `FAIL ${failures}` : 'ALL OK');
process.exit(failures ? 1 : 0);
