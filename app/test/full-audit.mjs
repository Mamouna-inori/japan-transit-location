// 全事業者・全路線・全画面の恒常監査
// 使い方: npm run build && node test/full-audit.mjs
// ナンバリング整合性 / 直通接続 / 種別色 / 略称 / 方向 / 当駅終着 /
// 打ち切り明示 / 発車案内本数上限 / 英語表示 / 文字化け / Workerルート
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { GEN_DATA } from '../src/newOperatorsData.js';
import { TOKYU_LINES } from '../src/tokyuData.js';
import { TOBU_LINES } from '../src/tobuData.js';
import { OTHER_DATA } from '../src/otherOperatorsData.js';
import { STATION_EN, translateText, stationEn } from '../src/i18n.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const failures = [];
const notes = [];
const fail = (m) => failures.push(m);
const ok = (cond, m) => { if (!cond) fail(m); };

/* ---- 静的監査 ---- */
const engine = fs.readFileSync(path.join(root, 'app/src/engine.js'), 'utf8');
const components = fs.readFileSync(path.join(root, 'app/src/components.jsx'), 'utf8');
const worker = fs.readFileSync(path.join(root, 'worker.js'), 'utf8');
for (const [name, src] of [['engine.js', engine], ['components.jsx', components], ['worker.js', worker]]) {
  ok(!src.includes('\uFFFD'), `${name}: 文字化け（U+FFFD）残存`);
}
/* 種別バッジCSS変数がReact styleで無効化されないこと（灰色化の根本原因） */
ok(components.includes("raw.startsWith('--')"), 'components: CSSカスタムプロパティ保持なし');
/* 方面混入ガード */
ok(engine.includes('行先が選択方面と反対側にある列車は混入させない'), 'genApproaching: 方面ガードなし');
ok(engine.includes('posIsView'), 'genTrainIdx: ownOffset/相手列車区別なし');
ok(engine.includes('区間境界は隣接駅との中点まで伸ばし'), '区間線: 境界接続なし');
/* 当駅終着除外 */
ok((engine.match(/当駅終着|formalDest\(t\.dest\)!==|formalDest\(x\.t\.dest\)!==/g) || []).length >= 4, '当駅終着除外が不足');
/* 打ち切り明示 */
ok(engine.includes('この先は') && engine.includes('駅到着後に表示されます'), '打ち切り明示なし');
ok((engine.match(/truncationNoticeHtml\(/g) || []).length >= 7, '打ち切り明示の反映箇所が不足');
/* 発車案内40本 */
ok((engine.match(/slice\(0,40\)|length>=40|length<40/g) || []).length >= 8, '発車案内40本上限/補完が不足');
for (const fn of ['fetchTimetableSupplement', 'parseNavitimeTimetable', 'parseMetroTimetable',
  'parseTokyuTimetable', 'parseHtmlTimetable', 'fetchJrRouteSupplement']) {
  ok(engine.includes(fn), `時刻表補完 ${fn} なし`);
}
/* Worker時刻表ルート */
for (const route of ['/navitime/timetable/', '/metro/timetable', '/keisei/timetable/',
  '/keikyu/timetable', '/yokohama/timetable/', '/tobu/timetable', '/jr/routes',
  'station_timetable', 'handleJrWest', 'handleJrHokkaido', '/keihan/position', '/keihan/stops', '/keihan/departures',
  'handleMeitetsu', 'handleKintetsu', '/probe/']) {
  ok(worker.includes(route), `Workerルート ${route} なし`);
}
/* 走行位置カード方向反転（全事業者）: 生成は trainCardBodyHtml 経由のみ */
ok((engine.match(/trainCardBodyHtml\(/g) || []).length >= 8,
  'trainCardBodyHtml 使用箇所が不足（全事業者カードに未適用）');
ok(!engine.includes('<div class="body">${band'), '方向反転を通らないカード生成が残存');
const legacyCss = fs.readFileSync(path.join(root, 'app/src/legacy.css'), 'utf8');
const shellCss = fs.readFileSync(path.join(root, 'app/src/shell.css'), 'utf8');
ok(engine.includes('function sotetsuUpSign(l){return -1;}'),
  '相鉄新横浜線直通画面の在線方向符号が路線図と逆');
ok(engine.includes('sotetsuTrainsOnLine(l).find(x=>x.trainNo===b.dataset.sotetsuTrain)'),
  '相鉄直通画面の東急区間カードがタップ無反応になる');
ok(shellCss.includes('.train-card.up .band-cars{order:1}'),
  '上りカード帯内順序（両数→種別・行先）CSSなし');
ok(shellCss.includes('height:124px') && shellCss.includes('.stack-layer{border-radius:0;background:var(--jr-card)!important'),
  'カード固定寸法/重ね輪郭（白）CSSなし');
ok(shellCss.includes('.train-card.up .delay-bubble{top:-10px'),
  '上り遅延ピル進行方向側配置なし');
ok(shellCss.includes('.train-card.down .delay-bubble{top:auto;bottom:-10px'),
  '下り遅延ピル進行方向側配置なし');
/* 英語 */
ok(Object.keys(STATION_EN).length >= 1800, `駅名英語表記が不足: ${Object.keys(STATION_EN).length}`);
ok(stationEn('新宿') === 'Shinjuku', 'stationEn 新宿');
ok(stationEn('片瀬江ノ島') === 'Katase-Enoshima', 'stationEn 片瀬江ノ島');
ok(translateText('各駅停車 新宿方面').includes('Local'), 'translateText 種別');
ok(translateText('発車案内').includes('Departures'), 'translateText UI');
notes.push(`stationEn entries=${Object.keys(STATION_EN).length}`);

/* 駅マスタ: 連続重複・記号欠落の理由付け */
GEN_DATA.tokyu = TOKYU_LINES; GEN_DATA.tobu = TOBU_LINES;
for (const op of ['jrwest','jrhokkaido','keihan','meitetsu','kintetsu']) GEN_DATA[op] = OTHER_DATA[op];
let stationTotal = 0, noNum = 0;
for (const [op, lines] of Object.entries(GEN_DATA)) {
  if (!Array.isArray(lines)) continue;
  for (const line of lines) {
    const sts = line.stations || [];
    stationTotal += sts.length;
    for (let i = 0; i < sts.length; i++) {
      if (!sts[i][1]) noNum++;
      if (i > 0 && sts[i][2] === sts[i - 1][2] && sts[i][1] === sts[i - 1][1]) {
        fail(`${op}/${line.id}: 連続重複駅 ${sts[i][2]}`);
      }
    }
  }
}
notes.push(`gen stations=${stationTotal} numbering-missing=${noNum} (理由: 直通先・記号なし駅)`);

/* ---- ブラウザ監査（実描画のaudit公開口） ---- */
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
const page = await context.newPage();
const pageErrors = [];
page.on('pageerror', (e) => pageErrors.push(String(e.message || e)));
await page.route('**/*', async (route) => {
  const url = route.request().url();
  if (url.startsWith(base) || url.startsWith('data:') || url.startsWith('blob:')) return route.continue();
  return route.fulfill({ status: 200, contentType: 'application/json',
    headers: { 'Access-Control-Allow-Origin': '*' }, body: '{}' });
});
await page.goto(base, { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__trainApp?.audit, null, { timeout: 30000 });
await page.waitForTimeout(1500);

const audit = await page.evaluate(() => {
  const A = window.__trainApp.audit;
  const out = { lines: {}, problems: [] };
  for (const op of ['seibu', 'keisei', 'keikyu', 'tx', 'yokohama', 'metro', 'tokyu', 'tobu',
    'jrwest', 'keihan', 'kintetsu', 'meitetsu', 'jrhokkaido']) {
    const lines = A.genLines(op);
    out.lines[op] = lines.map((l) => ({
      id: l.id, name: l.name, stations: l.stations.length,
      first: l.stations[0]?.[2], last: l.stations[l.stations.length - 1]?.[2],
      partners: (l.partners || []).map((p) => p.op),
      ownOffset: l.ownOffset ?? null,
    }));
    for (const l of lines) {
      for (let i = 1; i < l.stations.length; i++) {
        if (l.stations[i][2] === l.stations[i - 1][2] && l.stations[i][1] === l.stations[i - 1][1]) {
          out.problems.push(`${op}/${l.id}: 連続重複 ${l.stations[i][2]}`);
        }
      }
      /* 区間色が全駅に付いていること（直通区間のラインカラー） */
      /* 直通ビュー（partnersあり）は全駅に区間色が必要。単独路線は路線色で描く */
      if ((l.partners || []).length) {
        const noColor = l.stations.filter((s) => !s[3]).length;
        if (noColor) out.problems.push(`${op}/${l.id}: 区間色なし ${noColor}駅`);
      }
    }
  }
  /* 千代田線: 伊勢原まで + 小田急新宿行き記号OH01（M08誤用なし）+ 種別色青 */
  const chiyoda = A.genLines('metro').find((l) => l.id === 'chiyoda');
  out.chiyodaFirst = chiyoda.stations[0][2];
  out.chiyodaHasShinyurigaoka = chiyoda.stations.some((s) => s[2] === '新百合ヶ丘');
  out.chiyodaHasSagamiono = chiyoda.stations.some((s) => s[2] === '相模大野');
  const odakyuTrain = { originOp: 'odakyu', type: '各駅停車', dest: '新宿', up: true };
  out.odakyuDestNum = A.genDestNum('metro', chiyoda, '新宿', odakyuTrain);
  out.odakyuTypeStyle = A.typeStyleFor('odakyu', '各駅停車', '#009bbf');
  /* 京急種別色 */
  out.keikyuStyles = {
    local: A.typeStyleFor('keikyu', '普通', '#33c2e4'),
    express: A.typeStyleFor('keikyu', '特急', '#33c2e4'),
    airport: A.typeStyleFor('keikyu', '急行', '#33c2e4'),
    airportOld: A.typeStyleFor('keikyu', 'エアポート急行', '#33c2e4'),
    dispAirportExp: A.displayTypeName('エアポート急行'),
    dispAirportLtd: A.displayTypeName('エアポート快特'),
    dispAccess: A.displayTypeName('アクセス特急'),
    bandAirportLtd: A.typeAbbrForBand('エアポート快特'),
    bandAccess: A.typeAbbrForBand('アクセス特急'),
    bandAirportExp: A.typeAbbrForBand('エアポート急行'),
    equivAirport: A.typesEquivalent('エアポート急行', '急行'),
  };
  /* 支線列車（行先=分岐駅）に本線パターンが当たらないこと */
  const patNames=(op,train,line)=>(A.patternStopsForTrain(op,train,line)||[]).map(r=>r.name);
  const kameido=A.genLines('tobu').find(l=>l.id==='kameido');
  out.kameidoUp=patNames('tobu',{originOp:'tobu',type:'普通',dest:'曳舟',up:true,posByLine:{kameido:2.5}},kameido);
  out.kameidoDown=patNames('tobu',{originOp:'tobu',type:'普通',dest:'亀戸',up:false,posByLine:{kameido:0.5}},kameido);
  const daishi=A.genLines('tobu').find(l=>l.id==='daishi');
  out.daishiUp=patNames('tobu',{originOp:'tobu',type:'普通',dest:'西新井',up:true,posByLine:{daishi:0.5}},daishi);
  const ogose=A.genLines('tobu').find(l=>l.id==='ogose');
  out.ogoseUp=patNames('tobu',{originOp:'tobu',type:'普通',dest:'坂戸',up:true,posByLine:{ogose:3.5}},ogose);
  const seibuYura=A.genLines('seibu').find(l=>l.id==='L005');
  out.seibuYuraIkebukuro=patNames('seibu',{originOp:'seibu',type:'各駅停車',dest:'池袋',fromName:'飯能',up:true},seibuYura);
  const kameidoTrain={originOp:'tobu',type:'普通',dest:'曳舟',up:true,posByLine:{kameido:2.5}};
  out.kameidoTrim=A.trimPassedStopsForDetail('tobu',kameidoTrain,kameido,
    A.patternStopsForTrain('tobu',kameidoTrain,kameido)).map(r=>r.name);
  const kameidoAt={originOp:'tobu',type:'普通',dest:'曳舟',up:true,posByLine:{kameido:2}};
  out.kameidoTrimAt=A.trimPassedStopsForDetail('tobu',kameidoAt,kameido,
    A.patternStopsForTrain('tobu',kameidoAt,kameido)).map(r=>r.name);
  const tojo=A.genLines('tobu').find(l=>l.id==='tojo');
  const tojoTrain={originOp:'tobu',type:'急行',dest:'森林公園',up:false,posByLine:{tojo:12.5}};
  out.tojoTrim=A.trimPassedStopsForDetail('tobu',tojoTrain,tojo,
    A.patternStopsForTrain('tobu',tojoTrain,tojo)).map(r=>r.name);
  out.kameidoLabel=A.genTrainSystemLabel('tobu',{originOp:'tobu',type:'普通',dest:'曳舟',up:true,posByLine:{kameido:2.5}},kameido);
  /* ownOffset: 京急本線自社列車は浅草線区間に混入しない */
  const keikyuMain = A.genLines('keikyu').find((l) => l.id === 'main');
  out.keikyuOwnIdx = A.genTrainIdx({ posByLine: { main: 10 }, up: false }, keikyuMain);
  out.keikyuPartnerIdx = A.genTrainIdx(
    { posByLine: { main: 5 }, posIsView: true, up: true }, keikyuMain);
  out.keikyuPreLength = keikyuMain.ownOffset;
  out.keikyuYotsugiIdx = keikyuMain.stations.findIndex((s) => s[2] === '四ツ木');
  /* 東横線: 渋谷接続とownOffset */
  const ty = A.genLines('tokyu').find((l) => l.id === 'ty');
  out.tyShibuyaIdx = ty.stations.findIndex((s) => s[2] === '渋谷');
  out.tyOwnOffset = ty.ownOffset;
  out.tyOwnIdx = A.genTrainIdx({ posByLine: { ty: 0 }, up: false }, ty);
  /* 略称: 正式名化と帯幅 */
  out.formal = {
    enoshima: A.formalDest('江ノ島'), ono: A.formalDest('大野'),
    bandEnoshima: A.destAbbrForBand('片瀬江ノ島'),
    bandType: A.typeAbbrForBand('通勤準急'),
    bandLiner: A.typeAbbrForBand('スカイライナー'),
  };
  /* 全駅名の帯行先幅（全角3文字=6単位以内） */
  let bandViolations = 0, bandChecked = 0;
  for (const op of ['seibu', 'keisei', 'keikyu', 'tx', 'yokohama', 'metro', 'tokyu', 'tobu',
    'jrwest', 'keihan', 'kintetsu', 'meitetsu', 'jrhokkaido']) {
    for (const l of A.genLines(op)) {
      for (const s of l.stations) {
        bandChecked++;
        if (A.textWidthUnits(A.destAbbrForBand(s[2])) > 6) { bandViolations++; out.problems.push(`帯行先幅 ${op}/${l.id}/${s[2]}=${A.destAbbrForBand(s[2])}`); }
      }
    }
  }
  out.bandChecked = bandChecked;
  out.bandViolations = bandViolations;
  /* 種別帯幅（全角2文字=4単位以内） */
  let typeViolations = 0;
  for (const table of Object.values(A.TYPE_STYLE_TABLE)) {
    for (const type of Object.keys(table)) {
      if (A.textWidthUnits(A.typeAbbrForBand(type)) > 4 && A.typeAbbrForBand(type) !== '✈快特') { typeViolations++; out.problems.push(`帯種別幅 ${type}=${A.typeAbbrForBand(type)}`); }
    }
  }
  out.typeViolations = typeViolations;
  /* 打ち切り明示 */
  out.truncation = A.truncationNoticeHtml('本厚木', '伊勢原');
  out.truncationSame = A.truncationNoticeHtml('伊勢原', '伊勢原');
  /* 都営三田線 I01/I02 は transferEntries で確認 */
  const entries = A.transferEntries();
  out.mitaI01 = entries.some((e) => e.name === '目黒' && e.num === 'I01');
  out.mitaI02 = entries.some((e) => e.name === '白金台' && e.num === 'I02');
  out.transferEntries = entries.length;
  /* カード方向反転の実描画ジオメトリ（帯・アイコン・遅延ピル） */
  const mkCard = (up) => {
    const band = A.bandHtml('快速・京都', '8両', '');
    const sub = `<div class="sub">${A.trainIconSvg()}<span class="people card-people"><i class="on"></i></span></div>`;
    return `<button class="train-card ${up ? 'up' : 'down'}"
      style="--bg:#0072bc;--fg:#fff;--bd:#0072bc;top:120px;${up ? 'left:40px;right:auto' : 'left:220px'}">
      <span class="delay-bubble">+3分</span>${A.trainCardBodyHtml(up, band, sub)}</button>`;
  };
  const host = document.createElement('div');
  host.style.cssText = 'position:relative;height:260px;width:420px;background:#fff';
  host.innerHTML = mkCard(true) + mkCard(false);
  document.body.appendChild(host);
  const geo = (sel) => {
    const card = host.querySelector(sel);
    const r = (q) => card.querySelector(q).getBoundingClientRect();
    return { order: card.querySelector('.body').dataset.cardOrder,
      band: r('.band').top, icon: r('.train-icon').top,
      delay: r('.delay-bubble').top, sub: r('.sub').top,
      cardTop: card.getBoundingClientRect().top,
      cardBottom: card.getBoundingClientRect().bottom };
  };
  out.cardOrder = { up: geo('.train-card.up'), down: geo('.train-card.down') };
  host.remove();
  return out;
});

for (const p of audit.problems) fail(p);
ok(audit.chiyodaFirst === '伊勢原', `千代田線小田急区間が伊勢原までない: ${audit.chiyodaFirst}`);
ok(audit.chiyodaHasShinyurigaoka && audit.chiyodaHasSagamiono, '千代田線に新百合ヶ丘/相模大野なし');
ok(/OH01|OH-01/.test(audit.odakyuDestNum), `小田急新宿行き記号がOH01でない: ${audit.odakyuDestNum}`);
ok(!/M08|M-08/.test(audit.odakyuDestNum), '小田急新宿行きに丸ノ内線M08誤用');
ok(audit.odakyuTypeStyle.bg === '#0b4f9f', `小田急各駅停車色が青でない: ${audit.odakyuTypeStyle.bg}`);
ok(audit.keikyuStyles.express.bg === '#d7003a', `京急特急色（公式案内は赤、快特が緑）: ${audit.keikyuStyles.express.bg}`);
ok(audit.keikyuStyles.airport.bg === '#1565c0', `京急急行色（公式案内は青）: ${audit.keikyuStyles.airport.bg}`);
ok(audit.keikyuStyles.airportOld.bg === '#1565c0', '旧名エアポート急行でも急行色に解決しない');
ok(audit.keikyuStyles.dispAirportExp === '急行', `エアポート急行表示が急行でない: ${audit.keikyuStyles.dispAirportExp}`);
ok(audit.keikyuStyles.dispAirportLtd === '✈快特', `エアポート快特表示が✈快特でない: ${audit.keikyuStyles.dispAirportLtd}`);
ok(audit.keikyuStyles.dispAccess === 'ｱｸｾｽ特急', `アクセス特急表示が半角でない: ${audit.keikyuStyles.dispAccess}`);
ok(audit.keikyuStyles.bandAirportLtd === '✈快特', `カード帯エアポート快特: ${audit.keikyuStyles.bandAirportLtd}`);
ok(audit.keikyuStyles.bandAccess === 'ｱｸ特', `カード帯アクセス特急: ${audit.keikyuStyles.bandAccess}`);
ok(audit.keikyuStyles.bandAirportExp === '急行', `カード帯エアポート急行: ${audit.keikyuStyles.bandAirportExp}`);
ok(audit.keikyuStyles.equivAirport === true, 'エアポート急行と急行が同一判定にならない');
ok(JSON.stringify(audit.kameidoUp)===JSON.stringify(['亀戸','亀戸水神','東あずま','小村井','曳舟']),
  `亀戸線曳舟行の停車駅が亀戸線でない: ${audit.kameidoUp}`);
ok(JSON.stringify(audit.kameidoDown)===JSON.stringify(['曳舟','小村井','東あずま','亀戸水神','亀戸']),
  `亀戸線亀戸行の停車駅: ${audit.kameidoDown}`);
ok(JSON.stringify(audit.daishiUp)===JSON.stringify(['大師前','西新井']),
  `大師線西新井行の停車駅: ${audit.daishiUp}`);
ok(audit.ogoseUp[audit.ogoseUp.length-1]==='坂戸'&&audit.ogoseUp.includes('越生'),
  `越生線坂戸行の停車駅: ${audit.ogoseUp}`);
ok(audit.seibuYuraIkebukuro.includes('池袋')&&!audit.seibuYuraIkebukuro.includes('新桜台'),
  `西武有楽町線画面の池袋行が本線委譲されていない: ${audit.seibuYuraIkebukuro}`);
ok(JSON.stringify(audit.kameidoTrim)===JSON.stringify(['東あずま','小村井','曳舟']),
  `亀戸線詳細で過ぎた駅が残っている: ${audit.kameidoTrim}`);
ok(JSON.stringify(audit.kameidoTrimAt)===JSON.stringify(['小村井','曳舟']),
  `亀戸線停車中駅が次駅扱い: ${audit.kameidoTrimAt}`);
ok(audit.tojoTrim[0]==='志木'&&!audit.tojoTrim.includes('池袋')&&!audit.tojoTrim.includes('朝霞'),
  `東上線下り詳細で過ぎた駅が残っている: ${audit.tojoTrim}`);
ok(audit.kameidoLabel==='東武亀戸線',`亀戸線の路線名表示: ${audit.kameidoLabel}`);
ok(audit.keikyuOwnIdx === audit.keikyuPreLength + 10,
  `京急自社列車ownOffsetずれ: ${audit.keikyuOwnIdx} vs ${audit.keikyuPreLength + 10}`);
ok(audit.keikyuPartnerIdx === 5, `京急相手列車indexずれ: ${audit.keikyuPartnerIdx}`);
ok(audit.tyOwnIdx === audit.tyShibuyaIdx,
  `東横線渋谷接続ずれ: ownIdx=${audit.tyOwnIdx} shibuya=${audit.tyShibuyaIdx}`);
ok(audit.formal.enoshima === '片瀬江ノ島', `江ノ島正式名化: ${audit.formal.enoshima}`);
ok(audit.formal.ono === '相模大野', `大野正式名化: ${audit.formal.ono}`);
ok(audit.bandViolations === 0, `カード帯行先幅違反: ${audit.bandViolations}/${audit.bandChecked}`);
ok(audit.typeViolations === 0, `カード帯種別幅違反: ${audit.typeViolations}`);
ok(audit.truncation.includes('この先は本厚木駅到着後に表示されます'),
  `打ち切り明示文: ${audit.truncation}`);
ok(audit.truncationSame === '', '打ち切り明示が同一駅で出ている');
ok(audit.cardOrder.up.order === 'sub-first' && audit.cardOrder.down.order === 'band-first',
  `カードDOM順序が方向で反転していない: ${JSON.stringify(audit.cardOrder)}`);
ok(audit.cardOrder.up.delay < audit.cardOrder.up.icon
  && audit.cardOrder.up.icon < audit.cardOrder.up.band,
  `上りカード配置（遅延→アイコン→帯）でない: ${JSON.stringify(audit.cardOrder.up)}`);
ok(audit.cardOrder.down.band < audit.cardOrder.down.icon
  && audit.cardOrder.down.icon < audit.cardOrder.down.delay,
  `下りカード配置（帯→アイコン→遅延）でない: ${JSON.stringify(audit.cardOrder.down)}`);
notes.push(`cardOrder up delay/band/icon=${[audit.cardOrder.up.delay, audit.cardOrder.up.band, audit.cardOrder.up.icon].map((v) => Math.round(v)).join('/')} down icon/band/delay=${[audit.cardOrder.down.icon, audit.cardOrder.down.band, audit.cardOrder.down.delay].map((v) => Math.round(v)).join('/')}`);
ok(audit.mitaI01 && audit.mitaI02, `都営三田線I01/I02欠落: ${audit.mitaI01}/${audit.mitaI02}`);
notes.push(`lines=${JSON.stringify(Object.fromEntries(
  Object.entries(audit.lines).map(([k, v]) => [k, v.length])))}`);
notes.push(`bandChecked=${audit.bandChecked} transferEntries=${audit.transferEntries}`);
notes.push(`keikyu pre=${audit.keikyuPreLength} yotsugiIdx=${audit.keikyuYotsugiIdx} ty shibuyaIdx=${audit.tyShibuyaIdx}`);

/* 英語表示は削除済み: EN切替ボタンが無いこと */
const enBtn = await page.evaluate(() =>
  [...document.querySelectorAll('button')].some((b) => b.textContent.trim() === 'English'));
ok(!enBtn, '英語切替ボタンが残っている');

ok(pageErrors.length === 0, `page errors: ${pageErrors.join(' | ')}`);
await browser.close();
server.close();

for (const n of notes) console.log(n);
if (failures.length) {
  console.log(`\nFAILED ${failures.length}件:`);
  for (const f of failures) console.log(' - ' + f);
  process.exit(1);
}
console.log('\nALL OK');
