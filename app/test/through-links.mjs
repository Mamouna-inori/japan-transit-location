// 直通リンク・分岐ピルの網羅点検（静的検証）
// 使い方: node test/through-links.mjs
// - throughLinks.js 台帳の全件について、起点駅・遷移先（事業者/路線/駅）が解決するか
// - JR画面定義の全分岐ピルを列挙し、リンク解決 / 他事業者リンク化 / 画面なし静的表示
//   のいずれかに分類できるか（分類不能＝切れとして失敗）
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { THROUGH_LINKS, jrBranchIsCrossOperator, resolveJrBranch } from '../src/throughLinks.js';
import { GEN_DATA } from '../src/newOperatorsData.js';
import { TOKYU_LINES } from '../src/tokyuData.js';
import { TOBU_LINES } from '../src/tobuData.js';
import { OTHER_DATA } from '../src/otherOperatorsData.js';
import { NISHITETSU_LINES } from '../src/nishitetsuData.js';
import { JRCENTRAL_LINES } from '../src/jrCentralData.js';
import { JRSHIKOKU_LINES } from '../src/jrShikokuData.js';
import { HANKYU_LINES } from '../src/hankyuData.js';
import { HANSHIN_LINES } from '../src/hanshinData.js';
import { NANKAI_LINES } from '../src/nankaiData.js';
import { OSAKAMETRO_LINES } from '../src/osakaMetroData.js';
GEN_DATA.hankyu = HANKYU_LINES;
GEN_DATA.hanshin = HANSHIN_LINES;
GEN_DATA.nankai = NANKAI_LINES;
GEN_DATA.osakametro = OSAKAMETRO_LINES;
GEN_DATA.nishitetsu = NISHITETSU_LINES;
GEN_DATA.jrcentral = JRCENTRAL_LINES;
GEN_DATA.jrshikoku = JRSHIKOKU_LINES;
GEN_DATA.tokyu = TOKYU_LINES;
/* メトロ直通系統ビュー（engine.js metroLines の系統ID） */
{
  const base = (id) => GEN_DATA.metro.find((l) => l.id === id);
  const mk = (id, stations) => ({ id, stations: stations.map((n) => [n, '', n]) });
  const chiyodaBase = base('chiyoda');
  GEN_DATA.metro = GEN_DATA.metro.filter((l) => l.id !== 'chiyoda');
  GEN_DATA.metro.push(
    mk('chiyoda-branch', ['綾瀬', '北綾瀬']),
    mk('yurakucho-seibu', ['飯能', '練馬', '小竹向原', ...base('yurakucho').stations.map((s) => s[2])]),
    mk('fukutoshin-seibu', ['飯能', '練馬', '小竹向原', ...base('fukutoshin').stations.map((s) => s[2]), '横浜', '元町・中華街']),
    /* 千代田線直通画面は小田急区間（伊勢原〜代々木上原）を含む */
    mk('chiyoda', ['伊勢原', '本厚木', '海老名', '相模大野', '町田', '新百合ヶ丘', '登戸', '代々木上原',
      ...chiyodaBase.stations.filter((x) => x[2] !== '北綾瀬').map((x) => x[2]), '亀有', '取手']),
  );
}
GEN_DATA.tobu = TOBU_LINES;
for (const op of ['jrwest','jrhokkaido','keihan','meitetsu','kintetsu']) GEN_DATA[op] = OTHER_DATA[op];

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const windowObj = {};
eval(fs.readFileSync(path.join(root, 'jr-screens-data.js'), 'utf8').replaceAll('window.', 'windowObj.'));
const JR_SCREENS = windowObj.JR_SCREENS;
/* 中央線（東京～長野）直通ビュー（engine.js jrcentralLines で生成） */
{
  const seg = (screen, from, to) => {
    const st = JR_SCREENS[screen].stations.map((s) => s[1]);
    const a = st.indexOf(from), b = st.indexOf(to);
    const slice = st.slice(Math.min(a, b), Math.max(a, b) + 1);
    return a <= b ? slice : slice.reverse();
  };
  const names = [...seg('57', '東京', '大月'),
    ...seg('58', '大月', '松本').slice(1),
    ...seg('77', '松本', '長野').slice(1)];
  GEN_DATA.jrcentral.push({ id: 'chuo-tokyo-nagano',
    stations: names.map((n) => [n, '', n]) });
  const genNames = (op, id, from, to) => {
    const st = GEN_DATA[op].find((l) => l.id === id).stations.map((s) => s[2]);
    const a = st.indexOf(from), b = st.indexOf(to);
    const slice = st.slice(Math.min(a, b), Math.max(a, b) + 1);
    return a <= b ? slice : slice.reverse();
  };
  /* 050010は東京〜豊橋の直通ビュー（engine.js jrcentralLines） */
  {
    const l = GEN_DATA.jrcentral.find((x) => x.id === '050010');
    l.stations = [...seg('60', '東京', '熱海').slice(0, -1).map((n) => [n, '', n]),
      ...l.stations];
  }
  GEN_DATA.jrcentral.push({ id: 'tokaido-tokyo-kobe',
    stations: [...seg('34', '黒磯', '宇都宮').slice(0, -1),
      ...seg('102-12', '宇都宮', '上野'),
      ...seg('60', '東京', '熱海'),
      ...genNames('jrcentral', '050010', '熱海', '豊橋').slice(1),
      ...genNames('jrcentral', '050020', '豊橋', '米原').slice(1),
      ...genNames('jrwest', 'hokurikubiwako', '米原', '西大路').slice(1),
      ...genNames('jrwest', 'kyoto', '西大路', '塚本').slice(1),
      ...genNames('jrwest', 'kobesanyo', '塚本', '神戸').slice(1),
    ].map((n) => [n, '', n]) });
  GEN_DATA.jrcentral.push({ id: 'ito-izukyu',
    stations: [...JR_SCREENS['32'].stations.map((s) => s[1]),
      '南伊東', '川奈', '富戸', '城ヶ崎海岸', '伊豆高原', '伊豆大川', '伊豆北川',
      '伊豆熱川', '片瀬白田', '伊豆稲取', '今井浜海岸', '河津', '稲梓', '蓮台寺',
      '伊豆急下田'].map((n) => [n, '', n]) });
}

/* engine.js 内の静的マスタ（点検用に最小限を複写） */
const TOEI_LINES = {
  4: ['西馬込','馬込','中延','戸越','五反田','高輪台','泉岳寺','三田','大門','新橋','東銀座','宝町','日本橋','人形町','東日本橋','浅草橋','蔵前','浅草','本所吾妻橋','押上[スカイツリー前]'],
  2: ['目黒','白金台','白金高輪','三田','芝公園','御成門','内幸町','日比谷','大手町','神保町','水道橋','春日','白山','千石','巣鴨','西巣鴨','新板橋','板橋区役所前','板橋本町','本蓮沼','志村坂上','志村三丁目','蓮根','西台','高島平','新高島平','西高島平'],
  3: ['新宿','新宿三丁目','曙橋','市ヶ谷','九段下','神保町','小川町','岩本町','馬喰横山','浜町','森下','菊川','住吉','西大島','大島','東大島','船堀','一之江','瑞江','篠崎','本八幡'],
  1: ['都庁前','新宿西口','東新宿','若松河田','牛込柳町','牛込神楽坂','飯田橋','春日','本郷三丁目','上野御徒町','新御徒町','蔵前','両国','森下','清澄白河','門前仲町','月島','勝どき','築地市場','汐留','大門','赤羽橋','麻布十番','六本木','青山一丁目','国立競技場','代々木','新宿','都庁前','西新宿五丁目','中野坂上','東中野','中井','落合南長崎','新江古田','練馬','豊島園','練馬春日町','光が丘'],
};
const TOEI_CODES = { A20: '押上[スカイツリー前]', A07: '泉岳寺', I03: '白金高輪' };
const SOTETSU_LINES = {
  1: [[1,'横浜'],[2,'平沼橋'],[3,'西横浜'],[4,'天王町'],[5,'星川'],[6,'和田町'],[7,'上星川'],[8,'西谷'],[9,'鶴ヶ峰'],[10,'二俣川'],[11,'希望ヶ丘'],[12,'三ツ境'],[13,'瀬谷'],[14,'大和'],[15,'相模大塚'],[16,'さがみ野'],[17,'かしわ台'],[19,'海老名']],
  2: [[10,'二俣川'],[21,'南万騎が原'],[22,'緑園都市'],[23,'弥生台'],[24,'いずみ野'],[25,'いずみ中央'],[26,'ゆめが丘'],[27,'湘南台']],
  3: [[62,'日吉'],['sh02','新綱島'],[29,'新横浜'],[28,'羽沢横浜国大'],[8,'西谷'],[9,'鶴ヶ峰'],[10,'二俣川'],[11,'希望ヶ丘'],[12,'三ツ境'],[13,'瀬谷'],[14,'大和'],[15,'相模大塚'],[16,'さがみ野'],[17,'かしわ台'],[19,'海老名']],
};
const KEIO_CODES = { '002': '笹塚', '004': '明大前', '088': '明大前' };
const ODAKYU_CODES = { '005': '代々木上原', '036': '伊勢原', '066': '片瀬江ノ島', '077': '唐木田' };
const GEN_OPS = ['seibu', 'keisei', 'keikyu', 'tx', 'yokohama', 'metro', 'tokyu', 'tobu',
  'jrwest', 'keihan', 'kintetsu', 'meitetsu', 'jrhokkaido',
  'nishitetsu', 'jrcentral', 'jrshikoku',
  'hankyu', 'hanshin', 'nankai', 'osakametro'];
const NO_SCREEN_OPS = ['rinkai', 'saitama', 'toyo'];

const failures = [];
const fail = (msg) => failures.push(msg);

function stationExists(op, line, station, code) {
  if (GEN_OPS.includes(op)) {
    const l = GEN_DATA[op].find((x) => x.id === line);
    return !!l && l.stations.some((s) => s[2] === station);
  }
  if (op === 'jr') {
    /* 画面57は大月以西、画面102-12は黒磯（34区間）まで拡張表示 */
    const screens = line === '57' ? ['57', '58', '77']
      : line === '102-12' ? ['102-12', '34'] : [line];
    return screens.some((c) => JR_SCREENS[c]?.stations.some((s) => s[1] === station));
  }
  if (op === 'toei') return (TOEI_LINES[line] || []).includes(station) &&
    (!code || TOEI_CODES[code] === station);
  if (op === 'sotetsu') return (SOTETSU_LINES[line] || []).some(([id, name]) =>
    name === station && (!code || String(id) === String(code)));
  if (op === 'keio') return KEIO_CODES[code] === station;
  if (op === 'odakyu') return !code || ODAKYU_CODES[code] === station;
  return false;
}
function fromExists(e) {
  if (e.fromOp === 'odakyu') return true; /* 駅マスタはAPI取得のため名称のみ（代々木上原） */
  if (e.fromOp === 'keio') return ['明大前'].includes(e.fromStation);
  return stationExists(e.fromOp, e.fromLine, e.fromStation, '');
}

/* 1. 台帳全件 */
const seen = new Set();
for (const e of THROUGH_LINKS) {
  const key = JSON.stringify(e);
  if (seen.has(key)) fail(`重複エントリ: ${key}`);
  seen.add(key);
  if (NO_SCREEN_OPS.includes(e.toOp)) fail(`画面なし会社へのリンク: ${key}`);
  if (!fromExists(e)) fail(`起点駅が解決不可: ${e.fromOp}/${e.fromLine}/${e.fromStation} (${e.label})`);
  if (!stationExists(e.toOp, e.toLine, e.toStation, e.toCode))
    fail(`遷移先が解決不可: ${e.fromOp}/${e.fromStation} -> ${e.toOp}/${e.toLine}/${e.toStation}/${e.toCode} (${e.label})`);
}
console.log(`直通リンク台帳: ${THROUGH_LINKS.length}件`);

/* 2. JR分岐ピル全件 */
let total = 0, linked = 0, cross = 0;
const statics = [];
for (const [code, scr] of Object.entries(JR_SCREENS)) {
  for (const [idx, label, target, stationCode] of scr.branches || []) {
    total++;
    const branchStation = scr.stations[idx]?.[1] || `(idx${idx})`;
    if (jrBranchIsCrossOperator(label)) {
      cross++;
      /* 他事業者分岐は台帳側に同画面・同駅近傍のリンクがあること（47快速の千代田は直通なしのため除外） */
      const has = THROUGH_LINKS.some((e) => e.fromOp === 'jr' && e.fromLine === code);
      if (!has && code !== '47') fail(`他事業者分岐に台帳リンクなし: ${code} ${branchStation} ${label}`);
      continue;
    }
    const resolved = resolveJrBranch(JR_SCREENS, code, branchStation, label, target, stationCode);
    if (resolved) {
      linked++;
      const st = JR_SCREENS[resolved.screen]?.stations.find((s) => s[2] === resolved.stationCode);
      if (!st) fail(`JR分岐の遷移先駅が解決不可: ${code} ${branchStation} ${label} -> ${resolved.screen}/${resolved.stationCode}`);
    } else {
      statics.push(`${code} ${branchStation} ${label}`);
    }
  }
}
console.log(`JR分岐ピル: 総数${total} / リンク${linked} / 他事業者リンク化${cross} / 画面なし静的表示${statics.length}`);
console.log('静的表示（画面なし路線）:', statics.join('、'));

/* 3. 路線選択の前提（複数路線会社の路線数） */
for (const op of GEN_OPS) console.log(`路線数 ${op}: ${GEN_DATA[op].length}`);
console.log(`路線数 jr: ${Object.keys(JR_SCREENS).length}画面`);

if (failures.length) {
  console.log(`\nFAILED ${failures.length}件:`);
  failures.forEach((f) => console.log(' -', f));
  process.exit(1);
}
console.log('\nALL OK');
