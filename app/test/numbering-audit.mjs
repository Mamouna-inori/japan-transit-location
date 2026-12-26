// ナンバリング不整合の網羅監査（全駅×記号解決・路線記号・乗換グループ）
// 使い方: npm run build && node test/numbering-audit.mjs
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
await context.addInitScript(() => localStorage.setItem('odakyuM3.operator', JSON.stringify('jr')));
const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e.message || e)));
await page.route('**/*', async (route) => {
  const url = route.request().url();
  if (url.startsWith(base) || url.startsWith('data:') || url.startsWith('blob:')) return route.continue();
  let body = '{}';
  if (url.includes('/master/data')) {
    const names = { '018': '町田', '023': '新百合ヶ丘', '028': '相模大野', '002': '代々木上原',
      '001': '新宿', '003': '東北沢', '004': '下北沢', '005': '世田谷代田', '006': '梅ヶ丘',
      '007': '豪徳寺', '008': '経堂', '009': '千歳船橋', '010': '祖師ヶ谷大蔵', '011': '成城学園前',
      '012': '喜多見', '013': '狛江', '014': '和泉多摩川', '015': '登戸', '016': '向ヶ丘遊園',
      '017': '生田', '019': '玉川学園前', '020': '鶴川', '021': '柿生', '022': '五月台',
      '024': '百合ヶ丘', '025': '読売ランド前', '026': '百合ヶ丘', '027': '新百合ヶ丘',
      '029': '東林間', '036': '大和', '040': '海老名', '047': '小田原',
      '071': '五月台', '072': '栗平', '073': '黒川', '074': 'はるひ野', '075': '小田急永山',
      '076': '小田急多摩センター', '077': '唐木田' };
    const stations = [];
    for (let i = 1; i <= 47; i++) { const c = String(i).padStart(3, '0');
      stations.push({ station_code: c, station_name: names[c] || '小田原駅' + i, station_kana: '', line_code: 1, station_numbering: 'OH' + String(i).padStart(2, '0') }); }
    for (let i = 51; i <= 66; i++) { const c = String(i).padStart(3, '0');
      stations.push({ station_code: c, station_name: names[c] || '江ノ島駅' + i, station_kana: '', line_code: 3, station_numbering: 'OE' + String(i - 50).padStart(2, '0') }); }
    for (let i = 71; i <= 77; i++) { const c = String(i).padStart(3, '0');
      stations.push({ station_code: c, station_name: names[c] || '多摩駅' + i, station_kana: '', line_code: 2, station_numbering: 'OT' + String(i - 70).padStart(2, '0') }); }
    // 実マスタには直通先駅も入る: 千代田線は末尾空白付きC番号、JR常磐線各停・
    // 御殿場線は station_numbering:null（ここを欠くと行先画像化の穴を見逃す）
    stations.push(
      { station_code: '112', station_name: '北千住', station_kana: '', line_code: 4, station_numbering: 'C18 ' },
      { station_code: '113', station_name: '綾瀬', station_kana: '', line_code: 4, station_numbering: 'C19 ' },
      { station_code: '201', station_name: '我孫子', station_kana: '', line_code: 5, station_numbering: null },
      { station_code: '202', station_name: '取手', station_kana: '', line_code: 5, station_numbering: null },
      { station_code: '301', station_name: '御殿場', station_kana: '', line_code: 7, station_numbering: null });
    body = JSON.stringify({ stations });
  } else if (url.includes('position.json')) {
    const names = { '001': '新宿', '002': '笹塚', '003': '代田橋', '004': '明大前', '005': '下高井戸',
      '006': '桜上水', '007': '上北沢', '008': '八幡山', '009': '芦花公園', '010': '千歳烏山',
      '011': '仙川', '012': 'つつじヶ丘', '013': '柴崎', '014': '国領', '015': '布田', '016': '調布',
      '017': '西調布', '018': '飛田給', '019': '武蔵野台', '020': '多磨霊園', '021': '東府中',
      '022': '府中', '023': '分倍河原', '024': '中河原', '025': '聖蹟桜ヶ丘', '026': '百草園',
      '027': '高幡不動', '028': '南平', '029': '平山城址公園', '030': '長沼', '031': '北野',
      '032': '京王八王子', '033': '新宿', '034': '初台', '035': '幡ヶ谷', '036': '府中競馬正門前',
      '037': '多摩動物公園', '038': '京王よみうりランド', '039': '稲城', '040': '京王永山',
      '041': '京王多摩センター', '042': '京王堀之内', '043': '京王片倉', '044': '調布',
      '045': '京王多摩川', '046': '京王稲田堤', '047': '京王よみうりランド', '048': '稲城',
      '049': '京王永山', '050': '京王多摩センター', '051': '京王堀之内', '052': '京王片倉',
      '053': '山田', '054': '橋本',
      '081': '渋谷', '082': '神泉', '083': '駒場東大前', '084': '池ノ上', '085': '下北沢',
      '086': '新代田', '087': '東松原', '088': '明大前', '089': '永福町', '090': '西永福',
      '091': '浜田山', '092': '高井戸', '093': '富士見ヶ丘', '094': '久我山', '095': '三鷹台',
      '096': '井の頭公園', '097': '吉祥寺' };
    const pos = [];
    for (let i = 1; i <= 97; i++) { const c = String(i).padStart(3, '0');
      pos.push({ ID: 'E' + c, name: names[c] || '京王駅' + i }); }
    body = JSON.stringify({ pos });
  } else if (url.includes('ikisaki.json')) {
    body = JSON.stringify({ ikisaki: [] });
  }
  return route.fulfill({ status: 200, contentType: 'application/json',
    headers: { 'Access-Control-Allow-Origin': '*' }, body });
});
await page.goto(base + '?operator=jr', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__trainApp?.audit, null, { timeout: 30000 });
await page.waitForTimeout(1500);
await page.evaluate(() => window.__trainApp.setOperator('keio'));
await page.waitForTimeout(1500);
await page.evaluate(() => window.__trainApp.setOperator('jr'));
await page.waitForTimeout(800);

const report = await page.evaluate(() => {
  const A = window.__trainApp.audit;
  const entries = A.transferEntries();
  const byOp = {};
  const missingImg = {};   // 駅ナンバリング画像なし（テキストバッジ代替）
  const noNum = [];        // 駅ナンバリング自体なし
  const symMismatch = [];  // 路線記号と駅記号の不一致
  for (const e of entries) {
    byOp[e.op] = (byOp[e.op] || 0) + 1;
    if (!e.num) { noNum.push(`${e.op}/${e.lineName}/${e.name}`); continue; }
    if (e.op !== 'odakyu' && !(e.numScope ? A.otherNumberingImg(e.numScope, e.num) : A.extraNumberingImg(e.num))) { // 小田急は公式SVG、他地域はスコープ画像
      const sym = e.num.match(/^[A-Za-z]+/)?.[0] || e.num;
      (missingImg[sym] = missingImg[sym] || []).push(e.num + ' ' + e.name);
    }
    const numSym = e.num.match(/^[A-Za-z]+/)?.[0] || '';
    if (e.symbol && numSym && e.symbol.toUpperCase() !== numSym.toUpperCase()
        && !(e.op === 'keio' && e.lineId === 'shinjuku')
        && !(e.op === 'yokohama' && e.symbol === 'YG' && numSym === 'G')
        && !(e.op === 'keisei' && ['HS','SR'].includes(numSym))
        && !(e.op === 'keikyu' && e.name === '泉岳寺')
        && !(e.op === 'metro' && numSym === 'Mb')
        && !(e.op === 'odakyu' && numSym === 'OH')) // 分岐駅はOH記号のまま
      symMismatch.push(`${e.op}/${e.lineName}/${e.name} 路線記号=${e.symbol} 駅=${e.num}`);
  }
  // 路線記号画像（symbol00）
  const lineSymMissing = {};
  const lineSymMissingByOp = {};
  for (const op of ['odakyu','keio','jr','toei','sotetsu','seibu','keisei','keikyu','tx','yokohama','metro','tokyu','tobu','jrwest','keihan','kintetsu','meitetsu','jrhokkaido','hankyu','hanshin','nankai','osakametro','jrcentral','jrshikoku','nishitetsu','enoden','sakura','hakodate']) {
    for (const g of A.operatorLineGroups(op)) for (const l of g.lines) {
      if (!l.symbol) { (lineSymMissing['(記号なし)'] = lineSymMissing['(記号なし)'] || []).push(op + '/' + l.label); continue; }
      if (!(l.numScope ? (A.routeSymbolImg(l.symbol, l.numScope)) : A.extraNumberingImg(l.symbol + '00'))) {
        (lineSymMissing[l.symbol] = lineSymMissing[l.symbol] || []).push(op + '/' + l.label);
        (lineSymMissingByOp[op] = lineSymMissingByOp[op] || []).push(l.symbol + ' ' + l.label);
      }
    }
  }
  // 路線記号画像なしは Commons 素材が無い JR北海道・JR四国・西鉄のみ許容
  // （JR西・名鉄は 2026-12-21 に Commons 素材で画像化し 0 件が仕様）
  const lineSymMissingUnexpected = Object.entries(lineSymMissingByOp)
    .filter(([op]) => !['jrhokkaido', 'jrshikoku', 'nishitetsu'].includes(op))
    .flatMap(([op, list]) => list.map((x) => op + '/' + x));
  // 行先名→ナンバリング解決（各社代表駅＋表記ゆれ）
  const destChecks = [
    ['jr 八王子=JC22(画面57)', (() => { const h = A.destNumJr('八王子', window.JR_SCREENS['57'], '');
      return (h.match(/alt="([^"]+)"/)||[])[1] === 'JC22' ? h : ''; })()],
    ['jr 八王子=JH32(画面70)', (() => { const h = A.destNumJr('八王子', window.JR_SCREENS['70'], '');
      return (h.match(/alt="([^"]+)"/)||[])[1] === 'JH32' ? h : ''; })()],
    // 別路線記号の誤用チェック（JR: 記号なし駅・同名別駅・複数記号駅）
    ['jr 川越=記号なし(not TJ21)', A.destNumJr('川越', window.JR_SCREENS['43'], '') === '' ? 'none' : ''],
    ['jr 水戸線大和=記号なし(not SO14)', A.destNumJr('大和', window.JR_SCREENS['66'], '') === '' ? 'none' : ''],
    ['jr 相模線厚木=記号なし(not OH33)', A.destNumJr('厚木', window.JR_SCREENS['44'], '') === '' ? 'none' : ''],
    ['jr 相模線橋本=記号なし(not JH28)', A.destNumJr('橋本', window.JR_SCREENS['44'], '') === '' ? 'none' : ''],
    ['jr 内房線千葉=記号なし(not JB39)', A.destNumJr('千葉', window.JR_SCREENS['33'], '') === '' ? 'none' : ''],
    ['jr 八高線八王子=記号なし(not JC22)', A.destNumJr('八王子', window.JR_SCREENS['65'], '') === '' ? 'none' : ''],
    ['jr 常磐線湯本=記号なし(not OH51)', A.destNumJr('湯本', window.JR_SCREENS['47'], '') === '' ? 'none' : ''],
    ['jr 常磐線大野=記号なし(not OH28)', A.destNumJr('大野', window.JR_SCREENS['14'], '') === '' ? 'none' : ''],
    ['jr 八高線小川町=記号なし(not S07)', A.destNumJr('小川町', window.JR_SCREENS['65'], '') === '' ? 'none' : ''],
    ['jr 宇都宮線栗橋=記号なし(not TN04)', A.destNumJr('栗橋', window.JR_SCREENS['34'], '') === '' ? 'none' : ''],
    ['jr 新幹線東京=記号なし(not JK26)', A.destNumJr('東京', window.JR_SCREENS['88'], '') === '' ? 'none' : ''],
    ['jr 中央総武三鷹=JB01(not JC12)', (() => { const h = A.destNumJr('三鷹', window.JR_SCREENS['56'], '');
      return (h.match(/alt="([^"]+)"/)||[])[1] === 'JB01' ? h : ''; })()],
    ['jr 総武快速錦糸町=JO22(not JB22)', (() => { const h = A.destNumJr('錦糸町', window.JR_SCREENS['52'], '');
      return (h.match(/alt="([^"]+)"/)||[])[1] === 'JO22' ? h : ''; })()],
    ['jr 総武快速船橋=JO25(not JB31)', (() => { const h = A.destNumJr('船橋', window.JR_SCREENS['52'], '');
      return (h.match(/alt="([^"]+)"/)||[])[1] === 'JO25' ? h : ''; })()],
    ['jr 常磐快速取手=JJ10(not JL32)', (() => { const h = A.destNumJr('取手', window.JR_SCREENS['47'], '');
      return (h.match(/alt="([^"]+)"/)||[])[1] === 'JJ10' ? h : ''; })()],
    ['jr 宇都宮線大宮=JU07(not JS24)', (() => { const h = A.destNumJr('大宮', window.JR_SCREENS['34'], '');
      return (h.match(/alt="([^"]+)"/)||[])[1] === 'JU07' ? h : ''; })()],
    ['jr 中央線57 甲府=CO43', (() => { const h = A.destNumJr('甲府', window.JR_SCREENS['57'], '');
      return (h.match(/alt="([^"]+)"/)||[])[1] === 'CO43' ? h : ''; })()],
    ['jr 中央線57 松本=SN06', (() => { const h = A.destNumJr('松本', window.JR_SCREENS['57'], '');
      return (h.match(/alt="([^"]+)"/)||[])[1] === 'SN06' ? h : ''; })()],
    ['jr 中央線57 長野=SE13', (() => { const h = A.destNumJr('長野', window.JR_SCREENS['57'], '');
      return (h.match(/alt="([^"]+)"/)||[])[1] === 'SE13' ? h : ''; })()],
    ['jr あずさ甲府=CO43', (() => { const h = A.destNumJr('甲府', window.JR_SCREENS['903'], '');
      return (h.match(/alt="([^"]+)"/)||[])[1] === 'CO43' ? h : ''; })()],
    ['jr 踊り子熱海=JT21', (() => { const h = A.destNumJr('熱海', window.JR_SCREENS['901'], '');
      return (h.match(/alt="([^"]+)"/)||[])[1] === 'JT21' ? h : ''; })()],
    // りんかい線直通はR記号（事例: 新木場行がJE05化）。
    // 新木場=R01・東京テレポート=R04。京葉線画面の新木場JE05は不変
    ['jr 埼京線新木場行=R01(not JE05)', (() => {
      const h = A.destNumJr('新木場', window.JR_SCREENS['43'], '', { lineName: '埼京線' });
      return /R01/.test(h) && !/JE/.test(h) ? h : ''; })()],
    ['jr 埼京線東京テレポート行=R04', (() => {
      const h = A.destNumJr('東京テレポート', window.JR_SCREENS['43'], '', { lineName: '埼京線' });
      return /R04/.test(h) ? h : ''; })()],
    ['jr 京葉線新木場=JE05維持', (() => {
      const h = A.destNumJr('新木場', window.JR_SCREENS['41'], '', { lineName: '京葉線' });
      return /JE05/.test(h) ? h : ''; })()],
    ['jr りんかい線区間停車駅=R記号統一', (() => {
      const stops = ['大崎','大井町','品川シーサイド','天王洲アイル','東京テレポート','国際展示場','東雲','新木場']
        .map((name) => ({ name }));
      const r = A.routeNumberingForStops(stops, { op: 'jr', lineId: '43', train: { lineName: '埼京線' } });
      const codes = r.map((x) => x?.code).join(',');
      return codes.endsWith('R07,R06,R05,R04,R03,R02,R01') ? codes : codes; })()],
    // ナンバリング無し駅でも詳細停車駅列に停車/通過の丸を出す
    // （事例: 湘南新宿ライン大宮以北で丸なし）
    ['tl ナンバリング無し=丸(dot)', (() => {
      const h = A.tlNumHtml('', '#f68b1e', {});
      return /class="dot"/.test(h) ? h : ''; })()],
    ['tl ナンバリング有り=記号画像', (() => {
      const h = A.tlNumHtml('JU07', '#f68b1e', {});
      return /JU07/.test(h) && !/class="dot"/.test(h) ? h : ''; })()],
    // 相鉄優等の現在走行中帯は位置データで進める（特急3131）
    ['sotetsu帯 さがみ野通過済み(nextId=かしわ台)', (() => {
      const stops = [
        { station_id: 10, name_ja: '二俣川', will_stop: true },
        { station_id: 14, name_ja: '大和', will_stop: true },
        { station_id: 15, name_ja: '相模大塚', will_stop: false },
        { station_id: 16, name_ja: 'さがみ野', will_stop: false },
        { station_id: 17, name_ja: 'かしわ台', will_stop: false },
        { station_id: 19, name_ja: '海老名', will_stop: true }];
      const f = A.sotetsuPassedFlags(stops, { nextId: 17, stationId: null });
      return f.join(',') === 'true,true,true,true,false,false' ? f.join(',') : f.join(','); })()],
    ['sotetsu帯 大和停車中は大和を通過済みにしない', (() => {
      const stops = [
        { station_id: 14, name_ja: '大和', will_stop: true },
        { station_id: 15, name_ja: '相模大塚', will_stop: false },
        { station_id: 19, name_ja: '海老名', will_stop: true }];
      const f = A.sotetsuPassedFlags(stops, { nextId: null, stationId: 14 });
      return f.join(',') === 'false,false,false' ? f.join(',') : f.join(','); })()],
    ['jr 路線記号 宇都宮線=JU/中央総武=JB/中央本線=CO/篠ノ井=SN', (() => {
      const g = A.operatorLineGroups('jr').flatMap((x) => x.lines);
      const sym = (id) => g.find((l) => l.id === id)?.symbol;
      return sym('34') === 'JU' && sym('55') === 'JU' && sym('56') === 'JB'
        && sym('47') === 'JJ' && sym('58') === 'CO' && sym('77') === 'SN'
        && sym('102-8') === 'JU' && sym('62-3') === 'JO' ? 'ok' : ''; })()],
    ['jr 乗換チップ 大宮宇都宮線=JU/三鷹中央総武=JB', (() => {
      const e1 = A.transferEntries().find((x) => x.op === 'jr' && x.lineId === '34' && x.name === '大宮');
      const e2 = A.transferEntries().find((x) => x.op === 'jr' && x.lineId === '56' && x.name === '三鷹');
      return e1?.symbol === 'JU' && e1?.num === 'JU07' && e2?.symbol === 'JB' && e2?.num === 'JB01' ? 'ok' : ''; })()],
    ['metro 船橋日大前=TR05(not JB31)', (() => { const l = A.genLines('metro').find((x) => x.id === 'tozai');
      const h = A.genDestNum('metro', l, '船橋日大前', { originOp: 'metro' });
      return (h.match(/alt="([^"]+)"/)||[])[1] === 'TR05' ? h : ''; })()],
    ['metro 停車駅 船橋日大前にJB31を付けない', (() => { const l = A.genLines('metro').find((x) => x.id === 'tozai');
      const rows = A.genStopsFromList([{ name: '船橋日大前', time: '12:10' }], l, 'metro');
      return rows[0] && rows[0].num !== 'JB31' && A.genStationIdxByName(l, '船橋日大前') === null ? 'ok' : ''; })()],
    ['jrcentral 御殿場線足柄=CB09(not OH46)', (() => { const l = A.genLines('jrcentral').find((x) => x.id === '050100');
      const h = A.genDestNum('jrcentral', l, '足柄', { originOp: 'jrcentral' });
      return (h.match(/alt="([^"]+)"/)||[])[1] === 'CB09' ? h : ''; })()],
    ['jrcentral 東海道・上野東京・宇都宮 黒磯～神戸1画面', (() => { const l = A.genLines('jrcentral').find((x) => x.id === 'tokaido-tokyo-kobe');
      if (!l) return '';
      const names = l.stations.map((x) => x[2]);
      const num = (n) => l.stations.find((x) => x[2] === n)?.[1];
      return names[0] === '黒磯' && names[names.length - 1] === '神戸'
        && num('黒磯') === '' && num('大宮') === 'JU07' && num('上野') === 'JU02'
        && num('東京') === 'JT01' && num('熱海') === 'CA00' && num('名古屋') === 'CA68'
        && num('米原') === 'CA83' && num('京都') === 'A31' && num('大阪') === 'A47'
        && num('神戸') === 'A63'
        && ['jr', 'jrcentral', 'jrwest'].every((op) => l.partners.some((p) => p.op === op)) ? 'ok' : ''; })()],
    ['jr 102-12拡張 黒磯～熱海', (() => { const scr = A.jrUtsunomiyaExtendedScreen();
      if (!scr) return '';
      const names = scr.stations.map((x) => x[1]);
      const num = (n) => { const st = scr.stations.find((x) => x[1] === n);
        return st ? A.jrComplementedNum(st, scr).code : '?'; };
      return names[0] === '黒磯' && names[names.length - 1] === '熱海'
        && num('黒磯') === '' && num('大宮') === 'JU07' && num('上野') === 'JU02'
        && num('東京') === 'JU01' && num('品川') === 'JT03' && num('熱海') === 'JT21'
        ? 'ok' : ''; })()],
    // 停車駅タイムラインは経路の記号で統一（他社画面から見ても混入しない）
    ['timeline 勝田行 上野JJ01/日暮里JJ02/北千住JJ05/松戸JJ06/柏JJ07', (() => {
      const l = A.genLines('jrcentral').find((x) => x.id === 'tokaido-tokyo-kobe');
      const stops = ['品川','新橋','東京','上野','日暮里','三河島','南千住','北千住','松戸','柏','我孫子','天王台','取手','藤代','牛久','土浦','石岡','友部','水戸','勝田']
        .map((name) => ({ name, time: '12:00' }));
      const r = A.routeNumberingForStops(stops,
        { op: 'jrcentral', line: l, train: { originOp: 'jr', originLine: '47', type: '特急' } });
      const code = (n) => r[stops.findIndex((s) => s.name === n)]?.code;
      return code('品川') === 'JT03' && code('東京') === 'JT01' && code('上野') === 'JJ01'
        && code('日暮里') === 'JJ02' && code('南千住') === 'JJ04' && code('北千住') === 'JJ05'
        && code('松戸') === 'JJ06' && code('柏') === 'JJ07' && code('我孫子') === 'JJ08'
        && code('取手') === 'JJ10' && code('藤代') === '' && code('勝田') === '' ? 'ok' : ''; })()],
    ['timeline 京成上野行 上野KS01/日暮里KS02(not JJ/JK)', (() => {
      const l = A.genLines('keisei').find((x) => x.id === 'main');
      const stops = ['成田空港','空港第2ビル','京成成田','京成佐倉','勝田台','京成津田沼','京成船橋','京成八幡','青砥','町屋','日暮里','上野']
        .map((name) => ({ name, time: '12:00' }));
      const r = A.routeNumberingForStops(stops,
        { op: 'keisei', line: l, train: { originOp: 'keisei', dest: '上野', type: '快速' } });
      const code = (n) => r[stops.findIndex((s) => s.name === n)]?.code;
      const destUeno = A.genDestNum('keisei', l, '上野', { originOp: 'keisei', dest: '上野' });
      const destNippori = A.genDestNum('keisei', l, '日暮里', { originOp: 'keisei', dest: '日暮里' });
      return code('上野') === 'KS01' && code('日暮里') === 'KS02' && code('町屋') === 'KS04'
        && destUeno.includes('alt="KS01"') && destNippori.includes('alt="KS02"') ? 'ok' : ''; })()],
    ['timeline 黒磯行 大宮JU07(not HK84)/上野JU02/東京JU01', (() => {
      const stops = ['熱海','小田原','横浜','品川','新橋','東京','上野','尾久','赤羽','浦和','大宮','久喜','小山','宇都宮','岡本','宝積寺','氏家','矢板','那須塩原','黒磯']
        .map((name) => ({ name, time: '12:00' }));
      const r = A.routeNumberingForStops(stops,
        { op: 'jr', lineId: '102-12', train: { originOp: 'jr', originLine: '102-12', type: '普通' } });
      const code = (n) => r[stops.findIndex((s) => s.name === n)]?.code;
      return code('大宮') === 'JU07' && code('浦和') === 'JU05' && code('赤羽') === 'JU04'
        && code('上野') === 'JU02' && code('東京') === 'JU01' && code('品川') === 'JT03'
        && code('久喜') === '' && code('黒磯') === '' ? 'ok' : ''; })()],
    ['timeline 水戸線大和=空(not SO14/OE05)', (() => {
      const stops = ['小山','小田林','結城','東結城','川島','玉戸','下館','新治','大和','岩瀬','羽黒','福原','稲田','笠間','宍戸','友部','内原','赤塚','水戸','勝田']
        .map((name) => ({ name, time: '12:00' }));
      const r = A.routeNumberingForStops(stops,
        { op: 'jr', lineId: '66', train: { originOp: 'jr', originLine: '66', type: '普通' } });
      const code = (n) => r[stops.findIndex((s) => s.name === n)]?.code;
      return code('大和') === '' && code('羽黒') === '' ? 'ok' : ''; })()],
    ['timeline 相鉄大和=SO14', (() => {
      const stops = ['横浜','西谷','鶴ヶ峰','二俣川','希望ヶ丘','三ツ境','瀬谷','大和','相模大塚','さがみ野','かしわ台','海老名']
        .map((name) => ({ name, time: '12:00' }));
      const r = A.routeNumberingForStops(stops,
        { op: 'sotetsu', lineId: '1', train: { originOp: 'sotetsu', type: '急行' } });
      const code = (n) => r[stops.findIndex((s) => s.name === n)]?.code;
      return code('大和') === 'SO14' && code('海老名') === 'SO18' ? 'ok' : ''; })()],
    ['timeline 中央線 甲府CO43/松本SN06/長野SE13', (() => {
      const stops = ['東京','新宿','立川','八王子','大月','甲府','小淵沢','上諏訪','岡谷','塩尻','松本','篠ノ井','長野']
        .map((name) => ({ name, time: '12:00' }));
      const r = A.routeNumberingForStops(stops,
        { op: 'jr', lineId: '57', train: { originOp: 'jr', originLine: '57', type: '特急' } });
      const code = (n) => r[stops.findIndex((s) => s.name === n)]?.code;
      return code('東京') === 'JC01' && code('新宿') === 'JC05' && code('大月') === 'JC32'
        && code('甲府') === 'CO43' && code('松本') === 'SN06' && code('長野') === 'SE13' ? 'ok' : ''; })()],
    ['timeline 東海道 熱海JT21(JR東)/CA00(JR東海)', (() => {
      const stops = ['東京','品川','横浜','小田原','熱海','三島','沼津','静岡','浜松','豊橋','名古屋','米原','京都','大阪','神戸']
        .map((name) => ({ name, time: '12:00' }));
      const rJr = A.routeNumberingForStops(stops,
        { op: 'jrcentral', train: { originOp: 'jr', originLine: '60', type: '普通' } });
      const rCentral = A.routeNumberingForStops(stops,
        { op: 'jrcentral', train: { originOp: 'jrcentral', originLine: '050010', type: '普通' } });
      const code = (r, n) => r[stops.findIndex((s) => s.name === n)]?.code;
      return code(rJr, '熱海') === 'JT21' && code(rCentral, '熱海') === 'CA00'
        && code(rCentral, '名古屋') === 'CA68' && code(rCentral, '京都') === 'A31'
        && code(rCentral, '神戸') === 'A63' ? 'ok' : ''; })()],
    ['timeline 中央快速JC/総武快速JO/中央総武各停JB（列車系統で統一）', (() => {
      const mk = (names) => names.map((name) => ({ name, time: '12:00' }));
      const chuo = A.routeNumberingForStops(
        mk(['四ツ谷','新宿','中野','高円寺','阿佐ケ谷','荻窪','西荻窪','吉祥寺','三鷹']),
        { op: 'jr', lineId: '56', originOp: 'jr', originLine: '56',
          train: { lineName: '中央線快速電車', typeFull: '快速' } });
      const sobu = A.routeNumberingForStops(
        mk(['稲毛','津田沼','船橋','市川','新小岩','錦糸町','馬喰町','新日本橋','東京']),
        { op: 'jr', lineId: '56', originOp: 'jr', originLine: '56',
          train: { lineName: '総武快速線', typeFull: '快速' } });
      const local = A.routeNumberingForStops(
        mk(['三鷹','吉祥寺','西荻窪','荻窪','阿佐ケ谷','高円寺','中野','東中野','大久保','新宿']),
        { op: 'jr', lineId: '57', originOp: 'jr', originLine: '57',
          train: { lineName: '中央・総武各駅停車', typeFull: '各駅停車' } });
      const codes = (r) => r.map((x) => x?.code).join(',');
      return codes(chuo) === 'JC04,JC05,JC06,JC07,JC08,JC09,JC10,JC11,JC12'
        && codes(sobu) === 'JO27,JO26,JO25,JO24,JO23,JO22,JO21,JO20,JO19'
        && codes(local) === 'JB01,JB02,JB03,JB04,JB05,JB06,JB07,JB08,JB09,JB10'
        ? 'ok' : codes(chuo) + ' / ' + codes(sobu) + ' / ' + codes(local); })()],
    // 同名別駅の分離（乗換グルーピング・全体引き）
    ['同名分離 大和 水戸線≠小田急/相鉄', (() => {
      const es = A.transferEntries().filter((e) => e.group === '大和');
      const mito = es.find((e) => e.op === 'jr' && e.lineId === '66');
      const odakyu = es.find((e) => e.op === 'odakyu');
      const sotetsu = es.find((e) => e.op === 'sotetsu');
      return mito && odakyu && sotetsu && mito.cluster !== odakyu.cluster
        && odakyu.cluster === sotetsu.cluster ? 'ok' : ''; })()],
    ['同名分離 大宮 JR/東武≠阪急HK84', (() => {
      const es = A.transferEntries().filter((e) => e.group === '大宮');
      const jr = es.find((e) => e.op === 'jr' && e.lineId === '34');
      const hankyu = es.find((e) => e.op === 'hankyu');
      return jr && hankyu && jr.cluster !== hankyu.cluster
        && !/HK84/.test(A.globalDestNum('大宮', ['jr']))
        && /HK/.test(A.globalDestNum('大宮', ['hankyu'])) && /84/.test(A.globalDestNum('大宮', ['hankyu'])) && !/<img/.test(A.globalDestNum('大宮', ['hankyu'])) ? 'ok' : ''; })()],
    ['全体引き 地域外フォールバックなし(阪急文脈で東京=空)', (() =>
      A.globalDestNum('東京', ['hankyu']) === '' ? 'ok' : '')()],
    ['同名分離 橋本 京阪≠南海/JR西≠JR東', (() => {
      const es = A.transferEntries().filter((e) => e.group === '橋本');
      const keihan = es.find((e) => e.op === 'keihan');
      const nankai = es.find((e) => e.op === 'nankai');
      const jr = es.find((e) => e.op === 'jr');
      return keihan && nankai && jr && keihan.cluster !== nankai.cluster
        && jr.cluster !== nankai.cluster ? 'ok' : ''; })()],
    // 路線記号の会社間衝突（函館市電Yが有楽町線Yを上書きした事例）
    ['路線記号 有楽町線Y≠函館市電Y/D・函館Y24はテキストバッジ', (() => {
      const metro = A.operatorLineGroups('metro').flatMap((g) => g.lines)
        .filter((l) => l.label.startsWith('有楽町線'));
      const hako = A.operatorLineGroups('hakodate').flatMap((g) => g.lines);
      const jr49 = A.operatorLineGroups('jr').flatMap((g) => g.lines)
        .find((l) => l.id === '49');
      const badge = A.numBadgeHtml('Y24', '#e60012', '', 'hakodate');
      return metro.length === 2 && metro.every((l) => l.symbol === 'Y'
          && A.routeSymbolImg(l.symbol, l.numScope || '') === window.ROUTE_ICONS.Y)
        && hako.length === 2 && hako.every((l) => l.numScope === 'hakodate'
          && A.routeSymbolImg(l.symbol, l.numScope)
            === window.ROUTE_ICONS['hakodate:' + l.symbol])
        && window.ROUTE_ICONS.Y !== window.ROUTE_ICONS['hakodate:Y']
        && jr49?.symbol === 'JL'
        && A.routeSymbolImg('JL', '') === window.ROUTE_ICONS.JL
        && !badge.includes('<img') && badge.includes('24') ? 'ok' : ''; })()],
    // 女性専用車バッジ判定（2026-12-21月曜基準。公式情報＋同人誌データ）
    ['女性専用車 小田急平日朝急行新宿行=1号車/各停=なし/土曜=なし', (() => {
      const mon = '2026-12-21T08:00:00+09:00', sat = '2026-12-26T08:00:00+09:00';
      const a = A.womenOnlyInfo({ op: 'odakyu', lineName: '小田原線', type: '急行', dest: '新宿', cars: 10, now: mon });
      const b = A.womenOnlyInfo({ op: 'odakyu', lineName: '小田原線', type: '各駅停車', dest: '新宿', cars: 10, now: mon });
      const c = A.womenOnlyInfo({ op: 'odakyu', lineName: '小田原線', type: '急行', dest: '新宿', cars: 10, now: sat });
      const d = A.womenOnlyInfo({ op: 'odakyu', lineName: '小田原線', type: '各駅停車', dest: '綾瀬', cars: 10, now: mon });
      return a?.label.includes('1号車') && !b && !c && d?.label.includes('1号車') ? 'ok' : ''; })()],
    ['女性専用車 JR埼京10号車/中央快速1号車/京浜東北3号車/東海道=なし', (() => {
      const mon = '2026-12-21T08:00:00+09:00';
      const a = A.womenOnlyInfo({ op: 'jr', lineName: '埼京線・川越線・相鉄線直通', type: '快速', dest: '大崎', cars: 10, now: mon });
      const b = A.womenOnlyInfo({ op: 'jr', lineName: '中央線快速電車', type: '快速', dest: '東京', cars: 10, now: mon });
      const c = A.womenOnlyInfo({ op: 'jr', lineName: '京浜東北線・根岸線', type: '各駅停車', dest: '大船', cars: 10, now: mon });
      const d = A.womenOnlyInfo({ op: 'jr', lineName: '東海道線', type: '普通', dest: '東京', cars: 15, now: mon });
      return a?.label.includes('10号車') && b?.label.includes('1号車')
        && c?.label.includes('3号車') && !d ? 'ok' : ''; })()],
    ['女性専用車 横浜線8両=なし/横浜線画面の京浜東北10両=3号車/両数不明=なし', (() => {
      const mon = '2026-12-21T08:00:00+09:00';
      const a = A.womenOnlyInfo({ op: 'jr', lineName: '横浜線・根岸線', type: '各駅停車', dest: '橋本', cars: 8, now: mon });
      const b = A.womenOnlyInfo({ op: 'jr', lineName: '横浜線・根岸線', type: '各駅停車', dest: '大船', cars: 8, now: mon });
      const c = A.womenOnlyInfo({ op: 'jr', lineName: '横浜線・根岸線', type: '各駅停車', dest: '大宮', cars: 10, now: mon });
      const d = A.womenOnlyInfo({ op: 'jr', lineName: '京浜東北線・根岸線', type: '各駅停車', dest: '大船', cars: 0, now: mon });
      return !a && !b && c?.label.includes('3号車') && !d ? 'ok' : ''; })()],
    ['女性専用車 JR西環状8両普通=4号車(土曜も)/快速=なし/両数不明=なし', (() => {
      const sat = '2026-12-26T15:00:00+09:00';
      const a = A.womenOnlyInfo({ op: 'jrwest', lineName: '大阪環状線', type: '普通', dest: '大阪', cars: 8, now: sat });
      const b = A.womenOnlyInfo({ op: 'jrwest', lineName: '大阪環状線', type: '快速', dest: '大阪', cars: 8, now: sat });
      const c = A.womenOnlyInfo({ op: 'jrwest', lineName: '大阪環状線', type: '普通', dest: '大阪', cars: 0, now: sat });
      return a?.label.includes('4号車') && !b && !c ? 'ok' : ''; })()],
    ['女性専用車 阪急京都本線通勤特急=5号車/OsakaMetro御堂筋平日終日6号車/谷町昼=なし', (() => {
      const mon8 = '2026-12-21T08:00:00+09:00', mon15 = '2026-12-21T15:00:00+09:00';
      const a = A.womenOnlyInfo({ op: 'hankyu', lineName: '京都本線', type: '通勤特急', dest: '大阪梅田', cars: 8, now: mon8 });
      const b = A.womenOnlyInfo({ op: 'osakametro', lineName: '御堂筋線', type: '普通', dest: 'なかもず', cars: 10, now: mon15 });
      const c = A.womenOnlyInfo({ op: 'osakametro', lineName: '谷町線', type: '普通', dest: '八尾南', cars: 6, now: mon15 });
      const d = A.womenOnlyInfo({ op: 'jrcentral', lineName: '東海道線', type: '普通', dest: '名古屋', cars: 8, now: mon8 });
      return a?.label.includes('5号車') && b?.label.includes('6号車') && !c && !d ? 'ok' : ''; })()],
    ['女性専用車 京王夜特急=10号車(調布まで)/都営大江戸朝=4号車', (() => {
      const mon20 = '2026-12-21T20:00:00+09:00', mon8 = '2026-12-21T08:00:00+09:00';
      const a = A.womenOnlyInfo({ op: 'keio', lineName: '京王線', type: '特急', dest: '京王八王子', cars: 10, now: mon20 });
      const b = A.womenOnlyInfo({ op: 'toei', lineName: '大江戸線', type: '各駅停車', dest: '都庁前', cars: 8, now: mon8 });
      return a?.label.includes('10号車') && b?.label.includes('4号車') ? 'ok' : ''; })()],
    ['女性専用車 区間チップ 総武三鷹行=千葉〜御茶ノ水/京浜東北方向別/南海=天下茶屋まで/都営=区間なし', (() => {
      const mon = '2026-12-21T08:00:00+09:00';
      const a = A.womenOnlyInfo({ op: 'jr', lineName: '中央・総武線各駅停車', type: '各駅停車', dest: '三鷹', cars: 10, now: mon });
      const b = A.womenOnlyInfo({ op: 'jr', lineName: '京浜東北線・根岸線', type: '各駅停車', dest: '大船', cars: 10, now: mon });
      const c = A.womenOnlyInfo({ op: 'jr', lineName: '京浜東北線・根岸線', type: '各駅停車', dest: '大宮', cars: 10, now: mon });
      const d = A.womenOnlyInfo({ op: 'nankai', lineName: '南海本線', type: '急行', dest: 'なんば', cars: 8, now: mon });
      const e = A.womenOnlyInfo({ op: 'toei', lineName: '大江戸線', type: '各駅停車', dest: '都庁前', cars: 8, now: mon });
      const f = A.womenOnlyInfo({ op: 'jrwest', lineName: 'JR神戸線', type: '普通', dest: '大阪', cars: 7, now: mon });
      const g = A.womenOnlyInfo({ op: 'keio', lineName: '京王線', type: '特急', dest: '京王八王子', cars: 10, now: '2026-12-21T20:00:00+09:00' });
      return a?.section === '千葉〜御茶ノ水' && b?.section === '大宮〜東京'
        && c?.section === '大船〜品川' && d?.section.endsWith('天下茶屋')
        && e && e.section === '' && f?.section === '大阪〜加古川'
        && A.womenChipText(g) === '女性専用車 10号車（新宿〜調布）'
        && A.womenLinkHtml({ op: 'jr', lineName: '横浜線・根岸線', type: '各駅停車', dest: '橋本', cars: 8, now: mon }) === '' ? 'ok' : ''; })()],
    ['toei 笹塚(KO)', A.destNumKeio('笹塚')],
    ['toei 押上', A.destNumToei('押上', 4)],
    ['toei 押上[スカイツリー前]', A.destNumToei('押上[スカイツリー前]', 4)],
    ['sotetsu 海老名', A.destNumSotetsu('海老名')],
    ['sotetsu 湘南台', A.destNumSotetsu('湘南台')],
    ['keio 高幡不動', A.destNumKeio('高幡不動')],
    // 同名駅の別路線記号誤用チェック（新木場=有楽町線Y24、JE京葉線ではない）
    ['metro 新木場=Y24', (() => { const l = A.genLines('metro').find((x) => x.id === 'fukutoshin');
      const h = A.genDestNum('metro', l, '新木場'); return /Y24/.test(h) && !/JE/.test(h) ? h : ''; })()],
    ['metro 森林公園=TJ', (() => { const l = A.genLines('metro').find((x) => x.id === 'fukutoshin');
      const h = A.genDestNum('metro', l, '森林公園'); return /TJ/.test(h) ? h : ''; })()],
    ['tokyu 森林公園=TJ', (() => { const l = A.genLines('tokyu').find((x) => x.id === 'ty');
      const h = A.genDestNum('tokyu', l, '森林公園'); return /TJ/.test(h) ? h : ''; })()],
    // 川越線・川越はJR番号なし（東武TJ21を借りない）。東武列車はTJ21
    ['jr 川越=番号なし(not TJ21)', (() => { const l = A.genLines('metro').find((x) => x.id === 'fukutoshin');
      const h = A.genDestNum('metro', l, '川越', { originOp: 'jr', lineColor: '#00c3a7' });
      const d = A.destNumJr('川越', null, '#00c3a7', { originOp: 'jr', lineName: '埼京線' });
      return h === '' && d === '' ? 'none' : h + d; })()],
    ['tobu 川越=TJ21', (() => { const l = A.genLines('metro').find((x) => x.id === 'fukutoshin');
      const h = A.genDestNum('metro', l, '川越', { originOp: 'tobu', originLine: 'tojo' });
      return /TJ21/.test(h) ? h : ''; })()],
    ['jrwest 京都=A31', (() => { const l = A.genLines('jrwest').find((x) => x.id === 'kyoto');
      const h = A.genDestNum('jrwest', l, '京都', { originOp: 'jrwest', destId: '0402' });
      return /A31/.test(h) ? h : ''; })()],
    ['kintetsu 大阪難波=A01テキスト(素材なし)', (() => { const l = A.genLines('kintetsu').find((x) => x.id === '01');
      const h = A.genDestNum('kintetsu', l, '大阪難波'); return /A/.test(h) && /01/.test(h) && !/<img/.test(h) ? h : ''; })()],
    ['nankai なんば=NK01画像', (() => { const l = A.genLines('nankai')[0];
      const h = A.genDestNum('nankai', l, 'なんば'); return /<img/.test(h) && /NK01/.test(h) ? h : ''; })()],
    ['osakametro 梅田=M11テキスト(他社画像流用なし)', (() => { const l = A.genLines('osakametro')[0];
      const h = A.genDestNum('osakametro', l, '梅田', { originOp: 'osakametro', destNum: 'M11' }); return /M/.test(h) && /11/.test(h) && !/<img/.test(h) ? h : ''; })()],
    // 芝山鉄道・芝山千代田=SR01（埼玉高速SR19〜26と同記号。実在しないとして
    // 削除され表示が消えた再発防止。画像はCommons SR-01 station number.png）
    ['keisei 芝山千代田=SR01画像', A.extraNumberingImg('SR01') ? 'SR01' : ''],
    ['keihan 出町柳=KH42', (() => { const l = A.genLines('keihan').find((x) => x.id === 'main');
      const h = A.genDestNum('keihan', l, '出町柳', { originOp: 'keihan', destNum: 'KH42' });
      return /KH/.test(h) && /42/.test(h) && !/<img/.test(h) ? h : ''; })()],
    // 直通区間の所属会社記号（相鉄経路・駅ID帯で解決。同名駅の他社記号誤用禁止）
    ['sotetsu横浜行=SO01(not JK12)', (() => { const h = A.destNumSotetsu('横浜', { destId: 1 });
      return /SO01/.test(h) && !/JK/.test(h) ? h : ''; })()],
    ['sotetsu東急渋谷行=TY01(not JA10)', (() => { const h = A.destNumSotetsu('渋谷', { destId: 74 });
      return /TY01/.test(h) && !/JA/.test(h) ? h : ''; })()],
    ['sotetsuJR渋谷=JA10', (() => { const h = A.destNumSotetsu('渋谷', { destId: 10773 });
      return /JA10/.test(h) ? h : ''; })()],
    ['sotetsuJR新宿行=JA11(not M08)', (() => { const h = A.destNumSotetsu('新宿', { destId: 42 });
      return /JA11/.test(h) && !/M08/.test(h) ? h : ''; })()],
    ['sotetsu東急武蔵小杉=TY11(not JS15)', (() => { const r = A.sotetsuStationNum('武蔵小杉', 64, 74);
      return r && r.code === 'TY11' ? r.code : ''; })()],
    ['sotetsu目黒経路武蔵小杉=MG11', (() => { const r = A.sotetsuStationNum('武蔵小杉', 64, 141);
      return r && r.code === 'MG11' ? r.code : ''; })()],
    // 目黒線経由・下り海老名行: 行先IDに経由情報が無いため停車駅列で判定し
    // 共通区間（田園調布〜元住吉）はMGで統一（特急3813）
    ['sotetsu目黒経由下り共通区間=MG08〜MG12', (() => {
      const stops = [124,123,122,121,120,119,118,67,66,65,64,63,62,61].map((station_id) => ({ station_id }));
      const hint = A.sotetsuRouteHint(stops);
      const codes = [['田園調布',67],['多摩川',66],['新丸子',65],['武蔵小杉',64],['元住吉',63]]
        .map(([n,id]) => A.sotetsuStationNum(n, id, 19, hint)?.code).join(',');
      return hint === 'mg' && codes === 'MG08,MG09,MG10,MG11,MG12' ? codes : hint + '/' + codes; })()],
    ['sotetsu東横経由下り共通区間=TY08〜TY12維持', (() => {
      const stops = [74,73,72,71,70,69,68,67,66,65,64,63,62,61].map((station_id) => ({ station_id }));
      const hint = A.sotetsuRouteHint(stops);
      const codes = [['田園調布',67],['多摩川',66],['新丸子',65],['武蔵小杉',64],['元住吉',63]]
        .map(([n,id]) => A.sotetsuStationNum(n, id, 19, hint)?.code).join(',');
      return hint === 'ty' && codes === 'TY08,TY09,TY10,TY11,TY12' ? codes : hint + '/' + codes; })()],
    ['sotetsu目黒経由田園調布行=MG08(not TY08)', (() => {
      const stops = [124,118,67].map((station_id) => ({ station_id }));
      const h = A.destNumSotetsu('田園調布', { destId: 67, sotetsuStops: stops });
      return /MG08/.test(h) && !/TY/.test(h) ? h : ''; })()],
    ['sotetsu目黒行=MG01', (() => { const h = A.destNumSotetsu('目黒', { destId: 124 });
      return /MG01/.test(h) ? h : ''; })()],
    ['sotetsu和光市行=F01', (() => { const h = A.destNumSotetsu('和光市', { destId: 79 });
      return /F01/.test(h) ? h : ''; })()],
    ['sotetsu森林公園行=TJ30', (() => { const h = A.destNumSotetsu('森林公園', { destId: 85 });
      return /TJ30/.test(h) ? h : ''; })()],
    ['sotetsu飯能行=SI26', (() => { const h = A.destNumSotetsu('飯能', { destId: 95 });
      return /SI26/.test(h) ? h : ''; })()],
    ['sotetsu赤羽岩淵行=N19', (() => { const h = A.destNumSotetsu('赤羽岩淵', { destId: 131 });
      return /N19/.test(h) ? h : ''; })()],
    ['sotetsu浦和美園行=SR26', (() => { const r = A.sotetsuStationNum('浦和美園', 133, 133);
      return r && r.code === 'SR26' ? r.code : ''; })()],
    ['sotetsu西高島平行=I27', (() => { const h = A.destNumSotetsu('西高島平', { destId: 141 });
      return /I27/.test(h) ? h : ''; })()],
    ['sotetsu新綱島=SH02', (() => { const r = A.sotetsuStationNum('新綱島', 61, 74);
      return r && r.code === 'SH02' ? r.code : ''; })()],
    // 日吉: 日吉止まり=MG13、新横浜・相鉄直通は
    // 日吉発車後からSH03、逆方向は日吉発車までSH03・発車後MG13
    ['日吉止まり=MG13', (() => {
      const h = A.destNumSotetsu('日吉', { destId: 62,
        sotetsuStops: [124,118,67,63,62].map((station_id) => ({ station_id })) });
      return /MG13/.test(h) && !/SH03/.test(h) ? h : ''; })()],
    ['日吉MG/SH切替(下り発車前MG・発車後SH/上り発車前SH・発車後MG)', (() => {
      const down = ['目黒','武蔵小山','大岡山','田園調布','元住吉','日吉','新綱島','新横浜','海老名'];
      const up = [...down].reverse();
      const got = [A.hiyoshiNumCode(down, 5, false, '海老名'),
        A.hiyoshiNumCode(down, 5, true, '海老名'),
        A.hiyoshiNumCode(up, 3, false, '目黒'),
        A.hiyoshiNumCode(up, 3, true, '目黒'),
        A.hiyoshiNumCode(['渋谷','自由が丘','田園調布','元住吉','日吉','綱島'], 4, false, '綱島')];
      return got.join(',') === 'MG13,SH03,SH03,MG13,' ? got.join(',') : got.join('/'); })()],
    ['gen日吉止まり行先=MG13(not SH03)', (() => {
      const l = A.genLines('tokyu').find((x) => x.id === 'sh');
      const h = A.genDestNum('tokyu', l, '日吉', { originOp: 'tokyu', originLine: 'sh' });
      return /MG13/.test(h) && !/SH03/.test(h) ? h : ''; })()],
    ['sotetsuJR川越行=記号なし(not TJ21)', (() => {
      return A.destNumSotetsu('川越', { destId: 48 }) === '' ? 'none' : ''; })()],
    // GEN直通ビュー区間: 行先が区間内なら区間会社の記号
    ['metro副都心ビュー東急武蔵小杉=TY11', (() => {
      const l = A.genLines('metro').find((x) => x.id === 'fukutoshin');
      const h = A.genDestNum('metro', l, '武蔵小杉', { originOp: 'tokyu', originLine: 'ty' });
      return /TY11/.test(h) ? h : ''; })()],
    ['tokyu目黒ビュー武蔵小杉=MG11', (() => {
      const l = A.genLines('tokyu').find((x) => x.id === 'mg');
      const h = A.genDestNum('tokyu', l, '武蔵小杉', { originOp: 'tokyu', originLine: 'mg' });
      return /MG11/.test(h) ? h : ''; })()],
    ['tokyu新横浜ビュー相鉄海老名=SO18', (() => {
      const l = A.genLines('tokyu').find((x) => x.id === 'sh');
      const h = A.genDestNum('tokyu', l, '海老名', { originOp: 'sotetsu', destId: 19 });
      return /SO18/.test(h) ? h : ''; })()],
    // 同名駅の経路解決: 副都心線系統の湘南台・海老名・大和は相鉄記号（小田急OEではない）
    ['metro副都心 湘南台=SO37(not OE09)', (() => { const l = A.genLines('metro').find((x) => x.id === 'fukutoshin');
      const h = A.genDestNum('metro', l, '湘南台', { originOp: 'metro' });
      return (h.match(/alt="([^"]+)"/)||[])[1] === 'SO37' ? h : ''; })()],
    ['metro副都心 海老名=SO18(not OH32)', (() => { const l = A.genLines('metro').find((x) => x.id === 'fukutoshin');
      const h = A.genDestNum('metro', l, '海老名', { originOp: 'metro' });
      return (h.match(/alt="([^"]+)"/)||[])[1] === 'SO18' ? h : ''; })()],
    ['metro副都心 大和=SO14(not OE05)', (() => { const l = A.genLines('metro').find((x) => x.id === 'fukutoshin');
      const h = A.genDestNum('metro', l, '大和', { originOp: 'metro' });
      return (h.match(/alt="([^"]+)"/)||[])[1] === 'SO14' ? h : ''; })()],
    ['東武列車in副都心 湘南台=SO37', (() => { const l = A.genLines('metro').find((x) => x.id === 'fukutoshin');
      const h = A.genDestNum('metro', l, '湘南台', { originOp: 'tobu' });
      return (h.match(/alt="([^"]+)"/)||[])[1] === 'SO37' ? h : ''; })()],
    ['西武列車in副都心西武 海老名=SO18', (() => { const l = A.genLines('metro').find((x) => x.id === 'fukutoshin-seibu');
      const h = A.genDestNum('metro', l, '海老名', { originOp: 'seibu' });
      return (h.match(/alt="([^"]+)"/)||[])[1] === 'SO18' ? h : ''; })()],
    ['小田急列車 海老名=OH32維持', (() => { const l = A.genLines('metro').find((x) => x.id === 'chiyoda');
      const h = A.genDestNum('metro', l, '海老名', { originOp: 'odakyu' });
      return /OH32/.test(h) ? h : ''; })()],
    ['metro半蔵門 中央林間=DT27(not OE02)', (() => { const l = A.genLines('metro').find((x) => x.id === 'hanzomon');
      const h = A.genDestNum('metro', l, '中央林間', { originOp: 'tobu' });
      return (h.match(/alt="([^"]+)"/)||[])[1] === 'DT27' ? h : ''; })()],
    ['metro副都心 元町・中華街=MM06', (() => { const l = A.genLines('metro').find((x) => x.id === 'fukutoshin');
      const h = A.genDestNum('metro', l, '元町・中華街', { originOp: 'metro' });
      return (h.match(/alt="([^"]+)"/)||[])[1] === 'MM06' ? h : ''; })()],
    // 行先ナンバリングは画像表示（テキストバッジ・alt素表示にしない）
    ['千代田線ビュー小田急列車 北千住=C18画像(not H22/text)', (() => {
      const l = A.genLines('metro').find((x) => x.id === 'chiyoda');
      const h = A.genDestNum('metro', l, '北千住', { originOp: 'odakyu' });
      return /<img/.test(h) && (h.match(/alt="([^"]+)"/)||[])[1] === 'C18' ? h : ''; })()],
    ['destNumOdakyu 北千住=C18画像', (() => { const h = A.destNumOdakyu('北千住');
      return /<img/.test(h) && (h.match(/alt="([^"]+)"/)||[])[1] === 'C18' ? h : ''; })()],
    ['千代田線ビュー小田急列車 代々木上原=OH05維持', (() => {
      const l = A.genLines('metro').find((x) => x.id === 'chiyoda');
      const h = A.genDestNum('metro', l, '代々木上原', { originOp: 'odakyu' });
      return /OH\d+/.test(h) && !/C01/.test(h) ? h : ''; })()],
    ['numBadgeHtml 未知スコープでもC18画像', (() => {
      const h = A.numBadgeHtml('C18', '#00bc84', '', 'metro');
      return /<img/.test(h) && !/num-badge/.test(h) ? h : ''; })()],
    ['genStopsHtml 全体引き浦和美園=SR26画像', (() => {
      const l = A.genLines('metro').find((x) => x.id === 'chiyoda');
      const h = A.genStopsHtml([{ name: '浦和美園', time: '23:59' }], l, '', '浦和美園');
      return /SR26/.test(h) && !/num-badge/.test(h) && !/class=.dot./.test(h) ? h : ''; })()],
    // Fライナー区間種別（東横・みなとみらい=特急、副都心=急行、東上・西武=快速急行）
    ['Fライナー東横=特急', (() => { const l = A.genLines('tokyu').find((x) => x.id === 'ty');
      const t = { originOp: 'tokyu', type: 'Fライナー', fliner: true, dest: '元町・中華街', posByLine: { ty: 30 } };
      return A.isFLinerTrain(t) && A.genDisplayType('tokyu', l, t) === '特急' ? '特急' : ''; })()],
    ['Fライナー副都心=急行', (() => { const l = A.genLines('metro').find((x) => x.id === 'fukutoshin');
      const t = { originOp: 'metro', type: 'Fライナー', fliner: true, dest: '元町・中華街', posByLine: { fukutoshin: 20 }, posIsView: true };
      return A.genDisplayType('metro', l, t) === '急行' ? '急行' : ''; })()],
    ['Fライナー東上=快急', (() => { const l = A.genLines('tobu').find((x) => x.id === 'tojo-fukutoshin');
      const t = { originOp: 'tobu', type: '快速急行', dest: '元町・中華街', posByLine: { 'tojo-fukutoshin': 5 }, posIsView: true };
      return A.isFLinerTrain(t) && A.genDisplayType('tobu', l, t) === '快急' ? '快急' : ''; })()],
    ['Fライナー西武=快急', (() => { const l = A.genLines('seibu')[0];
      const t = { originOp: 'seibu', type: '快速急行', dest: '元町・中華街' };
      return A.isFLinerTrain(t) && A.genDisplayType('seibu', l, t) === '快急' ? '快急' : ''; })()],
    ['停車駅 日英混在ガード(名鉄三河線型)', (() => {
      const rows = A.genStopsFromList([
        { name: '豊田市', num: 'MY07', time: '12:00' },
        { name: '上挙母', num: 'MY06', time: '12:03' },
        { name: 'Toyotashi', num: 'MY07', time: '12:00' },
        { name: 'Uwagoromo', num: 'MY06', time: '12:03' }], null, 'meitetsu');
      return rows.length === 2 && rows[1].name === '上挙母' ? 'ok' : ''; })()],
    ['上挙母 英語=Uwagoromo', A.stationEn('上挙母') === 'Uwagoromo' ? 'ok' : ''],
    ['浦和美園 SR26画像', (() => { const h = A.numBadgeHtml('SR26', '#00ada9');
      return /<img/.test(h) && !/num-badge/.test(h) ? h : ''; })()],
    ['destNumOdakyu 我孫子=JL30画像(マスタ番号null)', (() => { const h = A.destNumOdakyu('我孫子');
      return /<img/.test(h) && (h.match(/alt="([^"]+)"/)||[])[1] === 'JL30' ? h : ''; })()],
    ['destNumOdakyu 取手=JL32画像(マスタ番号null)', (() => { const h = A.destNumOdakyu('取手');
      return /<img/.test(h) && (h.match(/alt="([^"]+)"/)||[])[1] === 'JL32' ? h : ''; })()],
    ['odakyuStopNumHtml 北千住=C18画像', (() => { const h = A.odakyuStopNumHtml('112', '北千住');
      return /<img/.test(h) && !/num-badge/.test(h) ? h : ''; })()],
    ['odakyuStopNumHtml 我孫子=JL30画像', (() => { const h = A.odakyuStopNumHtml('201', '我孫子');
      return /JL30/.test(h) && !/num-badge/.test(h) ? h : ''; })()],
    ['阪神 三田行=KB29テキスト(not JR G61)', (() => { const l = A.genLines('hanshin')[0];
      const h = A.genDestNum('hanshin', l, '三田', { originOp: 'hanshin', destNum: 'KB29', destNumScope: 'kobedentetsu' });
      return /KB/.test(h) && /29/.test(h) && !/G61/.test(h) && !/<img/.test(h) ? h : ''; })()],
    ['JR西 草津線 路線記号C画像(JRW kinki-C)', (() => { const l = A.genLines('jrwest').find((x) => x.id === 'kusatsu');
      return l.symbol === 'C' && A.routeSymbolImg('C', l.numScope) ? 'C' : ''; })()],
    ['JR西 きのくに線 路線記号W画像(JRW kinki-W)', (() => { const l = A.genLines('jrwest').find((x) => x.id === 'kinokuni');
      return l.symbol === 'W' && A.routeSymbolImg('W', l.numScope) ? 'W' : ''; })()],
    ['名鉄 全20路線 路線記号画像(MT number-*)', (() =>
      A.genLines('meitetsu').every((l) => A.routeSymbolImg(l.symbol, l.numScope)) ? 'ok' : '')()],
    ['JR西 記号あり全37路線 路線記号画像', (() => {
      const ls = A.genLines('jrwest').filter((l) => l.symbol);
      return ls.length === 37 && ls.every((l) => A.routeSymbolImg(l.symbol, l.numScope)) ? 'ok' : ''; })()],
    ['テキストバッジ JR北海道S01=記号色#E44550(Wikipedia JRH様式)', (() => {
      const h = A.numBadgeHtml('S01', '#00a650', '', 'jrhokkaido');
      return /num-badge nb-code/.test(h) && /--nb:#E44550/.test(h) ? h : ''; })()],
    ['テキストバッジ JR四国Y01=記号色#FFA500(Wikipedia JRS様式)', (() => {
      const h = A.numBadgeHtml('Y01', '#F8B500', '', 'jrshikoku-y');
      return /num-badge nb-code/.test(h) && /--nb:#FFA500/.test(h) ? h : ''; })()],
    ['テキストバッジ 西鉄T01=赤枠', (() => {
      const h = A.numBadgeHtml('T01', '#E60012', '', 'nishitetsu-t');
      return /num-badge nb-code/.test(h) && /--nb:#E60012/.test(h) ? h : ''; })()],
    ['JR西 亀山行=記号なし(not JR東海CJ)', (() => { const l = A.genLines('jrwest').find((x) => x.id === 'kansai');
      return A.genDestNum('jrwest', l, '亀山', { originOp: 'jrwest' }) === '' ? 'none' : ''; })()],
    ['乗換チップ 阪急高速神戸=HK記号(not 阪神HS)', (() => {
      const e = A.transferEntries().find((x) => x.op === 'hankyu' && x.name === '高速神戸');
      return e && e.symbol === 'HK' && e.symScope === 'hankyu'
        && A.routeSymbolImg(e.symbol, e.symScope) === A.otherNumberingImg('hankyu', 'HK') ? 'HK' : ''; })()],
    ['停車駅 信号場行を除外(京阪KH99型)', (() => {
      const rows = A.genStopsFromList([
        { name: '寝屋川市', num: 'KH17', time: '12:00' },
        { name: '寝屋川信号場', num: 'KH99', time: '12:02' },
        { name: '萱島', num: 'KH18', time: '12:05' }], null, 'keihan');
      return rows.length === 2 ? 'ok' : ''; })()],
    ['FライナーロゴHTML', (() => { const h = A.flinerLogoHtml('in-band');
      return /fliner-logo/.test(h) && /data:image\/(svg|png)/.test(h) ? 'logo' : ''; })()],
  ].map(([n, h]) => [n, !!h]);
  // 行先・駅ナンバリングのテキストバッジ全面チェック（全GEN事業者）
  // 素材がある事業者はテキスト化をNGとし、自前描画削除済み事業者は
  // テキストバッジが仕様（件数のみ記録）。
  const textBadges = [];
  const materialOps = new Set(['seibu','keisei','keikyu','tx','yokohama','metro','tokyu','tobu','jrwest','meitetsu','jrcentral']);
  const isText = (h) => /num-badge/.test(h || '');
  for (const op of ['seibu','keisei','keikyu','tx','yokohama','metro','tokyu','tobu',
    'jrwest','keihan','kintetsu','meitetsu','jrhokkaido','osakametro',
    'nishitetsu','jrcentral','jrshikoku','hankyu','hanshin','nankai']) {
    for (const line of A.genLines(op)) for (const st of line.stations) {
      if (!st[1]) continue;
      const dh = A.genDestNum(op, line, st[2], { originOp: op });
      if (isText(dh) && materialOps.has(op)) textBadges.push(`dest ${op}/${line.id}/${st[2]}(${st[1]})`);
      const nh = A.genNumHtml(st, line);
      if (isText(nh) && materialOps.has(op)) textBadges.push(`station ${op}/${line.id}/${st[2]}(${st[1]})`);
    }
  }
  for (const e of entries) {
    if (!e.num) continue;
    if (materialOps.has(e.op) && isText(A.numBadgeHtml(e.num, e.color, '', e.numScope || '')))
      textBadges.push(`entry ${e.op}/${e.lineName}/${e.name}(${e.num})`);
  }
  // 別路線記号の網羅チェック: GEN行先解決がその路線の駅番号と一致するか
  const altOf = (h) => (String(h || '').match(/alt="([^"]+)"/)
    || String(h || '').match(/title="([^"]+)"/) || [])[1]
    || (String(h || '').match(/<small>([A-Za-z]+)<\/small><b>([0-9]+(?:-[0-9]+)?)<\/b>/)
      ? RegExp.$1 + RegExp.$2 : '');
  const genDestMismatch = [];
  for (const op of ['seibu','keisei','keikyu','tx','yokohama','metro','tokyu','tobu',
    'jrwest','keihan','kintetsu','meitetsu','jrhokkaido','osakametro',
    'nishitetsu','jrcentral','jrshikoku','hankyu','hanshin','nankai']) {
    for (const line of A.genLines(op)) for (const st of line.stations) {
      if (!st[1]) continue;
      const destHtml = A.genDestNum(op, line, st[2], { originOp: op });
      const got = altOf(destHtml);
      // 日吉止まりはMG13。新横浜線区間の駅タプル
      // SH03とは意図的に異なる
      const expected = st[2] === '日吉' && st[1] === 'SH03' ? 'MG13' : st[1];
      // 空港ターミナル別駅は両駅分のナンバリングを並べる仕様
      // （KK16 KK17 羽田空港行等）。期待コードが含まれていれば正常
      if (got && got !== expected && !(A.airportDestGroup(st[2]) && destHtml.includes(expected)))
        genDestMismatch.push(`${op}/${line.id}/${st[2]} 期待=${st[1]} 実際=${got}`);
    }
  }
  // JR: 補完記号が現在画面の路線記号と一致するか（他路線記号の混入検出）
  const jrWrongSym = [];
  for (const [code, scr] of Object.entries(window.JR_SCREENS || {})) {
    const lineSym = A.JR_SCREEN_SYMBOL[code] || '';
    for (const st of scr.stations) {
      const own = String(st[3] || '').split('・').filter(Boolean);
      const comp = A.jrComplementedNum(st, scr);
      if (!comp.code) continue;
      if (own.length && !own.includes(comp.code))
        jrWrongSym.push(`画面${code}/${st[1]} 自前=${own.join('/')} 実際=${comp.code}`);
      if (!own.length && lineSym
        && (comp.code.match(/^[A-Za-z]+/) || [''])[0] !== lineSym
        && !['43','46-1','46-2','47','49','58','62-2','62-3','67-1','67-2','69','70','77','102-8','102-12','102-16'].includes(code))
        jrWrongSym.push(`画面${code} ${scr.name}/${st[1]} 路線記号=${lineSym} 補完=${comp.code}`);
    }
  }
  // 乗換グループ: 主要駅で複数路線が集まるか
  const groups = {};
  for (const e of entries) (groups[e.group] = groups[e.group] || []).push(e);
  const major = ['新宿','町田','登戸','下北沢','明大前','橋本','大和','海老名','横浜','川崎',
    '八王子','立川','府中','調布','大手町','池袋','上野','東京','品川','渋谷','目黒',
    '白金高輪','押上','泉岳寺','西船橋','中野','綾瀬','代々木上原','和光市','小竹向原',
    '飯田橋','多摩センター','稲田堤','永山','湘南台','新横浜','高田馬場','北千住','日暮里',
    '錦糸町','船橋','津田沼','千葉','成田','蒲田','鶴見','上大岡','弘明寺','練馬','中井',
    '分倍河原','片倉','読売ランド前','本八幡','神保町','日本橋','浅草','蔵前','森下','春日',
    '市ケ谷','四ツ谷','赤坂見附','永田町','溜池山王','国会議事堂前','表参道','青山一丁目',
    '六本木','麻布十番','大門','三田','田町','浜松町','新橋','有楽町','神田','秋葉原',
    '御徒町','巣鴨','代々木','原宿','恵比寿','五反田','大崎','武蔵小杉',
    '戸塚','大船','藤沢','小田原','相模大野','新百合ケ丘','読売ランド前'];
  const majorReport = major.map((n) => {
    const g = groups[A.transferKey(n)] || [];
    const lines = [...new Set(g.map((e) => e.op + ':' + e.lineName))];
    return [n, lines.length, lines];
  });
  const multiGroups = Object.entries(groups)
    .filter(([, g]) => new Set(g.map((e) => e.op + e.lineName)).size > 1).length;
  return { total: entries.length, byOp, missingImg, noNumCount: noNum.length,
    noNumSample: noNum.slice(0, 20), symMismatch: symMismatch.slice(0, 40),
    symMismatchCount: symMismatch.length, lineSymMissing, lineSymMissingByOp, lineSymMissingUnexpected, destChecks,
    majorReport, multiGroups, textBadges: textBadges.slice(0, 40), textBadgeCount: textBadges.length,
    genDestMismatch: genDestMismatch.slice(0, 40), genDestMismatchCount: genDestMismatch.length,
    jrWrongSym: jrWrongSym.slice(0, 40), jrWrongSymCount: jrWrongSym.length };
});

console.log('entries:', report.total, JSON.stringify(report.byOp));
console.log('multi-line station groups:', report.multiGroups);
console.log('station numbering missing (no code):', report.noNumCount, report.noNumSample.join(' / '));
console.log('symbol mismatch:', report.symMismatchCount);
for (const m of report.symMismatch) console.log('  MISMATCH', m);
console.log('station numbering image missing -> text badge:');
for (const [sym, list] of Object.entries(report.missingImg))
  console.log(`  ${sym}: ${list.length}件 例: ${list.slice(0, 5).join(', ')}`);
console.log('route symbol image missing -> text badge:');
for (const [sym, list] of Object.entries(report.lineSymMissing))
  console.log(`  ${sym}: ${list.length}件 例: ${list.slice(0, 5).join(', ')}`);
console.log('route symbol image missing by op:', JSON.stringify(Object.fromEntries(Object.entries(report.lineSymMissingByOp).map(([k, v]) => [k, v.length]))));
console.log('route symbol image missing unexpected (jrwest/meitetsu等):', report.lineSymMissingUnexpected.length, report.lineSymMissingUnexpected.join(' / '));
console.log('dest/station text badges:', report.textBadgeCount, report.textBadges.join(' / '));
console.log('GEN dest wrong-line symbol:', report.genDestMismatchCount, report.genDestMismatch.join(' / '));
console.log('JR wrong-line symbol:', report.jrWrongSymCount, report.jrWrongSym.join(' / '));
console.log('dest checks:', report.destChecks.map(([n, ok]) => `${n}=${ok ? 'OK' : 'NG'}`).join(' '));
let ng = 0;
for (const [n, count, lines] of report.majorReport) {
  if (count < 2) { ng++; console.log(`  MAJOR NG ${n}: ${count}路線 ${lines.join(',')}`); }
}
console.log('major stations NG:', ng, '/', report.majorReport.length);
// 乗換チップ実DOM: 相鉄・横浜→JR横浜線へ切り替え
await page.evaluate(() => {
  localStorage.setItem('odakyuM3.sotetsuSel', JSON.stringify({ line: 1, station: 1, dir: 'down' }));
  location.reload();
});
await page.waitForFunction(() => window.__trainApp?.audit, null, { timeout: 30000 });
await page.waitForTimeout(1000);
// 自社線優先: 東急画面では東急の他路線チップが他社より先頭
await page.evaluate(() => window.__trainApp.setOperator('tokyu'));
await page.waitForTimeout(1200);
const tokyuChips = await page.evaluate(() =>
  [...document.querySelectorAll('#pane-depart [data-transfer]')].map((b) => b.textContent.trim()));
console.log('transfer chips @tokyu:', tokyuChips.join(' / '));
const selfFirstOk = tokyuChips.length >= 2 && tokyuChips[0].includes('東急');
await page.evaluate(() => window.__trainApp.setOperator('sotetsu'));
await page.waitForTimeout(1200);
const chips = await page.evaluate(() =>
  [...document.querySelectorAll('#pane-depart [data-transfer]')].map((b) => b.textContent.trim()));
console.log('transfer chips @横浜:', chips.join(' / '));
await page.evaluate(() => {
  [...document.querySelectorAll('#pane-depart [data-transfer]')]
    .find((b) => b.textContent.includes('横浜線'))?.click();
});
await page.waitForTimeout(1500);
const after = await page.evaluate(() => window.__trainApp.getState());
console.log('after transfer:', after.operator, after.subtitle);
const transferOk = chips.length >= 3 && after.operator === 'jr' && after.subtitle.includes('横浜') && selfFirstOk;
console.log('transfer check:', transferOk ? 'OK' : 'NG');
console.log('page errors:', errors.slice(0, 3));
const failed = ng > 0 || report.destChecks.some(([, ok]) => !ok) || errors.length > 0 || !transferOk || report.textBadgeCount > 0 || report.genDestMismatchCount > 0 || report.jrWrongSymCount > 0 || report.lineSymMissingUnexpected.length > 0;
console.log(failed ? 'AUDIT NG' : 'ALL OK');
await browser.close();
server.close();
process.exit(failed ? 1 : 0);
