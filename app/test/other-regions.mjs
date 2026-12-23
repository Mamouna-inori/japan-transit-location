// 他地域事業者（JR西日本・JR北海道・京阪・名鉄・近鉄）の恒常監査
// 使い方: npm run build && node test/other-regions.mjs
// 路線・駅マスタ / ナンバリング画像スコープ / 英語駅名 / 行先記号の経路解決 /
// 地域分離 / Workerルート / 未対応一覧 / モック在線でのカード描画・方向反転
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { OTHER_DATA } from '../src/otherOperatorsData.js';
import { STATION_EN, translateText } from '../src/i18n.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const failures = [];
const fail = (m) => failures.push(m);
const ok = (cond, m) => { if (!cond) fail(m); };

const EXPECTED = { jrwest: 45, jrhokkaido: 15, keihan: 4, meitetsu: 20, kintetsu: 20 };
let stationTotal = 0, numbered = 0, unnumbered = 0;
const stationNames = new Set();
for (const [op, lines] of Object.entries(OTHER_DATA)) {
  ok(lines.length === EXPECTED[op], `${op} 路線数 ${lines.length} != ${EXPECTED[op]}`);
  for (const line of lines) {
    ok(line.stations.length >= 2, `${op}/${line.id} 駅数不足`);
    stationTotal += line.stations.length;
    for (const st of line.stations) {
      stationNames.add(st[2]);
      if (st[1]) numbered++; else unnumbered++;
    }
  }
}
console.log(`other-regions lines=${Object.values(EXPECTED).reduce((a, b) => a + b, 0)} stations=${stationTotal} numbered=${numbered} unnumbered=${unnumbered}`);

/* ナンバリング画像: JR西・名鉄・JR東海・伊豆急・近鉄41駅は素材画像。
   自前描画削除済み事業者（京阪・近鉄大半・JR北海道・JR四国等）は画像なし */
const numberingSrc = fs.readdirSync(root).filter((f) => /^(?:other|west)-numbering-data-\d+\.js$/.test(f)).sort((a, b) => a.localeCompare(b, undefined, { numeric: true })).map((f) => fs.readFileSync(path.join(root, f), 'utf8')).join('\n');
const windowObj = {};
eval(numberingSrc.replaceAll('window.', 'windowObj.'));
const NUMBERING = windowObj.OTHER_NUMBERING;
let imageMissing = 0;
for (const [op, lines] of Object.entries(OTHER_DATA)) {
  for (const line of lines) {
    for (const st of line.stations) {
      if (!st[1]) continue;
      const scope = st[5] || line.numScope || '';
      const expectImg = /^(jrwest|jrcentral|meitetsu|izukyu)/.test(scope || '')
        || (scope === 'kintetsu' && /^(B42|F(0[1-9]|1[0-9]|2[0-7]|42)|N1[5-7]|O(1[6-9]|2[0-3])|P23)$/.test(st[1]));
      if (expectImg && (!scope || !NUMBERING[scope]?.[st[1]])) {
        imageMissing++;
        fail(`ナンバリング画像なし ${op}/${line.id}/${st[2]} ${st[1]} scope=${scope}`);
      }
      if (!expectImg && scope && NUMBERING[scope]?.[st[1]]) {
        imageMissing++;
        fail(`自前画像が残存 ${op}/${line.id}/${st[2]} ${st[1]} scope=${scope}`);
      }
    }
  }
}
console.log(`numbering scopes=${Object.keys(NUMBERING).length} images=${Object.values(NUMBERING).reduce((a, v) => a + Object.keys(v).length, 0)} missing=${imageMissing}`);

/* 英語駅名: 全駅カバー */
const enMissing = [...stationNames].filter((n) => !STATION_EN[n]);
ok(enMissing.length === 0, `英語駅名なし ${enMissing.length}件: ${enMissing.slice(0, 10).join(',')}`);
ok(translateText('JR京都線').includes('Kyoto Line'), 'LINE_EN JR京都線');
ok(translateText('関空特急').includes('Kansai Airport'), 'TYPE_EN 関空特急');
ok(translateText('近鉄').includes('Kintetsu'), 'OPERATOR_EN 近鉄');

/* Worker・エンジン・未対応一覧 */
const worker = fs.readFileSync(path.join(root, 'worker.js'), 'utf8');
const engine = fs.readFileSync(path.join(root, 'app/src/engine.js'), 'utf8');
const readme = fs.readFileSync(path.join(root, 'README.md'), 'utf8');
for (const fn of ['handleJrWest', 'handleJrHokkaido', 'handleKeihan',
  'handleMeitetsu', 'handleKintetsu', 'handleProbe', 'parseMeitetsu', 'parseKintetsu']) {
  ok(worker.includes(fn), `worker ${fn} なし`);
}
for (const target of ['jrcentral', 'jrkyushu', 'osakametro', 'jrshikoku']) {
  ok(worker.includes(target), `probe ${target} なし`);
}
for (const fn of ['genFetchJrWest', 'genFetchJrHokkaido', 'genFetchKeihan',
  'genFetchMeitetsu', 'genFetchKintetsu']) {
  ok(engine.includes(fn), `engine ${fn} なし`);
}
for (const word of ['JR東海', 'JR九州', 'Osaka Metro', 'JR四国', '阪急', '福岡市営']) {
  ok(engine.includes(word), `もっと見る未対応一覧に ${word} なし`);
  ok(readme.includes(word), `README未対応一覧に ${word} なし`);
}

/* ---- ブラウザ: モック在線で5事業者を描画 ---- */
const MOCKS = [
  [/\/jrwest\/line\/kyoto/, { update: '', trains: [
    { no: '100M', pos: '0401_0402', direction: 0, nickname: '', type: '06',
      displayType: '新快速', dest: { text: '米原', code: '0382', line: 'hokuriku' },
      via: '', delayMinutes: 3, typeChange: '', numberOfCars: 12 },
    { no: '101M', pos: '0402_####', direction: 1, nickname: '', type: '10',
      displayType: '普通', dest: { text: '網干', code: '0454', line: 'hokuriku' },
      via: '', delayMinutes: 2, typeChange: '', numberOfCars: 8 },
    { no: '102M', pos: '0402_0403', direction: 0, nickname: ['くろしお30号'], type: '06',
      displayType: '普通', dest: '姫路', via: '', delayMinutes: 0, typeChange: '', numberOfCars: 8 }] }],
  [/\/jrwest\/traffic\//, { lines: {}, express: {} }],
  [/\/jrhokkaido\/line\/01/, { time: '', trains: [
    { cbango: '100', type: '1', shuEkiKey: '103', senku: '00', chien: 4,
      pos: 'R0P12U', ryosu: 6, rinji: 0 },
    { cbango: '101', type: '3', shuEkiKey: '076', senku: '00', chien: 2,
      pos: 'R0P13D', ryosu: 3, rinji: 0 }] }],
  [/\/jrhokkaido\/daiya\//, { today: [] }],
  [/\/keihan\/position/, { fileCreatedTime: '', locationObjects: [
    { locationRow: '10', locationCol: '1', trainDirection: '0', trainInfoObjects: [
      { trainNumber: '100', trainTypeJp: '特急', destStationNameJp: '出町柳',
        destStationNumber: '42', delayMinutes: '3', carsOfTrain: '8', wdfBlockNo: '1' }] },
    { locationRow: '100', locationCol: '3', trainDirection: '1', trainInfoObjects: [
      { trainNumber: '101', trainTypeJp: '普通', destStationNameJp: '淀屋橋',
        destStationNumber: '01', delayMinutes: '2', carsOfTrain: '7', wdfBlockNo: '2' }] }] }],
  [/\/keihan\/stops/, { stops: [] }],
  [/\/keihan\/departures/, { departures: [] }],
  [/\/meitetsu\/line\/NH/, { time: '12:00', trains: [
    { dir: 2, from: '1111', to: '1112', type: '特急', dest: '豊橋', destNum: 'NH01',
      delay: 2, route: '名古屋本線', stops: [{ num: 'NH01', name: '豊橋', arr: '12:30', dep: '' }] },
    { dir: 1, from: '1201', to: '', type: '普通', dest: '名鉄岐阜', destNum: 'NH60',
      delay: 3, route: '名古屋本線', stops: [{ num: 'NH60', name: '名鉄岐阜', arr: '13:00', dep: '' }] }] }],
  [/\/tobu\/line\/1$/, { trains: [
    { idx: 7, dest: '東武動物公園', type: '急行', delay: 0, up: false },
    { idx: 10, dest: '浅草', type: '普通', delay: 1, up: true }] }],
  [/\/tobu\/line\//, { trains: [] }],
  [/\/kintetsu\/line\/01/, { time: '2026/12/21 12:00', trains: [
    { cell: 10, up: true, dest: '奈良', delaySec: 125, typeImg: 'tr_r_05' },
    { cell: 20, up: false, dest: '難波', delaySec: 65, typeImg: 'tr_l_01' }] }],
];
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
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const pageErrors = [];
page.on('pageerror', (e) => pageErrors.push(String(e.message || e)));
await page.route('**/*', async (route) => {
  const url = route.request().url();
  if (url.startsWith(base) || url.startsWith('data:') || url.startsWith('blob:')) return route.continue();
  const hit = MOCKS.find(([re]) => re.test(url));
  return route.fulfill({ status: 200, contentType: 'application/json',
    headers: { 'Access-Control-Allow-Origin': '*' },
    body: JSON.stringify(hit ? hit[1] : {}) });
});
await page.goto(base, { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__trainApp?.audit, null, { timeout: 30000 });

const audit = await page.evaluate(() => {
  const A = window.__trainApp.audit;
  const out = {};
  out.lineCounts = Object.fromEntries(['jrwest', 'keihan', 'kintetsu', 'meitetsu', 'jrhokkaido']
    .map((op) => [op, A.genLines(op).length]));
  /* 行先記号の経路解決: JR西 京都行きは destId で A31（近鉄京都 B01 ではない） */
  const kyotoLine = A.genLines('jrwest').find((l) => l.id === 'kyoto');
  out.jrwestKyotoNum = A.genDestNum('jrwest', kyotoLine, '京都',
    { originOp: 'jrwest', destId: '0402', type: '新快速', dest: '京都', up: true });
  /* 同記号A01でも会社スコープで別画像 */
  const kinLine = A.genLines('kintetsu').find((l) => l.id === '01');
  const kinA01 = kinLine.stations.find((s) => s[1] === 'A01');
  out.kintetsuA01 = A.genNumHtml(kinA01, kinLine);
  out.jrwestA01Img = A.otherNumberingImg('jrwest-kinki-a', 'A01');
  out.kintetsuA01Img = A.otherNumberingImg('kintetsu', 'A01');
  /* 地域分離 */
  out.regionKantoKansai = A.regionCompatible('keio', 'jrwest');
  out.regionKansaiChubu = A.regionCompatible('kintetsu', 'meitetsu');
  out.regionHokkaidoKanto = A.regionCompatible('jrhokkaido', 'jr');
  const entries = A.transferEntries();
  out.hashimotoOps = [...new Set(entries.filter((e) => e.group === '橋本').map((e) => e.op))];
  out.kyotoOps = [...new Set(entries.filter((e) => e.group === '京都').map((e) => e.op))];
  return out;
});
ok(JSON.stringify(audit.lineCounts) === JSON.stringify(
  { jrwest: 45, keihan: 4, kintetsu: 20, meitetsu: 20, jrhokkaido: 15 }),
  `路線数不一致: ${JSON.stringify(audit.lineCounts)}`);
ok(/A31/.test(audit.jrwestKyotoNum), `JR西京都行き記号がA31でない: ${audit.jrwestKyotoNum}`);
ok(/A/.test(audit.kintetsuA01) && /01/.test(audit.kintetsuA01) && !/<img/.test(audit.kintetsuA01), `近鉄A01テキストでない: ${audit.kintetsuA01}`);
ok(audit.jrwestA01Img && !audit.kintetsuA01Img,
  '近鉄A01に自前/他社画像が付いている');
ok(audit.regionKantoKansai === false, '関東-関西が地域互換になっている');
ok(audit.regionKansaiChubu === true, '関西-中部が地域互換でない');
ok(audit.regionHokkaidoKanto === false, '北海道-関東が地域互換になっている');
console.log(`hashimotoOps=${audit.hashimotoOps.join(',')} kyotoOps=${audit.kyotoOps.join(',')}`);

/* 5事業者モック描画 + カード方向反転（実カード） */
for (const op of ['jrwest', 'jrhokkaido', 'keihan', 'meitetsu', 'kintetsu']) {
  await page.evaluate((o) => window.__trainApp.setOperator(o), op);
  await page.evaluate(() => window.__trainApp.setView('location'));
  await page.waitForTimeout(900);
  const cards = await page.evaluate(() => {
    const pane = document.querySelector('#pane-location');
    return [...pane.querySelectorAll('.train-card')].map((c) => {
      const r = (q) => c.querySelector(q)?.getBoundingClientRect();
      return { cls: c.className, order: c.querySelector('.body')?.dataset.cardOrder,
        band: r('.band')?.top, icon: r('.train-icon')?.top,
        delay: r('.delay-bubble')?.top, text: c.innerText.replace(/\s+/g, ' '),
        alts: [...c.querySelectorAll('img')].map((i) => i.alt),
        badges: c.querySelectorAll('.num-badge').length };
    });
  });
  const up = cards.find((c) => c.cls.includes(' up'));
  const down = cards.find((c) => c.cls.includes(' down'));
  ok(!!up && !!down, `${op}: 上り/下りカードが描画されていない ${JSON.stringify(cards)}`);
  if (up) ok(up.order === 'sub-first' && up.delay < up.icon && up.icon < up.band,
    `${op} 上りカード順序不正: ${JSON.stringify(up)}`);
  if (down) ok(down.order === 'band-first' && down.band < down.icon && down.icon < down.delay,
    `${op} 下りカード順序不正: ${JSON.stringify(down)}`);
  console.log(`${op} cards=${cards.length} up=${up?.text || '-'} down=${down?.text || '-'}`);
  if (['jrwest', 'meitetsu'].includes(op))
    ok(cards.every((c) => c.badges === 0), `${op}: カード帯にテキストバッジが残っている ${JSON.stringify(cards)}`);
  // カードにナンバリングは入れない（デザイン仕様）。KH42解決はnumbering-audit側で確認
  if (op === 'keihan') ok(cards.every((c) => !c.text.includes('KH')),
    `keihan: カードにナンバリングが残っている ${JSON.stringify(cards)}`);
  if (op === 'jrwest') ok(cards.some((c) => c.text.includes('姫路')),
    `jrwest: 文字列形式destの行先が表示されていない ${JSON.stringify(cards)}`);
}
/* 列車別停車駅が取れない事業者（東武・JR西・近鉄）は、保持した
   種別パターン（時刻なし）で停車・通過を表示する（2026-12-22）。
   パターン表示である旨の注記が詳細シートに必ず出ること。 */
for (const op of ['tobu', 'jrwest', 'kintetsu']) {
  await page.evaluate((o) => window.__trainApp.setOperator(o), op);
  await page.evaluate(() => window.__trainApp.setView('depart'));
  await page.waitForTimeout(900);
  const depart = await page.evaluate(() => {
    const pane = document.querySelector('#pane-depart');
    return { cards: pane.querySelectorAll('.depart-card').length,
      hints: pane.querySelectorAll('.expand-hint').length,
      text: pane.innerText.includes('停車駅案内') };
  });
  ok(op === 'kintetsu' || depart.cards > 0, `${op}: 発車カードが描画されていない`);
  /* 東武急行はパターン展開ボタンが出る。JR西普通・近鉄はモック条件で
     カード／パターンが無い場合があるため、ここでは強制しない */
  ok(op !== 'tobu' || depart.hints > 0,
    `${op}: パターン停車駅の展開ボタンが出ていない ${JSON.stringify(depart)}`);
  await page.evaluate(() => window.__trainApp.setView('location'));
  await page.waitForTimeout(600);
  await page.evaluate(() => {
    document.querySelector('#pane-location .train-card')?.click();
  });
  await page.waitForTimeout(700);
  const sheet = await page.evaluate(() => {
    const dlg = document.querySelector('.MuiDialog-root');
    return { open: !!dlg, rows: dlg ? dlg.querySelectorAll('.tl-row').length : -1,
      patternNote: dlg ? dlg.innerText.includes('停車駅パターン（時刻なし）') : false,
      text: dlg ? dlg.innerText.slice(0, 120) : '' };
  });
  ok(sheet.open && sheet.rows > 0 && sheet.patternNote,
    `${op}: 詳細シートにパターン停車駅列と注記が出ていない ${JSON.stringify(sheet)}`);
  await page.evaluate(() => { window.closeSheet?.(); window.closeDialog?.(); });
  await page.waitForTimeout(300);
  console.log(`${op} pattern-stops depart=${JSON.stringify(depart)} sheetRows=${sheet.rows}`);
}
ok(pageErrors.length === 0, `page errors: ${pageErrors.join(' | ')}`);
await browser.close();
server.close();

if (failures.length) {
  console.log(`\nFAILED ${failures.length}件:`);
  for (const f of failures) console.log(' - ' + f);
  process.exit(1);
}
console.log('\nALL OK');
