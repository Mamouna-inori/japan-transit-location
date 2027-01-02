/* 全国追加事業者（2026-12-23 実測）の路線・駅マスタと在線正規化。
   駅タプルは他事業者と同形 [id, ナンバリング, 駅名, 区間色, 区間名]。
   ナンバリング画像が無い記号はテキストバッジ／路線色正方形に落ちる。
   取得経路の実測根拠は README「全国追加事業者」参照。 */

/* ===== 江ノ島電鉄 =====
   公式 https://www.enoden-location.jp/Home/TrainList?mode=1
   （Referer必須・CORSなし→Worker /enoden/trains 中継）。
   point_y は約61.5px刻みグリッド（偶数スロット=駅、奇数=駅間）。
   行先・種別・遅延は公式データに無い。
   main/sub は編成単位の車両情報（no=編成識別番号、type=形式）。
   公式JSの前後判定から main=藤沢方編成、sub=鎌倉方編成（併結時のみ）。
   形式は公式データそのまま表示し、無い場合は推測しない。

   時刻表照合（2027-01-02）: 公式データの retsuBng は時刻表の列車番号と
   一致する（実測: 22:50時点で 343=藤沢22:24発が七里ヶ浜〜稲村ヶ崎間、
   344=鎌倉22:39発が稲村ヶ崎、345=藤沢22:50発が藤沢）。
   下記時刻表は全日共通ダイヤ（2025-03-15修正分。藤沢発5:36〜23:42、
   鎌倉発5:20〜23:38、日中14分間隔、途中止まりは江ノ島・極楽寺）を
   列車番号ごとに保持する。照合は番号一致に加え、現在位置と所定位置の
   時刻差が±12分以内の場合だけ行先・時刻を「推定」として出す。
   合わない場合（遅延・臨時ダイヤ・時刻表改正後など）は従来どおり
   「○○方面行」のみとし、推測表示しない。 */
const ENODEN_STATIONS=["藤沢","石上","柳小路","鵠沼","湘南海岸公園","江ノ島",
 "腰越","鎌倉高校前","七里ヶ浜","稲村ヶ崎","極楽寺","長谷","由比ヶ浜",
 "和田塚","鎌倉"];
export const ENODEN_LINES=[{id:"enoden",name:"江ノ島電鉄線",symbol:"EN",
 color:"#009944",stations:ENODEN_STATIONS.map((n,i)=>
  ["EN"+String(i+1).padStart(2,"0"),"EN"+String(i+1).padStart(2,"0"),n,
   "#009944","江ノ島電鉄線"])}];
/* 時刻表: [列車番号, 始発駅index, 始発時刻(分), 各駅オフセット(分,駅index順。
   null=運転なし)]。時刻は発時刻（終着駅は着時刻）。 */
const EN_DOWN_REG=[0,1,3,5,8,13,15,17,20,27,30,33,35,36,37];
const EN_UP_REG=[37,36,34,33,29,28,22,20,16,13,7,4,3,1,0];
function enTrip(no,fromIdx,startMin,offsets){
 return{no:String(no),up:fromIdx>7,fromIdx,
  stops:offsets.map((o,i)=>o==null?null:{idx:i,min:startMin+o})
   .filter(Boolean)
   .sort((a,b)=>fromIdx>7?b.idx-a.idx:a.idx-b.idx)};}
const ENODEN_TRIPS=[];
{const H=(h,m)=>h*60+m;
 /* 下り（鎌倉方面・奇数） */
 ENODEN_TRIPS.push(enTrip(81,5,H(5,10),
  [null,null,null,null,null,0,2,4,7,12,14,16,18,19,21]));
 ENODEN_TRIPS.push(enTrip(83,5,H(5,23),
  [null,null,null,null,null,0,2,4,7,13,16,18,20,21,23]));
 for(let no=201;no<=333;no+=2)
  ENODEN_TRIPS.push(enTrip(no,0,H(5,36)+14*((no-201)/2),EN_DOWN_REG));
 ENODEN_TRIPS.push(enTrip(71,0,H(21,14),
  [0,1,3,5,8,13,15,17,20,25,27,null,null,null,null]));
 for(let no=335;no<=339;no+=2)
  ENODEN_TRIPS.push(enTrip(no,0,H(21,28)+14*((no-335)/2),EN_DOWN_REG));
 ENODEN_TRIPS.push(enTrip(341,0,H(22,10),
  [0,1,3,5,8,13,15,17,20,28,30,34,35,37,38]));
 ENODEN_TRIPS.push(enTrip(343,0,H(22,24),
  [0,1,3,5,8,11,14,16,19,26,28,31,32,34,35]));
 ENODEN_TRIPS.push(enTrip(345,0,H(22,50),
  [0,1,3,5,8,13,15,17,20,26,29,32,33,35,36]));
 ENODEN_TRIPS.push(enTrip(347,0,H(23,16),
  [0,1,3,5,8,11,14,16,19,23,25,28,29,31,32]));
 ENODEN_TRIPS.push(enTrip(11,0,H(23,42),
  [0,1,3,5,8,10,null,null,null,null,null,null,null,null,null]));
 /* 上り（藤沢方面・偶数） */
 ENODEN_TRIPS.push(enTrip(10,5,H(5,15),
  [9,7,6,4,1,0,null,null,null,null,null,null,null,null,null]));
 ENODEN_TRIPS.push(enTrip(12,5,H(5,36),
  [9,8,6,5,1,0,null,null,null,null,null,null,null,null,null]));
 ENODEN_TRIPS.push(enTrip(200,14,H(5,20),
  [39,38,36,35,31,30,24,22,19,16,9,7,3,1,0]));
 ENODEN_TRIPS.push(enTrip(202,14,H(5,34),
  [39,38,36,35,31,30,23,21,18,15,9,7,3,1,0]));
 for(let no=204;no<=340;no+=2)
  ENODEN_TRIPS.push(enTrip(no,14,H(5,50)+14*((no-204)/2),EN_UP_REG));
 ENODEN_TRIPS.push(enTrip(342,14,H(22,10),
  [35,34,32,31,27,26,22,20,16,13,7,5,3,1,0]));
 ENODEN_TRIPS.push(enTrip(80,14,H(22,24),
  [null,null,null,null,null,23,21,18,15,11,7,5,3,1,0]));
 ENODEN_TRIPS.push(enTrip(344,14,H(22,39),
  [33,31,30,28,25,23,20,18,15,11,7,5,3,1,0]));
 ENODEN_TRIPS.push(enTrip(346,14,H(23,5),
  [33,31,30,28,25,23,19,17,14,11,7,5,3,1,0]));
 ENODEN_TRIPS.push(enTrip(82,14,H(23,38),
  [null,null,null,null,null,22,20,18,15,11,8,6,3,1,0]));}
const ENODEN_TRIP_BY_NO=new Map(ENODEN_TRIPS.map(t=>[t.no,t]));
const enFmt=min=>String(Math.floor(min/60)%24).padStart(2,"0")+":"+
 String(min%60).padStart(2,"0");
export function enodenTripStops(no){
 const trip=ENODEN_TRIP_BY_NO.get(String(no||"").trim());
 if(!trip)return null;
 return trip.stops.map(s=>({name:ENODEN_STATIONS[s.idx],
  num:"EN"+String(s.idx+1).padStart(2,"0"),
  time:enFmt(s.min),plan:enFmt(s.min),passing:false}));}
/* 発車案内補完用: 当駅・当方向の全列車（終電まで網羅） */
export function enodenTimetableEntries(stIdx,dir){
 const up=dir==="up";
 return ENODEN_TRIPS.filter(t=>t.up===up).flatMap(t=>{
  const i=t.stops.findIndex(s=>s.idx===stIdx);
  if(i<0||i===t.stops.length-1)return[];
  return[{time:enFmt(t.stops[i].min),type:"普通",
   dest:ENODEN_STATIONS[t.stops[t.stops.length-1].idx],
   no:t.no,platform:"",fromName:i===0?"__START__":""}];})
  .sort((a,b)=>a.time.localeCompare(b.time));}
/* 番号＋現在位置＋現在時刻で照合できた場合だけ trip を返す */
function enodenMatchTrip(no,up,idx,nowMin){
 const trip=ENODEN_TRIP_BY_NO.get(String(no||"").trim());
 if(!trip||trip.up!==up)return null;
 /* 現在位置（駅index、小数=駅間）に対応する所定時刻を補間し、
    現在時刻との差が±12分以内なら同一列車とみなす */
 const stops=trip.stops;
 let sched=null;
 for(let i=0;i<stops.length;i++){
  const a=stops[i],b=stops[i+1];
  if(!b){if(Math.abs(idx-a.idx)<=0.51)sched=a.min;break;}
  const lo=Math.min(a.idx,b.idx),hi=Math.max(a.idx,b.idx);
  if(idx>=lo-0.01&&idx<=hi+0.01){
   sched=a.min+(b.min-a.min)*Math.abs(idx-a.idx)/Math.abs(b.idx-a.idx);
   break;}}
 if(sched==null)return null;
 /* 深夜0時台は前日ダイヤの24時台として比べる */
 const now=nowMin<180?nowMin+1440:nowMin;
 return Math.abs(now-sched)<=12?trip:null;}
export function enodenTrains(data,nowMin){
 const list=Array.isArray(data)?data:[];
 const now=nowMin!=null?nowMin:
  (()=>{const d=new Date(Date.now()+9*3600*1000);
   return d.getUTCHours()*60+d.getUTCMinutes();})();
 return list.slice(1).filter(r=>r&&r.retsuBng).map(r=>{
  const slot=Math.round(((+r.point_y||44)-44)/61.54);
  const idx=Math.max(0,Math.min(14,slot/2));
  const up=+r.usF===1;
  const no=String(r.retsuBng).trim();
  const trip=enodenMatchTrip(no,up,idx,now);
  const formations=[["藤沢方",r.main],["鎌倉方",r.sub]]
   .filter(([,v])=>v&&/^\d+$/.test(String(v.type||"").trim()))
   .map(([side,v])=>({side,no:String(v.no||"").trim(),
    type:String(v.type).trim()}));
  const vehicleLabel=formations.map(f=>f.type+"形").join("＋");
  const vehicleDetail=formations.map(f=>
   f.side+" "+f.type+"形"+(f.no?"（"+f.no+"F）":"")).join("・");
  const destIdx=trip?trip.stops[trip.stops.length-1].idx:null;
  return{originOp:"enoden",key:"enoden_"+no,
   no,type:"普通",
   dest:trip?ENODEN_STATIONS[destIdx]:(up?"藤沢方面":"鎌倉方面"),
   destEstimated:!!trip,
   fromName:trip?ENODEN_STATIONS[trip.fromIdx]:"",
   /* 併結なしでも sub は {no:null,type:null} で来る（2027-01-02実測:
      346列車 main 501/sub 空で4両表示になっていた）。
      両数は有効な編成数×2で決め、編成不明なら推測しない */
   delay:0,cars:formations.length?formations.length*2:null,up,
   formations,vehicleLabel,vehicleDetail,
   pos:{lineId:"enoden",idx},
   note:trip
    ?"行先・時刻は列車番号と現在位置から時刻表と照合した推定です"
    :"公式データに行先が無いため、進行方向の方面で表示しています",
   raw:r,
   stopsLoader:trip?async()=>enodenTripStops(no):null};});}

/* ===== 東京さくらトラム（都電荒川線） =====
   ODPT公開API api-public.odpt.org（キー不要・CORS *・CC BY 4.0）。
   位置は直近停留場のみ（toStation常時null）、遅延・両数なし。 */
const SAKURA_STATIONS=[["Minowabashi","三ノ輪橋"],["ArakawaIcchumae","荒川一中前"],
 ["ArakawaKuyakushomae","荒川区役所前"],["ArakawaNichome","荒川二丁目"],
 ["ArakawaNanachome","荒川七丁目"],["MachiyaEkimae","町屋駅前"],
 ["MachiyaNichome","町屋二丁目"],["HigashiOguSanchome","東尾久三丁目"],
 ["Kumanomae","熊野前"],["Miyanomae","宮ノ前"],["Odai","小台"],
 ["ArakawaYuenchimae","荒川遊園地前"],["ArakawaShakomae","荒川車庫前"],
 ["Kajiwara","梶原"],["Sakaecho","栄町"],["OjiEkimae","王子駅前"],
 ["Asukayama","飛鳥山"],["TakinogawaIcchome","滝野川一丁目"],
 ["NishigaharaYonchome","西ヶ原四丁目"],["ShinKoshinzuka","新庚申塚"],
 ["Koshinzuka","庚申塚"],["SugamoShinden","巣鴨新田"],["OtsukaEkimae","大塚駅前"],
 ["Mukohara","向原"],["HigashiIkebukuroYonchome","東池袋四丁目"],
 ["TodenZoshigaya","都電雑司ヶ谷"],["Kishimojinmae","鬼子母神前"],
 ["Gakushuinshita","学習院下"],["Omokagebashi","面影橋"],["Waseda","早稲田"]];
export const SAKURA_LINES=[{id:"arakawa",name:"東京さくらトラム（都電荒川線）",
 symbol:"SA",color:"#e6007e",stations:SAKURA_STATIONS.map(([id,n],i)=>
  [id,"SA"+String(i+1).padStart(2,"0"),n,"#e6007e","都電荒川線"])}];
const SAKURA_NAME_BY_ID=Object.fromEntries(SAKURA_STATIONS);
function sakuraStationName(odptId){
 const key=String(odptId||"").split(".").pop();
 return SAKURA_NAME_BY_ID[key]||"";}
export function sakuraTrains(data){
 return (Array.isArray(data)?data:[]).map((r,i)=>{
  const fromName=sakuraStationName(r["odpt:fromStation"]);
  const dest=sakuraStationName((r["odpt:destinationStation"]||[])[0]);
  const dir=String(r["odpt:railDirection"]||"");
  const up=/Minowabashi/.test(dir);
  const idx=SAKURA_STATIONS.findIndex(([,n])=>n===fromName);
  if(idx<0)return null;
  return{originOp:"sakura",key:"sakura_"+(r["odpt:trainNumber"]||i),
   no:"",tripId:r["odpt:trainNumber"]||"",type:"普通",dest,delay:0,cars:null,up,
   pos:{lineId:"arakawa",idx},fromName,
   note:"位置は直近の停留場です（停留場間の走行状況は公式データにありません）",
   raw:r,stopsLoader:null};}).filter(Boolean);}

/* ===== IGRいわて銀河鉄道 =====
   ジョルダンMovEasy https://igr.jorudan.biz/contents/realtime_info.json
   （CORSなし→Worker /igr/trains でja抽出して中継）。
   列車ごとの停車駅時刻表（定刻・見込・通過済）まで内蔵。 */
const IGR_STATIONS=["盛岡","青山","厨川","巣子","滝沢","渋民","好摩","岩手川口",
 "いわて沼宮内","御堂","奥中山高原","小繋","小鳥谷","一戸","二戸","斗米",
 "金田一温泉","目時"];
export const IGR_LINES=[{id:"igr",name:"いわて銀河鉄道線",symbol:"",
 color:"#e60012",stations:IGR_STATIONS.map((n,i)=>
  ["igr"+i,"",n,"#e60012","いわて銀河鉄道線"])}];
export function igrTrains(data){
 const out=[];
 for(const slot of data?.datas||[]){
  const label=String(slot.disp_name||"");
  const parts=label.split(/[～〜]/).map(s=>s.trim());
  const idxOf=n=>IGR_STATIONS.indexOf(n);
  let idx=null;
  if(parts.length===2&&idxOf(parts[0])>=0&&idxOf(parts[1])>=0)
   idx=(idxOf(parts[0])+idxOf(parts[1]))/2;
  else if(idxOf(label)>=0)idx=idxOf(label);
  if(idx==null)continue;
  for(const r of slot.datas||[]){
   const up=+slot.direction===0;
   out.push({originOp:"igr",key:"igr_"+(r.line_no||label),
    no:r.line_no||"",type:r.type||"普通",
    dest:String(r.dest||"").replace(/行$/,""),
    delay:+r.delay||0,cars:null,up,
    pos:{lineId:"igr",idx},fromName:label,raw:r,
    stopsLoader:async()=>(r.stations||[]).map(s=>({
     name:s.name,time:s.depDely||s.arrDely||s.dep||s.arr||"",
     plan:(s.depDely&&s.depDely!==s.dep)?s.dep:"",
     passing:false,passed:!!s.passed})).filter(s=>s.name)});}}
 return out;}

/* ===== 青い森鉄道 =====
   公式SVG http://aoimoriunkou.xsrv.jp/aoi_jp.svg（httpのみ・CORSなし→
   Worker /aoimori/trains で取得・パースしてJSON化）。
   スロットは主要11駅のみで粗い。区間スロットは主要駅間の中点に置く。 */
const AOIMORI_STATIONS=["青森","筒井","東青森","小柳","矢田前","野内","浅虫温泉",
 "西平内","小湊","清水川","狩場沢","野辺地","千曳","乙供","上北町","小川原",
 "三沢","向山","陸奥市川","下田","八戸","北高岩","苫米地","剣吉","諏訪ノ平",
 "三戸","目時"];
export const AOIMORI_LINES=[{id:"aoimori",name:"青い森鉄道線",symbol:"",
 color:"#0068b7",stations:AOIMORI_STATIONS.map((n,i)=>
  ["aoi"+i,"",n,"#0068b7","青い森鉄道線"])}];
/* スロット番号→駅index（主要駅・主要駅間中点） */
const AOIMORI_SLOT_IDX={1:0,2:1,3:2,4:4,5:6,6:7,7:8,8:9.5,9:11,10:12.5,
 11:14,12:15,13:16,14:17.5,15:19,16:19.5,17:20,18:20.5,19:21,20:23,21:25};
export function aoimoriTrains(data){
 return (data?.trains||[]).map((r,i)=>{
  const idx=AOIMORI_SLOT_IDX[+r.slot];
  if(idx==null)return null;
  return{originOp:"aoimori",key:"aoimori_"+i+"_"+r.slot+"_"+(r.up?"u":"d"),
   no:"",type:r.type||"普通",
   dest:String(r.dest||"").replace(/(行き|行)$/,""),
   delay:+r.delay||0,cars:null,up:!!r.up,
   pos:{lineId:"aoimori",idx},fromName:r.label||"",
   note:"位置は主要駅間単位の公式表示です（中間駅の通過は分かりません）",
   raw:r,stopsLoader:null};}).filter(Boolean);}

/* ===== 共通ヘルパー（2026-12-23 全国追加 第2弾） ===== */
function mkLine(id,name,symbol,color,names,section,codes,numScope){
 return{id,name,symbol,color,numScope:numScope||"",stations:names.map((n,i)=>
  [id+i,codes?codes[i]||"":"",n,color,section||name])};}
function odptStationName(id,map){
 const key=String(id||"").split(".").pop().replace(/-/g,"").toLowerCase();
 return map[key]||"";}
function nameMap(pairs){const m={};
 for(const[k,v]of pairs)m[k.replace(/-/g,"").toLowerCase()]=v;return m;}

/* ===== IRいしかわ鉄道 =====
   公式ODPT風JSON（認証不要・CORS遮断→Worker /irishikawa/trains 中継）。
   停車中は toStation が文字列 "null"。遅延は文字列・分。 */
const IR_STATIONS=[["Daishoji","大聖寺"],["Kagaonsen","加賀温泉"],
 ["Iburihashi","動橋"],["Awazu","粟津"],["Komatsu","小松"],["Meiho","明峰"],
 ["Nomi-Neagari","能美根上"],["Komaiko","小舞子"],["Mikawa","美川"],
 ["Kaga-Kasama","加賀笠間"],["Nishi-Matto","西松任"],["Matto","松任"],
 ["Nonoichi","野々市"],["Nishi-Kanazawa","西金沢"],["Kanazawa","金沢"],
 ["Higashi-Kanazawa","東金沢"],["Morimoto","森本"],["Tsubata","津幡"],
 ["Kurikara","倶利伽羅"]];
export const IR_LINES=[mkLine("irishikawa","IRいしかわ鉄道線","","#e60012",
 IR_STATIONS.map(x=>x[1]),null,IR_STATIONS.map((_,i)=>String(i+1)))];
const IR_NAME=nameMap([...IR_STATIONS,
 ["Fukui","福井"],["Tsuruga","敦賀"],["Takefu","武生"],["Sabae","鯖江"],
 ["Awaraonsen","芦原温泉"],["Isurugi","石動"],["Takaoka","高岡"],
 ["Toyama","富山"],["Tomari","泊"],["Nanao","七尾"],["Wakuraonsen","和倉温泉"],
 ["Hakui","羽咋"],["Naoetsu","直江津"],["Kurobe","黒部"],["Uozu","魚津"]]);
const IR_TYPE={Local:"普通",Rapid:"快速",LocalRapid:"区間快速",
 SpecialRapid:"新快速",Express:"急行",LimitedExpress:"特急",Extra:"臨時"};
export function irTrains(data){
 const names=IR_STATIONS.map(x=>x[1]);
 return (Array.isArray(data)?data:[]).map(r=>{
  const from=odptStationName(r["odpt:fromStation"],IR_NAME);
  const toRaw=r["odpt:toStation"];
  const to=(!toRaw||toRaw==="null")?"":odptStationName(toRaw,IR_NAME);
  const fi=names.indexOf(from),ti=to?names.indexOf(to):-1;
  if(fi<0)return null;
  const up=/Fukui/.test(String(r["odpt:railDirection"]||""));
  const typeKey=String(r["odpt:trainType"]||"").split(".").pop();
  return{originOp:"irishikawa",key:"ir_"+r["odpt:trainNumber"],
   no:String(r["odpt:trainNumber"]||"").replace(/^0+/,""),
   type:IR_TYPE[typeKey]||"普通",
   dest:odptStationName(r["odpt:terminalStation"],IR_NAME),
   delay:parseInt(r["odpt:delay"],10)||0,cars:null,up,
   pos:{lineId:"irishikawa",idx:ti>=0?(fi+ti)/2:fi},
   fromName:from,raw:r,stopsLoader:null};}).filter(Boolean);}

/* ===== あいの風とやま鉄道 =====
   公式「あいトレ」JSON（認証不要・CORS反射・キャッシュバスター必須）。
   鮮度再測 2026-12-23: バスター付きで7〜26秒古い＝実質リアルタイム。
   遅延は秒（公式換算: 180秒未満は無表示、以降ほぼ60秒刻み）。 */
const AINO_STATIONS=[["Isurugi","石動"],["Fukuoka","福岡"],
 ["NishiTakaoka","西高岡"],["TakaokaYabunami","高岡やぶなみ"],
 ["Takaoka","高岡"],["EtchuDaimon","越中大門"],["Kosugi","小杉"],
 ["Kureha","呉羽"],["Toyama","富山"],["ShinToyamaguchi","新富山口"],
 ["HigashiToyama","東富山"],["Mizuhashi","水橋"],["Namerikawa","滑川"],
 ["HigashiNamerikawa","東滑川"],["Uozu","魚津"],["Kurobe","黒部"],
 ["Ikuji","生地"],["NishiNyuzen","西入善"],["Nyuzen","入善"],
 ["Tomari","泊"],["EtchuMiyazaki","越中宮崎"]];
export const AINO_LINES=[mkLine("ainokaze","あいの風とやま鉄道線","","#009944",
 AINO_STATIONS.map(x=>x[1]))];
const AINO_NAME=nameMap([...AINO_STATIONS,
 ["Kanazawa","金沢"],["HigashiKanazawa","東金沢"],["Morimoto","森本"],
 ["Tsubata","津幡"],["Kurikara","倶利伽羅"],["Ichiburi","市振"],
 ["Oyashirazu","親不知"],["Omi","青海"],["Itoigawa","糸魚川"],
 ["Naoetsu","直江津"],["Fukui","福井"]]);
export function ainokazeDelayMin(sec){
 sec=+sec||0;if(sec<180)return 0;
 if(sec>=3840)return 60;
 const table=[[180,3],[230,4],[290,5],[350,6],[410,7],[470,8],[530,9],
  [590,10],[840,15],[1140,20],[1440,25],[1740,30],[2040,35],[2340,40],
  [2640,45],[2940,50],[3240,55],[3540,60]];
 let m=3;for(const[t,v]of table)if(sec>=t)m=v;return m;}
export function ainokazeTrains(data){
 let list=data?.result?.data;
 if(typeof list==="string"){try{list=JSON.parse(list);}catch{list=[];}}
 const names=AINO_STATIONS.map(x=>x[1]);
 return (Array.isArray(list)?list:[]).map(r=>{
  const from=odptStationName(r["odpt:fromStation"],AINO_NAME);
  const to=r["odpt:toStation"]?odptStationName(r["odpt:toStation"],AINO_NAME):"";
  const fi=names.indexOf(from),ti=to?names.indexOf(to):-1;
  if(fi<0)return null;
  const up=/金沢/.test(String(r["odpt:railDirection"]||""));
  const type=String(r["odpt:trainType"]||"各停").replace(/^各停$/,"普通");
  return{originOp:"ainokaze",key:"aino_"+r["odpt:trainNumber"],
   no:String(r["odpt:trainNumber"]||"").replace(/^F0*/,""),
   type,dest:odptStationName(r["odpt:terminalStation"],AINO_NAME),
   delay:ainokazeDelayMin(r["odpt:delay"]),cars:null,up,
   pos:{lineId:"ainokaze",idx:ti>=0?(fi+ti)/2:fi},
   fromName:from,raw:r,stopsLoader:null};}).filter(Boolean);}

/* ===== ハピラインふくい =====
   公式「ハピラインNAVI」traffic_info.json（CORSなし想定→Worker中継）。
   場所ID: E{code}U/D=駅停車、U{code}/D{code}=駅間（code側の駅を出た区間
   と解釈。ライブ検証で確認する）。種別 1普通/2快速/5区間快速、
   遅延は分（5分未満は公式無表示）。 */
const HAPI_STATIONS=[[101,"敦賀"],[102,"南今庄"],[103,"今庄"],[104,"湯尾"],
 [105,"南条"],[106,"王子保"],[107,"しきぶ"],[108,"武生"],[109,"鯖江"],
 [110,"北鯖江"],[111,"大土呂"],[112,"越前花堂"],[114,"福井"],[116,"森田"],
 [117,"春江"],[118,"丸岡"],[119,"芦原温泉"],[120,"細呂木"],[121,"牛ノ谷"],
 [122,"大聖寺"]];
export const HAPI_LINES=[mkLine("hapiline","ハピラインふくい線","","#00a0e9",
 HAPI_STATIONS.map(x=>x[1]))];
const HAPI_DEST={101:"敦賀",102:"南今庄",103:"今庄",104:"湯尾",105:"南条",
 106:"王子保",107:"しきぶ",108:"武生",109:"鯖江",110:"北鯖江",111:"大土呂",
 112:"越前花堂",114:"福井",116:"森田",117:"春江",118:"丸岡",119:"芦原温泉",
 120:"細呂木",121:"牛ノ谷",122:"大聖寺",201:"加賀温泉",214:"金沢",
 219:"倶利伽羅",309:"富山",422:"九頭竜湖",523:"西敦賀"};
const HAPI_TYPE={"1":"普通","2":"快速","5":"区間快速"};
export function hapilineTrains(data){
 const idxByCode=new Map(HAPI_STATIONS.map(([c],i)=>[c,i]));
 const out=[];
 for(const slot of[...(data?.TS||[]),...(data?.EK||[])]){
  const m=String(slot.id||"").match(/^(E)?(\d+)([UD])$|^([UD])(\d+)$/);
  if(!m)continue;
  const stopped=!!m[1];
  const code=+(m[2]||m[5]);
  const dir=m[3]||m[4];
  const base=idxByCode.get(code);
  if(base==null)continue;
  const up=dir==="U";
  const idx=stopped?base:base+(up?-0.5:0.5);
  for(const r of slot.tr||[]){
   const type=HAPI_TYPE[String(r.sy)];
   if(!type)continue;
   out.push({originOp:"hapiline",key:"hapi_"+r.no,no:String(r.no||""),
    type,dest:HAPI_DEST[+r.ik]||"",delay:+r.dl||0,cars:null,up,
    pos:{lineId:"hapiline",idx},raw:r,stopsLoader:null});}}
 return out;}

/* ===== えちごトキめき鉄道 =====
   公式POST API（認証不要・CORS *）。位置は時刻表補間（公式提供だが
   実測位置ではない）ため注記する。遅延は分。 */
const TOKI_HISUI=[["8d41185d-27c3-49b5-9f6c-ae553d2bc5b8","市振"],
 ["5806c5a8-53a3-4fd3-8b61-f9214f02f437","親不知"],
 ["ee614f9d-fd2c-4781-b87d-c63b76bb6152","青海"],
 ["94fd3d39-f10c-457b-b254-cc2953b20cb4","糸魚川"],
 ["0eb28725-7471-4759-a0f1-717a4619e260","えちご押上ひすい海岸"],
 ["7154751f-a745-4c07-9ce7-5e1fa6e2124a","梶屋敷"],
 ["a4462b3f-ac7e-4da0-bbb9-068dd79beec2","浦本"],
 ["a4b3a210-0b5a-44f6-bbbd-a8ad43d0edf4","能生"],
 ["6992170d-e503-4892-ba78-7b0d043084ae","筒石"],
 ["68d4e256-2c4a-4f90-9d03-105b26b15975","名立"],
 ["da7d4514-ba4d-445c-a418-e12863a906c0","有間川"],
 ["7deec5ef-b9be-4596-b959-54cd7203d6e3","谷浜"],
 ["375265ea-9996-409c-9c9a-1220b04b9135","直江津"]];
const TOKI_HANEUMA=[["2dc0dbba-3bbb-44d8-b5b6-7b2af55e9d45","妙高高原"],
 ["a7d8c15a-e515-46d5-b62c-f006ccb2fa76","関山"],
 ["12355b6e-d9f5-4640-b9c4-22a7faf42a3c","二本木"],
 ["c6d0fb90-0db1-405a-9969-30a72200589b","新井"],
 ["ac40e64f-c645-4ff9-9482-1cc5e9e59246","北新井"],
 ["f2ede122-24c1-4021-b2e0-b50187d61fe7","上越妙高"],
 ["2de8e279-2c6c-4fce-9ada-51efa6de1410","南高田"],
 ["0c7ff886-875d-4647-a3a7-b1b2901fec18","高田"],
 ["575d4b37-b601-4633-8e7e-d3d91ec33eb4","春日山"],
 ["c9cfb1db-1f15-42dd-9d68-3ca204002144","直江津"]];
export const TOKI_LINES=[
 mkLine("hisui","日本海ひすいライン","","#009944",TOKI_HISUI.map(x=>x[1])),
 mkLine("haneuma","妙高はねうまライン","","#e60012",TOKI_HANEUMA.map(x=>x[1]))];
export function tokimekiTrains(lineId,data){
 const master=lineId==="hisui"?TOKI_HISUI:TOKI_HANEUMA;
 const idxById=new Map(master.map(([id],i)=>[id,i]));
 const out=[];
 for(const [list,up]of[[data?.upTrains,true],[data?.downTrains,false]]){
  for(const r of list||[]){
   const oi=idxById.get(r.origin?.stationId);
   const di=idxById.get(r.destination?.stationId);
   if(oi==null&&di==null)continue;
   const pct=Math.max(0,Math.min(100,+r.percentage||0))/100;
   const idx=(oi!=null&&di!=null)?oi+(di-oi)*pct:(oi??di);
   out.push({originOp:"tokimeki",key:"toki_"+(r.train?.fullTrainNo||r.train?.id),
    no:r.train?.fullTrainNo||r.train?.trainNo||"",type:"普通",
    dest:r.train?.endStationName||"",delay:+r.train?.delay||0,cars:null,up,
    pos:{lineId,idx},
    note:"位置は公式時刻表からの補間表示です（実測位置ではありません）",
    raw:r,stopsLoader:null});}}
 return out;}

/* ===== 宇都宮ライトレール =====
   公式「Lロケ」JSON（認証不要・CORS *）。RouteNameに行先・快速入り。 */
const UTSU_STATIONS=["宇都宮駅東口","東宿郷","駅東公園前","峰","陽東3丁目",
 "宇都宮大学陽東キャンパス","平石","平石中央小学校前","飛山城跡",
 "清陵高校前","清原地区市民センター前","グリーンスタジアム前","ゆいの杜西",
 "ゆいの杜中央","ゆいの杜東","芳賀台","芳賀町工業団地管理センター前",
 "かしの森公園前","芳賀・高根沢工業団地"];
export const UTSU_LINES=[mkLine("utsunomiya","宇都宮芳賀ライトレール線","",
 "#f39800",UTSU_STATIONS,null,UTSU_STATIONS.map((_,i)=>String(i+1).padStart(2,"0")))];
export function utsunomiyaTrains(routeMaps,busMapsList){
 const out=[];
 const routeById=new Map();
 for(const rm of routeMaps||[])for(const r of rm?.Routes||[])
  routeById.set(r.RouteId,r);
 for(const bm of busMapsList||[])for(const s of bm?.Sujis||[]){
  const route=routeById.get(s.RouteId);
  const name=route?.RouteName||"";
  const dest=name.split("→").pop()?.trim()||"";
  const up=dest==="宇都宮駅東口";
  const seq=+s.Bus?.SujiSequenceInSuji||0;
  const stops=route?.Stops||[];
  const stopName=stops[seq-1]?.BusStopName||"";
  let idx=UTSU_STATIONS.indexOf(stopName);
  if(idx<0)continue;
  /* 次停留所へ向かっている分だけ半歩進める（GPS実測は区間判定に使わない） */
  const nextName=s.Bus?.NextBusStopId
   ?stops.find(x=>x.BusStopId===s.Bus.NextBusStopId)?.BusStopName:"";
  const ni=UTSU_STATIONS.indexOf(nextName);
  if(ni>=0&&ni!==idx)idx=(idx+ni)/2;
  out.push({originOp:"utsunomiya",key:"utsu_"+s.SujiId,
   no:String(s.SujiId||"").split("-").pop(),tripId:s.SujiId||"",type:/快速/.test(name)?"快速":"普通",
   dest,delay:Math.round((+s.Bus?.BusToNextBusStopArriveDelaySecond||0)/60),
   cars:3,up,pos:{lineId:"utsunomiya",idx},fromName:stopName,
   note:s.Bus?.BusName?("車両 "+s.Bus.BusName):"",raw:s,stopsLoader:null});}
 return out;}

/* ===== GTFS-RT 最小protobufデコーダ =====
   FeedMessage entity=2 / FeedEntity id=1,trip_update=3,vehicle=4 /
   TripUpdate trip=1,stop_time_update=2,vehicle=3 /
   StopTimeUpdate seq=1,arrival=2,departure=3,stop_id=4 /
   StopTimeEvent delay=1,time=2 / TripDescriptor trip_id=1,route_id=5,
   direction_id=6 / VehiclePosition trip=1,seq=3,status=4,stop_id=7,
   vehicle=8 / VehicleDescriptor id=1,label=2 */
function pbFields(buf){
 const out=[];let i=0;
 const varint=()=>{let v=0n,s=0n;
  while(i<buf.length){const b=buf[i++];v|=BigInt(b&0x7f)<<s;
   if(!(b&0x80))break;s+=7n;}return v;};
 while(i<buf.length){
  const tag=Number(varint());if(!tag)break;
  const field=tag>>3,wire=tag&7;
  if(wire===0)out.push([field,Number(varint())]);
  else if(wire===2){const len=Number(varint());
   out.push([field,buf.subarray(i,i+len)]);i+=len;}
  else if(wire===5){out.push([field,buf.subarray(i,i+4)]);i+=4;}
  else if(wire===1){out.push([field,buf.subarray(i,i+8)]);i+=8;}
  else break;}
 return out;}
const pbStr=b=>new TextDecoder().decode(b);
function pbTrip(buf){
 const t={};
 for(const[f,v]of pbFields(buf)){
  if(f===1)t.tripId=pbStr(v);else if(f===5)t.routeId=pbStr(v);
  else if(f===6)t.direction=v;}
 return t;}
export function decodeGtfsRt(arrayBuffer){
 const buf=new Uint8Array(arrayBuffer);
 const vehicles=[],updates=[];
 for(const[f,entity]of pbFields(buf)){
  if(f!==2)continue;
  for(const[ef,ev]of pbFields(entity)){
   if(ef===4){const veh={};
    for(const[vf,vv]of pbFields(ev)){
     if(vf===1)veh.trip=pbTrip(vv);
     else if(vf===3)veh.seq=vv;
     else if(vf===4)veh.status=vv;
     else if(vf===7)veh.stopId=pbStr(vv);
     else if(vf===8)for(const[df,dv]of pbFields(vv)){
      if(df===1)veh.vehicleId=pbStr(dv);
      else if(df===2)veh.label=pbStr(dv);}}
    vehicles.push(veh);}
   else if(ef===3){const up={stops:[]};
    for(const[uf,uv]of pbFields(ev)){
     if(uf===1)up.trip=pbTrip(uv);
     else if(uf===2){const st={};
      for(const[sf,sv]of pbFields(uv)){
       if(sf===1)st.seq=sv;else if(sf===4)st.stopId=pbStr(sv);
       else if(sf===2||sf===3)for(const[tf,tv]of pbFields(sv)){
        if(tf===1)st.delay=tv;else if(tf===2)st.time=tv;}}
      up.stops.push(st);}
     else if(uf===3)for(const[df,dv]of pbFields(uv)){
      if(df===1)up.vehicleId=pbStr(dv);
      else if(df===2)up.label=pbStr(dv);}}
    updates.push(up);}}}
 return{vehicles,updates};}

/* ===== 函館市電 =====
   ODPT公開GTFS-RT（キー不要・CORS *・CC BY 4.0）。
   trip_id末尾パターン→行先（静的GTFS tripsから抽出、2026-12-23）。 */
const HAKO_COMMON=["湯の川","湯の川温泉","アリーナ前","駒場車庫前","競馬場前",
 "深堀町","柏木町","杉並町","五稜郭公園前","中央病院前","千代台","堀川町",
 "昭和橋","千歳町","新川町","松風町","函館駅前","市役所前","魚市場通","十字街"];
export const HAKO_LINES=[
 /* 記号Y/Dは東京メトロ有楽町線Y等と衝突するため numScope で分ける
    （駅ナンバリング画像は未収録でテキストバッジ、路線記号は
     route-icon-data.js の "hakodate:Y"/"hakodate:D" を引く） */
 mkLine("hakodate2","2系統（湯の川〜谷地頭）","Y","#e60012",
  [...HAKO_COMMON,"宝来町","青柳町","谷地頭"],null,
  [...HAKO_COMMON.map((_,i)=>"DY"+String(i+1).padStart(2,"0")),"Y24","Y25","Y26"],
  "hakodate"),
 mkLine("hakodate5","5系統（湯の川〜函館どつく前）","D","#0068b7",
  [...HAKO_COMMON,"末広町","大町","函館どつく前"],null,
  [...HAKO_COMMON.map((_,i)=>"DY"+String(i+1).padStart(2,"0")),"D21","D22","D23"],
  "hakodate")];
const HAKO_DEST={"2-1-1":"谷地頭","2-1-2":"谷地頭","2-1-3":"湯の川",
 "2-1-4":"湯の川","2-1-5":"駒場車庫前","2-23-4":"駒場車庫前",
 "5-1-1":"函館どつく前","5-1-3":"函館駅前","5-1-4":"末広町",
 "5-1-5":"湯の川","5-1-7":"湯の川","5-1-8":"湯の川","5-1-9":"湯の川",
 "5-1-10":"駒場車庫前"};
export function hakodateTrains(vp,tu){
 const delayByTrip=new Map();
 for(const u of tu?.updates||[]){
  const d=u.stops?.[0]?.delay;
  if(u.trip?.tripId&&d!=null)delayByTrip.set(u.trip.tripId,Math.round(d/60));}
 return (vp?.vehicles||[]).map(v=>{
  const tripId=v.trip?.tripId||"";
  const pat=tripId.split("系統").pop();
  const lineId=pat.startsWith("5")?"hakodate5":"hakodate2";
  const line=HAKO_LINES.find(l=>l.id===lineId);
  const dest=HAKO_DEST[pat]||"";
  const destIdx=line.stations.findIndex(s=>s[2]===dest);
  const seq=+v.seq||0;
  /* current_stop_sequence は次停留場。停車中(status=1)はその停留場、
     走行中は直前停留場との中点に置く。方向は行先位置から判定。 */
  const up=destIdx>=0&&destIdx<line.stations.length/2;
  let idx;
  if(up){const nextIdx=line.stations.length-seq;
   idx=v.status===1?nextIdx:nextIdx+0.5;}
  else{const nextIdx=seq-1;idx=v.status===1?nextIdx:nextIdx-0.5;}
  idx=Math.max(0,Math.min(line.stations.length-1,idx));
  return{originOp:"hakodate",key:"hako_"+(v.vehicleId||tripId),
   no:v.vehicleId||"",type:pat.startsWith("5")?"5系統":"2系統",dest,
   delay:delayByTrip.get(tripId)||0,cars:1,up,tripId,
   pos:{lineId,idx},raw:v,stopsLoader:null};});}

/* ===== 富山地方鉄道 市内電車 =====
   buscatch GTFS-RT（認証不要・CORSなし→Worker中継、約20秒更新）。
   静的GTFSはCC0。画面は南富山〜富山大学前／岩瀬浜〜富山駅〜環状線の2面。 */
const TOYAMA_SOUTH=["南富山駅前","大町","堀川小泉","小泉町","西中野","広貫堂前",
 "上本町","西町","中町（西町北）","荒町","桜橋","電気ビル前","地鉄ビル前",
 "電鉄富山駅・エスタ前","富山駅"];
const TOYAMA_UNIV=["新富町","県庁前","丸の内","諏訪川原","安野屋",
 "トヨタモビリティ富山Gスクエア五福前","富山大学前"];
const TOYAMA_PORT=["オークスカナルパークホテル富山前","インテック本社前",
 "龍谷富山高校前（永楽町）","奥田中学校前","下奥井","粟島（大阪屋ショップ前）",
 "越中中島","城川原","犬島新町","蓮町（馬場記念公園前）","萩浦小学校前",
 "東岩瀬","競輪場前","岩瀬浜"];
const TOYAMA_LOOP=["新富町","県庁前","丸の内","国際会議場前","大手モール",
 "グランドプラザ前","中町（西町北）","荒町","桜橋","電気ビル前","地鉄ビル前",
 "電鉄富山駅・エスタ前"];
export const TOYAMA_LINES=[
 mkLine("toyama-city","市内軌道線（南富山駅前〜富山大学前）","","#e60012",
  [...TOYAMA_SOUTH,...TOYAMA_UNIV]),
 mkLine("toyama-port","富山港線・環状線（岩瀬浜〜富山駅〜環状線）","","#009944",
  [...[...TOYAMA_PORT].reverse(),"富山駅",...TOYAMA_LOOP,"富山駅"])];
const TOYAMA_DEST={"3001-1":"富山駅","3001-2":"南富山駅前",
 "3002-1":"富山大学前","3002-2":"南富山駅前","3003-1":"環状線",
 "3004-1":"岩瀬浜","3004-2":"南富山駅前","3004-3":"越中中島",
 "3004-4":"南富山駅前","3005-1":"富山大学前","3005-2":"岩瀬浜",
 "3005-3":"富山大学前","3005-4":"越中中島","3006-1":"環状線",
 "3006-2":"越中中島","3008-1":"富山大学前","3008-2":"富山駅"};
export function toyamaTrains(vp){
 return (vp?.vehicles||[]).map(v=>{
  const routeId=v.trip?.routeId||"";
  const pat=(routeId.match(/\((\d+-\d+)\)/)||[])[1]||"";
  const dest=TOYAMA_DEST[pat]||"";
  const port=/300[3456]-/.test(pat)&&!/300[45]-[13]$/.test(pat)||pat.startsWith("3006");
  const lineId=(pat.startsWith("3003")||pat.startsWith("3006")||
   pat==="3004-1"||pat==="3005-2")?"toyama-port":"toyama-city";
  const line=TOYAMA_LINES.find(l=>l.id===lineId);
  /* stop_id は "3001-C13_01" 形式で停留場名を持たないため、
     静的GTFSの停留場順序表で名前解決する（下のTOYAMA_STOP_NAME）。 */
  const stopName=TOYAMA_STOP_NAME[v.stopId]||"";
  let idx=line.stations.findIndex(s=>s[2]===stopName);
  if(idx<0){const other=TOYAMA_LINES.find(l=>l.id!==lineId);
   const oi=other.stations.findIndex(s=>s[2]===stopName);
   if(oi<0)return null;
   return toyamaTrain(v,pat,dest,other,oi);}
  return toyamaTrain(v,pat,dest,line,idx);}).filter(Boolean);}
function toyamaTrain(v,pat,dest,line,idx){
 const destIdx=line.stations.findIndex(s=>s[2]===dest);
 const up=destIdx>=0?destIdx<idx:/-[24]$/.test(pat);
 const posIdx=v.status===1?idx:idx+(up?-0.5:0.5);
 return{originOp:"toyama",key:"toyama_"+(v.vehicleId||v.trip?.tripId),
  no:"",tripId:v.trip?.tripId||"",type:pat.startsWith("3003")||pat.startsWith("3006")?"環状線":"普通",
  dest,delay:0,cars:1,up,
  pos:{lineId:line.id,idx:Math.max(0,Math.min(line.stations.length-1,posIdx))},
  fromName:line.stations[idx][2],raw:v,stopsLoader:null};}
/* 静的GTFS stops.txt から生成（2026-12-23） */
const TOYAMA_STOP_NAME={"3001-C01_01": "南富山駅前", "3001-C02_01": "大町", "3001-C03_01": "堀川小泉", "3001-C04_01": "小泉町", "3001-C05_01": "西中野", "3001-C06_01": "広貫堂前", "3001-C07_01": "上本町", "3001-C08_01": "西町", "3001-C09_01": "中町（西町北）", "3001-C10_01": "荒町", "3001-C11_01": "桜橋", "3001-C12_01": "電気ビル前", "3001-C13_01": "地鉄ビル前", "3001-C14_01": "電鉄富山駅・エスタ前", "3001-C15_01": "富山駅", "3001-C16_01": "新富町", "3001-C17_01": "県庁前", "3001-C18_01": "丸の内", "3001-C19_01": "諏訪川原", "3001-C20_01": "安野屋", "3001-C21_01": "トヨタモビリティ富山Gスクエア五福前", "3001-C22_01": "富山大学前", "3002-C23_01": "国際会議場前", "3002-C24_01": "大手モール", "3002-C25_01": "グランドプラザ前", "3003-C39_01": "岩瀬浜", "3003-C38_01": "競輪場前", "3003-C37_01": "東岩瀬", "3003-C36_01": "萩浦小学校前", "3003-C35_01": "蓮町（馬場記念公園前）", "3003-C34_01": "犬島新町", "3003-C33_01": "城川原", "3003-C32_01": "越中中島", "3003-C31_01": "粟島（大阪屋ショップ前）", "3003-C30_01": "下奥井", "3003-C29_01": "奥田中学校前", "3003-C28_01": "龍谷富山高校前（永楽町）", "3003-C27_01": "インテック本社前", "3003-C26_01": "オークスカナルパークホテル富山前"};

/* ===== 万葉線 =====
   buscatch GTFS-RT（富山と同形式）。route_id自体が行先入り。 */
const MANYO_STATIONS=["高岡駅","末広町","片原町","坂下町","急患医療センター前",
 "広小路","志貴野中学校前","市民病院前","江尻","陽だまりの湯 旭ヶ丘",
 "ゼオン 荻布","新能町","米島口","サニーライブグループ 能町口",
 "TEKリサイクルセンター高岡 新吉久","吉久","中伏木","旧牧田組本社 六渡寺",
 "庄川口","第一イン新湊クロスベイ前","新町口","中新湊","東新湊","海王丸","越ノ潟"];
export const MANYO_LINES=[mkLine("manyo","万葉線","","#0080ff",MANYO_STATIONS)];
export function manyoTrains(vp){
 return (vp?.vehicles||[]).map(v=>{
  const stopName=MANYO_STOP_NAME[v.stopId]||"";
  const idx=MANYO_STATIONS.indexOf(stopName);
  if(idx<0)return null;
  const routeId=v.trip?.routeId||"";
  const dest=(routeId.match(/^(.+?)(?:止|行)\(/)||[])[1]||"";
  const destIdx=MANYO_STATIONS.indexOf(dest);
  const up=destIdx>=0?destIdx<idx:v.trip?.direction===1;
  const posIdx=v.status===1?idx:idx+(up?-0.5:0.5);
  return{originOp:"manyo",key:"manyo_"+(v.vehicleId||v.trip?.tripId),
   no:"",tripId:v.trip?.tripId||"",type:"普通",dest,delay:0,cars:1,up,
   pos:{lineId:"manyo",idx:Math.max(0,Math.min(MANYO_STATIONS.length-1,posIdx))},
   fromName:stopName,raw:v,stopsLoader:null};}).filter(Boolean);}
const MANYO_STOP_NAME={"0_01": "高岡駅", "1_01": "末広町", "1_02": "末広町", "2_01": "片原町", "2_02": "片原町", "3_01": "坂下町", "3_02": "坂下町", "4_01": "急患医療センター前", "4_02": "急患医療センター前", "5_01": "広小路", "5_02": "広小路", "6_01": "志貴野中学校前", "6_02": "志貴野中学校前", "7_01": "市民病院前", "7_02": "市民病院前", "8_01": "江尻", "8_02": "江尻", "9_01": "陽だまりの湯 旭ヶ丘", "9_02": "陽だまりの湯 旭ヶ丘", "10_01": "ゼオン 荻布", "10_02": "ゼオン 荻布", "11_01": "新能町", "11_02": "新能町", "12_01": "米島口", "12_02": "米島口", "13_01": "サニーライブグループ 能町口", "13_02": "サニーライブグループ 能町口", "14_01": "TEKリサイクルセンター高岡 新吉久", "14_02": "TEKリサイクルセンター高岡 新吉久", "15_01": "吉久", "15_02": "吉久", "16_01": "中伏木", "16_02": "中伏木", "17_01": "旧牧田組本社 六渡寺", "17_02": "旧牧田組本社 六渡寺", "18_01": "庄川口", "18_02": "庄川口", "19_01": "第一イン新湊クロスベイ前", "19_02": "第一イン新湊クロスベイ前", "20_01": "新町口", "20_02": "新町口", "21_01": "中新湊", "22_01": "東新湊", "22_02": "東新湊", "23_01": "海王丸", "23_02": "海王丸", "24_01": "越ノ潟"};

/* ===== 豊橋鉄道（市内線・渥美線） =====
   「のってみりん＋」埋め込みJSON（Worker中継＋車両詳細で行先解決）。
   位置は直近通過停留所。 */
const TOYOHASHI_CITY=["駅前","駅前大通","新川","札木","市役所前","豊橋公園前",
 "東八町","前畑","東田坂上","東田","競輪場前","井原","赤岩口"];
const TOYOHASHI_BRANCH=[...TOYOHASHI_CITY.slice(0,12),"運動公園前"];
const TOYOHASHI_ATSUMI=["新豊橋","柳生橋","小池","愛知大学前","南栄","高師",
 "芦原","植田","向ヶ丘","大清水","老津","杉山","やぐま台","豊島","神戸","三河田原"];
export const TOYOHASHI_LINES=[
 mkLine("azumada","市内線（駅前〜赤岩口）","","#e60012",TOYOHASHI_CITY,null,
  TOYOHASHI_CITY.map((_,i)=>String(i+1))),
 mkLine("azumada-branch","市内線（駅前〜運動公園前）","","#e60012",TOYOHASHI_BRANCH,null,
  TOYOHASHI_BRANCH.map((_,i)=>i===12?"14":String(i+1))),
 mkLine("atsumi","渥美線","","#009944",TOYOHASHI_ATSUMI,null,
  TOYOHASHI_ATSUMI.map((_,i)=>String(i+1)))];
export function toyohashiTrains(data){
 return (data?.vehicles||[]).map(v=>{
  const stop=String(v.stopNm||"").replace(/\(.*\)$/,"");
  const dest=String(v.dest||"").replace(/(行き|行)$/,"");
  let lineId=v.line==="atsumi"?"atsumi":
   (dest==="運動公園前"?"azumada-branch":"azumada");
  let line=TOYOHASHI_LINES.find(l=>l.id===lineId);
  let idx=line.stations.findIndex(s=>s[2]===stop);
  if(idx<0&&lineId!=="atsumi"){
   lineId=lineId==="azumada"?"azumada-branch":"azumada";
   line=TOYOHASHI_LINES.find(l=>l.id===lineId);
   idx=line.stations.findIndex(s=>s[2]===stop);}
  if(idx<0)return null;
  const destIdx=line.stations.findIndex(s=>s[2]===dest);
  const up=destIdx>=0?destIdx<idx:false;
  return{originOp:"toyohashi",key:"toyohashi_"+v.vehicleCd+"_"+v.line,
   no:String(v.floor||"").replace(/号.*$/,""),type:"普通",dest,
   delay:0,cars:1,up,passStop:stop,passTime:v.passTime||"",pos:{lineId,idx:idx+(up?-0.5:0.5)},
   fromName:stop,note:"位置は直近の通過停留所です（"+(v.passTime||"")+"通過）",
   raw:v,stopsLoader:null};}).filter(Boolean);}

/* ===== 愛知環状鉄道 =====
   公式在線HTML表（Worker中継・パース）。4区画×14セル。
   駅スロット対応は公式イメージマップ座標から抽出（2026-12-23）。 */
const AIKAN_STATIONS=["岡崎","六名","中岡崎","北岡崎","大門","北野桝塚",
 "三河上郷","永覚","末野原","三河豊田","新上挙母","新豊田","愛環梅坪","四郷",
 "貝津","保見","篠原","八草","山口","瀬戸口","瀬戸市","中水野","高蔵寺"];
export const AIKAN_LINES=[mkLine("aikan","愛知環状鉄道線","","#f39800",
 AIKAN_STATIONS,null,AIKAN_STATIONS.map((_,i)=>String(i+1).padStart(2,"0")))];
export function aikanTrains(data){
 return (data?.trains||[]).map(r=>{
  const idx=Math.max(0,Math.min(AIKAN_STATIONS.length-1,+r.idx||0));
  const up=r.dir==="L";
  return{originOp:"aikan",key:"aikan_"+r.no,no:r.no,type:"普通",
   dest:up?"岡崎方面":"高蔵寺方面",delay:+r.delay||0,cars:null,up,
   pos:{lineId:"aikan",idx},
   note:"公式データに行先が無いため、進行方向の方面で表示しています",
   raw:r,stopsLoader:null};});}
