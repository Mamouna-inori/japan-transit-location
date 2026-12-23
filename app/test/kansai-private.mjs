// 阪急・阪神・南海（関西私鉄担当）の恒常監査
// 使い方: node test/kansai-private.mjs
// 路線・駅マスタ / ナンバリング画像スコープ / 英語駅名・路線名 /
// 在線正規化（方向・分岐・直通先行先記号）/ Workerルート定義
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { HANKYU_LINES, hankyuTrains } from '../src/hankyuData.js';
import { HANSHIN_LINES, HANSHIN_DEST, hanshinTrains } from '../src/hanshinData.js';
import { NANKAI_LINES, nankaiTrains } from '../src/nankaiData.js';
import { STATION_EN, LINE_EN } from '../src/i18n.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const failures = [];
const ok = (cond, m) => { if (!cond) failures.push(m); };

const EXPECTED = {
  hankyu: { kobe: [19, 'HK01', 'HS36'], takarazuka: [19, 'HK01', 'HK56'],
    kyoto: [28, 'HK01', 'HK86'], senri: [11, 'K11', 'HK95'],
    arashiyama: [4, 'HK81', 'HK98'], imazu: [10, 'HK21', 'HK56'],
    itami: [4, 'HK06', 'HK20'], koyo: [3, 'HK09', 'HK30'],
    mino: [4, 'HK48', 'HK59'] },
  hanshin: { hon: [39, 'HS01', 'HS39'], namba: [11, 'HS41', 'HS09'],
    mukogawa: [4, 'HS12', 'HS51'] },
  nankai: { nankai: [42, 'NK01', 'NK45-1'], airport: [3, 'NK30', 'NK32'],
    takashinohama: [3, 'NK16', 'NK16-2'], tanagawa: [4, 'NK41', 'NK41-3'],
    kada: [8, 'NK44', 'NK44-7'], koya: [42, 'NK01', 'NK86'],
    senboku: [6, 'NK59', 'NK92'], shiomibashi: [6, 'NK06-5', 'NK06'] },
};
const ALL = { hankyu: HANKYU_LINES, hanshin: HANSHIN_LINES, nankai: NANKAI_LINES };
let stations = 0;
for (const [op, lines] of Object.entries(ALL)) {
  ok(lines.length === Object.keys(EXPECTED[op]).length, `${op} 路線数 ${lines.length}`);
  for (const line of lines) {
    const e = EXPECTED[op][line.id];
    ok(!!e, `${op} 未知の路線 ${line.id}`);
    if (!e) continue;
    ok(line.stations.length === e[0], `${op}/${line.id} 駅数 ${line.stations.length} != ${e[0]}`);
    ok(line.stations[0][1] === e[1] && line.stations.at(-1)[1] === e[2],
      `${op}/${line.id} 端点 ${line.stations[0][1]}..${line.stations.at(-1)[1]}`);
    ok(line.numScope === op, `${op}/${line.id} numScope ${line.numScope}`);
    const seen = new Set();
    for (const st of line.stations) {
      stations++;
      ok(!seen.has(st[0]), `${op}/${line.id} 駅id重複 ${st[0]}`);
      seen.add(st[0]);
      ok(!!STATION_EN[st[2]], `英語駅名なし ${st[2]}`);
    }
    ok(!!LINE_EN[line.name], `英語路線名なし ${line.name}`);
  }
}
console.log(`kansai-private stations=${stations}`);

/* ナンバリング画像: 路線記号は画像、南海NK01〜45系はCommons画像、
   その他駅は自前描画削除済みでテキストバッジ */
const numberingSrc = fs.readdirSync(root).filter((f) => /^(?:other|west)-numbering-data-\d+\.js$/.test(f)).sort((a, b) => a.localeCompare(b, undefined, { numeric: true })).map((f) => fs.readFileSync(path.join(root, f), 'utf8')).join('\n');
const windowObj = {};
eval(numberingSrc.replaceAll('window.', 'windowObj.'));
const NUMBERING = windowObj.OTHER_NUMBERING;
let missing = 0;
for (const [op, lines] of Object.entries(ALL)) {
  ok(!!NUMBERING[op]?.[lines[0]?.symbol], `${op} 路線記号画像なし`);
  for (const line of lines) {
    for (const st of line.stations) {
      const scope = st[5] || line.numScope;
      const expectImg = scope === 'nankai' && /^NK(0[1-9]|[1-3][0-9]|4[0-5])(-\d+)?$/.test(st[1]);
      if (expectImg && !NUMBERING[scope]?.[st[1]]) { missing++; failures.push(`南海Commons画像なし ${scope}/${st[1]}`); }
      if (!expectImg && NUMBERING[scope]?.[st[1]]) { missing++; failures.push(`自前画像が残存 ${scope}/${st[1]}`); }
    }
  }
}
for (const code of ['SY01', 'SY07', 'SY40', 'SY43']) {
  ok(!NUMBERING.sanyo?.[code], `sanyo 自前画像が残存 ${code}`);
}
ok(!!NUMBERING.sanyo?.SY, 'sanyo 路線記号画像なし');
console.log(`numbering images missing=${missing}`);
/* 阪神行先表: 神戸電鉄KB含め全行先が番号+スコープ画像を持つ（無表示・テキスト化防止） */
let destMissing = 0;
for (const [code, v] of Object.entries(HANSHIN_DEST)) {
  if (!v[1]) { destMissing++; failures.push(`阪神行先番号なし ${code} ${v[0]}`); }
}
ok(HANSHIN_DEST['-2129']?.[1] === 'KB29', `阪神三田行がKB29でない: ${JSON.stringify(HANSHIN_DEST['-2129'])}`);
console.log(`hanshin dest images missing=${destMissing}`);

/* 阪急正規化（2026-12-21 実データ形） */
const hk = hankyuTrains({
  1: { positions: [{ operation_number: '1211', destination: '新開地',
    from_station: 1, to_station: null, line_destination_id: 33, delay: 0,
    is_display_delay: true, train_kind_name: '特急', direction: 1, track_number: 8 }] },
  9: { positions: [{ operation_number: '12016', destination: '京都河原町',
    from_station: 50, to_station: null, line_destination_id: 342, delay: 2,
    is_display_delay: true, train_kind_name: '特急', direction: 1, track_number: 2 }] },
  4: { positions: [{ operation_number: '12078', destination: '今津',
    from_station: 5, to_station: null, line_destination_id: 10, delay: 0,
    is_display_delay: true, train_kind_name: '普通', direction: 1, track_number: 5 }] },
}, async () => ({ train: { train_timetable: [
  { time: '12:43', time_real: '12:45', station_name: '十三' },
  { time: null, time_real: null, station_name: '南方' }] } }));
ok(hk.length === 3, `hankyu 正規化件数 ${hk.length}`);
ok(hk[0].destNum === 'HS36' && hk[0].destNumScope === 'hanshin' && hk[0].up === false
  && hk[0].platform === '8', 'hankyu 新開地行き直通先記号');
ok(hk[1].up === true && hk[1].routeEndIdx === 2 && hk[1].delay === 2,
  'hankyu 千里線京都行き分岐');
ok(hk[2].up === true && hk[2].posByLine.imazu === 2, 'hankyu 今津線上下境界');
const hkStops = await hk[0].stopsLoader();
ok(hkStops[0].time === '12:45' && hkStops[0].plan === '12:43'
  && hkStops[1].passing === true, 'hankyu 停車駅時刻');

/* 阪神正規化 */
const hs = hanshinTrains({ trninf: [
  { code: '17', order: '1', no: '3', typ: '2', bnd: '144', car: '6', pos: '1',
    stp: '西九条、九条', dly: '0' },
  { code: '71', order: '1', no: '2', typ: '25', bnd: '173', car: '8', pos: '0',
    stp: '高速神戸、花隈', dly: '1' },
  { code: '269', order: '1', no: '4', typ: '16', bnd: '115', car: '6', pos: '0',
    stp: '新開地', dly: '0' },
  { code: '286', order: '1', no: '0', typ: '6', bnd: '9', car: '6', pos: '1',
    stp: '各駅に停車します', dly: '0' },
] });
ok(hs.length === 5, `hanshin 正規化件数 ${hs.length} (尼崎は両画面)`);
const hsNara = hs.filter((t) => t.dest === '近鉄奈良');
ok(hsNara.length === 2 && hsNara[0].destNum === 'A28'
  && hsNara[0].destNumScope === 'kintetsu' && hsNara[0].routeEndIdx === 8,
  'hanshin 近鉄直通・分岐');
const hsHankyu = hs.find((t) => t.destNumScope === 'hankyu');
ok(hsHankyu?.destNum === 'HK01' && hsHankyu.routeEndIdx === 31 && hsHankyu.cars === 8,
  'hanshin 阪急直通');
const hsSanyo = hs.find((t) => t.dest === '山陽姫路');
ok(hsSanyo?.destNum === 'SY43' && hsSanyo.destNumScope === 'sanyo'
  && hsSanyo.posByLine.hon === 34, 'hanshin 山陽直通');
/* 阪神は公式 stp（停車駅案内文）から停車駅を時刻なしで出す（2026-12-21） */
ok(hs.every((t) => typeof t.stopsLoader === 'function'), 'hanshin 停車駅ローダーあり');
const hsStops = await hsNara[0].stopsLoader();
ok(hsStops.map((x) => x.name).join('、') === '西九条、九条、近鉄奈良'
  && hsStops.every((x) => !x.time), `hanshin stp展開 ${JSON.stringify(hsStops)}`);
const hsLocal = hs.find((t) => t.dest === '尼崎' && t.posByLine.namba != null);
const hsLocalStops = await hsLocal.stopsLoader();
ok(hsLocalStops.at(-1).name === '尼崎' && hsLocalStops.length >= 2
  && hsLocalStops.every((x) => !x.time),
  `hanshin 各駅展開 ${JSON.stringify(hsLocalStops.map((x) => x.name))}`);

/* 南海正規化 */
const nk = nankaiTrains({ trains: [
  { station_id: 76, next_station_id: 42, direction: 'up', train_kind_id: 11,
    delay: 0, train_number: '2154', train_length_id: 8,
    destination_station_id: 1, line_id: 1 },
  { station_id: 154, next_station_id: null, direction: 'up', train_kind_id: 45,
    delay: 0, train_number: '3230', train_length_id: 8,
    destination_station_id: 1, line_id: 2 },
  { station_id: 141, next_station_id: 98, direction: 'down', train_kind_id: 18,
    delay: 0, train_number: '5027', train_length_id: 2,
    destination_station_id: 6, line_id: 8 },
  { station_id: 76, next_station_id: null, direction: 'up', train_kind_id: 0,
    delay: 0, train_number: '0088', train_length_id: 0,
    destination_station_id: 0, line_id: 1 },
] }, async () => ({ station_infos: [
  { station_name: '泉佐野', stop_or_pass: '停車',
    arrival_time: '13:00', departure_time: '13:01' }] }));
ok(nk.length === 3, `nankai 正規化件数 ${nk.length} (kind0除外)`);
ok(nk[0].posByLine.airport === 0.5 && nk[0].posByLine.nankai === undefined
  && nk[0].type === '空港急行', 'nankai 空港線分岐位置');
ok(nk[1].type === '区間急行' && nk[1].posByLine.senboku === 3, 'nankai 泉北線');
ok(nk[2].type === '普通' && nk[2].dest === '岸里玉出'
  && nk[2].posByLine.shiomibashi === 4.5, 'nankai 汐見橋線');
const nkStops = await nk[0].stopsLoader();
ok(nkStops[0].num === 'NK30' && nkStops[0].time === '13:01', 'nankai 停車駅時刻');

/* Workerルート定義（秘密値はコードに無いこと） */
const workerSrc = fs.readFileSync(path.join(root, 'worker.js'), 'utf8');
for (const frag of ['handleHankyu', 'HANKYU_AUTH_TOKEN',
  'handleHanshin', 'ikisaki_', 'handleNankai',
  'api-service.nankaiapp.com/api/v1/diagram/',
  'sanyo: "https://unkou.sanyo-railway.co.jp']) {
  ok(workerSrc.includes(frag), `worker 定義なし ${frag}`);
}
const engineSrc = fs.readFileSync(path.join(root, 'app/src/engine.js'), 'utf8');
for (const op of ['hankyu', 'hanshin', 'nankai']) {
  ok(engineSrc.includes(`GEN_DATA.${op}=`), `engine 登録なし ${op}`);
  ok(engineSrc.includes(`id:"${op}"`), `engine カードなし ${op}`);
}

if (failures.length) {
  console.error('FAIL\n' + failures.join('\n'));
  process.exit(1);
}
console.log('kansai-private ok');
