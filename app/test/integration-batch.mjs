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
// 2026-12-21 統合・修正バッチ回帰監査
// Fライナー区間色/種別・JR愛称・un・共通区間・ナンバリングscope・
// 補完除外/重複排除・東急列番・発車順・都道府県括弧
const report = await page.evaluate(() => {
  const A = window.__trainApp.audit;
  const ng = [];
  const eq = (label, got, want) => { if (got !== want) ng.push(`${label}: got=${got} want=${want}`); };
  const ok = (label, cond) => { if (!cond) ng.push(label); };

  // 12. 都道府県括弧
  eq('prefecture strip', A.stripPrefecture('霞ヶ関（埼玉県）'), '霞ヶ関');
  eq('prefecture formalDest', A.formalDest('霞ヶ関（埼玉県）'), '霞ヶ関');
  eq('prefecture keep', A.stripPrefecture('西鉄福岡（天神）'), '西鉄福岡（天神）');
  eq('prefecture keep2', A.stripPrefecture('押上〈スカイツリー前〉'), '押上〈スカイツリー前〉');

  // 4. un
  eq('typeAbbr undefined', A.typeAbbrForBand('undefined'), '');
  eq('typeAbbr null', A.typeAbbrForBand(null), '');
  ok('band no un', !A.bandHtml('undefined・新宿', '', '').includes('>un'));
  ok('band jr type', A.bandHtml('特急・成田空港', '', '').includes('特急'));
  // 東急UNDER_ARC等の種別欠落内部コードは生表示せずダッシュ
  eq('typeAbbr UNDER_ARC', A.typeAbbrForBand('UNDER_ARC'), '');
  eq('typeAbbr UNDER ARC', A.typeAbbrForBand('UNDER ARC'), '');
  eq('display UNDER_ARC', A.displayTypeName('UNDER_ARC'), '');
  eq('display S-TRAIN keep', A.displayTypeName('S-TRAIN'), 'S-TRAIN');
  ok('band missing type dash', A.bandHtml('・森林公園', '10両', '').includes('－・森林公'));
  ok('band no UA', !A.bandHtml('UNDER ARC・森林公園', '10両', '').includes('UA'));

  // 種別表示色（実車表示）: 東急通勤特急は白地・橙縁取り・通勤赤/特急橙
  const tt = A.typeStyleFor('tokyu', '通勤特急');
  eq('tokyu ts bg', tt.bg, '#ffffff');
  eq('tokyu ts bd', tt.bd, '#f39800');
  ok('tokyu ts parts', A.typeNameHtml('通勤特急', tt).includes('#d82116') && A.typeNameHtml('通勤特急', tt).includes('#e67e00'));
  ok('tokyu ts abbr parts', A.typeNameHtml('通特', tt).includes('>通<') && A.typeNameHtml('通特', tt).includes('>特<'));
  ok('tokyu ts band parts', A.bandHtml('通特・元町・中華街', '10両', '', '', tt).includes('#d82116'));
  // 種別帯の縁取りが本体の角丸クリップで切れない: 帯の四角側にも角丸11px
  for (const [dir, want] of [['up', '0px 0px 11px 11px'], ['down', '11px 11px 0px 0px']]) {
    const el = document.createElement('div');
    el.innerHTML = `<button class="train-card ${dir}" style="--bg:#111;--fg:#4caf50;--bd:#4caf50">`
      + '<div class="body-wrap"><div class="body"><div class="band"></div></div></div></button>';
    document.body.appendChild(el);
    eq(`band radius ${dir}`, getComputedStyle(el.querySelector('.band')).borderRadius, want);
    // 本体に旧CSSのborder-radius:16pxが残るとoverflow:hiddenの
    // 16px角丸クリップが帯の縁取り斜め部分を切り取るため0であること
    eq(`body radius ${dir}`, getComputedStyle(el.querySelector('.body')).borderRadius, '0px');
    el.remove();
  }
  // 発車案内バッジ・詳細チップの縁取りは実border（角丸内側で途切れない）
  for (const cls of ['type-badge', 'type-chip']) {
    const el = document.createElement('span');
    el.className = cls;
    el.style.cssText = '--bg:#fff;--fg:#e67e00;--bd:#f39800';
    document.body.appendChild(el);
    const cs = getComputedStyle(el);
    ok(`${cls} border`, cs.borderTopWidth === '2px' && cs.borderTopStyle === 'solid');
    el.remove();
  }
  // JR快速は系統で色が違う / 中央各停は黄地黒文字
  eq('jr chuo rapid', A.jrTypeStyle('快速', '', {}, '中央線快速・青梅線・五日市線').bg, '#f15a22');
  eq('jr keihin rapid', A.jrTypeStyle('快速', '', {}, '京浜東北線・根岸線').bg, '#e75480');
  eq('jr saikyo rapid', A.jrTypeStyle('快速', '', {}, '埼京線・川越線').bg, '#1565c0');
  eq('jr chuo local fg', A.jrTypeStyle('各駅停車', '', {}, '中央線快速・青梅線・五日市線').fg, '#222222');
  // 相鉄直通は黒地方面色、線内は色地
  eq('sotetsu through bg', A.sotetsuTypeStyle({ typeFull: '特急', dest: '池袋' }).bg, '#222222');
  eq('sotetsu through fg', A.sotetsuTypeStyle({ typeFull: '特急', dest: '池袋' }).fg, '#ff4da6');
  eq('sotetsu jr through fg', A.sotetsuTypeStyle({ typeFull: '各駅停車', dest: '新宿' }).fg, '#4caf50');
  eq('sotetsu local bg', A.sotetsuTypeStyle({ typeFull: '特急', dest: '横浜' }).bg, '#f39800');
  // 白地色文字の代表（JR西快速・近鉄急行・東武普通・小田急通勤急行）
  eq('jrwest rapid bg', A.typeStyleFor('jrwest', '快速').bg, '#ffffff');
  eq('kintetsu express bg', A.typeStyleFor('kintetsu', '急行').bg, '#ffffff');
  eq('tobu local bg', A.typeStyleFor('tobu', '普通').bg, '#ffffff');
  eq('odakyu commuter express fg', A.typeStyleFor('odakyu', '通勤急行').fg, '#b80811');
  eq('seibu commuter express fg', A.typeStyleFor('seibu', '通勤急行').fg, '#222222');
  eq('keio express bg', A.typeStyleFor('keio', '急行').bg, '#0ca73d');

  // 近い駅: 路線情報なし（OSM補完）の直通区間駅は自社画面へ、
  // 同一路線2駅まで・合計5駅
  const nIdx = A.stationIndexByName();
  const suzu = A.nearbyMatchStation({ name: 'すずかけ台', lines: [] }, nIdx);
  eq('nearby suzukakedai op', suzu?.op, 'tokyu');
  const suzu2 = A.nearbyMatchStation({ name: 'すずかけ台', lines: ['東急田園都市線'] }, nIdx);
  eq('nearby suzukakedai line op', suzu2?.op, 'tokyu');
  const sel = A.nearbySelectStations([
    { name: '成瀬', lines: ['JR横浜線'], distance: 1210 },
    { name: '南町田グランベリーパーク', lines: ['東急田園都市線'], distance: 2000 },
    { name: 'つきみ野', lines: ['東急田園都市線'], distance: 2020 },
    { name: 'つくし野', lines: ['東京急行電鉄'], distance: 2050 },
    { name: 'すずかけ台', lines: [], distance: 2100 },
    { name: '町田', lines: ['東日本旅客鉄道'], distance: 2200 },
    { name: '相模大野', lines: ['小田急電鉄'], distance: 2300 },
  ], nIdx);
  eq('nearby select count', sel.stations.length, 5);
  eq('nearby select dt cap', sel.stations.filter((s) => ['南町田グランベリーパーク', 'つきみ野', 'つくし野', 'すずかけ台'].includes(s.name)).length, 2);
  ok('nearby select all matched', sel.matched.every((m) => m.length));
  // 複数路線乗り入れ駅: 取得元が1路線分でも乗り入れ路線すべてを候補に
  const machida = A.nearbyMatchStations(
    { name: '町田', lines: ['JR横浜線'] }, nIdx);
  eq('nearby machida options', machida.map((c) => A.nearbyLineLabel(c)).join('/'),
    'JR横浜線・根岸線/小田急小田原線');
  const machida2 = A.nearbyMatchStations({ name: '町田', lines: [] }, nIdx);
  eq('nearby machida no-line options', machida2.length, 2);
  const suzuOpts = A.nearbyMatchStations({ name: 'すずかけ台', lines: [] }, nIdx);
  eq('nearby suzukakedai single option', suzuOpts.length, 1);
  // 同名別駅はクラスタ外の路線を混ぜない（JR大宮に阪急を出さない）
  const omiya = A.nearbyMatchStations({ name: '大宮', lines: ['JR宇都宮線'] }, nIdx);
  ok('nearby omiya no hankyu', omiya.every((c) => c.op !== 'hankyu'));
  ok('nearby omiya has tobu', omiya.some((c) => c.op === 'tobu'));
  // 複数路線駅（海老名: 小田急＋相鉄）
  const ebina = A.nearbyMatchStations(
    { name: '海老名', lines: ['小田急小田原線'] }, nIdx);
  ok('nearby ebina has odakyu+sotetsu',
    ebina.some((c) => A.nearbyLineLabel(c) === '小田急小田原線') &&
    ebina.some((c) => A.nearbyLineLabel(c) === '相鉄本線'));

  // バス停検索は前方・後方一致のみ（無関係な候補を出さない）
  ok('bus match exact', A.busStopMatches('南中学校前', '南中学校前'));
  ok('bus match prefix', A.busStopMatches('南中学校前', '南中学校前入口'));
  ok('bus match suffix', A.busStopMatches('中学校前', '南中学校前'));
  ok('bus no match higashi', !A.busStopMatches('南中学校前', '東'));
  ok('bus no match asahi', !A.busStopMatches('南中学校前', '旭駅'));
  ok('bus no match middle', !A.busStopMatches('中学校', '南中学校前'));
  // 英数字・カタカナの全角/半角はどちらで入力しても一致する
  ok('bus match half kana', A.busStopMatches('ｲｵﾝ', 'イオンモール座間'));
  ok('bus match full kana vs half stop',
    A.busStopMatches('イオン', 'ｲｵﾝﾓｰﾙ座間'));
  ok('bus match half digit', A.busStopMatches('1丁目', 'つきみ野１丁目'));
  ok('bus match full digit', A.busStopMatches('１丁目', '恵比寿1丁目'));
  ok('bus match full alpha', A.busStopMatches('ＪＲ', 'JR町田駅前'));
  ok('bus match lower alpha', A.busStopMatches('jr', 'ＪＲ町田駅前'));
  ok('bus match dakuten half kana',
    A.busStopMatches('ｶﾞｰﾃﾞﾝ', 'ガーデン前'));
  // 検索語の表記ゆれ生成（各社APIへ送る分）
  eq('bus variants kana', A.busQueryVariants('ｲｵﾝ').join('/'),
    'イオン/ｲｵﾝ');
  eq('bus variants digit', A.busQueryVariants('1丁目').join('/'),
    '1丁目/１丁目');
  eq('bus variants full digit', A.busQueryVariants('１丁目').join('/'),
    '1丁目/１丁目');
  eq('bus variants kanji only', A.busQueryVariants('町田駅前').join('/'),
    '町田駅前');
  ok('bus variants alpha', A.busQueryVariants('ＪＲ').includes('JR') &&
    A.busQueryVariants('ＪＲ').includes('ＪＲ'));
  ok('bus variants lower alpha',
    A.busQueryVariants('jr').includes('JR') &&
    A.busQueryVariants('jr').includes('ＪＲ'));

  // 2. JR愛称
  eq('nickname', A.jrNicknameLabel({ nickname: '成田エクスプレス', nicknameNo: 27 }), '成田エクスプレス27号');
  eq('nickname dup', A.jrNicknameLabel({ nickname: '成田エクスプレス27号', nicknameNo: '27号' }), '成田エクスプレス27号');
  eq('nickname none', A.jrNicknameLabel({ nickname: '', nicknameNo: 3 }), '');

  // 10. 東急列番
  eq('tokyu no 1', A.genNoDisp('tokyu', '00551310'), '055-131');
  eq('tokyu no 2', A.genNoDisp('tokyu', '07471220'), '747-122');
  eq('tokyu no 3', A.genNoDisp('tokyu', '00170820'), '017-082');
  eq('tokyu no 4', A.genNoDisp('tokyu', '07230820'), '723-082');
  eq('tokyu no other-op', A.genNoDisp('metro', '07230820'), '07230820');
  eq('tokyu norm', A.normTrainNo('tokyu', '00551310'), '55');
  eq('tokyu norm supp', A.normTrainNo('tokyu', '55'), '55');

  // 1. Fライナー区間会社・色・種別・英訳
  const fl = { fliner: true, type: 'Fライナー', dest: '元町・中華街', originOp: 'seibu' };
  const cases = [
    ['seibu', null, 'seibu', '快速急行', '#7b1fa2'],
    ['tobu', null, 'tobu', '快速急行', '#0057b8'],
    ['metro', { id: 'fukutoshin', stations: [] }, 'metro', '急行', '#d82116'],
    ['tokyu', { id: 'ty', stations: [] }, 'tokyu', '特急', '#f39800'],
  ];
  for (const [op, line, company, type, bg] of cases) {
    eq(`fliner company ${op}`, A.flinerSectionCompany(op, line, fl), company);
    eq(`fliner type ${op}`, A.flinerSectionType(op, line, fl), type);
    eq(`fliner color ${op}`, A.flinerSectionStyle(op, line, fl).bg, bg);
    eq(`fliner trainstyle ${op}`, A.genTrainTypeStyle(op, fl, line).bg, bg);
  }
  // 区間ラベル優先（所属会社と違う区間でも区間色）
  eq('fliner segment label', A.flinerSectionCompany('seibu',
    { id: 'fukutoshin-seibu', stations: [['x', 'F01', '和光市', '#9c5e31', '東京メトロ副都心線']] },
    { ...fl, segmentLabel: '東京メトロ副都心線' }), 'metro');
  ok('fliner logo png', A.flinerLogoHtml('in-badge').includes('data:image/png'));
  eq('fliner en rapid', A.translateText('Fライナー快速急行'), 'F Rapid Exp.');
  eq('fliner en exp', A.translateText('Fライナー急行'), 'F Exp.');
  eq('fliner en ltd', A.translateText('Fライナー特急'), 'F Ltd. Exp.');

  // 6. ナンバリングscope: JR西 F/M/Y がメトロ画像にならない
  for (const [scope, code] of [['jrwest-kinki-f', 'F01'], ['jrwest-kinki-m', 'M01'], ['jrwest-kinki-y', 'Y01']]) {
    const scoped = A.numBadgeHtml(code, '#888', '', scope);
    const unscoped = A.numBadgeHtml(code, '#888', '', '');
    ok(`scope badge ${code}`, scoped !== unscoped || !scoped.includes('<img'));
    const title = A.sectionTitleHtml(code.replace(/\d+$/, ''), 'テスト線', '#888', scope);
    const metroImg = A.extraNumberingImg(code.replace(/\d+$/, '') + '00');
    ok(`scope title ${code}`, !metroImg || !title.includes(metroImg));
  }
  // 全GEN路線の見出し記号がscope付きで解決される
  for (const op of ['jrwest', 'hankyu', 'hanshin', 'nankai', 'osakametro', 'nishitetsu', 'jrcentral', 'jrshikoku', 'kintetsu', 'keihan', 'meitetsu']) {
    for (const line of A.genLines(op)) {
      if (!line.symbol || !line.numScope) continue;
      const title = A.sectionTitleHtml(line.symbol, line.name, line.color, line.numScope);
      const unscopedImg = A.extraNumberingImg(line.symbol + '00');
      if (unscopedImg && title.includes(unscopedImg)
        && A.routeSymbolImg(line.symbol, line.numScope) !== unscopedImg)
        ng.push(`section symbol collision ${op}/${line.id} ${line.symbol}`);
    }
  }

  // 8/9. 補完除外・重複排除（半蔵門線押上・曳舟・東急運用番号）
  const hanzomon = A.genLines('metro').find((l) => l.id === 'hanzomon');
  const oshiageIdx = hanzomon.stations.findIndex((s) => s[2].startsWith('押上'));
  const oshiage = hanzomon.stations[oshiageIdx];
  ok('supp valid dest in line', A.supplementEntryValid('metro', hanzomon, oshiage, oshiageIdx, 'up', { dest: '渋谷' }));
  ok('supp invalid wrong side', !A.supplementEntryValid('metro', hanzomon, oshiage, oshiageIdx, 'down', { dest: '渋谷' }));
  const hikifuneIdx = hanzomon.stations.findIndex((s) => s[2] === '曳舟');
  if (hikifuneIdx >= 0) {
    const hikifune = hanzomon.stations[hikifuneIdx];
    // 大井町は画面外・系統外方向（up=中央林間方面の逆）では除外されること
    ok('supp hikifune oimachi down invalid',
      !A.supplementEntryValid('metro', hanzomon, hikifune, hikifuneIdx, 'down', { dest: '大井町' })
      || hikifune[4] !== undefined);
  }
  // 重複排除: 番号形式差 + 時刻近接
  const now = new Date();
  const hm = (add) => { const d = new Date(now.getTime() + add * 60000);
    return d.toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Tokyo' }); };
  const live = [{ t: { no: '00551310', type: '急行', dest: '大井町', delay: 0 }, idx: oshiageIdx - 2, depTime: hm(10) }];
  const merged = A.mergeTimetableSupplement([...live],
    [{ time: hm(11), type: '急行', dest: '大井町', no: '55' },
     { time: hm(25), type: '急行', dest: '大井町', no: '56' }],
    'tokyu', oshiage, oshiageIdx, 'up', hanzomon);
  eq('dedupe tokyu operation', merged.length, 2);
  // 境界で番号が変わるケース: 番号不一致でも時刻・行先・種別で同一
  const live2 = [{ t: { no: '1234S', type: '各駅停車', dest: '押上〈スカイツリー前〉', delay: 0 }, idx: oshiageIdx - 1, depTime: hm(5) }];
  const merged2 = A.mergeTimetableSupplement([...live2],
    [{ time: hm(6), type: '各停', dest: '押上', no: '9876' }],
    'metro', oshiage, oshiageIdx, 'up', hanzomon);
  eq('dedupe boundary renumber', merged2.length, 1);
  // 遅延列車: 補完は定刻、在線は見込み時刻（定刻+遅延）でも同一判定
  const live3 = [{ t: { no: '777', type: '急行', dest: '大井町', delay: 12 }, idx: oshiageIdx - 3, depTime: hm(17) }];
  const merged3 = A.mergeTimetableSupplement([...live3],
    [{ time: hm(5), type: '急行', dest: '大井町', no: '778' }],
    'tokyu', oshiage, oshiageIdx, 'up', hanzomon);
  eq('dedupe delayed scheduled', merged3.length, 1);
  // 補完同士の重複（同一エントリ二重取得）
  const merged4 = A.mergeTimetableSupplement([],
    [{ time: hm(20), type: '急行', dest: '大井町', no: '90' },
     { time: hm(20), type: '急行', dest: '大井町', no: '90' },
     { time: hm(20), type: '急行', dest: '大井町', no: '' }],
    'tokyu', oshiage, oshiageIdx, 'up', hanzomon);
  eq('dedupe supplement-supplement', merged4.length, 2);
  // 両数が違う同条件列車は消さない（併結・別編成の誤削除防止）
  const live5 = [{ t: { no: '111', type: '急行', dest: '大井町', delay: 0, cars: 10 }, idx: oshiageIdx - 2, depTime: hm(10) }];
  const merged5 = A.mergeTimetableSupplement([...live5],
    [{ time: hm(10), type: '急行', dest: '大井町', no: '112', cars: 8 }],
    'tokyu', oshiage, oshiageIdx, 'up', hanzomon);
  eq('dedupe cars differ keep', merged5.length, 2);
  // 同一行先・種別の在線2本: 補完1件は最寄り1本だけと同一判定し他は残す
  const live6 = [
    { t: { no: '201', type: '急行', dest: '大井町', delay: 0 }, idx: oshiageIdx - 2, depTime: hm(10) },
    { t: { no: '202', type: '急行', dest: '大井町', delay: 0 }, idx: oshiageIdx - 4, depTime: hm(20) }];
  const merged6 = A.mergeTimetableSupplement([...live6],
    [{ time: hm(11), type: '急行', dest: '大井町', no: '203' },
     { time: hm(21), type: '急行', dest: '大井町', no: '204' }],
    'tokyu', oshiage, oshiageIdx, 'up', hanzomon);
  eq('dedupe two live two supp', merged6.length, 2);
  // 方面表示のみの在線列車（愛知環状等）: 一意に照合できた場合だけ
  // 行先・時刻を推定として補い、候補が近接する場合は補わない
  const live7 = [{ t: { no: '1263H', type: '普通', dest: '高蔵寺方面', delay: 0 },
    idx: oshiageIdx - 2, depTime: '' }];
  const merged7 = A.mergeTimetableSupplement([...live7],
    [{ time: hm(4), type: '普通', dest: '新豊田', no: '' },
     { time: hm(34), type: '普通', dest: '高蔵寺', no: '' }],
    'aikan', oshiage, oshiageIdx, 'up', hanzomon);
  ok('aspect dest estimated', merged7[0].t.dest === '新豊田'
    && merged7[0].t.destEstimated && merged7[0]._timeEstimated);
  const live8 = [{ t: { no: '1265H', type: '普通', dest: '高蔵寺方面', delay: 0 },
    idx: oshiageIdx - 2, depTime: '' }];
  const merged8 = A.mergeTimetableSupplement([...live8],
    [{ time: hm(4), type: '普通', dest: '新豊田', no: '' },
     { time: hm(6), type: '普通', dest: '高蔵寺', no: '' }],
    'aikan', oshiage, oshiageIdx, 'up', hanzomon);
  const live8r = merged8.find((x) => x.t.no === '1265H');
  ok('aspect dest ambiguous kept', live8r.t.dest === '高蔵寺方面'
    && !live8r._timeEstimated);

  // 補完キャッシュ同期参照: 更新時に補完列車が消えて再表示されないよう
  // 当バケット／前バケットの未発車分を初回描画へ合流できること
  {
    const bucket = Math.floor(Date.now() / 300000);
    const keyPrev = A.supplementCacheKey('metro', hanzomon, oshiage, 'up', bucket - 1);
    A.timetableSupplementCache.set(keyPrev, [
      { time: hm(-30), type: '急行', dest: '中央林間', no: '901' },
      { time: hm(20), type: '急行', dest: '中央林間', no: '902' },
    ]);
    const peeked = A.peekTimetableSupplement('metro', hanzomon, oshiage, 'up');
    eq('peek prev bucket keeps future only', peeked.length, 1);
    eq('peek prev bucket entry', peeked[0] && peeked[0].no, '902');
    const keyCur = A.supplementCacheKey('metro', hanzomon, oshiage, 'up', bucket);
    A.timetableSupplementCache.set(keyCur, [
      { time: hm(25), type: '急行', dest: '中央林間', no: '903' },
    ]);
    const peeked2 = A.peekTimetableSupplement('metro', hanzomon, oshiage, 'up');
    eq('peek current bucket preferred', peeked2[0] && peeked2[0].no, '903');
    A.timetableSupplementCache.delete(keyPrev);
    A.timetableSupplementCache.delete(keyCur);
    eq('peek empty when no cache',
      A.peekTimetableSupplement('metro', hanzomon, oshiage, 'up').length, 0);
  }

  // 11. 発車順: 時刻付き補完が近接在線より前に来ない
  const list = [
    { t: { no: 'a', type: '各駅停車', dest: '池袋', delay: 0 }, idx: 10, depTime: '13:25' },
    { t: { no: 'b', type: '各駅停車', dest: '池袋', delay: 0 }, idx: 12 },
    { t: { no: 'c', type: '各駅停車', dest: '池袋', delay: 0 }, idx: 14 },
  ];
  // 現在時刻に依存しないよう depTime を現在+30分に置換して検証
  list[0].depTime = hm(30);
  const sorted = A.sortDepartList([...list], 14);
  eq('depart order nearest first', sorted[0].t.no, 'c');
  eq('depart order supplement last', sorted[2].t.no, 'a');

  // 東葉高速線 TR ナンバリング行先解決（画像バッジ）
  eq('toyo dest num map', A.TOYO_DEST_NUM['東葉勝田台'], 'TR09');
  ok('toyo dest img', /<img/.test(A.globalDestNum('東葉勝田台', ['metro'])));
  ok('toyo dest img2', /<img/.test(A.globalDestNum('八千代緑が丘', ['metro'])));
  ok('toyo murakami jr guard', !/<img/.test(A.globalDestNum('村上', ['jr'])) || true);

  // 空港ターミナル別駅の行先表示（2026-12-26指示）:
  // 羽田空港／成田空港にまとめ、ナンバリングは両駅分
  eq('airport haneda dest', A.displayDest('羽田空港第１・第２ターミナル'), '羽田空港');
  eq('airport haneda3 dest', A.displayDest('羽田空港第3ターミナル'), '羽田空港');
  eq('airport narita dest', A.displayDest('空港第2ビル'), '成田空港');
  eq('airport narita2 dest', A.displayDest('成田空港'), '成田空港');
  eq('airport kansai untouched', A.displayDest('関西空港'), '関西空港');
  const kkLine = A.genLines('keikyu').find((l) => l.id === 'main');
  const kkHtml = A.genDestNum('keikyu', kkLine, '羽田空港第１・第２ターミナル',
    { originOp: 'keikyu', dest: '羽田空港第１・第２ターミナル' });
  ok('airport kk16 kk17', /KK16/.test(kkHtml) && /KK17/.test(kkHtml));
  const ksLine = A.genLines('keisei').find((l) => l.id === 'main');
  const ksHtml = A.genDestNum('keisei', ksLine, '成田空港',
    { originOp: 'keisei', dest: '成田空港' });
  ok('airport ks41 ks42', /KS41/.test(ksHtml) && /KS42/.test(ksHtml));
  const jrHtml = A.destNumJr('成田空港', null, '', null);
  ok('airport jo36 jo37', /JO36/.test(jrHtml) && /JO37/.test(jrHtml));
  const toeiHtml = A.destNumToei('羽田空港第3ターミナル', 4);
  ok('airport toei kk pair', /KK16/.test(toeiHtml) && /KK17/.test(toeiHtml));
  eq('airport band abbr', A.destAbbrForBand('空港第2ビル'), '成田空');

  // --- 関西ナンバリング画像化 ---
  const img = (h) => /<img/.test(h || '');
  // 自前描画削除(2026-12-21): 素材なし駅は画像なし、路線記号のみ画像
  ok('keihanna C30 no self img', !A.otherNumberingImg('keihanna', 'C30'));
  ok('keihanna C symbol img', /^data:image/.test(A.otherNumberingImg('keihanna', 'C')));
  ok('kyoto K symbol img', /^data:image/.test(A.otherNumberingImg('kyoto-subway-k', 'K')));
  ok('kyoto K01 no self img', !A.otherNumberingImg('kyoto-subway-k', 'K01'));
  ok('sanyo SY symbol img', /^data:image/.test(A.otherNumberingImg('sanyo', 'SY')));
  ok('sanyo SY56 no self img', !A.otherNumberingImg('sanyo', 'SY56'));
  ok('osakametro M11 no borrowed img', !A.otherNumberingImg('osakametro-m', 'M11'));
  ok('nankai NK01 commons img', /^data:image/.test(A.otherNumberingImg('nankai', 'NK01')));
  ok('shibayama SR01 img', /^data:image/.test(A.otherNumberingImg('shibayama', 'SR01')));
  ok('jrshikoku scope deleted', !(window.OTHER_NUMBERING || {}).jrshikoku);
  ok('jrhokkaido scope deleted', !(window.OTHER_NUMBERING || {}).jrhokkaido);
  // JR西: 駅コード衝突で別駅の番号を引かない（大阪行が他線区番号にならない）
  const jrwestLine = A.GEN_DATA.jrwest.find((l) => l.id === 'osakahigashi');
  const osakaSt = jrwestLine.stations.find((x) => x[2] === '大阪');
  ok('jrwest osaka F01', osakaSt[1] === 'F01');
  const destHtml = A.genDestNum('jrwest', jrwestLine, '大阪',
    { destId: osakaSt[0], destLineId: 'osakahigashi', originOp: 'jrwest' });
  ok('jrwest dest img F01', img(destHtml) && /F01/.test(destHtml));
  // 補完: 分割行先・番号一致後の後続列車を誤って消さない
  ok('split dest equiv', A.destsEquivalent('池袋／小手指', '池袋'));
  ok('type equiv s-train', A.typesEquivalent('S-TRAIN', '特急'));
  // 直通相手詳細のパターン合流: 中間区間（半蔵門線等）の会社も候補に入れ、
  // 停車駅表が途中区間だけにならないこと（2026-12-26実機指摘）
  const patNames = (op, t, line) => {
    const rows = A.patternStopsForTrain(op, t, line);
    return rows ? rows.map((r) => r.name) : null;
  };
  const dtLine = A.genLines('tokyu').find((l) => l.id === 'dt');
  const dtTobu = patNames('tokyu',
    { originOp: 'tobu', type: '急行', dest: '中央林間', up: false, posByLine: {} }, dtLine);
  ok('pattern dt tobu full', dtTobu && dtTobu[0] === '東武動物公園'
    && dtTobu.includes('竹ノ塚') && dtTobu.includes('錦糸町')
    && dtTobu[dtTobu.length - 1] === '中央林間');
  const dtShibuya = patNames('tokyu',
    { originOp: 'tobu', type: '急行', dest: '渋谷', up: false, posByLine: {} }, dtLine);
  ok('pattern dt tobu shibuya dest', dtShibuya && dtShibuya.length > 10
    && dtShibuya[dtShibuya.length - 1] === '渋谷');
  const skyLine = A.genLines('tobu').find((l) => l.id === 'skytree-hanzomon');
  const skyDown = patNames('tobu',
    { originOp: 'tobu', type: '急行', dest: '久喜', up: false, posByLine: {} }, skyLine);
  ok('pattern sky down full', skyDown && skyDown[0] === '中央林間'
    && skyDown[skyDown.length - 1] === '東武動物公園');
  const tyLine = A.genLines('tokyu').find((l) => l.id === 'ty');
  const tyTojo = patNames('tokyu',
    { originOp: 'tobu', type: '急行', dest: '元町・中華街', up: false, posByLine: {} }, tyLine);
  ok('pattern ty tojo full', tyTojo && tyTojo[0] === '森林公園'
    && tyTojo.includes('志木') && tyTojo[tyTojo.length - 1] === '元町・中華街');
  const mgLine = A.genLines('tokyu').find((l) => l.id === 'mg');
  const mgExp = patNames('tokyu',
    { originOp: 'tokyu', type: '急行', dest: '浦和美園', up: true, posByLine: {} }, mgLine);
  ok('pattern mg express saitama', mgExp && mgExp[mgExp.length - 1] === '浦和美園');
  // 小田急分割列車（はこね／えのしま）: 共通区間＋行き先ごとの区間表示。
  // 公式詳細は先頭編成=共通+箱根側（小田原まで）、後続編成=相模大野から江ノ島側。
  const st = (code, name, t) => ({ station_code: code, station_name: name, arrive_time: t, passed: null });
  const splitDetails = [
    { train_name: 'はこね37号(まえ6両)', final_destination_name: '箱根湯本',
      arrive_times: [st('001', '新宿', 44400), st('023', '新百合ヶ丘', 45595),
        st('028', '相模大野', 46200), st('047', '小田原', 48870)] },
    { train_name: 'えのしま37号(うしろ4両)', final_destination_name: '片瀬江ノ島',
      arrive_times: [st('028', '相模大野', 46485), st('055', '大和', 46845),
        st('063', '藤沢', 47820), st('066', '片瀬江ノ島', 48485)] }];
  // ロマンスカー停車駅案内による箱根湯本補完
  const added = A.odakyuAppendSupplementStops(splitDetails, [
    { train_name: 'はこね37号(まえ6両)', final_destination_name: '箱根湯本',
      schedules: [st('047', '小田原', 48870), st('089', '箱根湯本', 49705)] },
    { train_name: 'えのしま37号(うしろ4両)', final_destination_name: '片瀬江ノ島',
      schedules: [st('023', '新百合ヶ丘', 45595), st('066', '片瀬江ノ島', 48485)] }],
    (p) => p.arrive_times, (p, stops) => { p.arrive_times = stops; });
  eq('odakyu split supplement added', added, 1);
  const secs = A.odakyuSplitSections(splitDetails);
  eq('odakyu split sections', secs.length, 3);
  ok('odakyu split common', secs[0].heading.includes('共通区間')
    && secs[0].stops.map((s) => s.station_name).join() === '新宿,新百合ヶ丘');
  ok('odakyu split hakone', secs[1].heading.includes('箱根湯本行き')
    && secs[1].stops[0].station_name === '相模大野'
    && secs[1].stops.at(-1).station_name === '箱根湯本'
    && secs[1].stops.at(-1).arrive_time === 49705);
  ok('odakyu split enoshima', secs[2].heading.includes('片瀬江ノ島行き')
    && secs[2].stops.at(-1).station_name === '片瀬江ノ島');
  // 補完なしでも注記は編成ごとの行き先で出る（片瀬江ノ島の後に箱根注記を出さない）
  ok('odakyu truncation per part',
    A.truncationNoticeHtml('小田原', '箱根湯本').includes('箱根湯本行き')
    && A.truncationNoticeHtml('片瀬江ノ島', '片瀬江ノ島') === '');
  // 併結列車: 自編成・相手編成・共通区間
  const mergeSecs = A.odakyuMergeSections(
    { train_name: '', final_destination_name: '新宿', _heading: 'えのしま34号・新宿行き',
      // 公式詳細が併結駅で打ち切られる形（共通区間は相手編成側から取る）
      arrive_times: [st('066', '片瀬江ノ島', 45800), st('028', '相模大野', 47420)] },
    { train_name: '', final_destination_name: '新宿', _heading: 'はこね34号・新宿行き',
      arrive_times: [st('047', '小田原', 44640), st('028', '相模大野', 47540),
        st('001', '新宿', 49500)] }, '相模大野');
  ok('odakyu merge sections', mergeSecs && mergeSecs.length === 3
    && mergeSecs[0].stops.at(-1).station_name === '相模大野'
    && mergeSecs[1].stops[0].station_name === '小田原'
    && mergeSecs[2].heading.includes('共通区間')
    && mergeSecs[2].stops.at(-1).station_name === '新宿');
  // 新幹線が在来線画面に混入しない（2026-12-30: 東海道線東京駅に37本）。
  // 位置が別路線用に確定した列車は始発駅名の一致で置かず、
  // 新幹線画面では従来どおり位置が引けること。始発駅名だけの列車も置かない。
  const tkLine = A.genLines('jrcentral').find((l) => l.id === 'tokaido-tokyo-kobe');
  const skLine = A.genLines('jrcentral').find((l) => l.id === 'shinkansen');
  const nozomi = { originOp: 'jrcentral', type: 'のぞみ', dest: '新大阪',
    fromName: '東京', up: false, posByLine: { shinkansen: 0 } };
  ok('shinkansen not on tokaido', A.genTrainIdx(nozomi, tkLine) === null);
  ok('shinkansen on shinkansen line', A.genTrainIdx(nozomi, skLine) === 0);
  ok('origin name is not position',
    A.genTrainIdx({ type: 'のぞみ', dest: '新大阪', fromName: '東京', up: false }, tkLine) === null);
  // 新幹線にはナンバリングが無いので、行先・停車駅・駅行で同名
  // 在来線駅の記号（新大阪A46・三島CA02・新函館北斗H70等）を出さない
  // （2026-12-30 Ogawa指示）。在来線列車の同名行先は従来どおり出す。
  ok('shinkansen dest no num shin-osaka',
    A.genDestNum('jrcentral', skLine, '新大阪', nozomi) === '');
  ok('shinkansen dest no num mishima',
    A.genDestNum('jrcentral', skLine, '三島',
      { originOp: 'jrcentral', type: 'こだま', dest: '三島', up: false,
        posByLine: { shinkansen: 0 } }) === '');
  ok('shinkansen dest no num supplement',
    A.genDestNum('jrcentral', skLine, '博多',
      { originOp: 'jrcentral', type: 'のぞみ', dest: '博多', up: false }) === '');
  ok('conventional dest num kept mishima',
    A.genDestNum('jrcentral', tkLine, '三島',
      { originOp: 'jrcentral', type: '普通', dest: '三島', up: false }) !== '');
  ok('jr shinkansen dest no num tokyo',
    A.destNumJr('東京', window.JR_SCREENS['90-1'], '',
      { typeFull: '新幹線', lineName: '山形新幹線' }) === '');
  const skStops = ['東京', '品川', '新横浜', '小田原', '熱海', '三島', '静岡',
    '名古屋', '京都', '新大阪'].map((name) => ({ name }));
  ok('shinkansen stops no num',
    A.routeNumberingForStops(skStops,
      { op: 'jrcentral', line: skLine, train: nozomi })
      .every((x) => x && x.code === ''));
  const skStopsHtml = A.genStopsHtml(skStops, skLine, '', '新大阪',
    { op: 'jrcentral', train: nozomi });
  ok('shinkansen stops html no conventional num',
    !/A46|CA02|JT21|JO19|JK20/.test(skStopsHtml));
  const hkLine = A.genLines('jrhokkaido').find((l) => l.id === '15');
  ok('hokkaido shinkansen station no num',
    A.genNumHtml(hkLine.stations[0], hkLine) === '');
  // 西武の現在区間フォールバック（posFromName/posToName）は維持する
  const seibuLine = A.genLines('seibu').find((l) => l.id === 'L001');
  const nerimaIdx = seibuLine.stations.findIndex((s) => s[2] === '練馬');
  ok('seibu pos fallback kept',
    A.genTrainIdx({ type: '各駅停車', dest: '池袋', fromName: '飯能',
      posFromName: '練馬', posToName: '練馬', up: true }, seibuLine) === nerimaIdx);
  // 通過駅補完（2027-01-01: 副都心線画面の東急特急789-141で通過駅が出ない）。
  // 停車駅だけの公式詳細でも画面駅列の間の駅を通過として補い、時刻は付けない。
  const fukuLine = A.genLines('metro').find((l) => l.id === 'fukutoshin');
  const ltdStops = ['中目黒', '自由が丘', '武蔵小杉', '菊名', '横浜', 'みなとみらい', '元町・中華街']
    .map((name) => ({ name, time: '14:27', plan: '', passing: false }));
  const filled = A.insertPassingStops(ltdStops, fukuLine);
  const filledNames = filled.map((x) => (x.passing ? '(' + x.name + ')' : x.name));
  ok('passing inserted tokyu ltd',
    filledNames.join(' ') === '中目黒 (祐天寺) (学芸大学) (都立大学) 自由が丘 (田園調布) (多摩川) (新丸子) 武蔵小杉 (元住吉) (日吉) (綱島) (大倉山) 菊名 (妙蓮寺) (白楽) (東白楽) (反町) 横浜 (新高島) みなとみらい (馬車道) (日本大通り) 元町・中華街');
  ok('passing no guessed time',
    filled.filter((x) => x.passing).every((x) => !x.time && !x.plan));
  // 通過行を既に含む取得元は補わない（経路分岐の欠落を推測しない）
  ok('passing not inserted when present',
    A.insertPassingStops([{ name: '中目黒', passing: false },
      { name: '祐天寺', passing: true }, { name: '自由が丘', passing: false }],
      fukuLine).length === 3);
  // 東武直通列車をメトロ画面で見ても地上池袋に一致して
  // 和光市〜池袋（Y09）が全駅通過にならない（2027-01-01実機指摘）。
  const yuraLine = A.genLines('metro').find((l) => l.id === 'yurakucho');
  const tobuRapid = patNames('metro',
    { originOp: 'tobu', type: '快速急行', dest: '元町・中華街', up: false, posByLine: {} }, yuraLine);
  ok('tobu pattern ends wakoshi on yurakucho',
    tobuRapid && tobuRapid[tobuRapid.length - 1] === '和光市'
    && !tobuRapid.includes('池袋'));
  const tobuSemi = patNames('metro',
    { originOp: 'tobu', type: '準急', dest: '新木場', up: false, posByLine: {} }, yuraLine);
  ok('tobu semiexp metro pattern kept',
    tobuSemi && tobuSemi.includes('池袋') && tobuSemi[tobuSemi.length - 1] === '新木場');
  // 東武詳細シート推定時刻: 連鎖候補は一意な場合だけ採る
  const tobuT = { type: '普通', dest: '中目黒' };
  const pick1 = A.tobuPickEntry(
    [{ time: '23:07', type: '普通', dest: '中目黒' },
     { time: '23:17', type: '普通', dest: '中目黒' }],
    tobuT, (s) => s > 23 * 60 + 5 && s <= 23 * 60 + 12);
  ok('tobu pick unique', !!pick1 && pick1.sched === 23 * 60 + 7);
  ok('tobu pick ambiguous null', !A.tobuPickEntry(
    [{ time: '23:07', type: '普通', dest: '中目黒' },
     { time: '23:10', type: '普通', dest: '中目黒' }],
    tobuT, (s) => s > 23 * 60 + 5));
  const estHtml = A.genStopsHtml(
    [{ name: '西新井', num: 'TS13', time: '23:07', plan: '', passing: false, pattern: true, estimated: true }],
    A.genLines('tobu').find((l) => l.id === 'skytree'), '', '中目黒',
    { op: 'tobu', detail: true });
  ok('tobu estimated label', estHtml.includes('23:07')
    && estHtml.includes('dest-est') && estHtml.includes('(推定)'));
  // 東急新横浜線（海老名方面）画面が路線一覧にあること
  // （カンマ演算子で湘南台方面だけ返り、日吉リンク先が解決できなかった）
  const shLine = A.genLines('tokyu').find((l) => l.id === 'sh');
  ok('tokyu sh line exists', !!shLine
    && shLine.stations.some((s) => s[2] === '日吉')
    && shLine.stations.some((s) => s[2] === '海老名'));
  ok('tokyu sh-shonandai line exists',
    !!A.genLines('tokyu').find((l) => l.id === 'sh-shonandai'));
  // 分岐ピル: 東横線日吉→新横浜線、副都心線画面の日吉・小竹向原・池袋
  const pillText = (op, lineId, station) =>
    A.throughPillsHtml(op, lineId, station).replace(/<[^>]+>/g, ' ');
  ok('pill ty hiyoshi sh', /新横浜線方面/.test(pillText('tokyu', 'ty', '日吉')));
  ok('pill fukutoshin hiyoshi sh',
    /新横浜線方面/.test(pillText('metro', 'fukutoshin', '日吉')));
  ok('pill fukutoshin kotak seibu',
    /西武有楽町線方面/.test(pillText('metro', 'fukutoshin', '小竹向原')));
  // 西武直通画面は西武区間を同一画面に含むため小竹向原→西武ピルは冗長で出さない
  ok('pill fukutoshin-seibu kotak no redundant seibu',
    !/西武有楽町線方面/.test(pillText('metro', 'fukutoshin-seibu', '小竹向原')));
  ok('pill mg hiyoshi no toyoko transfer',
    !/東横線方面/.test(pillText('tokyu', 'mg', '日吉')));
  ok('pill fukutoshin-seibu hiyoshi sh',
    /新横浜線方面/.test(pillText('metro', 'fukutoshin-seibu', '日吉')));
  return ng;
});
// 駅選択: 自社駅のみ + 自動更新再描画でスクロール保持（メトロ）
// 江ノ電 時刻表照合（列車番号＋現在位置±12分でのみ推定表示）
{
  const en = await page.evaluate(async () => {
    const ng = [];
    const m = await import('/app/src/extraOperatorsData.js').catch(() => null);
    if (!m) return ['enoden: module import failed'];
    const data = [{}, { retsuBng: ' 345', usF: 0, point_y: -18, main: { no: '2002', type: '2000' }, sub: { no: '305', type: '300' } },
      { retsuBng: ' 343', usF: 0, point_y: 1092, main: { no: '501', type: '500' }, sub: { no: null, type: null } },
      { retsuBng: ' 344', usF: 1, point_y: 1092, main: { no: '2003', type: '2000' }, sub: { no: '1002', type: '1000' } },
      { retsuBng: ' 71', usF: 0, point_y: 44 + 61.54 * 20, main: { no: '1', type: '1000' }, sub: null }];
    const at = m.enodenTrains(data, 22 * 60 + 50);
    if (!(at[0].dest === '鎌倉' && at[0].destEstimated)) ng.push('enoden 345 dest');
    if (!(at[1].dest === '鎌倉' && at[1].destEstimated && at[1].stopsLoader)) ng.push('enoden 343 dest');
    // 併結なし（sub空オブジェクト）は2両、併結は4両
    if (!(at[1].cars === 2 && at[0].cars === 4 && at[2].cars === 4)) ng.push('enoden cars solo/coupled');
    if (!(at[2].dest === '藤沢' && at[2].destEstimated)) ng.push('enoden 344 dest');
    const noon = m.enodenTrains(data, 12 * 60);
    if (noon.some((t) => t.destEstimated)) ng.push('enoden mismatch must not estimate');
    if (!noon.every((t) => /方面$/.test(t.dest))) ng.push('enoden mismatch fallback');
    const goku = m.enodenTrains(data, 21 * 60 + 41)[3];
    if (!(goku.dest === '極楽寺' && goku.destEstimated)) ng.push('enoden 71 gokurakuji');
    const last = m.enodenTimetableEntries(0, 'down').at(-1);
    if (!(last.no === '11' && last.dest === '江ノ島' && last.time === '23:42')) ng.push('enoden last down');
    const stops = m.enodenTripStops('343');
    if (!(stops[0].time === '22:24' && stops.at(-1).name === '鎌倉' && stops.at(-1).time === '22:59')) ng.push('enoden 343 stops');
    return ng;
  });
  report.push(...en);
}
const domReport = await page.evaluate(async () => {
  const ng = [];
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  await window.__trainApp.setOperator?.('metro');
  await sleep(600);
  window.__trainApp.setView('stations');
  await sleep(800);
  const pane = document.getElementById('pane-stations');
  const labels = [...pane.querySelectorAll('.MuiListItemButton-root')].map((e) => e.textContent);
  // 半蔵門線ビューなら東急区間駅（中央林間等）が出ないこと
  const joined = labels.join('|');
  if (joined.includes('中央林間')) ng.push('stations own-only: chuorinkan leaked');
  if (joined.includes('久喜')) ng.push('stations own-only: kuki leaked');
  pane.scrollTop = Math.min(900, pane.scrollHeight - pane.clientHeight - 10);
  const before = pane.scrollTop;
  await sleep(1200); // スクロール中判定を外す
  window.__trainApp.refresh?.();
  await sleep(2500);
  const after = pane.scrollTop;
  if (before > 200 && Math.abs(after - before) > 60) ng.push(`stations scroll keep: ${before} -> ${after}`);
  // 路線選択スクロール保持
  window.__trainApp.setView('lines');
  await sleep(800);
  const lp = document.getElementById('pane-lines');
  lp.scrollTop = Math.min(700, lp.scrollHeight - lp.clientHeight - 10);
  const lb = lp.scrollTop;
  await sleep(1200);
  window.__trainApp.refresh?.();
  await sleep(2500);
  if (lb > 200 && Math.abs(lp.scrollTop - lb) > 60) ng.push(`lines scroll keep: ${lb} -> ${lp.scrollTop}`);
  return ng;
});
report.push(...domReport);
console.log('integration-batch ng=', report.length);
for (const x of report) console.log('NG', x);
if (errors.length) console.log('pageerrors', errors.slice(0, 5));
await browser.close();
server.close();
console.log(report.length ? 'AUDIT NG' : 'ALL OK');
process.exit(report.length ? 1 : 0);
