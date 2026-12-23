// Osaka Metro（公営地下鉄担当）の恒常監査
// 使い方: node test/osaka-metro.mjs
// 路線・駅マスタ / ナンバリング画像スコープ / 英語駅名・路線名 /
// 在線正規化（方向・駅間・直通先行先・混雑率・両数）/ Workerルート定義
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { OSAKAMETRO_LINES, osakaMetroTrains } from '../src/osakaMetroData.js';
import { STATION_EN, LINE_EN, translateText } from '../src/i18n.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const failures = [];
const ok = (cond, m) => { if (!cond) fail(m); };
const fail = (m) => failures.push(m);

ok(OSAKAMETRO_LINES.length === 9, `路線数 ${OSAKAMETRO_LINES.length} != 9`);
const EXPECTED = { midosuji: ['M', 25, 'M06', 'M30'], tanimachi: ['T', 26, 'T11', 'T36'],
  yotsubashi: ['Y', 11, 'Y11', 'Y21'], chuo: ['C', 15, 'C09', 'C23'],
  sennichimae: ['S', 14, 'S11', 'S24'], sakaisuji: ['K', 10, 'K11', 'K20'],
  nagahori: ['N', 17, 'N11', 'N27'], imazatosuji: ['I', 11, 'I11', 'I21'],
  newtram: ['P', 10, 'P09', 'P18'] };
let stations = 0;
for (const line of OSAKAMETRO_LINES) {
  const e = EXPECTED[line.id];
  ok(!!e, `未知の路線 ${line.id}`);
  if (!e) continue;
  ok(line.symbol === e[0], `${line.id} 記号 ${line.symbol} != ${e[0]}`);
  ok(line.stations.length === e[1], `${line.id} 駅数 ${line.stations.length} != ${e[1]}`);
  ok(line.stations[0][1] === e[2] && line.stations.at(-1)[1] === e[3],
    `${line.id} 端点 ${line.stations[0][1]}..${line.stations.at(-1)[1]}`);
  ok(line.numScope === 'osakametro-' + e[0].toLowerCase(), `${line.id} numScope`);
  const seen = new Set();
  for (const st of line.stations) {
    stations++;
    ok(st[0] === st[1] && st[1].startsWith(e[0]), `${line.id} 駅コード ${st[0]}/${st[1]}`);
    ok(!seen.has(st[1]), `${line.id} 駅コード重複 ${st[1]}`);
    seen.add(st[1]);
    ok(!!STATION_EN[st[2]], `英語駅名なし ${st[2]}`);
  }
  ok(!!LINE_EN[line.name] || line.name === '中央線', `英語路線名なし ${line.name}`);
}
console.log(`osakametro lines=9 stations=${stations}`);

/* ナンバリング画像: 路線記号のみWikimedia素材。駅画像は自前描画削除済みで
   テキストバッジ（他社M/T/S等を流用しない） */
const numberingSrc = fs.readdirSync(root).filter((f) => /^(?:other|west)-numbering-data-\d+\.js$/.test(f)).sort((a, b) => a.localeCompare(b, undefined, { numeric: true })).map((f) => fs.readFileSync(path.join(root, f), 'utf8')).join('\n');
const windowObj = {};
eval(numberingSrc.replaceAll('window.', 'windowObj.'));
const NUMBERING = windowObj.OTHER_NUMBERING;
let missing = 0;
for (const line of OSAKAMETRO_LINES) {
  ok(!!NUMBERING[line.numScope]?.[line.symbol], `${line.id} 路線記号画像なし`);
  for (const st of line.stations) {
    if (NUMBERING[line.numScope]?.[st[1]]) { missing++; fail(`自前画像が残存 ${st[1]}`); }
  }
}
console.log(`osakametro self-drawn remaining=${missing}`);
ok(translateText('御堂筋線・北大阪急行線').includes('Midosuji'), 'LINE_EN 御堂筋線');
ok(translateText('Osaka Metro').includes('Osaka Metro'), 'OPERATOR_EN Osaka Metro');

/* 在線正規化（2026-12-21 実データ形のフィクスチャ） */
const midosuji = OSAKAMETRO_LINES[0];
const trains = osakaMetroTrains(midosuji, { trainLocationList: [
  { directionId: 'B', fromStationCode: 'M18', toStationCode: 'M19', progress: '1.0',
    terminalStationCode: 'M30', vehicleNumber: '9006',
    trainCarCongestionList: '10,20,30,40,50,60,70,80,90,100', trainCarTemperatureList: '' },
  { directionId: 'A', fromStationCode: 'M16', toStationCode: '', progress: '0',
    terminalStationCode: 'M06', vehicleNumber: '31612',
    trainCarCongestionList: '', trainCarTemperatureList: '' },
  { directionId: 'A', fromStationCode: 'XX', toStationCode: '', progress: '0',
    terminalStationCode: 'M06', vehicleNumber: '', trainCarCongestionList: '' },
] });
ok(trains.length === 2, `正規化件数 ${trains.length}`);
ok(trains[0].up === false && trains[0].dest === 'なかもず' && trains[0].destNum === 'M30', '下り行先');
ok(Math.abs(trains[0].posByLine.midosuji - 12.5) < 0.01,
  `駅間位置 ${trains[0].posByLine.midosuji} != 12.5 (M18=12,M19=13)`);
ok(trains[0].cars === 10 && trains[0].congRate === 55 && trains[0].congClass === 1, '両数・混雑率');
ok(trains[1].up === true && trains[1].dest === '箕面萱野' && trains[1].cars === null, '上り・混雑なし');
const chuo = OSAKAMETRO_LINES.find((l) => l.id === 'chuo');
const ct = osakaMetroTrains(chuo, { trainLocationList: [
  { directionId: 'B', fromStationCode: 'C21', toStationCode: 'C22', progress: '1.0',
    terminalStationCode: 'C30', vehicleNumber: '1', trainCarCongestionList: '' }] });
ok(ct[0].dest === '学研奈良登美ヶ丘' && ct[0].destNum === 'C30', 'けいはんな線直通行先');
const sakai = OSAKAMETRO_LINES.find((l) => l.id === 'sakaisuji');
const st2 = osakaMetroTrains(sakai, { trainLocationList: [
  { directionId: 'A', fromStationCode: 'K15', toStationCode: '', progress: '0',
    terminalStationCode: 'HK95', vehicleNumber: '1', trainCarCongestionList: '' }] });
ok(st2[0].dest === '北千里' && st2[0].destNum === 'HK95', '阪急直通行先');
/* 停車駅: 全列車各駅停車のため現在位置〜行先の駅列を時刻なしで出す */
const omStops = await trains[0].stopsLoader();
ok(omStops[0].name === '心斎橋' && omStops.at(-1).name === 'なかもず'
  && omStops.every((x) => !x.time && x.numScope === 'osakametro-m'),
  `osakametro 停車駅 ${JSON.stringify(omStops.map((x) => x.name))}`);
const ctStops = await ct[0].stopsLoader();
ok(ctStops.map((x) => x.num).join(',').endsWith('C23,C24,C25,C26,C27,C28,C29,C30'),
  `osakametro けいはんな直通停車駅 ${JSON.stringify(ctStops.map((x) => x.num))}`);
const skStops = await st2[0].stopsLoader();
ok(skStops.map((x) => x.name).join('、') === '堺筋本町、北浜、南森町、扇町、天神橋筋六丁目、北千里',
  `osakametro 堺筋阪急直通は行先のみ ${JSON.stringify(skStops.map((x) => x.name))}`);

/* Workerルートとシークレット前提（キー実値がコードに無いこと） */
const worker = fs.readFileSync(path.join(root, 'worker.js'), 'utf8');
ok(worker.includes('handleOsakaMetro') && worker.includes('env.OSAKAMETRO_API_KEY'),
  'Worker /osakametro ルート・シークレット参照');
ok(worker.includes('/app/api/v1/" + kind + "?route_code="'), 'Worker 上流パス');
const engine = fs.readFileSync(path.join(root, 'app/src/engine.js'), 'utf8');
for (const needle of ['"osakametro"', 'genFetchOsakaMetro', 'GEN_DATA.osakametro']) {
  ok(engine.includes(needle), `engine 接続 ${needle}`);
}

if (failures.length) {
  console.error('FAIL\n' + failures.join('\n'));
  process.exit(1);
}
console.log('osaka-metro ALL OK');
