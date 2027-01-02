
import { myStationStore } from "./myStationsStore.js";
import { GEN_DATA } from "./newOperatorsData.js";
import { TOKYU_LINES, TOKYU_KINDS } from "./tokyuData.js";
import { TOBU_LINES,TOBU_TT_LINK,TOBU_TT_NODE } from "./tobuData.js";
import { OTHER_DATA, JRH_EKI_NAMES } from "./otherOperatorsData.js";
import { OSAKAMETRO_LINES, osakaMetroTrains } from "./osakaMetroData.js";
import { NISHITETSU_LINES, NISHITETSU_STATION_EN, nishitetsuTrains } from "./nishitetsuData.js";
import { JRCENTRAL_LINES, JRCENTRAL_STATION_EN, jrCentralTrains, jrCentralDest } from "./jrCentralData.js";
import { JRSHIKOKU_LINES, JRSHIKOKU_STATION_EN, jrShikokuTrains } from "./jrShikokuData.js";
import { JRDOKO_LINES, jrDokoTrains, jrDokoTypeName } from "./jrDokoData.js";
import { HANKYU_LINES, HANKYU_KIND_NAMES, HANKYU_DEST_NUM, hankyuTrains } from "./hankyuData.js";
import { HANSHIN_LINES, HANSHIN_DEST, HANSHIN_KIND_NAMES, hanshinTrains } from "./hanshinData.js";
import { NANKAI_LINES, NANKAI_NUM_BY_NAME, nankaiKindName, nankaiTrains } from "./nankaiData.js";
import { ENODEN_LINES, enodenTrains, enodenTimetableEntries,
 enodenTripStops, SAKURA_LINES, sakuraTrains,
 IGR_LINES, igrTrains, AOIMORI_LINES, aoimoriTrains,
 IR_LINES, irTrains, AINO_LINES, ainokazeTrains, HAPI_LINES, hapilineTrains,
 TOKI_LINES, tokimekiTrains, UTSU_LINES, utsunomiyaTrains,
 HAKO_LINES, hakodateTrains, TOYAMA_LINES, toyamaTrains,
 MANYO_LINES, manyoTrains, TOYOHASHI_LINES, toyohashiTrains,
 AIKAN_LINES, aikanTrains, decodeGtfsRt } from "./extraOperatorsData.js";
import { STOP_PATTERNS, STOP_PATTERNS_UPDATED } from "./stopPatternsData.js";
GEN_DATA.osakametro=OSAKAMETRO_LINES;
GEN_DATA.nishitetsu=NISHITETSU_LINES;
GEN_DATA.jrcentral=JRCENTRAL_LINES;
GEN_DATA.jrdoko=JRDOKO_LINES;
GEN_DATA.jrshikoku=JRSHIKOKU_LINES;
GEN_DATA.hankyu=HANKYU_LINES;
GEN_DATA.hanshin=HANSHIN_LINES;
GEN_DATA.nankai=NANKAI_LINES;
GEN_DATA.enoden=ENODEN_LINES;
GEN_DATA.sakura=SAKURA_LINES;
GEN_DATA.igr=IGR_LINES;
GEN_DATA.aoimori=AOIMORI_LINES;
GEN_DATA.irishikawa=IR_LINES;GEN_DATA.ainokaze=AINO_LINES;
GEN_DATA.hapiline=HAPI_LINES;GEN_DATA.tokimeki=TOKI_LINES;
GEN_DATA.utsunomiya=UTSU_LINES;GEN_DATA.hakodate=HAKO_LINES;
GEN_DATA.toyama=TOYAMA_LINES;GEN_DATA.manyo=MANYO_LINES;
GEN_DATA.toyohashi=TOYOHASHI_LINES;GEN_DATA.aikan=AIKAN_LINES;
GEN_DATA.tokyu=TOKYU_LINES;
GEN_DATA.tobu=TOBU_LINES;
/* 他地域事業者（JR西日本・JR北海道・京阪・名鉄・近鉄） */
for(const op of ["jrwest","jrhokkaido","keihan","meitetsu","kintetsu"])GEN_DATA[op]=OTHER_DATA[op];
import { THROUGH_LINKS, throughLinksFor, jrBranchIsCrossOperator, resolveJrBranch } from "./throughLinks.js";
import { translateText, stationEn, STATION_EN, LINE_EN, OPERATOR_EN } from "./i18n.js";
/* 西鉄・JR東海・JR四国の公式英語駅名・路線名を補完（既存キーは上書きしない） */
for(const m of [NISHITETSU_STATION_EN,JRCENTRAL_STATION_EN,JRSHIKOKU_STATION_EN])
 for(const [k,v] of Object.entries(m))if(!STATION_EN[k])STATION_EN[k]=v;
Object.assign(LINE_EN,{"天神大牟田線":"Tenjin Omuta Line","太宰府線":"Dazaifu Line",
 "甘木線":"Amagi Line","予讃線":"Yosan Line","内子線":"Uchiko Line",
 "土讃線":"Dosan Line","高徳線":"Kotoku Line","徳島線":"Tokushima Line",
 "鳴門線":"Naruto Line","瀬戸大橋線":"Seto-Ohashi Line","東海道線":"Tokaido Line",
 "中央線":"Chuo Line","関西線":"Kansai Line","紀勢線":"Kisei Line","高山線":"Takayama Line",
 "武豊線":"Taketoyo Line","飯田線":"Iida Line","太多線":"Taita Line",
 "御殿場線":"Gotemba Line","身延線":"Minobu Line","参宮線":"Sangu Line",
 "名松線":"Meisho Line","美濃赤坂線":"Mino-Akasaka Line","伊勢鉄道線":"Ise Railway Line"});
Object.assign(OPERATOR_EN,{"西日本鉄道":"Nishitetsu","西鉄":"Nishitetsu",
 "JR東海":"JR Central","JR四国":"JR Shikoku"});
import { FLINER_LOGO } from "./flinerLogo.js";
import { GREEN_CAR_LOGO } from "./greenCarLogo.js";
"use strict";
/* 全fetchにタイムアウトを付ける。タイムアウト無しの取得（小田急・京王・
   都営・相鉄の直接fetch等）が1本でも返らなくなると、refreshが終わらず
   事業者を切り替えても「読み込んでいます…」のまま固まるため。
   補完系（時刻表・停車駅詳細）は短め、本取得は長め。 */
(function installFetchTimeout(){
 const origFetch=window.fetch.bind(window);
 window.fetch=function(input,init={}){
  const url=typeof input==="string"?input:(input&&input.url)||"";
  const isSupplement=/timetable|stops|detail|departures|diainf|stop_stations|routes\?/.test(url);
  const ms=isSupplement?8000:12000;
  const ctl=new AbortController();
  const timer=setTimeout(()=>ctl.abort(new Error("タイムアウト")),ms);
  let signal=ctl.signal;
  const userSignal=init.signal||(typeof input!=="string"?input.signal:null);
  if(userSignal&&typeof AbortSignal!=="undefined"&&AbortSignal.any)
   signal=AbortSignal.any([userSignal,ctl.signal]);
  return origFetch(input,{...init,signal}).finally(()=>clearTimeout(timer));
 };
})();
/* React/MUIシェルとのブリッジ。操作系（トップバー/ナビ/FAB/スナックバー/ダイアログ）は
   React側が持ち、エンジンは状態変化をCustomEventで通知する。 */
/* ===== ローディング表示 =====
   会社・路線・駅の切替や詳細取得など、処理待ちで画面が固まって見える
   箇所ほぼ全てに表示する。120ms未満で終わる処理では出さず（チラつき
   防止）、一度出したら最低350ms表示する。手動更新はオーバーレイでは
   なく上部プログレスバー＋更新アイコン回転（refreshing/manualRefreshing）。 */
let busyCount=0,busyLabel="",busyVisible=false,busyShowTimer=null,busyShownAt=0,busyHideTimer=null;
let refreshingUi=false,manualRefreshingUi=false;
function beginBusy(label){
 if(busyCount===0){
  busyLabel=label||"読み込んでいます…";
  clearTimeout(busyHideTimer);
  busyShowTimer=setTimeout(()=>{busyVisible=true;busyShownAt=Date.now();emitState();},120);}
 busyCount++;
 return ()=>endBusy();}
function endBusy(){
 busyCount=Math.max(0,busyCount-1);
 if(busyCount>0)return;
 clearTimeout(busyShowTimer);
 if(!busyVisible)return;
 const wait=Math.max(0,350-(Date.now()-busyShownAt));
 busyHideTimer=setTimeout(()=>{if(busyCount===0){busyVisible=false;busyLabel="";emitState();}},wait);}
async function withBusy(label,fn){
 const done=beginBusy(label);
 try{return await fn();}finally{done();}}
function emitState(){
 try{
  window.dispatchEvent(new CustomEvent("trainapp:state",{detail:{
   view,operator,busy:busyVisible,busyLabel,
   refreshing:refreshingUi,manualRefreshing:manualRefreshingUi,
   title:document.getElementById("appTitle")?.textContent||"",
   subtitle:document.getElementById("appSubtitle")?.textContent||"",
   autoRefresh,themePref,lang,
   dark:document.documentElement.dataset.theme==="dark",
  }}));
 }catch(e){}
}
let sheetUserScrolled=false;
function scrollSheetToNext(tries=0){
 const body=document.getElementById("sheetBody");
 /* 「現在走行中」の帯が時刻表の一番上に来るようにする（帯が無い場合は次駅行） */
 const next=document.getElementById("tl-running")||document.getElementById("tl-next");
 /* 停車駅表は外枠固定で中がスクロールするため、スクロール対象は表内 */
 const scroller=next?(next.closest(".timeline")||body):body;
 if(tries===0){sheetUserScrolled=false;
  if(scroller){const mark=()=>{sheetUserScrolled=true;};
   scroller.addEventListener("touchstart",mark,{passive:true,once:true});
   scroller.addEventListener("wheel",mark,{passive:true,once:true});}}
 if(sheetUserScrolled)return;
 if(scroller&&next){
  const delta=next.getBoundingClientRect().top-scroller.getBoundingClientRect().top;
  scroller.scrollTop=Math.max(0,scroller.scrollTop+delta-4);
  /* MUIプレースホルダ（混雑カード等）のマウントで高さが変わるため数回再調整 */
  if(tries<5)setTimeout(()=>scrollSheetToNext(tries+1),tries===0?60:160);
  return;}
 if(tries<20)requestAnimationFrame(()=>scrollSheetToNext(tries+1));}
function emitDialog(html,sheet){
 window.dispatchEvent(new CustomEvent("trainapp:dialog",{detail:{html,sheet:!!sheet}}));
}
const API_BASE=(window.ODAKYU_PROXY_BASE||"").replace(/\/$/,"");
window.__apiBase=API_BASE;
const TYPES={1:{name:"特急",short:"特急"},2:{name:"急行",short:"急行"},3:{name:"快速急行",short:"快速急行"},
 5:{name:"準急",short:"準急"},7:{name:"各駅停車",short:"各駅停車"},8:{name:"通勤急行",short:"通勤急行"},9:{name:"通勤準急",short:"通勤準急"}};
const TYPE_COLORS={1:"#e7471e",3:"#efa82c",2:"#d82116",5:"#258f16",7:"#0b4f9f",8:"#b80811",9:"#065000"};
const LINES=[{name:"多摩線",lineNumber:2,downLabel:"唐木田方面"},{name:"小田原線",lineNumber:1,downLabel:"小田原方面"},
 {name:"江ノ島線",lineNumber:3,downLabel:"片瀬江ノ島方面"}];
const DIRECTIONS={1:{name:"新宿方面",upDown:"01"},2:{name:"小田原方面",upDown:"10"},3:{name:"唐木田方面",upDown:"10"},
 4:{name:"片瀬江ノ島方面",upDown:"10"},5:{name:"新百合ヶ丘方面",upDown:"01"},6:{name:"相模大野方面",upDown:"01"}};
const BLOCK={"001":1,"002":1,"003":1,"004":1,"005":2,"006":2,"007":3,"008":3,"009":3,"010":3,"011":4,"012":4,"013":4,"014":5,"015":5,"016":5,"017":5,"018":6,"019":7,"020":7,"021":7,"022":7,"023":8,"024":8,"025":8,"026":8,"027":9,"028":10,"029":10,"030":11,"031":11,"032":12,"033":13,"034":14,"035":14,"036":15,"037":15,"038":15,"039":16,"040":16,"041":17,"042":17,"043":17,"044":17,"045":17,"046":17,"051":18,"052":19,"053":19,"054":19,"055":20,"056":20,"057":20,"058":21,"059":22,"060":22,"061":22,"062":22,"063":23,"064":23,"065":23,"071":24,"072":24,"073":24,"074":24,"075":25,"076":26};
const TRANSFER={"001":["JR東日本","東京メトロ","京王電鉄","西武鉄道","都営交通"],"005":["東京メトロ"],"007":["京王電鉄"],
 "010":["東急電鉄"],"018":["JR東日本"],"027":["JR東日本"],"032":["相模鉄道","JR相模線"],"041":["JR東海"],
 "047":["JR東日本","JR東海","伊豆箱根鉄道","箱根登山鉄道"],"052":["東急電鉄"],"055":["相模鉄道"],"059":["相模鉄道","横浜市営地下鉄"],
 "063":["JR東日本","江ノ島電鉄"],"075":["京王電鉄"],"076":["京王電鉄","多摩都市モノレール"]};
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
/* MUIコンポーネント化: プレースホルダを置き、React側（App.jsxのブリッジ）が
   components.jsx のコンポーネントをマウントする。cb引数はJSON化可能な値のみ。 */
window.__muiCallbacks=window.__muiCallbacks||{};
let muiSeq=0;
function muiHtml(type,props,cb){
 const id="m"+(++muiSeq);
 if(cb)window.__muiCallbacks[id]=cb;
 return `<div data-mui="${type}" data-mui-id="${id}" data-props="${esc(JSON.stringify(props))}"></div>`;}
/* ===== スクロール保持 =====
   自動更新のinnerHTML差し替えは、タッチ/慣性スクロール中に行うと
   スクロールが止まったり位置が跳んだりする。操作中は描画を保留し、
   操作が終わってからまとめて描画する。 */
let lastScrollAt=0,lastTouchAt=0,lastManualScrollAt=0,
 pendingRender=null,pendingRenderTimer=null;
function markScrolling(){lastScrollAt=Date.now();}
function markTouch(){lastScrollAt=Date.now();lastTouchAt=Date.now();}
/* 手動スクロールはtouchmove/wheelだけを数える。タップ（位置情報の
   許可ボタン等）まで数えると、自動スクロールが誤って止まっていた。 */
function markManualScroll(){markTouch();lastManualScrollAt=Date.now();}
document.addEventListener("touchstart",markTouch,{passive:true,capture:true});
document.addEventListener("touchmove",markManualScroll,{passive:true,capture:true});
document.addEventListener("wheel",markManualScroll,{passive:true,capture:true});
document.addEventListener("scroll",e=>{
 if(e.target&&e.target.classList&&e.target.classList.contains("pane"))markScrolling();
},{passive:true,capture:true});
function userScrolling(){return Date.now()-lastScrollAt<900;}
function deferRenderIfScrolling(fn){
 if(!userScrolling()){fn();return;}
 pendingRender=fn;
 if(pendingRenderTimer)clearTimeout(pendingRenderTimer);
 const tick=()=>{
  if(userScrolling()){pendingRenderTimer=setTimeout(tick,300);return;}
  pendingRenderTimer=null;
  const f=pendingRender;pendingRender=null;
  if(f)f();};
 pendingRenderTimer=setTimeout(tick,950);}
/* MUIプレースホルダのマウントで高さが変わりscrollTopがクランプされるため、
   マウント後にもう一度位置を戻す（ユーザーがその間にスクロールしていたら触らない） */
function keepPaneHeight(pane){if(pane)pane._keepH=pane.scrollHeight;}
/* 一覧系ペイン（駅選択・路線選択・会社選択・もっと見る）の再描画で
   スクロール位置を保持する。自動更新で先頭へ戻される問題の対策。
   keep=false のときは先頭へ戻す（画面へ入った直後・検索入力時）。 */
function paneScrollCapture(pane,keep){
 if(!pane)return 0;
 if(!keep){pane.scrollTop=0;return 0;}
 keepPaneHeight(pane);
 return pane.scrollTop;}
function paneScrollRestore(pane,top){
 if(pane&&top>0)restoreScroll(pane,top);}
window.__cancelPaneScrollRestore=pane=>cancelPaneScrollRestore(pane);
function locHeadH(pane){
 const h=pane?.querySelector(".loc-head")?.offsetHeight||0;
 if(pane&&h)pane.style.setProperty("--loc-head-h",h+"px");
 return h;}
/* 上部方面表示はヘッダ内ではなく走行位置画面上にフローティング表示する。
   stickyの止まる位置はヘッダ高さ分下げるため、ヘッダ高さをCSS変数へ
   反映し続ける（描画のたびにloc-headが作り直されるため監視する） */
if(typeof MutationObserver!=="undefined"&&typeof document!=="undefined"){
 const syncLocHeadH=()=>{
  document.querySelectorAll(".loc-head").forEach(head=>{
   const pane=head.parentElement;
   if(pane&&head.offsetHeight)
    pane.style.setProperty("--loc-head-h",head.offsetHeight+"px");});};
 new MutationObserver(syncLocHeadH)
  .observe(document.documentElement,{childList:true,subtree:true});}
function cancelPaneScrollRestore(pane){
 if(!pane)return;
 pane._restoreSeq=(pane._restoreSeq||0)+1;
 pane.querySelectorAll(".scroll-keep-spacer").forEach(el=>el.remove());}
/* 次に押すべき領域まで自動スクロールする。操作開始後にユーザーが
   手でスクロールしていたら動かさない。既に画面内に見えている場合は
   動かさず、スクロール保持の追従は先に止める（保持タイマーが
   自動スクロールを引き戻す競合の防止）。 */
function reducedMotion(){return !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;}
function scrollToNext(pane,selector,startedAt){
 if(!pane||!selector)return;
 if(startedAt&&lastManualScrollAt>startedAt+80)return;
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
  if(startedAt&&lastManualScrollAt>startedAt+80)return;
  const el=pane.querySelector(selector);if(!el)return;
  const pr=pane.getBoundingClientRect(),er=el.getBoundingClientRect();
  /* 見出しだけ見えて次に押すボタンが画面下に隠れている場合は寄せる。
     見出しの下に十分な表示領域がある場合だけ動かさない。 */
  if(er.top>=pr.top+4&&er.bottom<pr.bottom-200)return;
  const reduce=reducedMotion();
  /* 保持用スペーサーを外すと高さが縮んでscrollTopがクランプされるため、
     目標位置は外す前に計算する。対象が下にある場合は上端合わせにせず、
     見出し＋その下約220pxが見える分だけ動かす（検索欄や候補など
     上の文脈が画面外へ消えないようにする）。 */
  const top=er.top<pr.top+4
   ?pane.scrollTop+(er.top-pr.top)-12
   :pane.scrollTop+Math.max(0,er.bottom+220-pr.bottom);
  cancelPaneScrollRestore(pane);
  pane.scrollTo({top:Math.max(0,top),behavior:reduce?"auto":"smooth"});}));}
function restoreScroll(pane,top){
 if(!pane||top==null)return;
 /* 非表示ペインのscrollTopは0に読めるため、復元対象にしない
    （表示切替時にセンタリング側が位置を決める）。top=0の再試行も
    ユーザーのスクロールを先頭へ引き戻すため行わない。 */
 if(pane.offsetParent===null&&getComputedStyle(pane).position!=="fixed")return;
 /* MUIプレースホルダのマウント待ちでコンテンツ高さが一時的に潰れ、
    ブラウザがscrollTopをクランプして先頭に戻すのが根本原因。
    旧コンテンツ高さのスペーサーを残してクランプ自体を防ぐ。 */
 let spacer=null;
 if(pane._keepH&&pane._keepH>pane.clientHeight){
  spacer=document.createElement("div");
  spacer.className="scroll-keep-spacer";
  spacer.style.height=pane._keepH+"px";
  pane.appendChild(spacer);}
 pane._keepH=0;
 const seq=(pane._restoreSeq=(pane._restoreSeq||0)+1);
 const start=Date.now();
 const apply=()=>{
  if(pane._restoreSeq!==seq)return;
  if(Date.now()-start>3200||top===0)return;
  if(lastTouchAt>start+30){ /* ユーザーが触ったら追従をやめ、スペーサーも外す */
   if(spacer){spacer.remove();spacer=null;}return;}
  if(Math.abs(pane.scrollTop-top)>2)pane.scrollTop=top;};
 pane.scrollTop=top;
 requestAnimationFrame(()=>{apply();requestAnimationFrame(apply);});
 [60,150,300,550,900,1400,2200,3000].forEach(ms=>setTimeout(apply,ms));
 if(spacer)setTimeout(()=>{if(spacer&&pane._restoreSeq===seq){spacer.remove();apply();}},3300);}
/* Material Icons (inline SVG paths, no external font) */
const MI={
 schedule:"M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z",
 train:"M12 2c-4 0-8 .5-8 4v9.5C4 17.43 5.57 19 7.5 19L6 20.5v.5h2.23l2-2h3.54l2 2H18v-.5L16.5 19c1.93 0 3.5-1.57 3.5-3.5V6c0-3.5-4-4-8-4zM7.5 17c-.83 0-1.5-.67-1.5-1.5S6.67 14 7.5 14s1.5.67 1.5 1.5S8.33 17 7.5 17zm3.5-7H6V6h5v4zm2 0V6h5v4h-5zm3.5 7c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5z",
 star:"M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z",
 star_border:"M22 9.24l-7.19-.62L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21 12 17.27 18.18 21l-1.64-7.03L22 9.24zM12 15.4l-3.76 2.27 1-4.28-3.32-2.88 4.38-.38L12 6.1l1.71 4.04 4.38.38-3.32 2.88 1 4.28L12 15.4z",
 menu:"M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z",
 search:"M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z",
 close:"M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z",
 refresh:"M17.65 6.35C16.2 4.9 14.21 4 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08c-.82 2.33-3.04 4-5.65 4-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z",
 dark_mode:"M12 3a9 9 0 1 0 9 9c0-.46-.04-.92-.1-1.36a5.389 5.389 0 0 1-4.4 2.26 5.403 5.403 0 0 1-3.14-9.8c-.44-.06-.9-.1-1.36-.1z",
 light_mode:"M6.76 4.84l-1.8-1.79-1.41 1.41 1.79 1.79 1.42-1.41zM4 10.5H1v2h3v-2zm9-9.95h-2V3.5h2V.55zm7.45 3.91l-1.41-1.41-1.79 1.79 1.41 1.41 1.79-1.79zm-3.21 13.7l1.79 1.8 1.41-1.41-1.8-1.79-1.4 1.4zM20 10.5v2h3v-2h-3zm-8-5c-2.76 0-5 2.24-5 5s2.24 5 5 5 5-2.24 5-5-2.24-5-5-5zm-1 12.95h2V21.5h-2v-3.05zm-7.45-3.91l1.41 1.41 1.79-1.8-1.41-1.41-1.79 1.8z",
 contrast:"M12 22c5.52 0 10-4.48 10-10S17.52 2 12 2 2 6.48 2 12s4.48 10 10 10zm0-18c4.42 0 8 3.58 8 8s-3.58 8-8 8V4z",
 swap_vert:"M16 17.01V10h-2v7.01h-3L15 21l4-3.99h-3zM9 3L5 6.99h3V14h2V6.99h3L9 3z",
 expand_more:"M16.59 8.59L12 13.17 7.41 8.59 6 10l6 6 6-6z",
 expand_less:"M12 8l-6 6 1.41 1.41L12 10.83l4.59 4.58L18 14z",
 chevron_right:"M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z",
};
function icon(name,size=24){
 return `<svg class="mi" style="width:${size}px;height:${size}px" viewBox="0 0 24 24" aria-hidden="true"><path d="${MI[name]||""}"/></svg>`;}

const store={
 get(k,d){try{const v=localStorage.getItem("odakyuM3."+k);return v==null?d:JSON.parse(v);}catch(e){return d;}},
 set(k,v){try{localStorage.setItem("odakyuM3."+k,JSON.stringify(v));}catch(e){}}};
const params=new URLSearchParams(location.search);
/* 言語切替（日本語/English）。英語時は描画後のテキストノードを翻訳する。
   ナンバリング画像・記号・列車番号は対象外で整合性を維持する。 */
/* 英語表示は2026-12-21に削除。保存済み設定があっても日本語固定 */
let lang="ja";
let translating=false;
function translateDom(root){
 if(lang!=="en"||translating||!root)return;
 translating=true;
 try{
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
  const nodes=[];
  while(walker.nextNode())nodes.push(walker.currentNode);
  for(const n of nodes){
   const parent=n.parentElement;
   if(!parent||["SCRIPT","STYLE","TEXTAREA"].includes(parent.tagName))continue;
   if(parent.closest("[data-no-translate]"))continue;
   const v=translateText(n.nodeValue);
   if(v!==n.nodeValue)n.nodeValue=v;}
  root.querySelectorAll?.("[aria-label],[title],[placeholder]").forEach(el=>{
   for(const attr of["aria-label","title","placeholder"]){
    const v=el.getAttribute(attr);
    if(v)el.setAttribute(attr,translateText(v));}});
 }finally{translating=false;}}
let translateQueued=false;
function queueTranslate(){
 if(lang!=="en"||translateQueued)return;
 translateQueued=true;
 requestAnimationFrame(()=>{translateQueued=false;translateDom(document.body);});}
function setLang(){lang="ja";store.set("lang","ja");}
let stations=[],stoppings=[],trains=[],schedules=[],busList=[];
let romanceMap=new Map();
let statusList=[],statusDetail=null,blocks=[],departureStatus=null,updatedAt=null;
let view="depart",returnView="depart",lineTab=1,expanded=new Set(),stopsCache=new Map(),searchQuery="",pickerOpen=null;
let autoRefresh=store.get("auto",params.get("auto")==="1");
let themePref=store.get("theme","auto");
let myStations=myStationStore.load("odakyu");
let history=store.get("history",[]);
function directionCandidates(code){
 if(code==="001")return[2];
 if(code==="023")return[1,2,3];
 if(code==="028")return[1,2,4];
 if(code==="047")return[1];
 if(code==="066")return[6];
 if(code>="051"&&code<="065")return[6,4];
 if(code==="077")return[5];
 if(code>="071"&&code<="076")return[5,3];
 return[1,2];}
function defaultDirection(code){return directionCandidates(code)[0];}
function preservedDirection(code){
 const cands=directionCandidates(code);
 if(cands.includes(sel.direction))return sel.direction;
 const upDown=DIRECTIONS[sel.direction]?.upDown;
 return cands.find(d=>DIRECTIONS[d].upDown===upDown)??defaultDirection(code);}
let sel={station:"001",direction:2};
(function initSelection(){
 const pStation=params.get("station_code"),pDir=parseInt(params.get("direction_code")||"",10),pUp=params.get("up_down");
 if(pStation){sel.station=pStation;
   sel.direction=directionCandidates(pStation).includes(pDir)?pDir:
     (directionCandidates(pStation).find(d=>DIRECTIONS[d].upDown===pUp)??defaultDirection(pStation));}
 else if(myStations.length){sel={...myStations[0]};}
 else if(history.length){sel={...history[0]};}
 if(!directionCandidates(sel.station).includes(sel.direction))sel.direction=defaultDirection(sel.station);
})();
function stationByCode(code){return stations.find(s=>s.station_code===code);}
function lineTabForStation(code){
 if(code>="071"&&code<="077")return 0;
 if(code>="051"&&code<="066")return 2;
 return 1;}
lineTab=lineTabForStation(sel.station);
async function api(path){
 /* 取得が返らないと自動更新・手動更新がキューに溜まって時刻表示が
    止まったままになるため、15秒で打ち切ってエラーにする */
 const ctl=new AbortController();
 const timer=setTimeout(()=>ctl.abort(),15000);
 try{
  const r=await fetch(API_BASE+path,{signal:ctl.signal});
  if(!r.ok)throw new Error("API "+r.status);
  return await r.json();
 }catch(e){
  if(e.name==="AbortError")throw new Error("タイムアウト");
  throw e;
 }finally{clearTimeout(timer);}}
function fmtTime(sec){if(sec==null)return"-";let h=Math.floor(sec/3600);if(h>23)h-=24;
 return String(h).padStart(2,"0")+":"+String(Math.floor(sec%3600/60)).padStart(2,"0");}
/* HHMM形式の時刻整形。西武は0時台を「 007」のように空白埋めで返すため、
   trimしてから桁を揃える（そのまま出すと「007」表示になる）。 */
function hhmmFmt(v){
 const t=String(v??"").trim();
 if(/^\d{3,4}$/.test(t)){const p=t.padStart(4,"0");return p.slice(0,2)+":"+p.slice(2);}
 const m=t.match(/^(\d{1,2}):(\d{2})/);
 if(m)return m[1].padStart(2,"0")+":"+m[2];
 return t;}
const STATION_VARIANTS={"塚":"塚","髙":"高","﨑":"崎","嵜":"崎","濱":"浜","廣":"広","澤":"沢","邊":"辺","邉":"辺","齋":"斎","齊":"斉","龍":"竜","ヶ":"ケ","ヵ":"カ","ゎ":"わ"};
function normStationName(s){
 return String(s||"").normalize("NFKC")
  .replace(/[（(](?:北海道|青森県|岩手県|宮城県|秋田県|山形県|福島県|茨城県|栃木県|群馬県|埼玉県|千葉県|東京都|神奈川県|新潟県|富山県|石川県|福井県|山梨県|長野県|岐阜県|静岡県|愛知県|三重県|滋賀県|京都府|大阪府|兵庫県|奈良県|和歌山県|鳥取県|島根県|岡山県|広島県|山口県|徳島県|香川県|愛媛県|高知県|福岡県|佐賀県|長崎県|熊本県|大分県|宮崎県|鹿児島県|沖縄県)[）)]/g,"")
  .replace(/[\s　]/g,"")
  .replace(/[塚髙﨑嵜濱廣澤邊邉齋齊龍ヶヵゎ]/g,c=>STATION_VARIANTS[c]||c)
  .replace(/〈[^〉]*〉/g,"").replace(/\[.*\]$/,"");}
function padTimes(html){
 return String(html||"").replace(/(?<![0-9])([0-9]):([0-9]{2})(?![0-9])/g,"0$1:$2");}
function extraNumberingImg(code){
 if(!code)return "";
 const m=String(code).trim().match(/^([A-Za-z]+)-?(\d+)$/);
 if(!m)return "";
 const sym=m[1].toUpperCase(),num=m[2].padStart(2,"0");
 /* 路線記号（*00）はWikimedia Commons素材を優先 */
 if(num==="00"&&window.ROUTE_ICONS&&(window.ROUTE_ICONS[sym]||window.ROUTE_ICONS[m[1]]))
  return window.ROUTE_ICONS[sym]||window.ROUTE_ICONS[m[1]];
 // 直通先も含め全ナンバリング画像データ（都営/相鉄/直通各社・京王KO/IN・JR）を横断検索
 for(const map of[window.NEW_NUMBERING,window.EXTRA_NUMBERING,window.NUMBERING_IMAGES,window.JR_NUMBERING_IMAGES]){
  if(!map)continue;
  const symCap=m[1].charAt(0).toUpperCase()+m[1].slice(1).toLowerCase();
  const hit=map[sym+"-"+num]||map[symCap+"-"+num]||map[sym+num]||map[sym+"-"+m[2]]||map[sym+m[2]];
  if(hit)return hit;}
 return "";}
/* ナンバリング画像の見た目サイズ正規化用グループ:
   地下鉄（都営A/E/I/S・メトロC・横浜市営B/G）は丸型で小さく見えるため気持ち大きめ、
   JR（J系・CO/SE/SN）は画像の上下余白分だけ実効が小さいため余白分を補正 */
function numSymClass(code){
 const m=String(code||"").trim().match(/^([A-Za-z]+)/);
 if(!m)return "";
 const sym=m[1].toUpperCase();
 if(["A","E","I","S","C","B","G","M","H","T","Y","Z","N","F","YG","MB"].includes(sym))return "num-subway";
 if(sym.startsWith("J")||["CO","SE","SN"].includes(sym))return "num-jr";
 return "";}
/* 他地域事業者のナンバリング画像（会社・エリア別スコープ）。
   同記号（A/B/S等）が会社間で衝突するため、スコープ付きでは全体横断検索へ
   フォールバックしない（他社画像の誤用防止）。 */
function otherNumberingImg(scope,code){
 if(!scope||!code)return "";
 const map=(window.OTHER_NUMBERING||{})[scope];
 if(!map)return "";
 return map[code]||"";}
/* 他地域事業者のスコープか。既知スコープに加え、データ未収録の
   サブスコープ（jrwest-kinki-m/y、jrshikoku-m等）も他地域として扱い、
   関東画像（東京メトロ丸ノ内線M・有楽町線Y等）へ落とさない。
   一方 jr-east（JR東海画面内のJR東日本区間）や metro 等の関東系
   疑似スコープは関東画像で引くのが正しい。 */
function isOtherRegionScope(scope){
 if(!scope)return false;
 if((window.OTHER_NUMBERING||{})[scope])return true;
 return /^(jrwest|jrcentral|jrshikoku|jrhokkaido|osakametro|nishitetsu|hankyu|hanshin|nankai|keihan|keihanna|kintetsu|meitetsu|sanyo|kyoto-subway|kobedentetsu|shibayama|hakodate)(-|$)/.test(scope);}
/* スコープ指定でも画像が引けない場合の救済。
   関東系疑似スコープ（jr-east・metro等）は関東画像で引く。他地域
   スコープでは他社スコープの画像を流用しない（同記号衝突で別会社の
   画像が出るため。素材が無い駅はテキストバッジで出す）。 */
function scopedNumberingImgFallback(scope,code){
 if(!isOtherRegionScope(scope))return extraNumberingImg(code);
 return "";}
function routeSymbolImg(symbol,scope=""){
 if(!symbol)return "";
 /* 同記号が会社間で衝突する路線記号（函館市電Y/Dと東京メトロ
    有楽町線Y等）は "scope:記号" キーで分ける。無印キーは関東側。 */
 if(scope&&window.ROUTE_ICONS&&window.ROUTE_ICONS[scope+":"+symbol])
  return window.ROUTE_ICONS[scope+":"+symbol];
 /* JR東海の路線記号（CA/CB/CC/CD/CE/CF/CG/CI/CJ）はWikimedia Commons
    公式様式素材（route-icon-data.js）を優先する。自前生成の四角
    バッジ（旧__SYM__）は2026-12-21に全削除した。 */
 if(scope&&scope.startsWith("jrcentral")&&window.ROUTE_ICONS
   &&window.ROUTE_ICONS[symbol])return window.ROUTE_ICONS[symbol];
 if(scope){
  const img=otherNumberingImg(scope,symbol);
  if(img)return img;
  /* 他地域スコープで記号画像が欠けていれば空を返し、呼び出し側の
     テキストバッジに任せる（他社記号の誤用防止）。関東系疑似
     スコープだけ関東の路線記号画像で引く。 */
  return isOtherRegionScope(scope)?"":extraNumberingImg(symbol+"00");}
 return extraNumberingImg(symbol+"00");}
/* テキストバッジ（素材が無い駅・路線記号）の様式は Wikipedia
   Category:Japan rail station number templates のテンプレート実物に合わせる:
   白地・太い路線色枠・円形・黒文字（Template:JRH Station Numbering /
   Template:JRS Station Numbering は直径の約1/7の枠・font-weight:600・
   記号を上段／番号を下段に置く）。西鉄用テンプレートは同カテゴリに無いため
   同様式で路線色（赤）枠にする。公式素材がある駅・路線は画像のまま。
   JR北海道・JR四国は路線色と記号色が異なるためテンプレートの記号色表を使う。 */
const TEXT_BADGE_SYMBOL_COLORS={
 jrhokkaido:{A:"#E09C42",AP:"#0098D8",B:"#EB848D",F:"#994A95",G:"#0C9436",
  H:"#487CBC",K:"#7FBE41",M:"#487CBC",N:"#487CBC",S:"#E44550",T:"#EBB1B0",W:"#8A483B"},
 jrshikoku:{B:"#2a6482",D:"#E25885",G:"#009d54",K:"#E25885",M:"#00B5AD",
  N:"#800080",S:"#97AAD6",T:"#9ACD32",U:"#FFA500",Y:"#FFA500"}};
function textBadgeColor(scope,code,color){
 const sym=(String(code||"").match(/^[A-Za-z]+/)||[""])[0].toUpperCase();
 const table=scope==="jrhokkaido"?TEXT_BADGE_SYMBOL_COLORS.jrhokkaido
  :scope&&scope.startsWith("jrshikoku")?TEXT_BADGE_SYMBOL_COLORS.jrshikoku:null;
 return (table&&table[sym])||color||"#1484c9";}
function textBadgeHtml(code,color,cls="",scope=""){
 const m=String(code).match(/^([A-Za-z]+)(\d+(?:-\d+)?)$/);
 const inner=m?`<small>${esc(m[1])}</small><b>${esc(m[2])}</b>`:esc(code);
 const kind=m?"nb-code":"nb-sym";
 return `<span class="num-badge ${kind} ${cls}" style="--nb:${textBadgeColor(scope,code,color)}">${inner}</span>`;}
/* ナンバリング記号が無い路線は、JR東日本公式運行情報の路線色表示に倣い
   路線色の正方形を記号代わりに出す。
   色の正方形は自前生成ナンバリングではない（記号・番号は描かない）。 */
function lineColorSquareHtml(color,cls=""){
 if(!color)return `<span class="dot"></span>`;
 const c=/^#/.test(color)?color:"#"+color;
 return `<span class="line-color-square ${cls}" style="background:${esc(c)}" aria-hidden="true"></span>`;}
function numBadgeHtml(code,color,cls="",scope=""){
 if(!code)return lineColorSquareHtml(color,cls);
 if(scope){
  const img=otherNumberingImg(scope,code)||scopedNumberingImgFallback(scope,code);
  if(img)return `<img class="num-img ${cls}" src="${img}" alt="${esc(code)}">`;
  return textBadgeHtml(code,color,cls,scope);}
 const om=String(code).match(/^(OH|OE|OT)(\d+)$/);
 if(om&&window.ODAKYU_NUMBERING){
  const base={OH:0,OE:47,OT:63}[om[1]];
  const svg=window.ODAKYU_NUMBERING[String(base+parseInt(om[2],10)).padStart(2,"0")];
  if(svg)return `<span class="num-svg ${cls}" title="${esc(code)}">${svg}</span>`;}
 const img=extraNumberingImg(code);
 if(img)return `<img class="num-img ${numSymClass(code)} ${cls}" src="${img}" alt="${esc(code)}">`;
 return textBadgeHtml(code,color,`${numSymClass(code)} ${cls}`,"");}
/* 路線グループ見出し: 記号画像（*-00）＋路線名。画像が無ければ記号テキストバッジ */
function sectionTitleHtml(symbol,label,color,scope=""){
 const img=symbol?routeSymbolImg(symbol,scope):"";
 const badge=img?`<img class="num-img section-num ${scope?"":numSymClass(symbol+"00")}" src="${img}" alt="${esc(symbol)}">`
  :symbol?numBadgeHtml(symbol+"",color,"section-num",scope)
  :color?lineColorSquareHtml(color,"section-num"):"";
 return `<p class="section-title">${badge}<span>${esc(label)}</span></p>`;}
/* 近似・出典などの注記は折りたたんで一段下げる（列車情報を主役にする） */
function noteDetailsHtml(text){
 return text?`<details class="note-details"><summary>注記</summary><p>${esc(text)}</p></details>`:"";}
function tlNumHtml(code,color,opts={}){
 const cls=opts.passed?"gray":"";
 if(opts.svg)return `<span class="tl-num"><span class="num-svg">${opts.svg}</span></span>`;
 if(opts.img)return `<span class="tl-num"><img class="num-img ${numSymClass(code)}" src="${opts.img}" alt="${esc(code||"")}"></span>`;
 /* ナンバリングが無い駅でも停車/通過の丸を路線の縦線上に出す
    （事例: 大宮以北で丸が表示されなかった） */
 if(!code)return `<span class="tl-num"><span class="dot"></span></span>`;
 return `<span class="tl-num">${numBadgeHtml(code,color,cls,opts.scope||"")}</span>`;}
/* 小田急公式ナンバリングSVG: 駅コード→SVG番号（01-47小田原線/48-63江ノ島線/64-70多摩線/71箱根湯本） */
function odakyuNumberingSvg(code,name){
 const n=parseInt(code,10);let num=null;
 if(name==="箱根湯本")num=71;
 else if(n>=1&&n<=47)num=n;
 else if(n>=51&&n<=66)num=48+(n-51);
 else if(n>=71&&n<=77)num=64+(n-71);
 if(num==null)return "";
 return (window.ODAKYU_NUMBERING||{})[String(num).padStart(2,"0")]||"";}
function odakyuNumHtml(st){
 const svg=st?odakyuNumberingSvg(st.station_code,st.station_name):"";
 if(svg)return `<span class="num-svg" title="${esc(String(st.station_numbering||"").trim())}">${svg}</span>`;
 /* 小田急マスタには直通先駅も入る（千代田線C02〜C20等、末尾空白付き）。
    自社SVGが無い記号は画像で出す。番号自体が無い直通先（JR常磐線各停等）は
    空を返し、呼び出し側の全体引き（JL30等）に任せる。テキスト表示はしない。 */
 const code=String(st?.station_numbering||"").trim();
 return code?numBadgeHtml(code,"#1484c9"):"";}
function odakyuStopNumHtml(code,name){
 const st=stationByCode(code);
 return odakyuNumHtml(st)||throughDestNumHtml(name)
  ||globalDestNum(name,["odakyu","metro","jr"],["metro:chiyoda","jr:49"]);}
function jrNumberingImg(code){
 if(!code)return "";
 return (window.JR_NUMBERING_IMAGES||{})[String(code).split("・")[0]]||"";}
function jrNumHtml(code,color){
 const img=jrNumberingImg(code)||extraNumberingImg(String(code||"").split("・")[0]);
 if(img)return `<img class="num-img num-jr" src="${img}" alt="${esc(String(code).split("・")[0])}">`;
 return code?numBadgeHtml(String(code).split("・")[0],color):"";}
/* JR画面の路線記号（路線一覧・乗換チップ用）。
   画面内の先頭駅の記号で決めると、直通・並走区間の記号になる
   （宇都宮線・高崎線=JS、上野東京ライン=JS、中央・総武線=JC、
   中央本線=SN、篠ノ井線=SE、常磐線快速=JL 等）ため画面ごとに固定する。
   記号が無い路線（総武本線千葉以東・新幹線・特急系画面等）は空。 */
const JR_SCREEN_SYMBOL={"31":"JC","32":"JT","34":"JU","35":"JC","40":"JK","41":"JE",
 "43":"JA","46-1":"JS","46-2":"JS","47":"JJ","49":"JL","52":"JO","55":"JU","56":"JB",
 "57":"JC","58":"CO","60":"JT","62-1":"JO","62-2":"JO","62-3":"JO","63":"JN",
 "67-1":"JM","67-2":"JM","68":"JY","69":"JO","70":"JH","77":"SN",
 "102-8":"JU","102-12":"JU","102-16":"JJ"};
/* 特急系画面はマスタに駅番号が無いが、経路の路線記号は一意に決まる。
   この記号の候補だけ同一駅コードから補完を許可する。 */
const JR_SERVICE_SCREEN_SYMBOLS={"901":["JT"],"902":["JS","JT"],"903":["JC","CO","SN"],
 "904":["JJ","JT"],"905":["JU"],"101-1":["JO"],"101-3":["JO","JC"]};
/* 複数記号を持つ駅（JC12・JB01三鷹、JB22・JO22錦糸町、JL32・JJ10取手等）は
   現在画面の路線記号の方を選ぶ。先頭固定だと中央・総武線画面でJC、
   総武快速線画面でJB、常磐線快速画面でJL等の別路線記号になる。 */
const JR_SCREEN_NUM_PREF={"34":["JU","JS"],"43":["JA","JS","SO"],"46-1":["JS","JT"],
 "46-2":["JS","JO"],"47":["JJ","JT"],"49":["JL","JJ"],"52":["JO"],"53":["JO"],
 "55":["JU","JS"],"56":["JB"],"57":["JC","CO","SN"],"58":["CO","JC","SN"],
 "62-2":["JO","JB"],"62-3":["JO","JL"],"67-1":["JM","JE"],"67-2":["JM","JE"],
 "69":["JO","JS"],"70":["JH","JK"],"77":["SN","SE","CO"],
 "102-8":["JU","JT"],"102-12":["JU","JT"],"102-16":["JJ","JT"]};
function jrScreenCodeOf(scr){
 if(!scr)return "";
 if(scr._code)return scr._code;
 for(const[code,s]of Object.entries(window.JR_SCREENS||{}))if(s===scr)return code;
 return "";}
function jrPickOwnCode(st,scr){
 const codes=String(st?.[3]||"").split("・").filter(Boolean);
 if(codes.length<2)return codes[0]||"";
 const pref=JR_SCREEN_NUM_PREF[jrScreenCodeOf(scr)]
  ||[JR_SCREEN_SYMBOL[jrScreenCodeOf(scr)]].filter(Boolean);
 for(const sym of pref){
  const hit=codes.find(c=>(c.match(/^[A-Za-z]+/)?.[0]||"")===sym);
  if(hit)return hit;}
 return codes[0];}
/* JRマスタで記号なしの駅の補完は、同一駅コード（同一物理駅）かつ
   現在画面の路線記号（画面内に現れる記号／特急系画面の経路記号）と
   一致する候補だけに限る。同名別駅（水戸線大和→相鉄SO14、相模線厚木→
   小田急OH33等）や、記号の無い路線への他路線記号（内房線千葉→JB39、
   八高線八王子→JC22、新幹線東京→JK26等）は付けない。 */
let jrNumberingComplementCache=null;
function jrNumberingComplement(){
 if(jrNumberingComplementCache)return jrNumberingComplementCache;
 const byCode=new Map();
 for(const scr of Object.values(window.JR_SCREENS||{})){
  for(const st of scr.stations||[]){
   for(const code of String(st[3]||"").split("・").filter(Boolean)){
    const cand={code,color:st[4]?"#"+st[4]:"#"+(scr.color||"009e60")};
    if(!byCode.has(st[2]))byCode.set(st[2],[]);
    if(!byCode.get(st[2]).some(x=>x.code===code))byCode.get(st[2]).push(cand);}}}
 jrNumberingComplementCache={byCode};
 return jrNumberingComplementCache;}
function jrComplementedNum(st,scr){
 if(!st)return{code:"",color:"#"+(scr?.color||"009e60"),complemented:false};
 const own=jrPickOwnCode(st,scr);
 if(own)return{code:own,color:st[4]?"#"+st[4]:"#"+(scr?.color||"009e60"),complemented:false};
 const {byCode}=jrNumberingComplement();
 const cands=byCode.get(st[2])||[];
 if(!cands.length)return{code:"",color:"#"+(scr?.color||"009e60"),complemented:false,reason:"JRマスタに駅ナンバリング自体が無い"};
 const screenSyms=(scr?.stations||[]).map(x=>jrPickOwnCode(x,scr).match(/^[A-Za-z]+/)?.[0]).filter(Boolean);
 const allowed=[...(JR_SERVICE_SCREEN_SYMBOLS[jrScreenCodeOf(scr)]||[]),
  ...(JR_SCREEN_NUM_PREF[jrScreenCodeOf(scr)]||[]),...screenSyms];
 const symOf=c=>c.code.match(/^[A-Za-z]+/)?.[0]||"";
 const hit=allowed.map(sym=>cands.find(c=>symOf(c)===sym)).find(Boolean);
 if(!hit)return{code:"",color:"#"+(scr?.color||"009e60"),complemented:false,reason:"現在路線の記号ではないため補完しない"};
 return{code:hit.code,color:hit.color,complemented:true};}
function jrStationNumHtml(st,scr){
 const r=jrComplementedNum(st,scr);
 return r.code?jrNumHtml(r.code,r.color):"";}
/* 正式名化とカード帯略称。
   発車案内・備考・詳細・スタック・My駅では正式名を使う。
   カード帯だけは種別=全角2文字、行先=全角3文字まで。
   全角=2単位、半角=1単位（ﾗｲﾅｰ は全角2文字相当）。 */
const FORMAL_DEST={"成城":"成城学園前","向ヶ丘":"向ヶ丘遊園","新百合":"新百合ヶ丘","大野":"相模大野",
 "片瀬":"片瀬江ノ島","江ノ島":"片瀬江ノ島","湯本":"箱根湯本","新　宿":"新宿","小田急相模原":"小田急相模原",
 "羽田空港":"羽田空港第１・第２ターミナル","羽田空港第1・第2ターミナル":"羽田空港第１・第２ターミナル",
 "新逗子":"逗子・葉山","元町中華街":"元町・中華街","押上":"押上",
 "押上（スカイツリー前）":"押上","京王線新宿":"新宿","東葉勝田台":"東葉勝田台"};
/* 駅名の都道府県括弧（霞ヶ関（埼玉県）等）は表示・照合とも外す。
   押上・西鉄福岡（天神）のような意味のある括弧は残す。 */
const PREFECTURE_RE=/[（(](?:北海道|青森県|岩手県|宮城県|秋田県|山形県|福島県|茨城県|栃木県|群馬県|埼玉県|千葉県|東京都|神奈川県|新潟県|富山県|石川県|福井県|山梨県|長野県|岐阜県|静岡県|愛知県|三重県|滋賀県|京都府|大阪府|兵庫県|奈良県|和歌山県|鳥取県|島根県|岡山県|広島県|山口県|徳島県|香川県|愛媛県|高知県|福岡県|佐賀県|長崎県|熊本県|大分県|宮崎県|鹿児島県|沖縄県)[）)]/g;
const OPERATOR_PAREN_RE=/[（(](?:[^）)]*(?:小田急|相鉄|東急|東京メトロ|都営|京王|京成|京急|西武|東武|埼玉高速|東葉高速|りんかい|JR)[^）)]*)[）)]/g;
function stripPrefecture(name){return String(name||"").replace(PREFECTURE_RE,"").replace(OPERATOR_PAREN_RE,"");}
function formalDest(name){
 return String(name||"").split("/").map(part=>{
  const t=stripPrefecture(part.trim()).replace(/[\s　]+/g,"").replace(/行き$|行$/,"")
   .replace(/^押上[〈＜\[（(].*スカイツリー前[〉＞\]）)]$/,"押上");
  if(!t)return t;
  if(FORMAL_DEST[t])return FORMAL_DEST[t];
  const exact=(stations||[]).find(st=>st.station_name===t);
  if(exact)return exact.station_name;
  /* 略称の前方一致は一意な場合だけ（相模→相模大野/相模原等の誤展開防止） */
  const pref=t.length>=2?(stations||[]).filter(st=>st.station_name.startsWith(t)):[];
  return pref.length===1?pref[0].station_name:t;}).join("／");}
/* 空港ターミナル別駅の行先表示（Ogawa指示 2026-12-26）。
   羽田は第3／第1・第2、成田は空港第2ビル／成田空港に分かれるが、
   行先としては「羽田空港」「成田空港」にまとめ、ナンバリングは
   両駅分を並べて出す（例: KK16 KK17 羽田空港行）。
   停車駅表の駅名・内部照合（formalDest）は実際の駅名のまま変えない。
   他の空港駅（関西空港・中部国際空港・福岡空港・新千歳空港・大阪空港等）は
   ターミナル別に駅が分かれていないため対象外。 */
const AIRPORT_DEST_GROUPS=[
 {display:"羽田空港",abbr:"羽田空",
  re:/^羽田空港(?:第[123](?:・第[12])?ターミナル)?$/,
  codes:{keikyu:["KK16","KK17"],toei:["KK16","KK17"]},
  colors:{keikyu:"#33c2e4",toei:"#33c2e4"}},
 {display:"成田空港",abbr:"成田空",
  re:/^(?:成田空港(?:[（(]成田第1ターミナル[）)])?|空港第2ビル)$/,
  codes:{keisei:["KS41","KS42"],toei:["KS41","KS42"],jr:["JO36","JO37"]},
  colors:{keisei:"#0060b0",toei:"#0060b0",jr:"#00bb85"}}];
function airportDestGroup(name){
 const t=String(name||"").normalize("NFKC").replace(/[\s　]+/g,"")
  .replace(/行き$|行$/,"");
 const formal=formalDest(t).normalize("NFKC");
 return AIRPORT_DEST_GROUPS.find(g=>g.re.test(t)||g.re.test(formal))||null;}
/* 行先・始発の表示名。複数行先（／・改行区切り）は各々まとめる */
function displayDest(name){
 return String(name||"").split("\n").map(line=>
  line.split("／").map(part=>{
   const g=airportDestGroup(part);
   return g?g.display:formalDest(part);}).join("／")).join("\n");}
/* 空港行先のナンバリング（両駅分）。opsは優先順の会社ID。
   該当会社が無ければ登録済みの先頭会社の記号で出す（単独表示に落とさない） */
function airportDestNumHtml(name,ops){
 const g=airportDestGroup(name);
 if(!g)return "";
 const op=(ops||[]).find(o=>g.codes[o])||Object.keys(g.codes)[0];
 return `<span class="airport-dest-nums">${g.codes[op]
  .map(c=>numBadgeHtml(c,g.colors[op]||"#888")).join("")}</span>`;}
function formalizeGuideText(text){
 let out=String(text||"");
 const pairs=[["江ノ島止まり","片瀬江ノ島止まり"],["江ノ島行き","片瀬江ノ島行き"],["江ノ島行","片瀬江ノ島行"],
  ["大野止まり","相模大野止まり"],["大野行き","相模大野行き"],["大野行","相模大野行"],
  ["新百合止まり","新百合ヶ丘止まり"],["新百合行き","新百合ヶ丘行き"],
  ["成城止まり","成城学園前止まり"],["成城行き","成城学園前行き"],
  ["向ヶ丘止まり","向ヶ丘遊園止まり"],["向ヶ丘行き","向ヶ丘遊園行き"],
  ["湯本止まり","箱根湯本止まり"],["湯本行き","箱根湯本行き"],
  ["羽田空港第１・第２ターミナル","羽田空港"],["羽田空港第1・第2ターミナル","羽田空港"],
  ["羽田空港第３ターミナル","羽田空港"],["羽田空港第3ターミナル","羽田空港"],
  ["空港第2ビル","成田空港"]];
 for(const[a,b]of pairs)out=out.split(a).join(b);
 return out;}
function textWidthUnits(str){
 let w=0;
 for(const ch of String(str||"")){
  const c=ch.codePointAt(0);
  w+=(c>=0x20&&c<=0x7e)||(c>=0xff61&&c<=0xff9f)||ch==="✈"?1:2;}
 return w;}
/* 京急エアポート急行は2025年12月改正で「急行」に改称されたが、
   公式データ（京急アプリ・都営・時刻表）が旧名を返すため新名に寄せる。
   エアポート快特はバッジ幅に入らないため「✈快特」、
   アクセス特急は「アクセス」を半角にして「ｱｸｾｽ特急」で表示する
   （内部種別名は色・同一判定のため正式名のまま保持する）。 */
function normalizeTypeName(type){
 const t=String(type||"").trim();
 /* 種別欠落時の内部コード（東急UNDER_ARC等）が生表示されないよう、
    英大文字コードは欠落として扱う。S-TRAINは正式な愛称表記。 */
 if(/^[A-Z][A-Z0-9_ ]*$/.test(t)&&t!=="S-TRAIN")return"";
 return t==="エアポート急行"?"急行":t;}
function displayTypeName(type){
 const t=normalizeTypeName(type);
 if(t==="エアポート快特")return"✈快特";
 if(t==="アクセス特急")return"ｱｸｾｽ特急";
 return t;}
const TYPE_ABBR={"各駅停車":"各停","普通":"普通","快速急行":"快急","快速特急":"快特","通勤急行":"通急",
 "通勤準急":"通準","通勤快速":"通快","通勤特急":"通特","区間急行":"区急","区間準急":"区準",
 "区間快速":"区快","特別快速":"特快","新快速":"新快","アクセス特急":"ｱｸ特","ｱｸｾｽ特急":"ｱｸ特","エアポート快特":"✈快特","✈快特":"✈快特",
 "エアポート急行":"急行","川越特急":"川特","ウィング号":"翼号","イブニング・ウィング":"翼号",
 "スカイライナー":"ﾗｲﾅｰ","モーニングライナー":"ﾗｲﾅｰ","イブニングライナー":"ﾗｲﾅｰ",
 "シティライナー":"ﾗｲﾅｰ","京王ライナー":"ﾗｲﾅｰ","拝島ライナー":"ﾗｲﾅｰ","THライナー":"ﾗｲﾅｰ",
 "Fライナー":"ﾗｲﾅｰ","F快急":"F快急","F急行":"F急行","F特急":"F特急","S-TRAIN":"S-","Mt.TAKAO":"高尾","東葉快速":"東快",
 "快速":"快速","急行":"急行","準急":"準急","特急":"特急","快特":"快特","臨時":"臨時","回送":"回送",
 "関空特急":"関空","関空・紀州路快速":"関紀","紀州路快速":"紀快","大和路快速":"大快",
 "みやこ路快速":"み快","丹波路快速":"丹快","区間快速急行":"区快","ミュースカイ":"ﾐｭｰ",
 "特別快速":"特快","貸切":"貸切",
 "試運転":"試運","団体":"団体","複数":"複数"};
function typeAbbrForBand(type){
 const t=normalizeTypeName(type);
 if(!t||t==="undefined"||t==="null")return "";
 if(TYPE_ABBR[t])return TYPE_ABBR[t];
 if(/ライナー$/.test(t))return "ﾗｲﾅｰ";
 if(textWidthUnits(t)<=4)return t;
 /* 未登録種別は意味を落とし過ぎないよう先頭の判別文字を残す */
 return [...t].slice(0,2).join("");}
const DEST_BAND_ABBR={
 "片瀬江ノ島":"江ノ島","相模大野":"大野","たまプラーザ":"たまﾌﾟ","新百合ヶ丘":"新百合","成城学園前":"成城前",
 "向ヶ丘遊園":"向ヶ丘","箱根湯本":"湯本","高幡不動":"高幡","京王八王子":"八王子",
 "京王多摩センター":"多摩ｾﾝ","小田急多摩センター":"多摩ｾﾝ","多摩センター":"多摩ｾﾝ",
 "府中競馬正門前":"競馬場","京王よみうりランド":"よみｰﾄﾞ","読売ランド前":"読売前",
 "京王稲城":"稲城","京王堀之内":"堀之内","京王片倉":"片倉","京王永山":"永山","小田急永山":"永山",
 "京王多摩川":"多摩川","多摩動物公園":"動物園","羽沢横浜国大":"羽沢","押上":"押上",
 "羽田空港第１・第２ターミナル":"羽田空","羽田空港第3ターミナル":"羽田空","成田空港":"成田空",
 "千葉ニュータウン中央":"千葉NT","印西牧の原":"牧の原","印旛日本医大":"印旛医","流山セントラルパーク":"流山CP",
 "流山おおたかの森":"おお森","柏の葉キャンパス":"柏葉CP","とうきょうスカイツリー":"ｽｶｲﾂﾘ",
 "南町田グランベリーパーク":"南町田","元町・中華街":"元中華","逗子・葉山":"逗子葉",
 "西武球場前":"球場前","西武秩父":"秩父","西武新宿":"西新宿","京成上野":"京上野","京成高砂":"京高砂",
 "京成津田沼":"京津沼","京成成田":"京成田","京成千葉":"京千葉","京成金町":"京金町","京成大久保":"京大久",
 "京急蒲田":"京蒲田","京急川崎":"京川崎","京急久里浜":"京久里","京急田浦":"京田浦","京急大津":"京大津",
 "京急長沢":"京長沢","京急富岡":"京富岡","京急新子安":"京新子","京急東神奈川":"京東神",
 "京急鶴見":"京鶴見","京急安浦":"京安浦","京急堀ノ内":"京堀内","京急馬堀海岸":"京馬堀",
 "東武動物公園":"東武公","東武宇都宮":"東宇都","東武日光":"東日光","東武練馬":"東練馬","東武東上":"東東上",
 "東武和泉":"東和泉","東武竹沢":"東竹沢","東武金崎":"東金崎","東武ワールドスクウェア":"東武WS",
 "横浜市営地下鉄":"横浜市","センター北":"ｾﾝﾀ北","センター南":"ｾﾝﾀ南","新横浜":"新横浜",
 "武蔵小杉":"武小杉","武蔵溝ノ口":"武溝口","溝の口":"溝の口","たまプラーザ":"たまﾌﾟ","中央林間":"中央林",
 "南栗橋":"南栗橋","森林公園":"森林公","川越市":"川越市","西高島平":"西高島","高島平":"高島平",
 "新高島平":"新高島","板橋区役所前":"板区役","板橋本町":"板本町","志村三丁目":"志三丁","志村坂上":"志坂上",
 "西新宿五丁目":"西新五","東新宿":"東新宿","新宿西口":"新西口","新宿三丁目":"新三丁","若松河田":"若松河",
 "牛込柳町":"牛柳町","牛込神楽坂":"牛神楽","本郷三丁目":"本三丁","上野御徒町":"上御徒","新御徒町":"新御徒",
 "清澄白河":"清白河","門前仲町":"門仲町","築地市場":"築市場","赤羽橋":"赤羽橋","麻布十番":"麻布十",
 "青山一丁目":"青山一","国立競技場":"国競技","落合南長崎":"落南長","新江古田":"新江古","練馬春日町":"練春日",
 "明治神宮前":"明神宮","表参道":"表参道","赤坂見附":"赤坂見","国会議事堂前":"国会議","霞ケ関":"霞ケ関",
 "大手町":"大手町","神保町":"神保町","岩本町":"岩本町","馬喰横山":"馬喰横","東日本橋":"東日本","浅草橋":"浅草橋",
 "本所吾妻橋":"本吾妻","白金高輪":"白金高","芝公園":"芝公園","御成門":"御成門","内幸町":"内幸町",
 "水道橋":"水道橋","西巣鴨":"西巣鴨","新板橋":"新板橋","本蓮沼":"本蓮沼","西台":"西台","蓮根":"蓮根",
 "小竹向原":"小竹向","地下鉄成増":"地下成","地下鉄赤塚":"地下赤","和光市":"和光市","成増":"成増",
 "朝霞台":"朝霞台","志木":"志木","柳瀬川":"柳瀬川","みずほ台":"みずほ","鶴瀬":"鶴瀬","ふじみ野":"ふじみ",
 "上福岡":"上福岡","新河岸":"新河岸","川越":"川越","霞ケ関":"霞ケ関","鶴ケ島":"鶴ケ島","若葉":"若葉",
 "坂戸":"坂戸","北坂戸":"北坂戸","高坂":"高坂","東松山":"東松山","森林公園":"森林公","つきのわ":"つきの",
 "武蔵嵐山":"武嵐山","小川町":"小川町","東武竹沢":"東竹沢","みなみ寄居":"南寄居","男衾":"男衾","鉢形":"鉢形",
 "玉淀":"玉淀","寄居":"寄居","越生":"越生","東毛呂":"東毛呂","武州長瀬":"武長瀬","武州唐沢":"武唐沢",
 "一本松":"一本松","西大家":"西大家","川角":"川角","北坂戸":"北坂戸",
 "東葉勝田台":"東葉勝","八千代緑が丘":"八千緑","船橋日大前":"船日大","北習志野":"北習志","飯山満":"飯山満",
 "東海神":"東海神","西船橋":"西船橋","浦和美園":"浦美園","東川口":"東川口","鳩ケ谷":"鳩ケ谷",
 "南鳩ケ谷":"南鳩谷","川口元郷":"川元郷","赤羽岩淵":"赤岩淵","王子神谷":"王神谷","志茂":"志茂",
 "西ケ原":"西ケ原","本駒込":"本駒込","東大前":"東大前","後楽園":"後楽園","飯田橋":"飯田橋",
 "市ケ谷":"市ケ谷","四ツ谷":"四ツ谷","永田町":"永田町","溜池山王":"溜山王","六本木一丁目":"六本一",
 "麻布十番":"麻布十","白金台":"白金台","目黒":"目黒","不動前":"不動前","武蔵小山":"武小山",
 "西小山":"西小山","洗足":"洗足","大岡山":"大岡山","奥沢":"奥沢","田園調布":"田園調","多摩川":"多摩川",
 "新丸子":"新丸子","元住吉":"元住吉","日吉":"日吉","新綱島":"新綱島","新横浜":"新横浜",
 "羽沢横浜国大":"羽沢","西谷":"西谷","鶴ヶ峰":"鶴ヶ峰","二俣川":"二俣川","希望ヶ丘":"希望丘",
 "三ツ境":"三ツ境","瀬谷":"瀬谷","大和":"大和","相模大塚":"相大塚","さがみ野":"さがみ","かしわ台":"かしわ",
 "海老名":"海老名","南万騎が原":"南万騎","緑園都市":"緑園都","弥生台":"弥生台","いずみ野":"いずみ",
 "いずみ中央":"いず中","ゆめが丘":"ゆめ丘","湘南台":"湘南台","横浜":"横浜","平沼橋":"平沼橋",
 "西横浜":"西横浜","天王町":"天王町","星川":"星川","和田町":"和田町","上星川":"上星川",
 /* 他地域の主要行先（正式名優先・帯は全角3文字まで） */
 "近鉄奈良":"奈良","大阪難波":"難波","大阪上本町":"上本町","大阪阿部野橋":"阿部野",
 "近鉄名古屋":"名古屋","名鉄名古屋":"名古屋","名鉄岐阜":"岐阜","大和西大寺":"西大寺",
 "橿原神宮前":"橿原神","中部国際空港":"中部空","関西空港":"関空","新千歳空港":"新千歳",
 "北海道医療大学":"医療大","大阪城北詰":"城北詰","阪神神戸三宮":"三宮","阪神尼崎":"尼崎",
 "近鉄四日市":"四日市","名鉄一宮":"一宮","東名古屋港":"東名港","吉良吉田":"吉良吉",
 "奥津軽いまべつ":"奥津軽","新函館北斗":"新函館","サッポロビール庭園":"ﾋﾞｰﾙ園"};
function halfwidthKana(str){
 const map={"ァ":"ｧ","ア":"ｱ","ィ":"ｨ","イ":"ｲ","ゥ":"ｩ","ウ":"ｳ","ェ":"ｪ","エ":"ｴ","ォ":"ｫ","オ":"ｵ",
 "カ":"ｶ","ガ":"ｶﾞ","キ":"ｷ","ギ":"ｷﾞ","ク":"ｸ","グ":"ｸﾞ","ケ":"ｹ","ゲ":"ｹﾞ","コ":"ｺ","ゴ":"ｺﾞ",
 "サ":"ｻ","ザ":"ｻﾞ","シ":"ｼ","ジ":"ｼﾞ","ス":"ｽ","ズ":"ｽﾞ","セ":"ｾ","ゼ":"ｾﾞ","ソ":"ｿ","ゾ":"ｿﾞ",
 "タ":"ﾀ","ダ":"ﾀﾞ","チ":"ﾁ","ヂ":"ﾁﾞ","ツ":"ﾂ","ヅ":"ﾂﾞ","テ":"ﾃ","デ":"ﾃﾞ","ト":"ﾄ","ド":"ﾄﾞ",
 "ナ":"ﾅ","ニ":"ﾆ","ヌ":"ﾇ","ネ":"ﾈ","ノ":"ﾉ","ハ":"ﾊ","バ":"ﾊﾞ","パ":"ﾊﾟ","ヒ":"ﾋ","ビ":"ﾋﾞ","ピ":"ﾋﾟ",
 "フ":"ﾌ","ブ":"ﾌﾞ","プ":"ﾌﾟ","ヘ":"ﾍ","ベ":"ﾍﾞ","ペ":"ﾍﾟ","ホ":"ﾎ","ボ":"ﾎﾞ","ポ":"ﾎﾟ",
 "マ":"ﾏ","ミ":"ﾐ","ム":"ﾑ","メ":"ﾒ","モ":"ﾓ","ャ":"ｬ","ヤ":"ﾔ","ュ":"ｭ","ユ":"ﾕ","ョ":"ｮ","ヨ":"ﾖ",
 "ラ":"ﾗ","リ":"ﾘ","ル":"ﾙ","レ":"ﾚ","ロ":"ﾛ","ワ":"ﾜ","ヲ":"ｦ","ン":"ﾝ","ー":"ｰ","・":"･"};
 return [...String(str||"")].map(c=>map[c]||c).join("");}
function destAbbrForBand(dest){
 const air=airportDestGroup(dest);
 if(air)return air.abbr;
 const formal=formalDest(dest).replace(/方面$/,"");
 if(!formal)return "";
 if(textWidthUnits(formal)<=6)return formal;
 if(DEST_BAND_ABBR[formal])return DEST_BAND_ABBR[formal];
 let s=formal.replace(/^(京王|小田急|西武|京成|京急|東武|東急|東京メトロ|都営|相鉄|京阪|近鉄|名鉄|JR)/,"")
  .replace(/[〈〉《》［］\[\]（）()]/g,"").replace(/駅$/,"");
 if(textWidthUnits(s)<=6)return s;
 const half=halfwidthKana(s);
 if(textWidthUnits(half)<=6)return half;
 /* 区切りがある駅は判別しやすい側を残す（元町・中華街、逗子・葉山等） */
 const parts=s.split(/[・･]/).filter(Boolean);
 if(parts.length>1){
  const joined=parts.map(p=>[...p][0]||"").join("")+[...parts[parts.length-1]].slice(1,2).join("");
  if(textWidthUnits(joined)<=6)return joined;}
 let out="";
 for(const ch of half){
  if(textWidthUnits(out+ch)>6)break;
  out+=ch;}
 return out;}
function abbrDest(main){
 return String(main||"").split("\n").map(line=>{
  const i=line.indexOf("・");
  if(i<0)return destAbbrForBand(line);
  const ta=typeAbbrForBand(line.slice(0,i));
  return (ta||"－")+"・"+(destAbbrForBand(line.slice(i+1))||"－");}).join("\n");}
function bandHtml(main,cars,numHtml,prefixHtml,style){
 const shown=abbrDest(main).split("\n").join("／");
 const longest=textWidthUnits(shown);
 const cls=longest>13?" xxlong":longest>11?" xlong":longest>9?" long":"";
 /* デザイン仕様: カード帯（四角側）は種別・行先・両数のみ。
    行先ナンバリング・ロゴはカードに入れない（詳細/発車案内側で表示）。 */
 /* 欠けている要素はダッシュ表示（固定サイズ維持） */
 /* 部分色分けのある種別は略称部分だけ色分けし、行先は帯の文字色のまま */
 let mainHtml=esc(shown||"－");
 if(style&&style.parts&&shown.includes("・")){
  const i=shown.indexOf("・");
  mainHtml=typeNameHtml(shown.slice(0,i),style)+esc(shown.slice(i));}
 return `<div class="band${cls}"><span class="band-main">${mainHtml}</span><span class="band-cars">${esc(cars||"－")}</span></div>`;}
/* Fライナー: 愛称であり種別ではない。区間ごとの種別で表示し、ロゴで愛称を示す。
   みなとみらい線・東横線内=特急、副都心線内=急行、東上線内・西武線内=快速急行。
   メトロはtrainFliner、東急はkind=F_LINERで明示される。東武・西武のデータに
   愛称フラグが無いため、元町・中華街行き快速急行をFライナーとして扱う
   （日中の最速直通列車に付く愛称のため）。 */
function isFLinerTrain(t){
 if(!t)return false;
 if(t.fliner||t.type==="Fライナー")return true;
 const origin=trainOriginOp(t,"");
 return (origin==="tobu"||origin==="seibu")&&t.type==="快速急行"
  &&formalDest(t.dest||"")==="元町・中華街";}
/* Fライナーの区間会社と種別色。
   西武線内=紫 快速急行／東武線内=青 快速急行／副都心線内=赤 急行／
   東急・みなとみらい線内=オレンジ 特急。所属会社ではなく現在区間で決める。 */
function flinerSectionCompany(op,line,t){
 let label=(t&&t.segmentLabel)||"";
 if(!label&&line&&t&&typeof genTrainIdx==="function"){
  const idx=genTrainIdx(t,line);
  if(idx!=null&&line.stations&&line.stations.length){
   const st=line.stations[Math.max(0,Math.min(line.stations.length-1,Math.round(idx)))];
   label=(st&&st[4])||"";}}
 if(/東横線|みなとみらい/.test(label))return"tokyu";
 if(/副都心線/.test(label))return"metro";
 if(/東上線/.test(label))return"tobu";
 if(/西武/.test(label))return"seibu";
 const lid=line?line.id:"";
 if(lid==="ty"||lid==="tymm")return"tokyu";
 if(/^fukutoshin/.test(lid))return"metro";
 if(/^tojo/.test(lid))return"tobu";
 if(op==="seibu"||op==="tobu"||op==="metro"||op==="tokyu")return op;
 return trainOriginOp(t,op)||"metro";}
const FLINER_SECTION_STYLE={
 seibu:{type:"快速急行",bg:"#7b1fa2",fg:"#fff"},
 tobu:{type:"快速急行",bg:"#0057b8",fg:"#fff"},
 metro:{type:"急行",bg:"#d82116",fg:"#fff"},
 tokyu:{type:"特急",bg:"#f39800",fg:"#fff"}};
function flinerSectionType(op,line,t){
 return (FLINER_SECTION_STYLE[flinerSectionCompany(op,line,t)]
  ||FLINER_SECTION_STYLE.metro).type;}
function flinerSectionStyle(op,line,t){
 const c=FLINER_SECTION_STYLE[flinerSectionCompany(op,line,t)]
  ||FLINER_SECTION_STYLE.metro;
 return{bg:c.bg,fg:c.fg,bd:c.bg};}
function flinerLogoHtml(cls){
 return `<img class="fliner-logo${cls?" "+cls:""}" src="${FLINER_LOGO}" alt="Fライナー">`;}
/* 表示種別名。Fライナーは区間種別を返し、愛称はロゴ側で示す */
function genDisplayType(op,line,t){
 if(isFLinerTrain(t)){
  const sec=flinerSectionCompany(op,line,t);
  /* 東武・西武区間は「快速急行」だとあふれるためFロゴ＋「快急」。
     メトロ区間は「急行」、東急区間は「特急」。 */
  if(sec==="tobu"||sec==="seibu")return"快急";
  return flinerSectionType(op,line,t);}
 return displayTypeName(t&&t.type);}
/* 走行位置カード（デザイン仕様）: 情報は四角側の帯
   （種別・行先・両数）に表示し、尖った進行方向側は列車アイコン＋
   混雑バーのみ。列車番号・行先ナンバリングはカードに入れない。
   上り（画面上方へ進行）はアイコン等→帯、下りは帯→アイコン等。
   帯内の並び（上りは両数→種別・行先、下りは種別・行先→両数）は
   CSSのorderで反転する。全事業者のカード生成はこのヘルパーを通す。 */
function trainCardBodyHtml(up,band,sub){
 /* 女性専用車バッジは本体clip-pathで見切れないようbody外（四角側の外）に出す。
    本体は影専用ラッパーで包む: カード全体にdrop-shadowを付けると
    本体＋重ね輪郭の合体シルエットの影になり、重ね表示で上側カードの
    影が下の輪郭に落ちず消えるため（影はshell.cssの.body-wrap）。 */
 let women="";
 const clean=String(sub).replace(/<span class="women-badge"[^>]*>.*?<\/span>/,m=>{women=m;return "";});
 return `<div class="body-wrap"><div class="body" data-card-order="${up?"sub-first":"band-first"}">${up?clean+band:band+clean}</div></div>${women}`;}
/* 女性専用車バッジ判定。公式情報（各社公式ページ）と同人誌
   「弱冷房車&女性専用車データベース 2026冬」原稿データ
   （2026-11-14調査・公式情報優先）に基づき、事業者・路線・
   種別・行先・編成両数・現在時刻（JST）から判定できる範囲だけ
   表示する。基準駅の到着/発車時刻で定義される設定は、現在時刻が
   その時間帯（到着基準は最大60分前から）にある列車を対象とする
   近似判定。祝日・お盆/年末年始の土休日ダイヤ日・ダイヤ乱れ時の
   設定中止は判定できないため、その旨READMEに明記する。
   号車が公式に確認できないものは号車を出さない。
   設定区間（section）は各社公式ページで確認できた範囲だけ持たせ、
   発車案内・列車詳細のチップに「女性専用車 ◯号車（区間）」と出す。
   列車カードのバッジは幅82pxに区間が収まらないため従来どおり
   「女性専用車」のみ。区間は公式の設定範囲そのものを出し、始発駅が
   列車ごとに変わるものは「○○まで」、終点より手前で終了するものは
   終了駅まで（例: 総武線三鷹行は御茶ノ水まで、南海なんば行は
   天下茶屋まで）を明示する。公式に区間の明記がないもの
   （都営新宿線・大江戸線、京急、西鉄、TX夜間、東武区間準急等）は
   区間を出さない。 */
function womenOnlyInfo(ctx){
 const op=ctx.op||"",line=String(ctx.lineName||""),type=String(ctx.type||""),
  dest=String(ctx.dest||"").replace(/\s/g,""),cars=+ctx.cars||0;
 const now=ctx.now?new Date(ctx.now):new Date();
 const jst=new Date(now.getTime()+(9*60+now.getTimezoneOffset())*60000);
 const dow=jst.getDay(),min=jst.getHours()*60+jst.getMinutes();
 const weekday=dow>=1&&dow<=5;
 const inWin=(a,b)=>min>=a&&min<=b;
 const T=(re)=>re.test(type),D=(re)=>re.test(dest),L=(re)=>re.test(line);
 const carOk=(n)=>!n||cars===n;
 const R=(label,section)=>({label,section:section||""});
 if(/回送|試運転|臨時/.test(type))return null;
 switch(op){
 case "jr":
  if(!weekday)return null;
  if(L(/八高線/))return null; /* 八高線の川越行に女性専用車はない（埼京・川越線ルールの誤発火防止） */
  if(L(/埼京|川越線|りんかい|相鉄線直通/)){
   if(D(/大崎|新木場/)&&inWin(390,580))
    return R("女性専用車 10号車",dest+"まで");
   if(D(/川越|大宮|武蔵浦和|赤羽/)&&inWin(1380,1439))
    return R("女性専用車 10号車",dest+"まで");}
  if(L(/中央線快速|青梅線/)&&D(/東京/)&&T(/快速/)&&!T(/特急/)&&inWin(390,570))
   return R("女性専用車 1号車",L(/青梅線/)?"青梅〜東京":"大月〜東京");
  if(L(/常磐線各駅停車/)&&D(/綾瀬|代々木上原|明治神宮前/)&&inWin(370,570))
   return R("女性専用車 1号車","取手〜"+dest);
  if(L(/中央・総武/)&&D(/三鷹|中野|御茶ノ水/)&&inWin(382,560))
   return R("女性専用車 10号車","千葉〜御茶ノ水");
  /* 京浜東北・根岸線は10両編成のみ。画面名「横浜線・根岸線」も
     「根岸線」に一致するため、横浜線の8両編成（公式に女性専用車の
     設定なし）へ誤発火しないよう両数で切り分ける。両数不明時は
     推測表示しない。 */
  if(L(/京浜東北|根岸線/)&&cars===10&&inWin(390,570))
   return R("女性専用車 3号車",
    D(/大船|横浜|桜木町|磯子|新杉田|洋光台|港南台|本郷台|東京/)
     ?"大宮〜東京":"大船〜品川");
  return null;
 case "odakyu":
  if(!weekday)return null;
  if(D(/綾瀬|北綾瀬|我孫子|取手/)&&T(/急行|準急|各駅停車/)&&inWin(370,570))
   return R("女性専用車 1号車",D(/我孫子|取手/)?"綾瀬まで":"始発駅〜"+dest);
  if(D(/新宿/)&&T(/快速急行|通勤急行|急行/)&&inWin(390,570))
   return R("女性専用車 1号車","始発駅〜新宿");
  return null;
 case "keio":
  if(!weekday||!carOk(10))return null;
  if(D(/新宿|本八幡/)&&T(/特急|急行|区間急行/)&&inWin(390,570))
   return R("女性専用車 10号車","京王線内全区間");
  if(D(/京王八王子|高尾山口|橋本|府中|調布/)&&T(/特急|急行/)&&!T(/区間急行|ライナー/)
    &&inWin(1080,1439))return R("女性専用車 10号車","新宿〜調布");
  return null;
 case "toei":
  if(!weekday)return null;
  if(L(/新宿線/)){
   if(D(/本八幡/)&&inWin(450,570))return R("女性専用車 10号車");
   if(D(/新宿|笹塚|橋本|京王八王子|高尾山口/)&&inWin(405,540))
    return R("女性専用車 1号車");}
  if(L(/大江戸線/)&&!D(/光が丘/)&&inWin(420,510))return R("女性専用車 4号車");
  return null;
 case "sotetsu":
  if(!weekday)return null;
  if(D(/渋谷|池袋|和光市|森林公園|飯能|小川町/)&&inWin(240,570))
   return R("女性専用車 1号車",D(/渋谷/)?"相鉄線内全線・渋谷まで":"相鉄線内全線・池袋まで");
  if(D(/横浜/)&&inWin(360,540))return R("女性専用車 最後部車両","全線・横浜まで");
  if(D(/新宿|川越|大宮|赤羽/)&&inWin(380,570))
   return R("女性専用車 最後部車両","相鉄線内全線・大崎まで");
  return null;
 case "metro":
  if(!weekday)return null;
  if(L(/日比谷線/)&&D(/中目黒/)&&inWin(450,540))
   return R("女性専用車","北千住〜中目黒");
  if(L(/東西線/)&&D(/中野|三鷹/)&&inWin(417,540))
   return R("女性専用車","西船橋〜大手町");
  if(L(/千代田線/)&&carOk(10)&&inWin(430,570))
   return R("女性専用車 1号車","北綾瀬・綾瀬〜代々木上原");
  if(L(/有楽町線/)&&D(/新木場/)&&inWin(240,570))
   return R("女性専用車","和光市・小竹向原〜新木場");
  if(L(/半蔵門線/)&&inWin(240,570))return R("女性専用車","押上〜渋谷");
  if(L(/副都心線/)&&inWin(240,570)
    &&D(/渋谷|元町|湘南台|海老名|池袋/))
   return R("女性専用車",D(/池袋/)?"渋谷〜池袋":"和光市・小竹向原〜渋谷");
  return null;
 case "tokyu":
  if(!weekday)return null;
  if(L(/田園都市線/)&&D(/渋谷|押上|久喜|南栗橋/)&&inWin(240,570))
   return R("女性専用車 10号車",
    D(/久喜|南栗橋/)?"中央林間〜押上":"中央林間〜"+dest);
  if(L(/東横線|みなとみらい線/)&&inWin(240,570))
   return R("女性専用車 1号車",
    D(/元町|横浜|菊名|武蔵小杉|日吉/)?"森林公園・飯能〜元町・中華街"
     :"元町・中華街〜池袋");
  if(L(/新横浜線/)&&inWin(240,570)
    &&!D(/目黒|浦和美園|赤羽岩淵|西高島平|日吉/))
   return R("女性専用車 1号車",
    D(/湘南台|海老名|新横浜/)?"日吉〜新横浜":"海老名・湘南台〜日吉");
  return null;
 case "seibu":
  if(!weekday||!carOk(10))return null;
  if(L(/池袋線|有楽町線/)&&D(/池袋|新木場|渋谷|元町/)
    &&T(/急行|快速|準急/)&&inWin(380,570))
   return R("女性専用車 1号車","飯能〜"+(D(/元町/)?"元町・中華街":dest));
  if(L(/新宿線|拝島線/)&&D(/西武新宿/)&&T(/急行|準急/)&&inWin(380,570))
   return R("女性専用車 1号車","本川越・拝島〜西武新宿");
  return null;
 case "tobu":
  if(!weekday)return null;
  if(L(/東上線/)&&D(/池袋|新木場|渋谷|元町|湘南台|海老名/)
    &&T(/急行|準急/)&&inWin(380,570))
   return R("女性専用車 1号車",
    D(/湘南台|海老名/)?"森林公園〜新横浜"
     :D(/元町/)?"森林公園〜元町・中華街":dest+"まで");
  if(L(/野田線|アーバンパークライン/)&&inWin(240,540))
   return R("女性専用車 柏寄り先頭車両","全区間（大宮〜船橋）");
  if(L(/伊勢崎線|日光線|スカイツリーライン/)){
   if(T(/区間急行|区間準急/)&&cars!==6&&inWin(390,540))
    return R("女性専用車 最後部車両",
     T(/区間急行/)?"館林・南栗橋〜北千住":"");
   if(T(/急行|準急/)&&D(/押上|渋谷|中央林間/)&&inWin(240,560))
    return R("女性専用車 最後部車両",
     D(/中央林間/)?"久喜・南栗橋〜渋谷":"久喜・南栗橋〜"+dest);
   if(T(/普通|各駅停車/)&&D(/中目黒/)&&inWin(390,540))
    return R("女性専用車 最後部車両","南栗橋〜中目黒");}
  return null;
 case "keisei":
  if(weekday&&T(/通勤特急/)&&D(/京成上野|上野/)&&inWin(380,510))
   return R("女性専用車 1号車","始発駅〜京成上野");
  return null;
 case "keikyu":
  if(weekday&&T(/快特|特急/)&&D(/品川/)&&inWin(420,540))
   return R("女性専用車 先頭車両");
  return null;
 case "tx":
  if(!weekday)return null;
  if(D(/秋葉原/)&&inWin(240,540))return R("女性専用車 1号車","全区間");
  if(D(/つくば|守谷/)&&inWin(1080,1439))return R("女性専用車 1号車");
  return null;
 case "jrwest":
  /* 毎日・始発〜終電。編成両数が確認できる場合だけ判定する */
  if(L(/琵琶湖線|JR京都線|京都線|JR神戸線|神戸線/)&&T(/普通/)&&cars===7)
   return R("女性専用車 5号車相当",L(/神戸線/)?"大阪〜加古川":"草津〜大阪");
  if(L(/宝塚線/)&&T(/普通|快速|区間快速/)&&cars===7)
   return R("女性専用車 5号車相当","大阪・尼崎〜篠山口");
  if(L(/東西線|学研都市線/)&&T(/普通|快速|区間快速/)&&cars===7)
   return R("女性専用車 5号車",L(/学研都市線/)?"木津〜京橋":"京橋〜尼崎");
  if(L(/環状線|ゆめ咲線/)&&T(/普通/)&&cars===8)
   return R("女性専用車 4号車","全線");
  if(L(/阪和線/)&&T(/普通|区間快速|快速/)&&cars===6)
   return R("女性専用車 3号車","天王寺〜和歌山");
  if(L(/大和路線/)&&T(/普通|快速/)&&cars===6)
   return R("女性専用車 3号車","奈良〜JR難波");
  if(L(/おおさか東線/)&&T(/普通/)&&cars===6)
   return R("女性専用車 3号車","大阪〜久宝寺");
  if(L(/和歌山線/)&&T(/普通|快速/)&&cars===6)
   return R("女性専用車 3号車","王寺〜高田");
  return null;
 case "hankyu":
  if(!weekday||!T(/通勤特急/)||!inWin(360,570))return null;
  if(L(/神戸本線/))return R("女性専用車 8号車","大阪梅田〜新開地");
  if(L(/宝塚本線/)&&D(/大阪梅田|梅田/))
   return R("女性専用車 8号車","川西能勢口〜大阪梅田");
  if(L(/京都本線/))return R("女性専用車 5号車","大阪梅田〜京都河原町");
  return null;
 case "hanshin":
  if(weekday&&L(/本線/)&&T(/区間特急/)&&D(/大阪梅田|梅田/)&&inWin(360,510))
   return R("女性専用車 大阪梅田側から4両目","御影〜大阪梅田");
  return null;
 case "keihan":
  if(weekday&&L(/本線/)&&T(/特急/)&&!T(/ライナー/)&&inWin(360,570))
   return R("女性専用車 京都側から1両目","淀屋橋〜出町柳");
  return null;
 case "kintetsu":
  if(weekday&&L(/奈良線|難波線/)&&T(/快速急行/)&&D(/大阪難波|難波/)
    &&cars===10&&inWin(240,570))
   return R("女性専用車 最後尾車両","近鉄奈良〜大阪難波");
  return null;
 case "nankai":
  if(!weekday||cars!==8||!D(/なんば/)||!inWin(380,510))return null;
  if(L(/南海本線|空港線/)&&T(/急行|空港急行/))
   return R("女性専用車 なんば方面から4両目","和歌山市・関西空港〜天下茶屋");
  if(L(/高野線|泉北線/)&&T(/急行|区間急行/))
   return R("女性専用車 なんば方面から4両目",
    L(/泉北線/)?"和泉中央〜天下茶屋":"橋本・林間田園都市〜天下茶屋");
  return null;
 case "osakametro":
  if(!weekday)return null;
  if(L(/御堂筋線/))return R("女性専用車 6号車","江坂〜なかもず");
  if(L(/谷町線/)&&inWin(240,540))return R("女性専用車 3号車","大日〜八尾南");
  return null;
 case "kobedentetsu":
  if(weekday&&cars===4&&inWin(420,1439))
   return R("女性専用車 新開地方から3両目","全線");
  return null;
 case "nishitetsu":
  if(weekday&&L(/天神大牟田線/)&&T(/急行|特急/)&&D(/天神/)&&cars===7
    &&inWin(391,519))return R("女性専用車 最後部車両");
  return null;
 default:return null;}}
function womenBadgeHtml(ctx){
 const w=womenOnlyInfo(ctx);
 return w?`<span class="women-badge" title="女性専用車の設定がある列車です（判定は公式情報に基づく近似。祝日・ダイヤ乱れ時は設定が中止される場合があります）">女性専用車</span>`:"";}
function womenChipText(w){
 return w.section?`${w.label}（${w.section}）`:w.label;}
function womenLinkHtml(ctx){
 const w=womenOnlyInfo(ctx);if(!w)return"";
 /* 公式リンクは解除。表示のみでリンクにしない */
 return `<span class="women-link" title="女性専用車の設定がある列車です（判定は公式情報に基づく近似。祝日・ダイヤ乱れ時は中止される場合があります）">${esc(womenChipText(w))}</span>`;}
/* 種別色。直通画面でも列車の所属会社単独表示と一致させるため、
   現在画面ではなく originOp（所属会社）と区間色で解決する。
   色系統は各社公式時刻表・公式路線図凡例・公式アプリ表示に合わせた
   （2026-12-21調査）。2026-12-28に実車の行先表示（行先表示wiki・
   日本の鉄道ラインカラー一覧の列車種別案内色等）へ寄せ、白地に色文字・
   縁取り・部分色分けのある種別はその形で出す。公式hex値自体はほぼ
   全社未公表のため、hexは表示色に寄せた近似であり公式値ではない。
   公式に種別色が無いものは null（路線色）または灰・黒の公式案内色を使う。
   値の形式: [背景, 文字, 縁取り?, 部分色分け?]
   部分色分けは [[文字列, 色], ...] で、正式名の連結と一致する場合に
   その区切りで色分けし、略称（各部分の先頭文字）でも同じ色を使う。 */
const TYPE_STYLE_TABLE={
 odakyu:{"特急":["#e7471e","#fff"],"快速急行":["#f39800","#fff"],"急行":["#d82116","#fff"],
  "準急":["#258f16","#fff"],"各駅停車":["#0b4f9f","#fff"],"通勤急行":["#ffffff","#b80811"],
  "通勤準急":["#ffffff","#065000"]},
 keio:{"京王ライナー":["#d81b74","#fff"],"特急":["#d82116","#fff"],"急行":["#0ca73d","#fff"],
  "区間急行":["#8fc31f","#fff"],"快速":["#3155a4","#fff"],"各駅停車":["#7f7f7f","#fff"],
  "臨時":["#7d3c98","#fff"],"Mt.TAKAO":["#222222","#fff"]},
 jr:{"特急":["#d7003a","#fff"],"新幹線":["#d7003a","#fff"],
  "中央特快":["#005bac","#fff"],"青梅特快":["#009944","#fff"],
  "特別快速":["#29a7d8","#fff"],"ホリデー快速":["#e75480","#fff"],
  "通勤特快":["#e75480","#fff"],"区間快速":["#00a0a0","#fff"],
  "通勤快速":["#005a9c","#fff"],"快速":["#0072bc","#fff"],"急行":["#009944","#fff"],
  "臨時":["#7d3c98","#fff"],"回送":["#888888","#fff"],"試運転":["#888888","#fff"]},
 toei:{"エアポート快特":["#e67e00","#fff"],"快特":["#009944","#fff"],"特急":["#d7003a","#fff"],
  "アクセス特急":["#e67e00","#fff"],"快速特急":["#009944","#fff"],"通勤特急":["#29a7d8","#fff"],
  "快速":["#e86a9a","#fff"],"急行":["#d82116","#fff"],"各駅停車":["#1565c0","#fff"],
  "普通":["#222222","#fff"]},
 sotetsu:{"特急":["#f39800","#fff"],"通勤特急":["#f39800","#fff"],"快速":["#0072bc","#fff"],
  "通勤急行":["#d82116","#fff"],"急行":["#d82116","#fff"],"各駅停車":["#5a646c","#fff"]},
 seibu:{"S-TRAIN":["#7a5c00","#fff"],"拝島ライナー":["#7a5c00","#fff"],"特急":["#d7003a","#fff"],
  "快速急行":["#7b1fa2","#fff"],"通勤急行":["#f39800","#222222"],"急行":["#d82116","#fff"],
  "快速":["#29a7d8","#fff"],"通勤準急":["#1565c0","#fff"],"準急":["#258f16","#fff"],
  "各駅停車":["#595757","#fff"]},
 keisei:{"スカイライナー":["#12284b","#fff"],"モーニングライナー":["#8e7cc3","#fff"],
  "イブニングライナー":["#8e7cc3","#fff"],"シティライナー":["#7b1fa2","#fff"],
  "アクセス特急":["#e67e00","#fff"],"快速特急":["#009944","#fff"],"通勤特急":["#29a7d8","#fff"],
  "特急":["#d7003a","#fff"],"急行":["#1565c0","#fff"],"快速":["#e86a9a","#fff"],
  "普通":["#222222","#fff"]},
 keikyu:{"エアポート快特":["#e67e00","#fff"],"快特":["#009944","#fff"],"特急":["#d7003a","#fff"],
  "エアポート急行":["#1565c0","#fff"],"ウィング号":["#0a458e","#fff"],"急行":["#1565c0","#fff"],
  "普通":["#222222","#fff"],"各駅停車":["#222222","#fff"]},
 tx:{"通勤快速":["#e67e00","#fff"],"区間快速":["#1565c0","#fff"],
  "快速":["#d82116","#fff"],"普通":["#595757","#fff"],"団体":["#888888","#fff"]},
 yokohama:{"快速":["#d82116","#fff"],"急行":["#d82116","#fff"],"各駅停車":["#1565c0","#fff"],"普通":["#1565c0","#fff"]},
 metro:{"Fライナー":["#7b1fa2","#fff"],"S-TRAIN":["#7a5c00","#fff"],
  "THライナー":["#ffffff","#222222","#d82116",[["TH","#222222"],["ライナー","#d82116"]]],
  "特急":["#d7003a","#fff"],"快速急行":["#1565c0","#fff"],"通勤急行":["#f39800","#222222"],
  "通勤特急":["#e67e00","#fff"],"東葉快速":["#009bbf","#fff"],"急行":["#d82116","#fff"],
  "快速":["#d82116","#fff"],"通勤快速":["#258f16","#fff"],"通勤準急":["#1565c0","#fff"],
  "準急":["#258f16","#fff"],"各駅停車":["#1565c0","#fff"],"臨時":["#7d3c98","#fff"]},
 tokyu:{"Fライナー":["#7b1fa2","#fff"],"S-TRAIN":["#7a5c00","#fff"],"特急":["#f39800","#fff","#ffffff"],
  /* 東横・みなとみらい線通勤特急の実車表示: 白地にオレンジ縁取り、
     「通勤」は赤、「特急」はオレンジ */
  "通勤特急":["#ffffff","#e67e00","#f39800",[["通勤","#d82116"],["特急","#e67e00"]]],
  "急行":["#d82116","#fff"],"準急":["#258f16","#fff"],
  "各駅停車":["#1565c0","#fff"]},
 tobu:{"特急":["#d7003a","#fff"],"川越特急":["#222222","#ffd900","#ffd900"],
  "THライナー":["#ffffff","#222222","#d82116",[["TH","#222222"],["ライナー","#d82116"]]],
  "快速急行":["#1565c0","#fff"],"急行":["#d82116","#fff"],
  "区間急行":["#222222","#ff5252","#d82116"],"準急":["#258f16","#fff"],
  "区間準急":["#8fc31f","#fff"],"普通":["#ffffff","#222222"],"各駅停車":["#ffffff","#222222"]},
 /* 他地域: 実車表示に寄せた近似（README参照）。
    JR西日本は白地に色文字が標準（関空特急はるかは紫文字） */
 jrwest:{"関空特急":["#ffffff","#7b1fa2"],"特急":["#ffffff","#d7003a"],"急行":["#ffffff","#d7003a"],
  "新快速":["#ffffff","#0072bc"],"関空快速":["#ffffff","#0072bc"],"直通快速":["#ffffff","#5b7a99"],
  "関空・紀州路快速":["#ffffff","#e67e00"],"紀州路快速":["#ffffff","#e67e00"],
  "大和路快速":["#ffffff","#009944"],"みやこ路快速":["#ffffff","#e67e00"],"丹波路快速":["#ffffff","#e67e00"],
  "区間快速":["#ffffff","#009944"],"快速":["#ffffff","#e67e00"],"普通":["#ffffff","#222222"],
  "シャトル":["#ffffff","#222222"]},
 jrcentral:{"特急":["#d7003a","#fff"],"ホームライナー":["#d7003a","#fff"],
  "のぞみ":["#d7003a","#fff"],"ひかり":["#e67e00","#fff"],"こだま":["#0072bc","#fff"],
  "みずほ":["#d7003a","#fff"],"さくら":["#e75480","#fff"],"つばめ":["#009944","#fff"],
  "特別快速":["#f2c200","#222222"],"新快速":["#d7003a","#ffd900"],
  "快速":["#ffffff","#0072bc"],"区間快速":["#009944","#fff"],"普通":["#222222","#fff"]},
 jrshikoku:{"特急":["#d7003a","#fff"],"快速":["#009944","#fff"],"普通":["#222222","#fff"]},
 osakametro:{"準急":["#009944","#fff"],"急行":null,
  "快速":null,"各駅停車":null,"普通":null},
 nishitetsu:{"特急":["#d7003a","#fff"],"急行":["#009944","#fff"],"普通":["#222222","#fff"]},
 keihan:{"快速特急":["#e75480","#fff"],"特急":["#d7003a","#fff"],"快速急行":["#7d3c98","#fff"],
  "通勤快急":["#7d3c98","#fff"],"急行":["#e67e00","#fff"],"区間急行":["#009944","#fff"],
  "準急":["#0072bc","#fff"],"普通":["#595757","#fff"]},
 kintetsu:{"特急":["#d7003a","#fff"],"快速急行":["#ffffff","#d7003a"],"区間快速急行":["#ffffff","#d7003a"],
  "急行":["#ffffff","#e67e00"],"区間急行":["#ffffff","#d7003a"],"準急":["#ffffff","#009944"],
  "区間準急":["#ffffff","#009944"],"普通":["#ffffff","#0072bc"],"貸切":["#222222","#fff"]},
 meitetsu:{"ミュースカイ":["#ffffff","#d7003a"],"快速特急":["#ffffff","#d7003a"],"特急":["#d7003a","#fff"],
  "快速急行":["#ffffff","#0099cc"],"急行":["#29abe2","#fff"],"準急":["#009944","#fff"],
  "普通":["#595757","#fff"]},
 jrhokkaido:{"北海道新幹線":["#00a650","#fff"],"特急":["#d7003a","#fff"],
  "特別快速":["#222222","#ff5252","#d7003a"],"快速":["#222222","#f39800","#e67e00"],
  "区間快速":["#222222","#4caf50","#009944"],
  "ライナー":["#0a458e","#fff"],"普通":["#222222","#fff"]},
 hankyu:{"快速特急":["#d7003a","#fff"],"特急":["#d7003a","#fff"],
  "通勤特急":["#d7003a","#fff"],"準特急":["#d7003a","#fff"],"急行":["#f2c200","#222222"],
  "通勤急行":["#f2c200","#222222"],"快速":["#29abe2","#fff"],
  "準急":["#009944","#fff"],"普通":["#595757","#fff"]},
 hanshin:{"直通特急":["#d7003a","#fff"],"特急":["#d7003a","#fff"],
  "S特急":["#d7003a","#fff"],"臨時特急":["#d7003a","#fff"],"準特急":["#d7003a","#fff"],
  "区間特急":["#d7003a","#fff"],"快速急行":["#29abe2","#fff"],
  "急行":["#ffffff","#d7003a"],
  "区間急行":["#e67e00","#fff"],"通勤急行":["#d7003a","#fff"],
  "臨時急行":["#d7003a","#fff"],"準急":["#009944","#fff"],
  "区間準急":["#009944","#fff"],
  "普通":["#0072bc","#fff"],"貸切":["#222222","#fff"]},
 nankai:{"ラピートα":["#005bac","#fff"],"ラピートβ":["#005bac","#fff"],
  "GRAN 天空":["#d7003a","#fff"],"こうや":["#d7003a","#fff"],
  "りんかん":["#d7003a","#fff"],"天空":["#d7003a","#fff"],
  "泉北ライナー":["#d7003a","#fff"],"サザン":["#d7003a","#fff"],
  "特急":["#d7003a","#fff"],"空港急行":["#e67e00","#fff"],
  "快速急行":["#e67e00","#fff"],"急行":["#e67e00","#fff"],
  "区間急行":["#009944","#fff"],"準急":["#0072bc","#fff"],
  "普通":["#595757","#fff"],"各駅停車":["#595757","#fff"],
  "回送":["#888888","#fff"]},
};
const OPERATOR_LABEL_TO_OP={"小田急":"odakyu","京王":"keio","JR":"jr","都営":"toei","相鉄":"sotetsu",
 "西武":"seibu","京成":"keisei","京急":"keikyu","TX":"tx","横浜市営":"yokohama","メトロ":"metro",
 "東京メトロ":"metro","東急":"tokyu","東武":"tobu",
 "JR西":"jrwest","京阪":"keihan","近鉄":"kintetsu","名鉄":"meitetsu","JR北":"jrhokkaido",
 "阪急":"hankyu","阪神":"hanshin","南海":"nankai","JR東海":"jrcentral",
 "JR四国":"jrshikoku","Osaka Metro":"osakametro","西鉄":"nishitetsu"};
function trainOriginOp(t,fallbackOp){
 if(!t)return fallbackOp||"";
 return t.originOp||OPERATOR_LABEL_TO_OP[t.operatorLabel]||fallbackOp||"";}
function segmentColorForTrain(t,line,fallback){
 if(t&&t.segmentColor)return t.segmentColor;
 if(line&&t){
  const idx=typeof genTrainIdx==="function"?genTrainIdx(t,line):null;
  if(idx!=null&&line.stations&&line.stations.length){
   const i=Math.max(0,Math.min(line.stations.length-1,Math.round(idx)));
   if(line.stations[i]&&line.stations[i][3])return line.stations[i][3];}}
 return fallback||(line?line.color:"")||"#5a646c";}
/* 列車詳細の路線名は画面名（直通系統名）ではなく列車の実際の系統で出す。
   例: 有楽町線（東武東上線直通）画面で直通しない東武東上線の列車は
   「東武東上線」。判定は列車が今いる区間のラベル（駅タプル[4]）を最優先し、
   次に列車のsegmentLabel、最後に画面路線名から直通・区間範囲の括弧を
   外したもの。会社名が付いていない区間ラベルには区間所属会社の
   正式な接頭辞を補う（本線・空港線・大師線等の同名区間は画面の会社で決まる）。 */
const SYSTEM_LABEL_PREFIX={metro:"東京メトロ",osakametro:"大阪メトロ",jr:"JR",
 jrwest:"JR西日本",jrhokkaido:"JR北海道",jrshikoku:"JR四国",jrcentral:"JR東海",
 toei:"都営",sotetsu:"相鉄",odakyu:"小田急",keio:"京王",tx:""};
const SYSTEM_LABEL_BARE={"神戸高速線":"神戸高速線","北大阪急行線":"北大阪急行線",
 "伊勢鉄道線":"伊勢鉄道線","伊豆急行線":"伊豆急行線",
 "みなとみらい線":"横浜高速鉄道みなとみらい線","御堂筋線":"大阪メトロ御堂筋線"};
function stripScreenNameSuffix(name){
 return String(name||"").replace(/（[^）]*(?:直通|〜|～|方面)[^）]*）/g,"");}
function qualifySystemLabel(label,op){
 let s=stripScreenNameSuffix(label).trim()
  .replace(/（JR[^）]*）/g,"").replace(/[（(][^）)]*経由[）)]/g,"")
  .replace(/^JR西日本(?=JR)/,"");
 if(!s)return "";
 if(SYSTEM_LABEL_BARE[s])return SYSTEM_LABEL_BARE[s];
 const owner=(typeof sectionOpFromLabel==="function"&&sectionOpFromLabel(s))||op||"";
 const prefix=SYSTEM_LABEL_PREFIX[owner]
  ??(typeof GEN_META!=="undefined"&&GEN_META[owner]?GEN_META[owner].short:"");
 if(!prefix||s.startsWith(prefix))return s;
 /* 既に他社名で始まる複合ラベル（都営浅草線・京成押上線等）はそのまま */
 if(/^(東武|東京メトロ|都営|京成|京急|西武|東急|相鉄|小田急|京王|阪急|阪神|南海|京阪|近鉄|名鉄|JR|北大阪急行|伊勢鉄道|伊豆急行|神戸高速)/.test(s))return s;
 return prefix+s;}
function genTrainSystemLabel(op,t,line){
 if(line&&line.stations&&line.stations.length){
  let idx=typeof genTrainIdx==="function"?genTrainIdx(t,line):null;
  if(idx==null&&typeof genStation==="function"){
   /* 時刻表補完の未出発列車は選択駅から出る列車としてその区間で判定 */
   try{idx=line.stations.indexOf(genStation(op,line));}catch(e){idx=null;}
   if(idx!=null&&idx<0)idx=null;}
  if(idx!=null){
   const i=Math.max(0,Math.min(line.stations.length-1,Math.round(idx)));
   const seg=line.stations[i]&&line.stations[i][4];
   if(seg)return qualifySystemLabel(seg,op);}}
 if(t&&t.segmentLabel)return qualifySystemLabel(t.segmentLabel,op);
 return qualifySystemLabel(line?line.name:"",op);}
function typeStyleFor(op,type,lineColor){
 const n=String(type||"")==="✈快特"?"エアポート快特"
  :String(type||"")==="ｱｸｾｽ特急"?"アクセス特急":normalizeTypeName(type);
 const table=TYPE_STYLE_TABLE[op]||{};
 let hit=Object.prototype.hasOwnProperty.call(table,n)?table[n]:undefined;
 if(hit===undefined){
  /* 複合種別・愛称付きは含まれる種別名で解決する */
  const keys=Object.keys(table).sort((a,b)=>b.length-a.length);
  const k=keys.find(x=>n.includes(x));
  hit=k?table[k]:undefined;}
 if(hit)return{bg:hit[0],fg:hit[1],bd:hit[2]||(hit[0]==="#ffffff"?hit[1]:hit[0]),
  parts:hit[3]||null};
 if(/回送|試運転|団体/.test(n))return{bg:"#888888",fg:"#fff",bd:"#888888"};
 if(/臨時/.test(n))return{bg:"#7d3c98",fg:"#fff",bd:"#7d3c98"};
 const bg=lineColor||"#5a646c";
 const fg=(bg==="#b0c144"||bg==="#d8c339"||bg==="#efa82c")?"#26300a":"#fff";
 return{bg,fg,bd:bg};}
function typeStyleCss(style){return `--bg:${style.bg};--fg:${style.fg};--bd:${style.bd}`;}
/* 種別名の部分色分け（例: 東急通勤特急は「通勤」赤・「特急」オレンジ）。
   正式名は parts の区切りどおり、略称は各部分の先頭文字に同じ色を当てる。
   どちらにも当てはまらない表記は単色のまま出す。 */
function typeNameHtml(name,style){
 const n=String(name||"");
 const parts=style&&style.parts;
 if(!parts||!parts.length)return esc(n);
 if(parts.map(p=>p[0]).join("")===n)
  return parts.map(p=>`<span style="color:${p[1]}">${esc(p[0])}</span>`).join("");
 const chars=[...n];
 if(chars.length===parts.length&&chars.every((c,i)=>parts[i][0].startsWith(c)))
  return chars.map((c,i)=>`<span style="color:${parts[i][1]}">${esc(c)}</span>`).join("");
 return esc(n);}
function typeChipHtml(style,name,prefixHtml){
 return `<span class="type-chip" style="${typeStyleCss(style)}">${prefixHtml||""}${typeNameHtml(name||"－",style)}</span>`;}
/* 駅に停車する種別の色ドット（小田急の駅ラベル表示を他社にも）。
   保持停車パターン（公式停車駅案内が根拠）がある事業者・路線で、
   その駅に停車する種別を種別色で出す。パターンが無い路線は出さない
   （推測表示しない）。 */
function typeDotsHtml(op,screen,stationName,lineColor){
 const types=[];
 for(const pat of STOP_PATTERNS){
  if(pat.op!==op||pat.screen!==screen)continue;
  if(types.includes(pat.type))continue;
  if(pat.stops.some(n=>genNormName(n)===genNormName(stationName)))
   types.push(pat.type);}
 if(!types.length)return"";
 return `<span class="dots">`+types.map(t=>{const st=typeStyleFor(op,t,lineColor);
  return `<i style="--c:${st.bg==="#ffffff"?st.bd:st.bg}" title="${esc(t)}"></i>`;}).join("")+"</span>";}
function genTrainTypeStyle(op,t,line){
 const origin=trainOriginOp(t,op);
 /* 東急大井町線各停: 高津・二子新地に停まる青各停と、停まらない緑各停
    （実車は白地に緑縁取り・緑文字）。東急データの kind で判定できる
    （LOCAL_OIMACHI_GREEN=緑各停、LOCAL=青各停）。 */
 if(origin==="tokyu"&&t&&(t.kindRaw?t.kindRaw==="LOCAL_OIMACHI_GREEN"
   :(t.raw&&t.raw.kind==="LOCAL_OIMACHI_GREEN")))
  return{bg:"#ffffff",fg:"#009944",bd:"#009944"};
 const seg=segmentColorForTrain(t,line,line?line.color:"");
 if(isFLinerTrain(t))return flinerSectionStyle(op,line,t);
 return typeStyleFor(origin,t&&t.type,seg);}
function peopleHtml(level){
 if(!level||level<1)return"";
 const on=Math.min(5,level);
 return `<span class="people" title="混雑${level}">${[1,2,3,4,5].map(i=>`<i class="${i<=on?"on":""}"></i>`).join("")}</span>`;}
/* カード用混雑バー: 仕様どおり5本の等高バー。
   混雑不明時はダッシュ表示（固定サイズ維持）。 */
function cardPeopleHtml(level){
 const on=level?Math.min(5,Math.max(1,level)):0;
 if(!on)return `<span class="people card-people dash" aria-label="混雑情報なし">－</span>`;
 return `<span class="people card-people" title="混雑${on}">${[1,2,3,4,5].map(i=>`<i class="${i<=on?"on":""}"></i>`).join("")}</span>`;}
function crowdWord(level){
 return["","空いている","やや空いている","やや混んでいる","混んでいる","非常に混んでいる"][Math.min(5,Math.max(1,level))]||"";}
/* 混雑の共通表現。他社線画面でも落とさないため partner 生成で引き継ぐ。
   意味は事業者で違う（JR=実測率、Osaka Metro=号車平均率、小田急=予測）
   ので注記で区別し、バーだけ共通化する。 */
function crowdLevelOf(t){
 if(!t)return 0;
 if(t.crowdLevel)return Math.min(5,Math.max(1,t.crowdLevel));
 if(t.raw&&t.raw.crowdLevel)return Math.min(5,Math.max(1,t.raw.crowdLevel));
 if(t.congClass!=null)return Math.min(5,Math.max(1,t.congClass+1));
 return 0;}
function crowdNoteOf(t){
 if(!t)return "";
 if(t.crowdNote)return t.crowdNote;
 if(t.raw&&t.raw.crowdNote)return t.raw.crowdNote;
 if(t.congRate!=null)return `混雑率 ${t.congRate}%`;
 return "";}
/* 詳細シートの混雑情報は1つの枠にまとめる。グリーン車混雑が取れる列車は
   同じ枠の中で「普通車」「グリーン車」の2行で区別して表示する。 */
function crowdCardHtml(level,note,t){
 const g=t?greenCarOf(t):null;
 if(!g){
  if(!level)return"";
  return muiHtml("crowd",{level,word:crowdWord(level),note:note||"",peopleHtml:peopleHtml(level)});}
 const rows=[];
 if(level)rows.push({label:"普通車",word:crowdWord(level),note:note||"",
  peopleHtml:peopleHtml(level)});
 const gLevel=Math.min(5,Math.max(1,g.class+1));
 rows.push({label:"グリーン車",logo:GREEN_CAR_LOGO,word:crowdWord(gLevel),
  note:g.rate!=null?`混雑率 ${g.rate}%`:"",peopleHtml:peopleHtml(gLevel)});
 return muiHtml("crowd",{rows});}
/* グリーン車混雑（JR公式 greenCarCongestionRate。hasGreenCars の列車のみ。
   取得できない場合は推測表示しない） */
function greenCarOf(t){
 const src=t&&(t.greenCongClass!=null||t.hasGreenCars)?t:(t&&t.raw)||null;
 if(!src||!src.hasGreenCars||src.greenCongClass==null)return null;
 return{class:src.greenCongClass,rate:src.greenCongRate};}
function greenCarMetaHtml(t){
 const g=greenCarOf(t);if(!g)return"";
 const level=Math.min(5,Math.max(1,g.class+1));
 return `<span class="green-car-meta" title="グリーン車混雑率 ${g.rate!=null?g.rate+"%":""}"><img src="${GREEN_CAR_LOGO}" alt="グリーン車" style="width:16px;height:16px;vertical-align:-3px">${peopleHtml(level)}</span>`;}
/* ===== 列車詳細シート（デザイン仕様） =====
   路線名の帯／種別バッジ＋列車名・列車番号・始発／両数バッジ／
   行先ナンバリング＋行先／枠付き停車駅一覧（時刻・停車駅見出し）。
   混雑情報は行先と停車駅案内の間（呼び出し側でこの順に置く）。 */
function trainSheetHead(o){
 const sub=[o.no?`${esc(o.noLabel||"列車番号")}：${esc(o.no)}`:"",o.from?`${esc(displayDest(o.from))}発`:""].filter(Boolean).join("・");
 return `<div class="sheet-head train-detail-head" style="--sheet-line:${esc(o.lineColor||"#0017c1")}">
  <div class="td-line">${esc(o.line||"")}</div>
  <div class="td-top"><div class="td-type">${o.typeHtml||""}</div>
   <div class="td-id">${o.trainName?`<div class="td-name">${esc(o.trainName)}</div>`:""}
    ${sub?`<div class="td-sub">${sub}</div>`:""}</div>
   ${o.cars?`<span class="td-cars">${esc(o.cars)}両</span>`:""}</div>
  <div class="td-dest">${o.destNumHtml||""}<h2>${esc(displayDest(o.dest||""))}${o.destSuffix===false?"":`<span class="td-bound">行</span>`}${o.destEstimated?`<span class="dest-est">(推定)</span>`:""}</h2>
   ${o.delay?`<span class="delay-pill">${esc(o.delay)}分遅れ</span>`:""}</div>
  ${o.metaHtml?`<div class="meta">${o.metaHtml}</div>`:""}
  ${o.womenHtml?`<div class="td-women">${o.womenHtml}</div>`:""}
 </div>`;}
function timelineBox(rowsHtml,lineColor,noticeHtml,opts={}){
 let rows=rowsHtml||"";
 /* 現在走行中の帯は時刻表の中、通過済み駅と未通過駅の境界に入れる
    （特急では次停車駅の直前ではなく、実際に走っている区間の位置）。
    通過駅は時刻を持たない事業者（相鉄特急の鶴ヶ峰等）があり、
    時刻のある停車駅だけがpassedになるため、最初の未通過行ではなく
    最後にpassedになった行の直後を境界にする（西谷passed→鶴ヶ峰
    時刻なし→二俣川passed…で帯が西谷〜鶴ヶ峰に付く誤りを防ぐ）。
    行は直接HTML（tl-row … passed）とMUIプレースホルダ
    （data-mui="timelineRow" data-props内の "passed":true）の2形式。 */
 const rowRe=/<div (?:class="tl-row[^"]*"|data-mui="timelineRow"[^>]*)/g;
 const rowStarts=[];let m,lastPassedIdx=-1;
 while((m=rowRe.exec(rows))){
  const passed=/class="tl-row[^"]*\bpassed\b/.test(m[0])
   ||/&quot;passed&quot;:true/.test(m[0]);
  if(passed)lastPassedIdx=rowStarts.length;
  rowStarts.push(m.index);}
 /* 通過駅に時刻が無い事業者では、通過駅行が次の停車駅までpassedに
    ならず帯が停車駅の次で止まる（小田急優等で確認、全社共通）。
    前の停車駅の実績時刻と次の停車駅の予定時刻から、通過駅を
    等間隔とみなして現在時刻で補間し、過ぎた通過駅をpassedにする。 */
 let insertRowIdx=-1;
 if(lastPassedIdx>=0&&lastPassedIdx+1<rowStarts.length){
  insertRowIdx=lastPassedIdx+1;
  const chunk=i=>rows.slice(rowStarts[i],i+1<rowStarts.length?rowStarts[i+1]:rows.length);
  const times=i=>[...chunk(i).matchAll(/(\d{1,2}):(\d{2})/g)]
   .map(m=>(+m[1])*60+(+m[2]));
  const isPassing=i=>/tl-row passing|&quot;passing&quot;:true/.test(chunk(i));
  let j=lastPassedIdx+1;
  while(j<rowStarts.length&&isPassing(j))j++;
  const passCount=j-(lastPassedIdx+1);
  if(passCount>0&&j<rowStarts.length){
   const prevT=times(lastPassedIdx)[0];
   const nextTs=times(j),nextT=nextTs[nextTs.length-1];
   if(prevT!=null&&nextT!=null){
    let a=prevT,b=nextT;
    if(b<a)b+=1440;
    const nowD=new Date(new Date().toLocaleString("en-US",{timeZone:"Asia/Tokyo"}));
    let now=nowD.getHours()*60+nowD.getMinutes()+nowD.getSeconds()/60;
    if(now<a-720)now+=1440;
    if(b>a&&now>a){
     const k=Math.max(0,Math.min(passCount,
      Math.floor((now-a)/(b-a)*(passCount+1))));
     for(let x=0;x<k;x++){
      const i=lastPassedIdx+1+x,c=chunk(i);
      const c2=c.replace('class="tl-row passing"','class="tl-row passing passed"')
       .replace("&quot;passed&quot;:false","&quot;passed&quot;:true");
      if(c2!==c){rows=rows.slice(0,rowStarts[i])+c2+rows.slice(rowStarts[i]+c.length);
       const diff=c2.length-c.length;
       for(let y=i+1;y<rowStarts.length;y++)rowStarts[y]+=diff;}}
     insertRowIdx=lastPassedIdx+1+k;}}}}
 let insertAt=-1;
 if(insertRowIdx>=0&&insertRowIdx<rowStarts.length)
  insertAt=rowStarts[insertRowIdx];
 else if(opts.runningBeforeNext){
  /* 通過済み駅を表示しない時刻表（JR等）は次駅行の直前に帯を出す */
  const idx=rows.indexOf('id="tl-next"');
  if(idx>=0)insertAt=rows.lastIndexOf("<div",idx);}
 if(insertAt>=0)
  rows=rows.slice(0,insertAt)
   +`<div class="tl-running" id="tl-running">${icon("train",18)}<span>現在走行中</span></div>`
   +rows.slice(insertAt);
 return `<div class="tl-box" style="--line-color:${esc(lineColor||"#0017c1")}">
  <div class="tl-box-head"><span class="tl-box-time">時刻</span><span></span><span>停車駅</span><span></span></div>
  <div class="timeline">${rows}</div></div>${noticeHtml||""}`;}
function trainIconSvg(){
 /* デザイン仕様のSVG（Material train）そのままのパス */
 return `<svg class="train-icon" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M4 15.5 4 6C4 5.11333 4.23 4.41 4.69 3.89 5.15 3.37 5.75333 2.97 6.5 2.69 7.25333 2.41 8.10667 2.22667 9.06 2.14 10.0133 2.05333 10.9933 2.00667 12 2 13.1 2 14.1367 2.04667 15.11 2.14 16.0833 2.23333 16.9333 2.41667 17.66 2.69 18.3867 2.96333 18.9567 3.36333 19.37 3.89 19.79 4.41 20 5.11333 20 6L20 15.5C20 16.4867 19.6633 17.3167 18.99 17.99 18.3167 18.6633 17.4867 19 16.5 19L18 20.5 18 21 16 21 14 19 10 19 8 21 6 21 6 20.5 7.5 19C6.52 19 5.69 18.6633 5.01 17.99 4.33 17.3167 3.99333 16.4867 4 15.5ZM12 4C10.2333 4 8.94333 4.10333 8.13 4.31 7.31667 4.51667 6.75667 4.74667 6.45 5L17.65 5C17.3967 4.71333 16.86 4.47667 16.04 4.29 15.22 4.10333 13.8733 4.00667 12 4ZM6 10 11 10 11 7 6 7 6 10ZM16.5 12 7.5 12C7.06667 12 6.71 12 6.43 12 6.15 12 6.00667 12 6 12L18 12C18 12 17.8567 12 17.57 12 17.2833 12 16.9267 12 16.5 12ZM13 10 18 10 18 7 13 7 13 10ZM9.58 15.58C9.86 15.2933 10 14.9333 10 14.5 10 14.0667 9.86 13.71 9.58 13.43 9.3 13.15 8.94 13.0067 8.5 13 8.06 12.9933 7.70333 13.1367 7.43 13.43 7.15667 13.7233 7.01333 14.08 7 14.5 6.98667 14.92 7.13 15.2767 7.43 15.57 7.73 15.8633 8.08667 16.0067 8.5 16 8.91333 15.9933 9.27333 15.85 9.58 15.57ZM16.58 15.58C16.86 15.2933 17 14.9333 17 14.5 17 14.0667 16.8567 13.7067 16.57 13.42 16.2833 13.1333 15.9267 12.9933 15.5 13 15.0733 13.0067 14.7167 13.1467 14.43 13.42 14.1433 13.6933 14 14.0533 14 14.5 14 14.9467 14.1433 15.3033 14.43 15.57 14.7167 15.8367 15.0733 15.98 15.5 16 15.9267 16.02 16.2833 15.8767 16.57 15.57ZM7.5 17 16.5 17C16.9333 17 17.29 16.8567 17.57 16.57 17.85 16.2833 17.9933 15.9267 18 15.5L18 12 6 12 6 15.5C6 15.9333 6.14333 16.29 6.43 16.57 6.71667 16.85 7.07333 16.9933 7.5 17ZM12 5C13.8667 5 15.2133 5 16.04 5 16.8667 5 17.4033 5 17.65 5L6.45 5C6.75 5 7.31 5 8.13 5 8.95 5 10.24 5 12 5Z"/></svg>`;}
let stackGroups={};
function showStackSheet(key){
 const items=stackGroups[key]||[];
 if(items.length<2)return;
 openSheet(`<div class="sheet-handle"></div>
  <div class="sheet-head" style="--sheet-line:var(--line-color)"><div class="row"><h2>同じ位置の列車 ${items.length}本</h2></div>
  <div class="meta">見たい列車を選んでください</div></div>
  <div class="dialog-body" style="padding:8px 0">
  ${muiHtml("stackList",{items:items.map(it=>({type:displayTypeName(it.type),typeHtml:it.typeHtml||"",dest:displayDest(it.dest),destEstimated:!!it.destEstimated,sub:it.sub||"",delay:it.delay||0,cls:it.cls||"",style:it.style||"",numHtml:it.numHtml||""}))},
    async(kind,i)=>{
     if(kind!=="pick")return;
     const it=items[i];
     if(it.operator==="keio"){const t=keioTrains.find(x=>x.code===it.code);if(t)showKeioTrainSheet(t);}
     else if(it.operator==="jr"){const t=jrTrains.find(x=>x.trainNo===it.code);if(t)showJrTrainSheet(t);}
     else if(it.operator==="toei"){const t=toeiTrains.find(x=>x.no===it.code);if(t)showToeiTrainSheet(t);}
     else if(it.operator==="toeiOp"){const t=toeiOpTrains.find(x=>x.no===it.code);if(t)showToeiOpSheet(t);}
     else if(it.operator==="gen"){const t=genEnsure(it.genOp).trains.find(x=>x.key===it.code);if(t)showGenTrainSheet(it.genOp,t);}
     else if(it.operator==="sotetsu"){const t=[...sotetsuOpTrains,...sotetsuTokyuTrains].find(x=>x.trainNo===it.code);
      if(t){await withBusy("停車駅情報を読み込んでいます…",()=>sotetsuStopsFor(t));showSotetsuSheet(t);}}
     else showTrainDialog(it.code);})}
  </div>
  ${muiHtml("sheetActions",{},()=>closeSheet())}`);}
function snack(msg){
 window.dispatchEvent(new CustomEvent("trainapp:snack",{detail:{msg}}));
 const el=$("snackbar");if(el){el.textContent=msg;el.classList.add("show");
  clearTimeout(snack._t);snack._t=setTimeout(()=>el.classList.remove("show"),3200);}}
function applyTheme(){
 const dark=themePref==="dark"||(themePref==="auto"&&matchMedia("(prefers-color-scheme: dark)").matches);
 document.documentElement.dataset.theme=dark?"dark":"light";
 const tb=$("themeBtn");if(tb){tb.innerHTML=icon(themePref==="auto"?"contrast":themePref==="dark"?"dark_mode":"light_mode",24);
 tb.title="テーマ: "+({auto:"自動",light:"ライト",dark:"ダーク"})[themePref];}
 emitState();}
matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change",applyTheme);
function cycleTheme(){themePref=themePref==="auto"?"light":themePref==="light"?"dark":"auto";
 store.set("theme",themePref);applyTheme();
 if($("pane-more")?.innerHTML.trim())renderMore(true);
 snack("テーマ: "+({auto:"自動",light:"ライト",dark:"ダーク"})[themePref]);}
function setAuto(v){autoRefresh=v;store.set("auto",v);
 const sw=$("autoSwitch");if(sw)sw.setAttribute("aria-checked",String(v));
 restartTimer();emitState();
 if($("pane-more")?.innerHTML.trim())renderMore(true);}
let timer=null;
function restartTimer(){if(timer){clearInterval(timer);timer=null;}
 if(autoRefresh)timer=setInterval(()=>{
  /* バス画面では接近情報を消さず・スクロールせずに静かに再取得する */
  if(view==="bus"&&busStop&&!busLoading&&busApproach!=null)
   busOpenStop(busStopCompany,busStop,busStopCode,busToStop,busToCode,{silent:true});
  else refresh(false);},30000);}
/* トップバー/FABのボタンはReact(MUI)側が持つ */
const NAV=[["depart","発車案内","schedule"],["location","列車走行位置","train"],["stations","駅選択","star"],["more","もっと見る","menu"]];
function renderNav(){emitState();}
/* ブラウザ履歴: 画面・事業者・シートを積み、戻るで前画面へ（アプリを出ない） */
let navRestoring=false,lastNavKey="",dialogOpen=false,dialogClosing=false;
function navPush(){
 if(navRestoring)return;
 const key=operator+"/"+view;
 if(key===lastNavKey)return;
 lastNavKey=key;
 try{window.history.pushState({op:operator,view},"");}catch(e){}}
window.addEventListener("popstate",async(e)=>{
 /* シートを閉じたことによるhistory.back()では画面遷移しない。
    ここでsetViewを呼ぶと走行位置が選択駅へセンタリングされ、
    スクロールしていた位置が失われる */
 if(dialogClosing){dialogClosing=false;return;}
 if(dialogOpen){dialogOpen=false;document.body.dataset.sheet="";emitDialog(null,false);return;}
 const st=e.state;
 if(!st||!st.view)return;
 navRestoring=true;
 try{
  if(st.op&&st.op!==operator)await setOperator(st.op);
  setView(st.view);
  lastNavKey=operator+"/"+view;
 }finally{navRestoring=false;}});
function setView(v){
 const prevView=view;
 if((v==="stations"||v==="lines")&&(view==="depart"||view==="location"))returnView=view;
 view=v;document.body.dataset.view=v;updateAppBar();
 ["depart","location","stations","more","home","lines","bus"].forEach(x=>$("pane-"+x)?.classList.toggle("active",x===v));
 renderNav();
 if(v==="location"&&prevView!=="location")requestAnimationFrame(()=>{resolveTrainCardOverlap($("pane-location"));GEN_OPS.includes(operator)?centerGenStation(false):operator==="keio"?centerKeioStation(false):operator==="jr"?centerJrStation(false):operator==="toei"?centerToeiStation(false):operator==="sotetsu"?centerSotetsuStation(false):centerStation(false);});
 /* 一度描画済みのペインへ戻るときはスクロール位置を保持する */
 if(v==="stations")renderStations(!!$("pane-stations")?.innerHTML.trim());
 if(v==="lines")renderLines(!!$("pane-lines")?.innerHTML.trim());
 if(v==="more")renderMore(!!$("pane-more")?.innerHTML.trim());
 if(v==="bus")renderBus(!!$("pane-bus")?.innerHTML.trim());
 navPush();}
/* ===== 運行状況バナー ===== */
function statusBanner(){
 const st=statusList.length?statusList[statusList.length-1]:null;
 const code=st?st.status:null;
 const texts={4:"遅れが発生しております",5:"遅れが発生しております",8:"遅れが発生しております",
  6:"全線で運転を見合わせております",7:"一部区間で運転を見合わせております",
  9:"特急の運行情報に変更があります",12:"特急の運行情報に変更があります",
  10:"千代田線直通の運行情報に変更があります",13:"千代田線直通の運行情報に変更があります",
  11:"特急・千代田線直通の情報に変更があります",14:"特急・千代田線直通の情報に変更があります",
  23:"運行状況についてお知らせがございます"};
 let text,cls="";
 if(code>=16&&code<=18){text=st.message||statusDetail?.hp_title||"運行情報";cls="red";}
 else if(texts[code]){text=texts[code];
   cls=(code===5||code===6||code===7)?"red":"yellow";}
 else{text="平常どおり運転しています";}
 if(statusDetail?.hp_title&&(code>=4&&code<=18))text=statusDetail.hp_title;
 const note=departureStatus===0
  ?`<span class="note">※公式では方面別表示中ですが、この画面では行先・停車駅を表示しています。種別・行先にご注意ください。</span>`:"";
 if(!cls&&!note)return""; /* 平常時はバナーを出さず列車情報を主役にする */
 return `<button class="banner ${cls}" id="bannerBtn">運行情報あり</button>`;}
function openDialog(html){
 if(!dialogOpen){dialogOpen=true;
  try{window.history.pushState({op:operator,view,dialog:true},"");}catch(e){}}
 emitDialog(html,document.body.dataset.sheet==="1");}
function closeDialog(){
 document.body.dataset.sheet="";emitDialog(null,false);
 if(dialogOpen){dialogOpen=false;
  if(!navRestoring){dialogClosing=true;window.history.back();}}}
/* 詳細シート上部ハンドルを下へドラッグして閉じる（タッチ・マウス両対応）。
   Pointer Eventsで統一し、ハンドル帯全体が掴める。一定量または速い
   下向きドラッグで閉じ、それ以外は元の位置へ戻す。閉じるボタンは維持。 */
(function installSheetDrag(){
 let drag=null;
 document.addEventListener("pointerdown",e=>{
  const handle=e.target.closest?e.target.closest(".sheet-handle"):null;
  if(!handle||e.button>0)return;
  const paper=handle.closest(".mui-sheet-paper");
  if(!paper)return;
  drag={paper,startY:e.clientY,lastY:e.clientY,lastT:performance.now(),
   dy:0,velocity:0,pointerId:e.pointerId};
  paper.style.transition="none";
  try{handle.setPointerCapture(e.pointerId);}catch(err){}
  e.preventDefault();},{passive:false});
 document.addEventListener("pointermove",e=>{
  if(!drag||e.pointerId!==drag.pointerId)return;
  const now=performance.now(),dt=Math.max(1,now-drag.lastT);
  drag.velocity=(e.clientY-drag.lastY)/dt;
  drag.lastY=e.clientY;drag.lastT=now;
  drag.dy=Math.max(0,e.clientY-drag.startY);
  drag.paper.style.transform=`translateY(${drag.dy}px)`;
  e.preventDefault();},{passive:false});
 const finish=e=>{
  if(!drag||e.pointerId!==drag.pointerId)return;
  const{paper,dy,velocity}=drag;drag=null;
  if(dy>90||(dy>40&&velocity>0.5)){
   paper.style.transition="";paper.style.transform="";
   closeSheet();return;}
  paper.style.transition="transform .2s ease";
  paper.style.transform="translateY(0)";
  setTimeout(()=>{paper.style.transition="";paper.style.transform="";},220);};
 document.addEventListener("pointerup",finish);
 document.addEventListener("pointercancel",finish);})();
/* overlayクリックはMUI Dialog側で処理 */
function showStatusDialog(){
 const body=(departureStatus===0?"※公式では方面別表示中ですが、この画面では行先・停車駅を表示しています。種別・行先にご注意ください。\n\n":"")+(statusDetail?.hp_status||statusDetail?.express_service_status_description||"");
 openDialog(`<div class="dialog-head"><h2>${esc(statusDetail?.hp_title||"運行情報")}</h2></div>
  <div class="dialog-body" style="white-space:pre-wrap">${esc(body||"詳細情報はありません。")}</div>
  <div class="dialog-actions"><button class="btn-text" onclick="closeDialog()">閉じる</button></div>`);}
/* ===== 発車案内 ===== */
function isExtraTrain(s){return /^8\d{3}$/.test(s.train_code||"")&&!s.planned_extra_dia&&!s.halt_station;}
function naturalGuide(text){
 return formalizeGuideText(String(text||"").replace(/(駅)で(?=[^。]*行きとなります)/g,"$1から"));}
/* 発車案内の備考（全事業者共通の文言で統一） */
function guideHtml(parts){
 /* 補完由来の注記は備考に出さない */
 const uniq=[...new Set((parts||[]).filter(Boolean).map(x=>naturalGuide(String(x).trim()))
  .filter(x=>!/補完（未|による補完|補完して表示|未出発列車を含みます|未発車・始発列車を含みます/.test(x)))];
 return uniq.length?`<p class="guide-text">${esc(uniq.join(" "))}</p>`:"";}
function nextStopGuide(name){return name?`次は${String(name).replace(/駅$/,"")}にとまります。`:"";}
/* 行き先別最終列車の判定。
   「その列車が選択駅から行先駅までたどり着ける最後の列車か」を
   行先名一致ではなく到達可能性で判定する。例: 清澄白河ゆきの最後でも
   後続に押上ゆき（清澄白河に停まる）があれば最終列車とは出さない。
   後続列車がその駅に着けるか証明できない場合は「着けるかもしれない」
   として出さない（誤って最終と出すより出さない方が安全）。
   items: [{dest, destIdx?, routeEndIdx?, passes?(destName,destIdx),
     depMin?, preDepart?, nextDay?}]
     passes は true=通過が確定 / false=停車が確定 / null=不明。
     depMin は選択駅の発車（見込）時刻の分。時計表記（5:57=357）・
     24時超表記（24:30=1470）・JRの翌朝表記（28時超）のいずれでもよい。
   stationNames は画面の駅列（進行方向は sign: +1=添字増加 / -1=減少）。
   呼び出し側は「リストが終電まで網羅できている」場合だけ使うこと。
   翌運行日の列車（夜間停泊中の初電など、4時境界の向こう側）は
   最終列車にしないし、当日終電の後続としても数えない。当日の判定は
   当日運行分で完結させる（2026-12-23 0:37 中央線日野で、東京停泊中の
   5:57頃発・快速高尾行471Tに「最終列車です。夜間停泊中の初電です。」と
   出た件。停泊初電がリスト末尾に残り後続なし＝最終と誤判定していた）。 */
function finalTrainFlags(items,stationNames,stIdx,sign,nowMin){
 const nowAbs=nowMin!=null?nowMin:jrNowMin(); /* 0-3時台は24-27時台 */
 /* 最終表示は22時以降のみ（昼間に東西線
    11:58発三鷹行へ「最終列車です。」が出た件。リストが終電まで
    網羅できていると昼間でも判定が成立してしまうため、判定自体は
    維持し表示時刻でガードする。0-3時台は24-27時換算で22時以降に
    含まれるので終電帯の表示は維持される） */
 if(nowAbs<22*60)return (items||[]).map(()=>false);
 const isNextDay=(items||[]).map(item=>{
  if(!item)return false;
  if(item.nextDay)return true;
  const v=item.depMin;
  if(v==null||isNaN(v))return !!item.preDepart;
  if(v>=1680)return true;            /* 28時以降＝4時境界の翌運行日 */
  if(v>=1440)return false;           /* 24-27時台は当日運行の深夜 */
  /* 時計表記が現在より2時間以上過去なのに未来の列車として載っている
     ＝翌朝の初電等（例: 0:37現在に5:57発）。遅延中の当日列車は
     呼び出し側が見込・遅延込み時刻を渡すためここには来ない。 */
  return v>=240&&v<nowAbs-120;});
 const norm=x=>genNormName(formalDest(String(x||"").split(/[／\n]/)[0]));
 const idxInDir=name=>{
  const k=norm(name);if(!k)return null;
  let best=null;
  (stationNames||[]).forEach((n,i)=>{
   if(genNormName(n)!==k)return;
   if(sign>0?i<=stIdx:i>=stIdx)return;
   if(best==null||Math.abs(i-stIdx)<Math.abs(best-stIdx))best=i;});
  return best;};
 const beyond=(a,b)=>sign>0?a>b:a<b; /* a が b より進行方向先か */
 const shortOf=(a,b)=>sign>0?a<b:a>b; /* a が b より手前で終わるか */
 return (items||[]).map((item,i)=>{
  if(isNextDay[i])return false; /* 翌朝の初電は最終列車ではない */
  const parts=String(item.dest||"").split(/[／\n]/).map(x=>formalDest(x)).filter(Boolean);
  if(!parts.length)return false;
  return parts.every(dest=>{
   const di=idxInDir(dest);
   for(let j=i+1;j<items.length;j++){
    if(isNextDay[j])continue; /* 翌朝初電は当日終電の後続に数えない */
    const later=items[j];
    const laterParts=String(later.dest||"").split(/[／\n]/)
     .map(x=>formalDest(x)).filter(Boolean);
    if(laterParts.some(x=>genNormName(x)===genNormName(dest)))return false;
    const jd=later.destIdx!=null?later.destIdx
     :(laterParts.length?idxInDir(laterParts[0]):null);
    if(di!=null){
     if(jd!=null){
      if(jd===di)return false;
      if(beyond(jd,di)){
       /* 行先はその駅の先。停車が確定／不明なら着ける扱い、
          通過が確定した場合だけ着けない */
       if(later.passes&&later.passes(dest,di)===true)continue;
       return false;}
      continue; /* 手前で終着＝着けない */}
     /* 行先が画面外。系統離脱駅がその駅より手前なら着けない */
     if(later.routeEndIdx!=null&&shortOf(later.routeEndIdx,di))continue;
     return false;}
    /* 行先が画面外。後続が画面内終着なら着けない。
       後続も画面外行先なら分岐先が同じか不明なので着ける扱い */
    if(jd!=null)continue;
    return false;}
   return true;});});}
/* 分岐進入・行かない方面の備考（副都心線・有楽町線・田園都市線・半蔵門線）。
   metro-info.com の案内の型（分岐で入る路線／行かない方面の明示／乗換付帯）を
   参考に、行先の所属系統と「分岐駅が選択駅から進行方向前方にあるか」で生成する。
   種別変更は列車別データで裏が取れないため断定表示しない。 */
const BRANCH_DESTS={
 seibu:new Set(["飯能","小手指","保谷","石神井公園","練馬","新桜台","西武球場前"]),
 tojo:new Set(["森林公園","小川町","川越市","川越","志木","朝霞台","ふじみ野","上福岡","新河岸","朝霞","和光市"]),
 yura:new Set(["新木場","豊洲","有楽町","新富町","月島","辰巳","東雲","銀座一丁目","桜田門","永田町","麹町","市ケ谷","飯田橋","江戸川橋","護国寺","東池袋"]),
 fuku:new Set(["新宿三丁目","北参道","明治神宮前〈原宿〉","明治神宮前","雑司が谷","西早稲田","東新宿"]),
 tokyuTy:new Set(["元町・中華街","横浜","湘南台","海老名","大和","武蔵小杉","菊名","日吉","自由が丘","田園調布","多摩川","新丸子","元住吉","綱島","大倉山","妙蓮寺","白楽","東白楽","反町","みなとみらい","馬車道","日本大通り"]),
 han:new Set(["押上","押上","錦糸町","住吉","清澄白河","水天宮前","大手町","神保町","九段下","半蔵門","青山一丁目","表参道"]),
 tobuSky:new Set(["久喜","南栗橋","北千住","北越谷","東武動物公園","春日部","せんげん台","新越谷","草加","竹ノ塚","西新井","梅島","五反野","小菅","堀切","牛田","曳舟","とうきょうスカイツリー","東向島","鐘ヶ淵","杉戸高野台","幸手"]),
 den:new Set(["中央林間","長津田","鷺沼","溝の口","二子玉川","三軒茶屋","池尻大橋","駒沢大学","桜新町","用賀","二子新地","高津","梶が谷","宮崎台","宮前平","あざみ野","江田","市が尾","藤が丘","青葉台","田奈","つくし野","すずかけ台","南町田グランベリーパーク","つきみ野"]),
 oimachi:new Set(["大井町","旗の台","大岡山","等々力","上野毛","九品仏","尾山台","戸越公園","中延","荏原町","緑が丘","北千束"]),
};
function branchGuideText(op,line,stIdx,dir,t,opts){
 /* opts.noOnward: 乗り換え先方面へ行ける後続列車が無いことが確定している
    場合（最終列車判定と連動）。その場合は乗り換え推奨を出さない
    （渋谷止まり最終列車で「半蔵門線方面はお乗り換えです」と出た件）。 */
 if(!line||!t||!t.dest||stIdx==null||stIdx<0)return"";
 const dest=formalDest(String(t.dest)).split("／")[0].replace(/駅$/,"");
 if(!dest)return"";
 /* 備考生成は対象路線の区間内（選択駅がその路線区間内）のときだけ。
    直通画面でも東急区間・東武区間等の駅では生成しない
    （元町・中華街で「渋谷止まりです」が出た件）。判定は画面IDではなく
    選択駅の区間ラベルで行う。西武区間ラベル「西武池袋線・有楽町線」は
    有楽町線内ではないので除く。 */
 const stationSeg=String((line.stations[stIdx]||[])[4]||"");
 const primaryYura=/有楽町線/.test(stationSeg)&&!/西武/.test(stationSeg);
 const primaryFuku=/副都心線/.test(stationSeg);
 const primaryDen=/田園都市線/.test(stationSeg);
 const primaryHan=/半蔵門線/.test(stationSeg);
 if(!(primaryYura||primaryFuku||primaryDen||primaryHan))return"";
 /* 行先の所属系統: 画面内駅なら区間ラベル、画面外（分岐先）なら行先名集合 */
 const di=genStationIdxByName(line,dest);
 const seg=di!=null?String(line.stations[di][4]||""):"";
 const inSet=k=>BRANCH_DESTS[k].has(dest);
 const isSeibu=inSet("seibu")||/西武/.test(seg);
 const isTojo=(inSet("tojo")&&dest!=="和光市")||/東武東上/.test(seg);
 const isYura=inSet("yura")||/有楽町線/.test(seg);
 const isFuku=inSet("fuku")||/副都心線/.test(seg);
 const isTokyuTy=inSet("tokyuTy")||/東横線|みなとみらい/.test(seg);
 const isHan=inSet("han")||/半蔵門線/.test(seg);
 const isTobuSky=inSet("tobuSky")||/スカイツリーライン/.test(seg);
 const isDen=inSet("den")||/田園都市線/.test(seg);
 const isOimachi=inSet("oimachi")||/大井町線/.test(seg);
 /* 分岐駅が選択駅から進行方向前方（分岐駅自体を含む）にあるか */
 const ahead=stationName=>{
  const i=genStationIdxByName(line,stationName);
  if(i==null)return false;
  return dir==="up"?i<=stIdx:i>=stIdx;};
 const out=[];
 if(primaryFuku||primaryYura){
  if(isSeibu&&ahead("小竹向原"))out.push("小竹向原から西武線に入ります。");
  else if(isTojo&&ahead("和光市"))out.push("和光市から東武東上線に入ります。");
  else if(isYura&&primaryFuku&&ahead("小竹向原"))
   out.push("小竹向原から有楽町線に入ります。副都心線・渋谷方面には参りません。");
  else if((isFuku||isTokyuTy||dest==="渋谷")&&primaryYura&&ahead("小竹向原")){
   out.push("小竹向原から副都心線に入ります。有楽町線・新木場方面には参りません。");
   if(isTokyuTy&&ahead("渋谷"))out.push("渋谷から東急線に入ります。");}
  else if(dest==="渋谷"&&ahead("渋谷"))
   out.push(opts&&opts.noOnward?"渋谷止まりです。"
    :"渋谷止まりです。東急線は渋谷駅でお乗り換えです。");
  else if(isTokyuTy&&ahead("渋谷"))out.push("渋谷から東急線に入ります。");
 }
 if(primaryDen||primaryHan){
  if(isTobuSky&&ahead("押上"))
   out.push("押上から東武スカイツリーラインに入ります。");
  else if(isOimachi&&ahead("二子玉川"))
   out.push("二子玉川から大井町線に入ります。田園都市線・中央林間方面には参りません。");
  else if(dest==="渋谷"&&ahead("渋谷"))
   out.push(opts&&opts.noOnward?"渋谷止まりです。"
    :primaryDen?"渋谷止まりです。半蔵門線は渋谷駅でお乗り換えです。"
    :"渋谷止まりです。田園都市線は渋谷駅でお乗り換えです。");
  else if(isHan&&primaryDen&&ahead("渋谷"))out.push("渋谷から半蔵門線に入ります。");
  else if(isDen&&primaryHan&&ahead("渋谷"))out.push("渋谷から東急田園都市線に入ります。");
 }
 return out.join(" ");}
function truncationNoticeHtml(lastName,destName){
 const last=formalDest(lastName||""),dest=formalDest(destName||"");
 if(!last||!dest||genNormNameSafe(last)===genNormNameSafe(dest))return"";
 return `<p class="notice">この先は${esc(stripPrefecture(last))}駅到着後に表示されます（${esc(displayDest(dest))}行き）</p>`;}
function genNormNameSafe(s){return String(s||"").replace(/[\s　・〈〉《》［］\[\]（）()]/g,"").replace(/駅$/,"");}
function guideText(s){
 const parts=[];
 if(s.next_train_type&&s.next_train_type!==0&&s.next_train_type!==s.train_type&&s.next_train_type_name)
  parts.push(`${formalDest(s.destination_name)}駅から${s.next_train_type_name}になります。`);
 if(s.is_shinjuku_chikahome)parts.push("新宿駅地下ホームに到着します。");
 if(s.info_flag&&s.text_always)parts.push(s.text_always);
 if(s.info_flag&&s.text_conditional&&s.display_count&&s.departure_number<=s.display_count
   &&!/各駅停車は最寄りの停車駅でお乗り換え/.test(s.text_conditional))
  parts.push(s.text_conditional);
 return parts.join(" ");}
/* ===== 発車案内 共通部品（小田急・京王・JR統一） =====
   行レイアウト・展開挙動は全事業者共通。行（または「停車駅案内」）を押すと
   下側に停車駅案内が展開し、もう一度押すと閉じる。 */
function stopRowHtml(o){
 // 詳細シートと同じタイムライン部品（縦線＋ナンバリング、通過は小さく彩度ゼロ）
 const num=o.numHtml?`<span class="tl-num">${o.numHtml}</span>`
  :tlNumHtml(o.numCode||"",o.numColor||"#888",
  {passing:o.passing,passed:o.passed,svg:o.numSvg||"",img:o.numImg||"",scope:o.numScope||""});
 const time=o.suspend?`<span class="suspend">運休</span>`
  :o.passing?`<span class="pass-tag">通過</span>`
  :`<span class="tm">${o.timeLabel?`<span class="tm-label">${esc(o.timeLabel)}</span>`:""}${o.timeHtml||""}${o.home?`<span class="tm-home">${esc(o.home)}番ホーム着</span>`:""}</span>`;
 return muiHtml("timelineRow",{passing:!!o.passing,passed:!!o.passed,current:!!o.current,anchor:!!o.anchor,
  timeHtml:padTimes(time),numHtml:num,name:stripPrefecture(String(o.name||"")).replace(/駅$/,""),peopleHtml:o.people||"",
  lineColor:o.lineColor||o.numColor||""});}
/* 発車案内: その列車がいまどこを走っているか */
function posLineHtml(text){
 return text?`${icon("train",16)}<span>${esc(text)}</span>`:"";}
function describePos(names,idx,selIdx,up){
 if(idx==null||isNaN(idx)||selIdx==null||selIdx<0)return"";
 const lo=Math.floor(idx),hi=Math.ceil(idx);
 const dist=Math.abs(selIdx-idx);
 const remain=dist<0.51?"まもなく到着":`あと約${Math.max(1,Math.round(dist))}駅`;
 let where;
 if(Math.abs(idx-lo)<0.01)where=`${names[lo]||""}駅 停車中`;
 else{
  const a=names[lo],b=names[hi];
  if(!a||!b)return"";
  where=up?`${b}〜${a}間を走行中`:`${a}〜${b}間を走行中`;}
 return `現在 ${where}（${remain}）`;}
let departToggleHandler=null;
function romanceName(code){
 const r=romanceMap.get(code);
 if(r?.name)return r.name;
 /* 名前が取得範囲外の列車でも号数だけは出す（列車番号下2桁＝号数） */
 if(r?.type&&/^\d{4}$/.test(String(code)))return parseInt(String(code).slice(-2),10)+"号";
 return "";}
function romanceLabel(code){
 const r=romanceMap.get(code);if(!r||(!r.name&&!r.type))return"";
 return `<span class="romance-label">${esc(romanceName(code))}${r.type?`（${esc(r.type)}）`:""}</span>`;}
function departRowHtml(o){
 const isOpen=expanded.has(o.key);
 return muiHtml("departCard",{isOpen,timeHtml:padTimes(o.timeHtml||""),timeStyle:o.timeStyle||"",
  subHtml:o.subHtml||"",order:o.order||"",badgeCls:o.badgeCls||"",badgeStyle:o.badgeStyle||"",
  typeName:displayTypeName(o.typeName||""),typeHtml:o.typeHtml||"",destNumHtml:o.destNumHtml||"",
  destLines:String(o.dest||"").split("\n").map(x=>displayDest(x)),destSuffix:o.destSuffix!==false,
  destEstimated:!!o.destEstimated,
  metaHtml:o.metaHtml||"",posHtml:o.posHtml||"",guideHtml:o.guideHtml||"",womenHtml:o.womenHtml||"",
  extraHtml:isOpen?(o.extraHtml||""):"",hasStops:o.hasStops!==false,stopsLabel:o.stopsLabel||"",
  stopsHtml:isOpen?padTimes(o.stopsHtml??stopsCache.get(o.key)??'<p class="loading loading-inline">停車駅案内を読み込んでいます…</p>'):""},
  ()=>departToggleHandler?.(o.key));}
/* 行先名→ナンバリング全体引き（直通先終着用）。同名駅は直通相手を優先し、
   JR記号をメトロ・私鉄直通の行先に誤用しない。 */
const DEST_ALIAS={"羽田空港":"羽田空港第１・第２ターミナル","新逗子":"逗子・葉山",
 "元町中華街":"元町・中華街","東葉勝田台":"東葉勝田台","浦和美園":"浦和美園"};
/* 東葉高速線ナンバリング（TR記号、画像はextra-numbering-dataのTR-01〜09）。
   西船橋はJR・メトロとの同名駅のため行先解決では自社記号を優先し、ここには入れない。 */
/* りんかい線ナンバリング（新木場R01〜大崎R08。画像はextra-numbering-data.js
   同梱済み）。埼京線直通列車のりんかい線区間はR記号で統一する
   （事例: 新木場行が京葉線JE05になっていた）。
   大崎はJR画面記号JA08のまま（R08にしない）。 */
const RINKAI_NUM={"新木場":"R01","東雲":"R02","国際展示場":"R03",
 "東京テレポート":"R04","天王洲アイル":"R05","品川シーサイド":"R06","大井町":"R07"};
/* りんかい線にしかない駅名（経由判定の材料） */
const RINKAI_ONLY=new Set(["東雲","国際展示場","東京テレポート","天王洲アイル","品川シーサイド"]);
function rinkaiNumHtml(name){
 const code=RINKAI_NUM[formalDest(String(name||"").replace(/(駅|方面|行き|行)$/,""))];
 return code?numBadgeHtml(code,"#00418e"):"";}
const TOYO_DEST_NUM={"東海神":"TR02","飯山満":"TR03","北習志野":"TR04","船橋日大前":"TR05",
 "八千代緑が丘":"TR06","八千代中央":"TR07","村上":"TR08","東葉勝田台":"TR09"};
let transferEntriesCache=null,transferEntriesCacheKey="";
function cachedTransferEntries(){
 const k=String((stations||[]).length);
 if(!transferEntriesCache||transferEntriesCacheKey!==k){
  transferEntriesCache=transferEntries();transferEntriesCacheKey=k;}
 return transferEntriesCache;}
/* 直通先の公式ナンバリング（御殿場線CB・伊豆急行線IZ）。
   小田急「ふじさん」の御殿場行き、JR直通の伊豆急下田行き等で、
   行先・停車駅とも区間会社の記号画像で表示する。 */
const THROUGH_DEST_NUM={
 "国府津":["CB00","#3D733D","jrcentral-cb"],"下曽我":["CB01","#3D733D","jrcentral-cb"],
 "上大井":["CB02","#3D733D","jrcentral-cb"],"相模金子":["CB03","#3D733D","jrcentral-cb"],
 "松田":["CB04","#3D733D","jrcentral-cb"],"東山北":["CB05","#3D733D","jrcentral-cb"],
 "山北":["CB06","#3D733D","jrcentral-cb"],"谷峨":["CB07","#3D733D","jrcentral-cb"],
 "駿河小山":["CB08","#3D733D","jrcentral-cb"],"足柄":["CB09","#3D733D","jrcentral-cb"],
 "御殿場":["CB10","#3D733D","jrcentral-cb"],
 "南伊東":["IZ02","#00a0c8","izukyu"],"川奈":["IZ03","#00a0c8","izukyu"],
 "富戸":["IZ04","#00a0c8","izukyu"],"城ヶ崎海岸":["IZ05","#00a0c8","izukyu"],
 "伊豆高原":["IZ06","#00a0c8","izukyu"],"伊豆大川":["IZ07","#00a0c8","izukyu"],
 "伊豆北川":["IZ08","#00a0c8","izukyu"],"伊豆熱川":["IZ09","#00a0c8","izukyu"],
 "片瀬白田":["IZ10","#00a0c8","izukyu"],"伊豆稲取":["IZ11","#00a0c8","izukyu"],
 "今井浜海岸":["IZ12","#00a0c8","izukyu"],"河津":["IZ13","#00a0c8","izukyu"],
 "稲梓":["IZ14","#00a0c8","izukyu"],"蓮台寺":["IZ15","#00a0c8","izukyu"],
 "伊豆急下田":["IZ16","#00a0c8","izukyu"]};
function throughDestNumHtml(name){
 const hit=THROUGH_DEST_NUM[formalDest(String(name||"").replace(/(駅|方面|行き|行)$/,""))];
 return hit?numBadgeHtml(hit[0],hit[1],"",hit[2]):"";}
/* preferLineIds: "op:lineId" 形式で直通先路線を優先する
   （例: 小田急列車の北千住行きは千代田線C18で、日比谷線H22ではない） */
function globalDestNum(name,preferOps,preferLineIds,ctx){
 const air=airportDestNumHtml(name,preferOps);
 if(air)return air;
 let n=formalDest(String(name||"").replace(/(駅|方面|行き|行)$/,""));
 n=DEST_ALIAS[n]||n;
 const key=genNormName(n);if(!key)return"";
 const pref0=(preferOps||[])[0];
 /* 地域が合わない同名駅へは絶対にフォールバックしない
    （JR大宮に阪急大宮HK84が付いた誤マッチの再発防止）。
    候補が無ければ記号なしで返す。 */
 let cands=cachedTransferEntries().filter(e=>e.num&&genNormName(e.name)===key
  &&(!pref0||regionCompatible(e.op,pref0)));
 /* 同名別駅（大和・大宮・橋本等）は文脈のクラスタ内だけに絞る。
    文脈会社が複数クラスタに跨り一意に決まらなければ記号なし。 */
 const group=transferKey(n);
 if(HOMONYM_SPLITS[group]&&cands.length){
  const ctxOp=(ctx&&ctx.op)||pref0||"";
  const ctxCluster=homonymClusterOf(group,ctxOp,ctx&&ctx.lineId,ctx&&ctx.lineName);
  if(ctxCluster&&!ctxCluster.includes("#x:"))cands=cands.filter(e=>e.cluster===ctxCluster);
  else{
   const possible=new Set(cands.filter(e=>homonymClusterHasOp(group,e.cluster,ctxOp))
    .map(e=>e.cluster));
   if(possible.size===1)cands=cands.filter(e=>possible.has(e.cluster));
   else if(possible.size>1)return "";}}
 /* 村上はJR羽越本線にもあるため、JR文脈では東葉記号を使わない */
 if(TOYO_DEST_NUM[n]&&pref0!=="jr")return numBadgeHtml(TOYO_DEST_NUM[n],"#009ad6");
 if(THROUGH_DEST_NUM[n]&&(THROUGH_DEST_NUM[n][2]==="izukyu"
   ||n==="御殿場"||n==="駿河小山"))return throughDestNumHtml(n);
 if(!cands.length){
  const special={"浦和美園":["SR26","#00ada9"]}[n];
  if(special)return numBadgeHtml(special[0],special[1]);
  /* 小田急駅マスタ未取得時でも小田急行先は記号で解決する */
  if(ODAKYU_DEST_NUM[n]&&(!pref0||opRegion(pref0)==="kanto"))
   return numBadgeHtml(ODAKYU_DEST_NUM[n],"#1484c9");
  return "";}
 const pref=preferOps||[],prefLines=preferLineIds||[];
 const JR_FAMILY=["jr","jrwest","jrcentral","jrhokkaido","jrshikoku"];
 const score=e=>{let li=prefLines.indexOf(e.op+":"+e.lineId);
  if(li<0)li=prefLines.indexOf(":"+e.lineId);
  if(li>=0)return li;
  const i=pref.indexOf(e.op);if(i>=0)return 100+i;
  /* JR列車の行先名古屋に名鉄NH36等を付けない（JR系を私鉄より優先） */
  if(JR_FAMILY.includes(pref0)&&JR_FAMILY.includes(e.op))return 120;
  if(e.op==="metro"||e.op==="toei")return 150;
  if(e.op!=="jr")return 160;return 170;};
 /* preferOps 先頭が所属会社なら、同名駅でもその会社の記号を最優先する */
 const hit=[...cands].sort((a,b)=>score(a)-score(b))[0];
 return numBadgeHtml(hit.num,hit.color,"",hit.numScope||"");}
const ODAKYU_DEST_NUM={"新宿":"OH01","南新宿":"OH02","参宮橋":"OH03","代々木八幡":"OH04",
 "代々木上原":"OH05","東北沢":"OH06","下北沢":"OH07","世田谷代田":"OH08","梅ヶ丘":"OH09",
 "豪徳寺":"OH10","経堂":"OH11","千歳船橋":"OH12","祖師ヶ谷大蔵":"OH13","成城学園前":"OH14",
 "喜多見":"OH15","狛江":"OH16","和泉多摩川":"OH17","登戸":"OH18","向ヶ丘遊園":"OH19",
 "生田":"OH20","読売ランド前":"OH21","百合ヶ丘":"OH22","新百合ヶ丘":"OH23","柿生":"OH24",
 "鶴川":"OH25","玉川学園前":"OH26","町田":"OH27","相模大野":"OH28","小田急相模原":"OH29",
 "相武台前":"OH30","座間":"OH31","海老名":"OH32","厚木":"OH33","本厚木":"OH34",
 "愛甲石田":"OH35","伊勢原":"OH36","鶴巻温泉":"OH37","東海大学前":"OH38","秦野":"OH39",
 "渋沢":"OH40","新松田":"OH41","開成":"OH42","栢山":"OH43","富水":"OH44","螢田":"OH45",
 "足柄":"OH46","小田原":"OH47","箱根板橋":"OH48","風祭":"OH49","入生田":"OH50",
 "箱根湯本":"OH51","唐木田":"OT07","小田急多摩センター":"OT06","小田急永山":"OT05",
 "はるひ野":"OT04","黒川":"OT03","栗平":"OT02","五月台":"OT01","片瀬江ノ島":"OE16",
 "鵠沼海岸":"OE15","本鵠沼":"OE14","藤沢":"OE13","藤沢本町":"OE12","善行":"OE11",
 "六会日大前":"OE10","湘南台":"OE09","長後":"OE08","高座渋谷":"OE07","桜ヶ丘":"OE06",
 "大和":"OE05","鶴間":"OE04","南林間":"OE03","中央林間":"OE02","東林間":"OE01"};
function destNumOdakyu(name){name=formalDest(name);
 const norm=normStationName;
 const st=stations.find(x=>norm(x.station_name)===norm(name));
 if(st){const h=odakyuNumHtml(st);if(h)return h;
  /* マスタに居るが番号なしの直通先（我孫子・取手・御殿場等）は全体引きへ */}
 /* 小田急駅マスタ未取得時（メトロ画面等）でも小田急記号で解決する。
    新宿行きが丸ノ内線M08になる誤用を防ぐ。 */
 const code=ODAKYU_DEST_NUM[name];
 if(code)return numBadgeHtml(code,"#1484c9");
 return throughDestNumHtml(name)
  ||globalDestNum(name,["odakyu","metro","jr"],["metro:chiyoda","jr:49"]);}
function destNumKeio(name){name=formalDest(name);
 const n=normStationName(name);
 /* 明大前 KO06/IN08 等は現在路線の駅を優先 */
 let code="";
 try{const line=keioLineDef();
  code=line.stations.find(c=>normStationName(keioStation(c)?.name)===n)||"";}catch(e){}
 if(!code)code=typeof keioCodeByName==="function"?keioCodeByName(n):null;
 if(code&&keioNumberingImg(code))return `<img class="num-img dest-num" src="${keioNumberingImg(code)}" alt="">`;
 const tc=Object.keys(TOEI_STATIONS).find(c=>normStationName(TOEI_STATIONS[c])===n);
 if(tc)return numBadgeHtml(tc,TOEI_DARK);
 return globalDestNum(name,["toei","keio"],["toei:3"]);}
/* 新幹線には駅ナンバリングが振られていない。行先・停車駅・駅行で
   同名在来線駅の記号（新大阪A46・三島CA02・新函館北斗H70等）を
   借りて表示しない（2026-12-30 Ogawa指示）。 */
const SHINKANSEN_TRAIN_TYPE_RE=/^(のぞみ|ひかり|こだま|みずほ|さくら|つばめ|はやぶさ|こまち|はやて|やまびこ|なすの|つるぎ|はくたか|かがやき|あさま|とき|たにがわ|新幹線|北海道新幹線)$/;
const JR_SHINKANSEN_SCREEN_IDS=new Set(["88","90-1","86-1","89","87"]);
function isShinkansenContext(t,lineOrScr){
 if(lineOrScr&&(lineOrScr.id==="shinkansen"
   ||JR_SHINKANSEN_SCREEN_IDS.has(String(lineOrScr.id||""))
   ||/新幹線/.test(lineOrScr.name||"")))return true;
 if(!t)return false;
 if(t.posByLine&&t.posByLine.shinkansen!=null)return true;
 if(/新幹線/.test(t.lineName||""))return true;
 const type=String(t.typeFull||t.type||t.typeAbbr||"").replace(/[\s　]/g,"");
 return SHINKANSEN_TRAIN_TYPE_RE.test(type);}
function destNumJr(name,scr,lineColor,train){
 if(isShinkansenContext(train,scr))return "";
 const air=airportDestNumHtml(name,["jr"]);
 if(air)return air;
 /* 小田急式の略称展開（大野→相模大野、湯本→箱根湯本）をJR行先に
    適用しない。画面内・JRマスタに実在する駅名はそのまま照合する。 */
 const raw=stripPrefecture(String(name||"").trim()).replace(/[\s　]+/g,"").replace(/行き$|行$/,"");

 /* りんかい線直通（埼京線画面・埼京/りんかい系統）の行先はR記号。
    京葉線列車の新木場JE05・京浜東北線の大井町JK19は不変 */
 if(RINKAI_NUM[raw]&&(RINKAI_ONLY.has(raw)
   ||/埼京|りんかい/.test(String(scr?.name||""))
   ||/埼京|りんかい/.test(String(train?.lineName||""))))
  return rinkaiNumHtml(raw);
 if(THROUGH_DEST_NUM[raw]&&THROUGH_DEST_NUM[raw][2]==="izukyu")
  return throughDestNumHtml(raw);
 /* 行先ナンバリングは表示画面ではなく列車の走行路線記号に合わせる。
    例: 中央線快速画面（JC）・総武快速画面（JO）で見る中央・総武線
    各駅停車の三鷹・千葉行きはJB01・JB39。列車のlineNameに一致する
    画面があれば、その画面の記号で引く。lineName不明時はラインカラーが
    現在画面と異なり、記号が一意に決まる場合だけ色で引く。 */
 const normLine=n=>jrNormLineName(n).replace(/・/g,"").replace(/線$/,"");
 const trainLine=normLine(train?.lineName||"");
 if(trainLine){
  for(const sc of Object.values(JR_SCREENS)){
   if(sc===scr)continue;
   const scName=normLine(String(sc.name||"").replace(/（[^）]*）/g,""));
   if(scName!==trainLine)continue;
   const st=sc.stations.find(x=>normStationName(x[1])===normStationName(raw));
   if(st){const r=jrComplementedNum(st,sc);
    if(r.code)return jrNumHtml(r.code,r.color);}}}
 if(lineColor&&scr&&String(lineColor).replace("#","").toLowerCase()!==String(scr.color||"").toLowerCase()){
  const lc=String(lineColor).replace("#","").toLowerCase();
  const hits=new Map();
  for(const sc of Object.values(JR_SCREENS)){
   if(String(sc.color||"").toLowerCase()!==lc)continue;
   const st=sc.stations.find(x=>normStationName(x[1])===normStationName(raw));
   if(!st)continue;
   const r=jrComplementedNum(st,sc);
   if(r.code&&!hits.has(r.code))hits.set(r.code,jrNumHtml(r.code,r.color));}
  if(hits.size===1)return[...hits.values()][0];}
 const inScr=scr?.stations.find(x=>normStationName(x[1])===normStationName(raw));
 if(inScr){
  /* 行先が現在画面内にある場合はその画面の記号だけを使う。
     記号の無い駅（川越・大和・厚木・小川町等）に同名他社・他路線の
     記号（TJ21・SO14・OH33・S07等）を付けない。 */
  const r=jrComplementedNum(inScr,scr);
  return r.code?jrNumHtml(r.code,r.color):"";}
 name=formalDest(name);
 const n=normStationName(name);
 const pick=sc=>{const st=sc?.stations.find(x=>normStationName(x[1])===n&&jrComplementedNum(x,sc).code);
  return st?jrStationNumHtml(st,sc):"";};
 /* 画面外の直通先行先（中央線快速の甲府CO43・松本SN06等）は他画面から引く。
    同一駅に複数記号がある場合は列車のラインカラーに合う画面を優先し、
    それでも一意に決まらなければ他路線記号を推測で付けない。 */
 if(lineColor){const lc=String(lineColor).replace("#","").toLowerCase();
  for(const sc of Object.values(JR_SCREENS))
   if(String(sc.color||"").toLowerCase()===lc){const h=pick(sc);if(h)return h;}}
 const hits=new Map();
 for(const sc of Object.values(JR_SCREENS)){
  const st=sc.stations.find(x=>normStationName(x[1])===n);
  if(!st)continue;
  const r=jrComplementedNum(st,sc);
  if(r.code&&!hits.has(r.code))hits.set(r.code,jrNumHtml(r.code,r.color));}
 if(hits.size===1)return[...hits.values()][0];
 if(hits.size>1)return "";
 /* JRマスタに居るが番号が無い駅（川越線・川越等）は記号なし。
    同名他社駅の記号（東武TJ21等）を全体引きで借りない。 */
 if(Object.values(JR_SCREENS).some(sc=>sc.stations.some(x=>normStationName(x[1])===n)))
  return "";
 /* JRマスタに無い直通先（御殿場CB10等）だけ全体引きへ */
 return globalDestNum(name,["jr","sotetsu","tokyu","metro"],
  ["sotetsu:1","sotetsu:2","tokyu:ty","tokyu:mg","metro:chiyoda","metro:tozai"]);}
function destNumSotetsu(name,t){name=formalDest(name);
 /* 行先駅IDが分かれば直通区間の所属会社で解決する（同名駅の誤用防止。
    例: 相鉄横浜行=SO01で京浜東北線JK12ではない、JR直通新宿行=JA11で
    丸ノ内線M08ではない、東急直通渋谷行=TY01で埼京線JA10ではない） */
 if(t&&t.destId!=null)return sotetsuStationNumHtml(name,t.destId,t.destId,
   sotetsuRouteHint(t.sotetsuStops),{stops:t.sotetsuStops,dest:name});
 const n=normStationName(name);
 for(const l of SOTETSU_LINES){
  const st=l.stations.find(x=>normStationName(x[2])===n);
  if(st)return numBadgeHtml(st[1],l.color);}
 /* ID不明時の行先名だけの推定。相鉄直通の行先として経路が一意なものは固定する */
 const fixed={"新宿":["jr",["43"]],"渋谷":["tokyu",["ty"]],"大宮":["jr",["43"]],
  "川越":["jr",["43"]],"和光市":["metro",["fukutoshin","yurakucho"]],
  "森林公園":["tobu",["tojo"]],"飯能":["seibu",null],"目黒":["tokyu",["mg"]],
  "赤羽岩淵":["metro",["namboku"]],"西高島平":["toei",["2"]]}[name];
 if(fixed)return sectionNumHtml(name,[fixed[0]],fixed[1]);
 return globalDestNum(name,["tokyu","metro","seibu","tobu","jr","toei"],
  ["tokyu:ty","tokyu:mg","metro:fukutoshin","metro:namboku","tobu:tojo","toei:2"]);}
/* 相鉄直通系統で相鉄記号に解決すべき行先（横浜は東急TY01側のため除く） */
const SOTETSU_THROUGH_DESTS=new Set(["平沼橋","西横浜","天王町","星川","和田町",
 "上星川","西谷","鶴ヶ峰","二俣川","希望ヶ丘","三ツ境","瀬谷","大和","相模大塚",
 "さがみ野","かしわ台","海老名","南万騎が原","緑園都市","弥生台","いずみ野",
 "いずみ中央","ゆめが丘","湘南台"]);
const SOTETSU_THROUGH_LINE_IDS=new Set(["fukutoshin","fukutoshin-seibu",
 "ty","tymm","mg","sh","sh-shonandai","tojo","tojo-fukutoshin","tojo-yurakucho"]);
 /* 区間所属会社を厳密に指定してナンバリングを引く（他社へフォールバックしない。
    記号が無い駅は空を返し、他社の記号を代用しない） */
function sectionNumEntry(name,ops,lineIds){
 const n=normStationName(formalDest(String(name||"").replace(/(駅|方面|行き|行)$/,"")));
 if(!n||!ops||!ops.length)return null;
 let cands=transferEntries().filter(e=>e.num&&ops.includes(e.op)
  &&normStationName(e.name)===n);
 /* 路線指定がある場合はその路線の記号だけに絞る（都営三田線区間の
    日比谷が日比谷線H08になる等の他路線記号混入防止） */
 if(lineIds&&lineIds.length)
  cands=cands.filter(e=>lineIds.map(String).includes(String(e.lineId)));
 if(!cands.length)return null;
 const score=e=>{let v=ops.indexOf(e.op)*100;
  if(lineIds){const i=lineIds.indexOf(e.lineId);v+=i>=0?i:50;}
  return v;};
 return [...cands].sort((a,b)=>score(a)-score(b))[0];}
function sectionNumHtml(name,ops,lineIds){
 const hit=sectionNumEntry(name,ops,lineIds);
 return hit?numBadgeHtml(hit.num,hit.color,"",hit.numScope||""):"";}
 /* 相鉄アプリの駅ID帯→直通区間の所属会社・路線（2026-12-21 実データで確認。
    61新綱島〜74渋谷=東急新横浜/東横、113元住吉〜124目黒=東急目黒、
    75新宿三丁目〜79和光市=メトロ副都心/有楽町、80志木〜86小川町=東武東上、
    87練馬〜97西武球場前=西武、125白金高輪〜131赤羽岩淵=メトロ南北、
    132鳩ケ谷・133浦和美園=埼玉高速、134三田〜141西高島平=都営三田、
    41大崎〜48川越・10279恵比寿・10773渋谷=JR埼京・川越） */
/* 停車駅列から東急直通の経由（目黒線/東横線）を判定する。
   下り海老名・湘南台行は行先IDに経由情報が無く、共通区間
   （田園調布〜元住吉 63〜67）の記号がTY優先になってしまうため
   （事例: 特急3813目黒経由で田園調布TY08化）。
   目黒線専用帯（奥沢〜目黒・南北線・三田線・埼玉高速 118〜141）を
   含めば目黒線経由、東横線専用帯（自由が丘〜渋谷・副都心/東上/西武
   68〜99）を含めば東横線経由。どちらも無ければ null（従来判定）。 */
/* 日吉の記号: 日吉止まりはMG13。新横浜行き・
   相鉄線直通は日吉発車後からSH03（発車前・停車中はMG13）。逆方向
   （新横浜・相鉄方面から目黒線方面）も同様で、日吉発車まではSH03、
   発車後はMG13。東横線経由（TY13）は対象外で従来どおり。
   names=停車駅列、i=日吉の位置、passed=日吉を発車済みか、
   dest=行先名。判定できない場合はnull。 */
const HIYOSHI_MEGURO_SIDE=new Set(["目黒","不動前","武蔵小山","西小山","洗足",
 "大岡山","奥沢","田園調布","多摩川","新丸子","武蔵小杉","元住吉",
 "白金台","白金高輪","三田","芝公園","御成門","日比谷","大手町","神保町",
 "水道橋","春日","白山","千石","巣鴨","西巣鴨","新板橋","板橋区役所前",
 "板橋本町","本蓮沼","志村坂上","志村三丁目","蓮根","西台","高島平",
 "新高島平","西高島平","麻布十番","六本木一丁目","溜池山王","永田町",
 "赤坂見附","四ツ谷","市ヶ谷","飯田橋","東大前","本駒込","駒込","西ケ原",
 "王子","王子神谷","志茂","赤羽岩淵","川口元郷","南鳩ヶ谷","鳩ヶ谷",
 "新井宿","戸塚安行","東川口","浦和美園"]);
const HIYOSHI_SHINYOKO_SIDE=new Set(["新綱島","新横浜","羽沢横浜国大","西谷",
 "鶴ヶ峰","二俣川","希望ヶ丘","三ツ境","瀬谷","大和","相模大塚","さがみ野",
 "かしわ台","海老名","南万騎が原","緑園都市","弥生台","いずみ野",
 "いずみ中央","ゆめが丘","湘南台","平沼橋","西横浜","天王町","星川",
 "和田町","上星川"]);
function hiyoshiNumCode(names,i,passed,dest){
 const formal=names.map(n=>formalDest(String(n||"").trim()));
 const hasMg=formal.some(n=>HIYOSHI_MEGURO_SIDE.has(n));
 const hasSh=formal.some(n=>HIYOSHI_SHINYOKO_SIDE.has(n));
 const destF=formalDest(String(dest||"").trim());
 /* 東横線専用駅があり目黒線専用駅が無ければ東横線経由（TY13のまま） */
 const meguroOnly=new Set(["目黒","不動前","武蔵小山","西小山","洗足","大岡山","奥沢"]);
 if(formal.some(n=>["自由が丘","都立大学","学芸大学","祐天寺","中目黒","代官山","渋谷","綱島","大倉山","菊名","妙蓮寺","白楽","東白楽","反町","横浜"].includes(n))
  &&!formal.some(n=>meguroOnly.has(n)||HIYOSHI_MEGURO_SIDE.has(n)&&!["田園調布","多摩川","新丸子","武蔵小杉","元住吉"].includes(n)))
  return null;
 if(!hasMg&&!hasSh&&destF!=="日吉")return null;
 if(destF==="日吉")return "MG13";
 /* 進行方向: 停車駅列で目黒側と新横浜側のどちらが先に現れるか。
    片側だけの場合は行先で決める */
 const firstMg=formal.findIndex(n=>HIYOSHI_MEGURO_SIDE.has(n));
 const firstSh=formal.findIndex(n=>HIYOSHI_SHINYOKO_SIDE.has(n));
 let toShinyoko=null;
 if(firstMg>=0&&firstSh>=0)toShinyoko=firstMg<firstSh;
 else if(HIYOSHI_SHINYOKO_SIDE.has(destF))toShinyoko=true;
 else if(HIYOSHI_MEGURO_SIDE.has(destF))toShinyoko=false;
 else if(hasMg&&!hasSh)toShinyoko=true;
 else if(hasSh&&!hasMg)toShinyoko=false;
 if(toShinyoko==null)return null;
 return toShinyoko?(passed?"SH03":"MG13"):(passed?"MG13":"SH03");}
function sotetsuRouteHint(stops){
 if(!stops||!stops.length)return null;
 const ids=stops.map(x=>+x.station_id).filter(Boolean);
 if(ids.some(i=>i>=118&&i<=141))return "mg";
 if(ids.some(i=>i>=68&&i<=99))return "ty";
 return null;}
function sotetsuSection(id,routeDestId,hint){
 id=+id;if(!id)return null;
 const meguroRoute=hint?hint==="mg"
  :(routeDestId>=113&&routeDestId<=141)||(id>=113&&id<=141);
 if(id>=1&&id<=29)return{ops:["sotetsu"],lineIds:null};
 if((id>=41&&id<=48)||id>10000)return{ops:["jr"],lineIds:["43"]};
 if(id===61||id===62)return{ops:["tokyu"],lineIds:["sh","ty"]};
 if(id>=63&&id<=74)return{ops:["tokyu"],lineIds:meguroRoute?["mg","ty"]:["ty","mg"]};
 if(id>=75&&id<=79)return{ops:["metro"],lineIds:["fukutoshin","yurakucho"]};
 if(id>=80&&id<=86)return{ops:["tobu"],lineIds:["tojo"]};
 if(id>=87&&id<=99)return{ops:["seibu"],lineIds:null};
 if(id>=113&&id<=124)return{ops:["tokyu"],lineIds:["mg"]};
 if(id>=125&&id<=131)return{ops:["metro"],lineIds:["namboku"]};
 if(id===132||id===133)return{special:{"鳩ケ谷":"SR22","浦和美園":"SR26"}};
 if(id>=134&&id<=141)return{ops:["toei"],lineIds:["2"]};
 return null;}
function sotetsuStationNum(name,id,routeDestId,hint,opts){
 /* 日吉（ID62）は経由と発車前後でMG13/SH03を切り替える。
    opts: {stops:相鉄停車駅列, passed:日吉発車済み, dest:行先名} */
 if((+id===62||formalDest(name)==="日吉")&&hint!=="ty"){
  const stops=opts?.stops||[];
  const names=stops.map(x=>x.name_ja||x.name||"");
  const i=names.findIndex(n=>formalDest(n)==="日吉");
  const code=hiyoshiNumCode(names.length?names:["目黒","日吉"],
   i>=0?i:1,!!opts?.passed,opts?.dest||"");
  if(code)return{code,color:code==="MG13"?"#009cc8":"#8007b3",numScope:""};}
 const sec=sotetsuSection(id,routeDestId,hint);
 if(!sec){
  /* 東急由来の列車（相鉄画面の東急新横浜線列車）は停車駅に相鉄駅IDが
     無いため、駅名と停車駅列の経由から所属会社を決めて引く。
     目黒線側の駅があればMG、南北線・三田線側はその記号。 */
  const names=(opts?.stops||[]).map(x=>formalDest(x.name_ja||x.name||""));
  const meguro=hint==="mg"||names.some(n=>HIYOSHI_MEGURO_SIDE.has(n));
  const tries=meguro
   ?[["tokyu",["mg","sh","ty"]],["metro",["namboku"]],["toei",["2"]],["sotetsu",null]]
   :[["tokyu",["ty","sh","mg"]],["metro",["fukutoshin","yurakucho"]],
     ["tobu",["tojo"]],["seibu",null],["sotetsu",null],["jr",["43"]]];
  for(const[ops,lineIds]of tries){
   const hit=sectionNumEntry(name,ops,lineIds);
   if(hit)return{code:hit.num,color:hit.color,numScope:hit.numScope||""};}
  return null;}
 if(sec.special){
  const code=sec.special[formalDest(name)];
  return code?{code,color:"#00ada9",numScope:""}:null;}
 const hit=sectionNumEntry(name,sec.ops,sec.lineIds);
 return hit?{code:hit.num,color:hit.color,numScope:hit.numScope||""}:null;}
function sotetsuStationNumHtml(name,id,routeDestId,hint,opts){
 const r=sotetsuStationNum(name,id,routeDestId,hint,opts);
 return r?numBadgeHtml(r.code,r.color,"",r.numScope||""):"";}
function destNumToei(name,lineId){
 const air=airportDestNumHtml(name,["toei"]);
 if(air)return air;
 name=formalDest(name);
 const norm=normStationName;
 const n=norm(name);
 const lines=[...TOEI_LINES].sort((a,b)=>(b.id===lineId)-(a.id===lineId));
 for(const l of lines){
  const st=l.stations.find(x=>norm(x[1])===n);
  if(st)return numBadgeHtml(st[0],l.color);}
 const prefLines={4:["keisei:main","keisei:access","keikyu:main","keikyu:airport"],
  2:["tokyu:mg","sotetsu:1","sotetsu:2"],3:["keio:shinjuku"],1:[]}[lineId]||[];
 return globalDestNum(name,["keisei","keikyu","keio","metro","tokyu","sotetsu"],prefLines);}
async function toggleDepart(key,loadStops){
 /* 展開・非同期読み込み完了後の再描画でもスクロール位置を保持する */
 if(expanded.has(key)){expanded.delete(key);renderDepart(true);return;}
 expanded.add(key);renderDepart(true);
 if(!loadStops||stopsCache.has(key))return;
 try{stopsCache.set(key,await loadStops()||"");}
 catch(e){stopsCache.set(key,"");}
 if(expanded.has(key))renderDepart(true);}
function bindDepartToggles(pane,handler){departToggleHandler=handler;}
function departCard(s,isFinal){
 const extra=isExtraTrain(s);
 const time=extra?s.estimate_departure_time:s.departure_time;
 const delayHtml=extra?`<span>見込</span>`:(s.estimate_delay>0?`<span class="delay-pill">+${s.estimate_delay}分</span>`:"");
 const split=s.merge_split_type===1&&s.front_destination_name&&s.rear_destination_name;
 const liveDestRaw=(trains.find(t=>t.train_code===s.train_code)||{}).destination_name;
 const liveDest=liveDestRaw?liveDestRaw.replace(/[\s　]+/g,""):liveDestRaw;
 const liveFormal=liveDest?formalDest(liveDest):liveDest;
 const finalFormal=s.final_destination_name?formalDest(s.final_destination_name):s.final_destination_name;
 const dest=split?`${formalDest(s.front_destination_name)}\n${formalDest(s.rear_destination_name)}`
  :(liveFormal&&finalFormal&&liveFormal!==finalFormal?liveFormal:(finalFormal||liveFormal||""));
 const seat=s.train_type===1&&s.seat_available_general==="○"?`<span class="seat ok">○ 空席あり</span>`
   :s.train_type===1&&s.seat_available_general==="△"?`<span class="seat few">△ 残りわずか</span>`:"";
 const guide=guideText(s);
 const cars=(s.car_infos&&s.car_infos.length)?`<div class="car-infos">${s.car_infos.map(c=>{
   const rate=c.passenger_rate;
   const lv=rate==null?"－":rate>140?"混雑":rate>60?"やや混雑":"空席";
   return `<div class="car-cell"><b>${c.car_no}号車</b>${lv}<br>${c.car_temp?esc(c.car_temp)+"℃":"-"}${c.car_no===2?"<br>弱冷":""}</div>`;}).join("")}</div>`:"";
 const key="o_"+s.train_code+"_"+s.departure_time;
 const liveTrain=trains.find(t=>t.train_code===s.train_code);
 let posText="";
 if(liveTrain&&liveTrain.position_id!=null){
  const list=lineStations(lineTabForStation(sel.station));
  const selIdx=list.findIndex(x=>x.station_code===sel.station);
  posText=describePos(list.map(x=>x.station_name),posIndex(liveTrain.position_id),selIdx,liveTrain.up_down==="01");
 }
 return departRowHtml({key,badgeCls:"t"+s.train_type,posHtml:posLineHtml(posText),
  typeName:s.train_type_name||TYPES[s.train_type]?.name||"",dest,destNumHtml:destNumOdakyu(dest.split("\n")[0]),
  order:`${s.departure_number??""}番目の列車`,
  timeHtml:`${fmtTime(time)}<span class="suffix"> 発</span>`,
  subHtml:`<span>${s.home_no?esc(s.home_no)+"番ホーム":"- 番ホーム"}</span>${delayHtml}`
   +(s.train_code?`<span class="train-no">列車番号 ${esc(s.train_code)}</span>`:""),
  metaHtml:`<span>${s.number_of_cars?esc(s.number_of_cars)+"両":""}</span>${romanceLabel(s.train_code)}${peopleHtml(s.estimate_passenger_level)}${seat}`,
  guideHtml:guideHtml([isFinal?"最終列車です。":"",guide,
   !split&&liveFormal&&finalFormal&&liveFormal!==finalFormal?`${liveFormal}止まりとなります（当初${finalFormal}行き）`:"",
   split?`前寄りは${formalDest(s.front_destination_name)}行き、後寄りは${formalDest(s.rear_destination_name)}行きです。`:"",
   s.merge_split_type===2?"途中で併結します。":""]),extraHtml:cars,
  womenHtml:womenLinkHtml({op:"odakyu",lineName:"小田急線",type:s.train_type_name||TYPES[s.train_type]?.name||"",dest:dest.split("\n")[0],cars:s.number_of_cars})});
}
/* 分割・併結列車の停車駅表示。
   公式詳細（/trains/{code}）は分割列車を編成ごとに返すが、先頭編成は
   共通区間＋自編成区間、後続編成は分割駅から先だけのため、そのまま
   連結すると小田原の次に相模大野へ戻る並びになり、片側だけ見える／
   打ち切り注記が終着駅の後に出る誤表示になっていた。
   ここでは共通区間を1回だけ出し、分割後は行き先ごとに分けて出す。
   また箱根湯本行きは詳細が小田原で打ち切られるため、公式
   ロマンスカー停車駅案内（箱根湯本着時刻を含む）で終着駅だけ補う。
   補完が取れない場合は編成ごとに正しい行き先で打ち切りを明示する。 */
function odakyuPartHeading(part){
 if(part?._heading)return part._heading;
 const dest=part?.final_destination_name?formalDest(part.final_destination_name):"";
 const name=part?.train_name||"";
 if(name&&dest)return `${name}・${dest}行き`;
 return name||(dest?`${dest}行き`:"");}
function odakyuAppendSupplementStops(parts,supplementParts,getStops,setStops){
 /* parts: 詳細編成、supplementParts: stops v2編成。
    行き先（または列車名）が一致する編成について、既存停車駅より先の
    未収録駅だけを末尾に足す。時刻が逆行する駅は足さない（推測しない）。 */
 let added=0;
 for(const part of parts||[]){
  const stops=getStops(part)||[];
  if(!stops.length)continue;
  const dest=formalDest(part.final_destination_name||"");
  const last=stops[stops.length-1];
  if(dest&&formalDest(last.station_name||"")===dest)continue;
  const sup=(supplementParts||[]).find(p=>
   (part.train_name&&p.train_name===part.train_name)
   ||(dest&&formalDest(p.final_destination_name||"")===dest));
  if(!sup)continue;
  const have=new Set(stops.map(s=>String(s.station_code)));
  const lastTime=last.arrive_time??last.departure_time??0;
  const extra=(sup.schedules||[]).filter(s=>
   !have.has(String(s.station_code))&&!s.invalid_stopping
   &&(s.arrive_time==null||s.arrive_time>=lastTime));
  if(extra.length){setStops(part,[...stops,...extra]);added+=extra.length;}}
 return added;}
async function odakyuFetchSupplementStops(code,upDown,trainType){
 const path=trainType===1?"/romancecars/schedules/stopsv2":"/trains/schedules/stopsv2";
 const data=await api(`${path}?train_code=${encodeURIComponent(code)}`
  +`&up_down=${upDown||"10"}&direction=${upDown==="01"?1:2}&time=0`);
 return Array.isArray(data)?data:[];}
function odakyuSplitSections(details){
 const parts=(details||[]).filter(x=>(x.arrive_times||[]).length);
 if(parts.length<2)return parts.map(p=>({heading:"",stops:p.arrive_times,
  finalDest:p.final_destination_name||""}));
 const first=parts[0],firstStops=first.arrive_times;
 const splitCode=parts[1].arrive_times[0]?.station_code;
 const splitIdx=firstStops.findIndex(s=>String(s.station_code)===String(splitCode));
 if(splitIdx<=0)return parts.map(p=>({heading:odakyuPartHeading(p),
  stops:p.arrive_times,finalDest:p.final_destination_name||""}));
 const splitName=firstStops[splitIdx].station_name;
 const sections=[{heading:`共通区間（${splitName}で分割）`,
  stops:firstStops.slice(0,splitIdx),finalDest:""}];
 sections.push({heading:odakyuPartHeading(first),
  stops:firstStops.slice(splitIdx),finalDest:first.final_destination_name||""});
 for(const p of parts.slice(1))sections.push({heading:odakyuPartHeading(p),
  stops:p.arrive_times,finalDest:p.final_destination_name||""});
 return sections;}
function odakyuMergeSections(own,other,mergeName){
 /* 併結列車（上りえのしま＋はこね等）: 自編成・相手編成の併結駅までと、
    併結後の共通区間に分ける。併結駅が見つからなければ自編成のみ。 */
 const ownStops=own?.arrive_times||[],otherStops=other?.arrive_times||[];
 const mergeCode=ownStops.find(s=>formalDest(s.station_name)===formalDest(mergeName||""))
  ?.station_code;
 if(!mergeCode||!otherStops.length)return null;
 const ownFirst=ownStops.findIndex(s=>String(s.station_code)===String(mergeCode));
 const ownLast=ownStops.map(s=>String(s.station_code)).lastIndexOf(String(mergeCode));
 const otherFirst=otherStops.findIndex(s=>String(s.station_code)===String(mergeCode));
 const otherLast=otherStops.map(s=>String(s.station_code)).lastIndexOf(String(mergeCode));
 if(ownFirst<0||otherFirst<0)return null;
 /* 公式詳細は位置により併結駅で打ち切られる編成があるため、
    併結後の共通区間は併結駅より先まで返っている側から取る */
 const ownTail=ownStops.slice(ownLast),otherTail=otherStops.slice(otherLast);
 const common=otherTail.length>ownTail.length?otherTail:ownTail;
 return [
  {heading:odakyuPartHeading(own),stops:ownStops.slice(0,ownFirst+1),finalDest:""},
  {heading:odakyuPartHeading(other),stops:otherStops.slice(0,otherFirst+1),finalDest:""},
  {heading:`共通区間（${mergeName}で併結）`,stops:common,
   finalDest:own.final_destination_name||other.final_destination_name||""}];}
async function loadOdakyuStops(key){
 const [,code,time]=key.split("_");
 const data=await api(`/trains/schedules/stopsv2?train_code=${encodeURIComponent(code)}&up_down=${DIRECTIONS[sel.direction].upDown}&direction=${sel.direction}&time=${time}`);
 const sched=schedules.find(s=>s.train_code===code&&String(s.departure_time)===String(time));
 const extra=sched?isExtraTrain(sched):false;
 const parts=Array.isArray(data)?data:[];
 /* 箱根湯本行き等、終着駅が欠ける編成は公式ロマンスカー停車駅案内で補う */
 if(sched?.train_type===1&&parts.some(p=>{
   const last=(p.schedules||[]).at(-1);
   return p.final_destination_name&&last
    &&formalDest(last.station_name)!==formalDest(p.final_destination_name);})){
  try{const sup=await odakyuFetchSupplementStops(code,
    DIRECTIONS[sel.direction].upDown,1);
   odakyuAppendSupplementStops(parts,sup,p=>p.schedules,
    (p,stops)=>{p.schedules=stops;});}catch(e){/* 補完失敗時は編成ごとの注記に任せる */}}
 let html="";
 for(const part of parts){
  const heading=parts.length>1?odakyuPartHeading(part):(part.train_name||"");
  if(heading)html+=`<p style="font-weight:700;padding:6px 0">${esc(heading)}</p>`;
  for(const a of (part.schedules||[])){
   if(a.estimate_suspend_arrive===1){
    html+=stopRowHtml({name:a.station_name,suspend:true,numHtml:odakyuStopNumHtml(a.station_code,a.station_name)});continue;}
   if(a.invalid_stopping){
    html+=stopRowHtml({name:a.station_name,passing:true,numHtml:odakyuStopNumHtml(a.station_code,a.station_name)});continue;}
   const t=extra?a.estimate_arrival_time:a.arrive_time;
   html+=stopRowHtml({name:a.station_name,home:a.home_no||"",numHtml:odakyuStopNumHtml(a.station_code,a.station_name),
    timeLabel:extra?"到着見込":"到着予定",
    timeHtml:`${fmtTime(t)}${!extra&&a.estimate_delay>0?` <span class="delay-pill">+${a.estimate_delay}分</span>`:""}`,
    people:peopleHtml(a.estimate_passenger_level)});}
  /* 打ち切り注記は編成ごとに出す（分割列車で片瀬江ノ島の後に
     箱根湯本行きの注記が出る誤表示の防止） */
  html+=truncationNoticeHtml((part.schedules||[]).at(-1)?.station_name,
   part.final_destination_name||sched?.final_destination_name);}
 return html;}
function renderDepart(keepScroll=true){
 if(GEN_OPS.includes(operator))return renderGenDepart(operator,keepScroll);
 if(operator==="keio")return renderKeioDepart(keepScroll);
 if(operator==="jr")return renderJrDepart(keepScroll);
 if(operator==="toei")return renderToeiDepart(keepScroll);
 if(operator==="sotetsu")return renderSotetsuDepart(keepScroll);
 const pane=$("pane-depart"),scroll=pane.scrollTop;keepPaneHeight(pane);
 const st=stationByCode(sel.station);
 const dir=DIRECTIONS[sel.direction];
 const upTrains=trains.filter(t=>t.up_down==="01").length,downTrains=trains.length-upTrains;
 const maxDelay=trains.reduce((m,t)=>Math.max(m,t.delay_min||0),0);
 const shownSchedules=schedules.filter(x=>{
  const dests=[x.front_destination_name,x.rear_destination_name,x.final_destination_name].filter(Boolean).map(formalDest);
  return !(st&&dests.length&&dests.every(d=>d===st.station_name));});
 /* 公式の次40本取得で40本未満なら終電まで見えているとみなして判定する */
 const odakyuFinalFlags=(schedules.length<40&&shownSchedules.length)
  ?finalTrainFlags(shownSchedules.map(x=>{
     const live=(trains.find(t=>t.train_code===x.train_code)||{})
      .destination_name;
     const liveFormal=live?formalDest(String(live).replace(/[\s　]+/g,"")):"";
     const finalFormal=x.final_destination_name
      ?formalDest(x.final_destination_name):"";
     return {depMin:((isExtraTrain(x)?x.estimate_departure_time
        :x.departure_time)||0)/60+(x.estimate_delay||0),
       dest:(x.merge_split_type===1
       ?[x.front_destination_name,x.rear_destination_name]
         .filter(Boolean).map(formalDest).join("／")
       :(liveFormal&&finalFormal&&liveFormal!==finalFormal
         ?liveFormal:(finalFormal||liveFormal)))};}),
     lineStations(lineTabForStation(sel.station)).map(x=>x.station_name),
     lineStations(lineTabForStation(sel.station))
      .findIndex(x=>x.station_code===sel.station),
     dir.upDown==="01"?-1:1)
  :[];
 const list=shownSchedules.length
  ?`<div class="depart-list">${shownSchedules.map((x,i)=>departCard(x,odakyuFinalFlags[i])).join("")}</div>`
  :`<p class="empty">発車案内がありません。<br>終電後、またはこの駅・方面では取得できない場合があります。</p>`;
 pane.innerHTML=`${operatorSwitchHtml()}${statusBanner()}
  ${transferChipsHtml()}
  <button class="card station-head" id="stationHead">
   ${odakyuNumHtml(st)}
   <span><span class="nm">${esc(st?.station_name||sel.station)}</span><br>
   <span class="dir">${dir.upDown==="01"?"上り":"下り"}（${dir.name}）</span></span>
   <span class="swap" title="反対方面へ">${icon("swap_vert",24)}</span>
  </button>
  ${muiHtml("chips",{value:sel.direction,extra:"駅を変更",
    options:directionCandidates(sel.station).map(d=>({value:d,
     label:(DIRECTIONS[d].upDown==="01"?"上り":"下り")+"・"+DIRECTIONS[d].name}))},
    v=>v==="__extra"?setView("stations"):selectStation(sel.station,+v))}
  ${updatedAt?`<p class="updated">${updatedAt} 更新</p>`:""}
  ${list}`;
 bindOperatorSwitch(pane);
 bindDepartToggles(pane,key=>toggleDepart(key,()=>loadOdakyuStops(key)));
 const _bb=$("bannerBtn");if(_bb)_bb.onclick=showStatusDialog;
 $("stationHead").onclick=()=>{
   const cands=directionCandidates(sel.station);
   if(cands.length<2)return;
   const next=cands[(cands.indexOf(sel.direction)+1)%cands.length];
   selectStation(sel.station,next);};
 if(keepScroll)restoreScroll(pane,scroll);}
/* ===== 列車走行位置（JR式） ===== */
const ROW_H=170,LOC_PAD=72;
function lineStations(lineNumber){
 return stations.filter(s=>s.line_code<=3).filter(s=>{
  if(lineNumber===1)return s.line_code===1;
  if(lineNumber===2)return !(s.station_code>"023"&&s.line_code!==2);
  return !(s.station_code>"028"&&s.line_code!==3);});}
function posIndex(pos){
 if(pos<=138)return pos/3;
 if(pos>=200&&pos<=247)return (81+(pos-199))/3;
 if(pos>=300&&pos<=320)return (66+(pos-299))/3;
 return null;}
function blockBand(code,lineNumber,dir){
 let n=lineNumber===3&&code==="028"?18:lineNumber===2&&code==="023"?24:BLOCK[code];
 const b=blocks.find(x=>x.block_state===n);if(!b)return"";
 const v=dir==="up"?b.up_state:b.down_state;
 return v===1?"delay":v===2?"stop":"";}

/* formalDest は帯略称の定義側で定義済み */
function destLabel(t){
 if(t.merge_split===1)return formalDest(t.merge_split_destination_name||"")+"\n"+formalDest(t.destination_name||"");
 if(t.merge_split===2)return formalDest(t.merge_split_destination_name||t.destination_name||"");
 return formalDest(t.destination_name||"");}

/* 列車カードの重なり解消（全事業者共通の後処理）。
   カード高さ約140pxに対し駅間170px・半区間85pxのため、同一方向で
   駅停車と区間走行が並ぶと必ず縦に重なる。従来のレーン判定
   （96px間隔・46px横ずらし）では横も縦も足りず文字が隠れていた。
   ここでは実寸を測り、横ずらし（線から離れる方向、画面幅の範囲内）と
   縦ずらしの組合せで、真位置からのずれが最小になる配置を選ぶ。
   駅名ラベル・分岐ピルとの重なりはペナルティとして避ける
   （スマホ幅の上り側は横ずらし先が駅名ラベルと重なるため縦ずらし優先になる）。
   ペイン非表示時（発車案内表示中）は実寸が取れないので何もせず、
   走行位置へ切り替えた時点で setView から再実行する。 */
function resolveTrainCardOverlap(pane){
 const wrap=pane?.querySelector(".loc-wrap");if(!wrap)return;
 const cards=[...wrap.querySelectorAll(".train-card")];
 if(!cards.length||!cards[0].offsetHeight)return;
 const wrapRect=wrap.getBoundingClientRect(),wrapW=wrapRect.width;
 const obstacles=[...wrap.querySelectorAll(".st-label,.branch-pill")].map(el=>{
  const r=el.getBoundingClientRect();
  return{x:r.left-wrapRect.left,y:r.top-wrapRect.top,w:r.width,h:r.height};});
 const items=cards.map(el=>{
  const r=el.getBoundingClientRect();
  const up=el.classList.contains("up");
  const baseMargin=parseFloat(up?el.style.marginRight:el.style.marginLeft)||0;
  /* 遅延ピル（尖端側）と女性専用車バッジ（四角側）はカード本体の外に
     はみ出す。本体だけの矩形で解消すると密集区間で隣カードのバッジ
     同士・バッジと本体が重なって隠れるため、バッジ実寸のはみ出し分
     （+2pxの余白）を上下に足した矩形で重なりを判定する。 */
  let padTop=0,padBottom=0;
  el.querySelectorAll(".delay-bubble,.women-badge").forEach(b=>{
   const br=b.getBoundingClientRect();
   padTop=Math.max(padTop,r.top-br.top);
   padBottom=Math.max(padBottom,br.bottom-r.bottom);});
  if(padTop>0)padTop+=2;
  if(padBottom>0)padBottom+=2;
  return{el,up,baseTop:parseFloat(el.style.top)||0,baseX:r.left-wrapRect.left,
   w:r.width,h:r.height,padTop,padBottom,baseMargin,placed:null};});
 items.sort((a,b)=>a.baseTop-b.baseTop||a.baseX-b.baseX);
 const overlapArea=(x,y,w,h,o)=>{
  const ox=Math.min(x+w,o.x+o.w)-Math.max(x,o.x);
  const oy=Math.min(y+h,o.y+o.h)-Math.max(y,o.y);
  return ox>0&&oy>0?ox*oy:0;};
 const tryPlace=(it,others)=>{
  const maxShift=it.up?it.baseX-10:wrapW-(it.baseX+it.w)-10;
  const step=Math.min(it.w+6,Math.max(0,maxShift));
  const cols=[0];
  if(step>=36)cols.push(step);
  if(maxShift>=2*(it.w+6))cols.push(2*(it.w+6));
  let best=null;
  for(let ci=0;ci<cols.length;ci++){
   const shift=cols[ci],x=it.up?it.baseX-shift:it.baseX+shift;
   for(let ady=0;ady<=408;ady+=8){
    for(const dy of ady===0?[0]:[ady,-ady]){
     const y=it.baseTop+dy-it.h/2-it.padTop,eh=it.h+it.padTop+it.padBottom;
     let cardOv=0;
     for(const o of others)cardOv+=overlapArea(x,y,it.w,eh,o);
     let obsOv=0;
     if(ci>0)for(const o of obstacles)obsOv+=overlapArea(x,y,it.w,eh,o);
     const score=Math.abs(dy)+ci*18+cardOv/2+obsOv/25;
     if(!best||score<best.score)best={score,ci,shift,dy,x,y,w:it.w,h:eh};
    }
    if(best&&best.score<ady)break;
   }
  }
  return best;};
 for(const it of items)
  it.placed=tryPlace(it,items.filter(o=>o.placed).map(o=>o.placed));
 /* 密集区間では先に置いたカードが後続を塞ぐため、全体を見て
    再配置する改善パスを回す（スコアが下がる場合のみ採用） */
 for(let round=0;round<4;round++){
  let improved=false;
  for(const it of items){
   const cand=tryPlace(it,items.filter(o=>o!==it).map(o=>o.placed));
   if(cand.score<it.placed.score-0.5){it.placed=cand;improved=true;}}
  if(!improved)break;}
 for(const it of items){
  const b=it.placed;
  it.el.style.top=(it.baseTop+b.dy)+"px";
  if(it.up)it.el.style.marginRight=(it.baseMargin+b.shift)+"px";
  else it.el.style.marginLeft=(it.baseMargin+b.shift)+"px";
  it.el.style.zIndex=3+b.ci;}
}
function renderLocation(keepScroll=true){
 if(GEN_OPS.includes(operator))renderGenLocation(operator,keepScroll);
 else if(operator==="keio")renderKeioLocation(keepScroll);
 else if(operator==="jr")renderJrLocation(keepScroll);
 else if(operator==="toei")renderToeiLocation(keepScroll);
 else if(operator==="sotetsu")renderSotetsuLocation(keepScroll);
 else renderOdakyuLocation(keepScroll);
 resolveTrainCardOverlap($("pane-location"));}
function renderOdakyuLocation(keepScroll=true){
 const pane=$("pane-location"),scroll=pane.scrollTop;keepPaneHeight(pane);
 const line=LINES[lineTab],lineNumber=line.lineNumber;
 const list=lineStations(lineNumber);
 const departByCode=new Map(schedules.map(s=>[s.train_code,s]));
 const shown=trains.filter(t=>TYPES[t.train_type]&&t.position_id!=null&&(
  lineNumber===1?t.position_id<=138:
  lineNumber===2?(t.position_id<=66||(t.position_id>=300&&t.position_id<=320)):
                 (t.position_id<=81||(t.position_id>=200&&t.position_id<=247))));
 const posGroups={};
 shown.forEach(t=>{const k=t.position_id+"_"+t.up_down;(posGroups[k]=posGroups[k]||[]).push(t);});
 const frontTrains=Object.values(posGroups).map(g=>g.slice().sort((a,b)=>a.train_type-b.train_type)[0]);
 const laneLast={"01":[],"10":[]};
 frontTrains.slice().sort((a,b)=>posIndex(a.position_id)-posIndex(b.position_id)).forEach(t=>{
  const y=LOC_PAD+posIndex(t.position_id)*ROW_H+ROW_H/2;
  const lanes=laneLast[t.up_down];
  let lane=lanes.findIndex(lastY=>y-lastY>=96);
  if(lane<0){lane=lanes.length;lanes.push(y);}else lanes[lane]=y;
  t._lane=lane;});
 const rows=list.map((s,i)=>{
  const dots=[1,3,2,5,7,8,9].filter(t=>stoppings.some(x=>x.station_code===s.station_code&&x.train_type===t))
   .map(t=>`<i style="--c:${TYPE_COLORS[t]}" title="${TYPES[t].name}"></i>`).join("");
  const transfer=TRANSFER[s.station_code]?`<div class="kana" style="font-size:11px;color:var(--md-on-surface-variant)">${esc(TRANSFER[s.station_code].join("・"))}</div>`:"";
  let branch="";const extraByDir={down:[],up:[]};
  if(s.station_code==="023"){
   if(lineNumber===2)extraByDir.down.push(`<button class="branch-pill right" data-branch="1">小田原線方面</button>`);
   else branch=`<div class="branch-curve to-left"></div><button class="branch-pill left" data-branch="0">多摩線方面</button>`;}
  if(s.station_code==="028"){
   if(lineNumber===3)branch=`<div class="branch-curve to-left"></div><button class="branch-pill left" data-branch="1">小田原線方面</button>`;
   else extraByDir.down.push(`<button class="branch-pill right" data-branch="2">江ノ島線方面</button>`);}
  return `<div class="st-row ${i%2?"alt":""} ${s.station_code===sel.station?"current":""}" data-station="${s.station_code}">
   <div class="band up ${blockBand(s.station_code,lineNumber,"up")}"></div>
   <div class="band down ${blockBand(s.station_code,lineNumber,"down")}"></div>
   ${branch}${throughPillsHtml("odakyu",["tama","odawara","enoshima"][lineTab],s.station_name,extraByDir)}
   <button class="st-label" data-pick="${s.station_code}">
    <span class="nm">${esc(s.station_name)}</span><br>
    ${odakyuNumHtml(s)}
    <span class="dots">${dots}</span>${transfer}
   </button>
   <span class="st-dot"></span></div>`;}).join("");
 stackGroups={};
 const cards=frontTrains.map(t=>{
  const idx=posIndex(t.position_id);if(idx==null)return"";
  const up=t.up_down==="01";
  const y=LOC_PAD+idx*ROW_H+ROW_H/2;
  const group=posGroups[t.position_id+"_"+t.up_down].slice().sort((a,b)=>a.train_type-b.train_type);
  const dep=departByCode.get(t.train_code);
  const cars=dep?.number_of_cars?`${dep.number_of_cars}両`:"";
  const band=bandHtml(`${TYPES[t.train_type]?.name||""}・${destLabel(t)}`,cars,destNumOdakyu(destLabel(t).split("\n")[0]));
  const delay=t.delay_min>0?`<span class="delay-bubble">${"+"+t.delay_min+"分"}</span>`:"";
  const sub=`<div class="sub">${trainIconSvg()}${cardPeopleHtml(dep?.estimate_passenger_level)}${womenBadgeHtml({op:"odakyu",lineName:line.name,type:TYPES[t.train_type]?.name||"",dest:destLabel(t).split("\n")[0],cars:dep?.number_of_cars})}</div>`;
  const layers=group.slice(1,3).map((g,i)=>
   `<span class="stack-wrap" style="transform:translate(${(i+1)*7}px,${(i+1)*8}px);z-index:${-1-i}"><span class="stack-layer t${g.train_type}"></span></span>`).join("");
  const count="";/* 同一区間複数本は重ね輪郭のみで本数表示なし（デザイン仕様） */
  let attr=`data-train="${esc(t.train_code)}"`;
  if(group.length>1){
   const key="o_"+t.position_id+"_"+t.up_down;
   stackGroups[key]=group.map(g=>({operator:"odakyu",code:g.train_code,cls:"t"+g.train_type,
    type:TYPES[g.train_type].name,dest:formalDest(destLabel(g).replace(/\n/g,"／")),numHtml:destNumOdakyu(destLabel(g).split("\n")[0]),
    sub:g.train_code,delay:g.delay_min||0}));
   attr=`data-stack="${key}"`;}
  return `<button class="train-card ${up?"up":"down"} t${t.train_type}" ${attr}
    style="top:${y}px;z-index:3">
   ${layers}${delay}${count}${trainCardBodyHtml(up,band,sub)}
  </button>`;}).join("");
 pane.innerHTML=`<div class="loc-head">${operatorSwitchHtml()}${statusBanner()}
  ${muiHtml("segmented",{label:"路線",value:lineTab,
    options:LINES.map((l,i)=>({value:i,label:l.name}))},
    v=>{lineTab=+v;renderLocation(false);centerStation(true);})}
  ${updatedAt?`<p class="updated">${updatedAt} 現在</p>`:""}
  </div><div class="dir-label top"><span>新宿方面</span></div>
  <div class="loc-wrap" style="height:${list.length*ROW_H+LOC_PAD*2}px">
   <div class="loc-line"></div><div class="loc-rows">${rows}</div>${cards}
  </div>
  <div class="dir-label bottom"><span>${line.downLabel}</span></div>
  ${noteDetailsHtml("種別色：特急／快速急行／急行／準急／各駅停車／通勤急行（白地・赤）／通勤準急（白地・緑）。帯の色はダイヤの乱れ（黄）・運休／運転見合わせ（赤）区間です。")}`;
 bindOperatorSwitch(pane);
 pane.querySelectorAll("[data-branch]").forEach(b=>b.onclick=()=>{lineTab=+b.dataset.branch;renderLocation(false);centerStation(true);});
 bindThroughPills(pane);
 pane.querySelectorAll("[data-pick]").forEach(b=>b.onclick=()=>selectStation(b.dataset.pick,preservedDirection(b.dataset.pick)));
 pane.querySelectorAll("[data-train]").forEach(b=>b.onclick=()=>showTrainDialog(b.dataset.train));
 pane.querySelectorAll("[data-stack]").forEach(b=>b.onclick=()=>showStackSheet(b.dataset.stack));
 const bb=pane.querySelector("#bannerBtn");if(bb)bb.onclick=showStatusDialog;
 if(keepScroll)restoreScroll(pane,scroll);}
function centerStation(smooth){
 const pane=$("pane-location");cancelPaneScrollRestore(pane);
 const row=pane.querySelector(`[data-station="${sel.station}"]`);
 if(!row)return;
 const target=row.offsetTop+LOC_PAD-(pane.clientHeight+locHeadH(pane))/2+ROW_H/2;
 pane.scrollTo({top:Math.max(0,target),behavior:smooth&&!reducedMotion()?"smooth":"auto"});}
function openSheet(html){document.body.dataset.sheet="1";openDialog(html);}
function closeSheet(){closeDialog();}
function routePath(from,to){
 const seqs=[Array.from({length:47},(_,i)=>String(i+1).padStart(3,"0")),
  ["023","071","072","073","074","075","076","077"],
  ["028","051","052","053","054","055","056","057","058","059","060","061","062","063","064","065","066"],
  ["005","128","127","126","125","124","123","122","121","120","119","118","117","116","115","114","113","112","111","110"],
  ["047","086","087","088","089"]];
 const adj={};
 for(const seq of seqs)for(let i=0;i<seq.length-1;i++){
  (adj[seq[i]]=adj[seq[i]]||[]).push(seq[i+1]);
  (adj[seq[i+1]]=adj[seq[i+1]]||[]).push(seq[i]);}
 if(!adj[from]||!adj[to])return[from,to];
 const prev={[from]:null},q=[from];
 while(q.length){const cur=q.shift();if(cur===to)break;
  for(const n of adj[cur]||[])if(!(n in prev)){prev[n]=cur;q.push(n);}}
 if(!(to in prev))return[from,to];
 const path=[];let cur=to;while(cur){path.unshift(cur);cur=prev[cur];}return path;}
function fmtActual(iso){
 const d=new Date(iso);if(isNaN(d))return"-";
 return d.toLocaleTimeString("ja-JP",{hour:"2-digit",minute:"2-digit",hour12:false,timeZone:"Asia/Tokyo"});}
function odakyuActualDest(d){
 /* 運休区間がある場合の実際の終着駅: 発車が運休になる駅、なければ到着運休の手前 */
 const stops=d.arrive_times||[];
 for(let i=0;i<stops.length;i++){
  if(stops[i].estimate_suspend_depart===1&&stops[i].estimate_suspend_arrive!==1)
   return stops[i].station_name;
  if(stops[i].estimate_suspend_arrive===1&&i>0)return stops[i-1].station_name;}
 return "";}
async function showTrainDialog(code){
 openSheet(`<div class="sheet-handle"></div><div class="dialog-body" style="padding:24px"><p class="loading">列車の位置を読み込んでいます…</p></div>`);
 let details;
 try{details=await api(`/trains/${encodeURIComponent(code)}?version=v2`);}
 catch(e){openSheet(`<div class="sheet-handle"></div><div class="dialog-body" style="padding:24px">
   取得できませんでした（${esc(e.message)}）</div>
   <div class="dialog-actions"><button class="btn-text" onclick="closeSheet()">閉じる</button></div>`);return;}
 const d=details[0]||{};
 /* 終着駅が欠ける編成（箱根湯本行きは小田原まで）は公式停車駅案内で補う */
 if(details.some(x=>{const last=(x.arrive_times||[]).at(-1);
   return x.final_destination_name&&last
    &&formalDest(last.station_name)!==formalDest(x.final_destination_name);})){
  try{const sup=await odakyuFetchSupplementStops(code,d.up_down,d.train_type);
   odakyuAppendSupplementStops(details,sup,p=>p.arrive_times,(p,stops)=>{
    p.arrive_times=stops.map(a=>a.passed===undefined
     ?{...a,passed:null,estimate_arrive_time:a.estimate_arrival_time??a.arrive_time}
     :a);});}catch(e){/* 補完失敗時は編成ごとの注記に任せる */}}
 /* 分割・併結列車は相手編成の停車駅も取得して両区間を出す。
    公式詳細は位置により自編成だけ／併結駅までしか返らないことがある
    （はこね37号: 新百合ヶ丘通過後は箱根側のみ返り、江ノ島側が消えた）。 */
 const liveTrain=trains.find(t=>t.train_code===code);
 let mergeSections=null,splitParts=null;
 if(liveTrain?.merge_split&&liveTrain.merge_split_after_train_code){
  try{const otherCode=liveTrain.merge_split_after_train_code;
   const other=await api(`/trains/${encodeURIComponent(otherCode)}?version=v2`);
   if(other?.[0]){
    if(!d.train_name&&romanceName(code))d._heading=`${romanceName(code)}・${formalDest(d.final_destination_name||"")}行き`;
    if(!other[0].train_name&&romanceName(otherCode))
     other[0]._heading=`${romanceName(otherCode)}・${formalDest(other[0].final_destination_name||"")}行き`;
    if(liveTrain.merge_split===2)
     mergeSections=odakyuMergeSections(d,other[0],d.destination_station_name);
    else if(details.length<2){
     /* 相手編成の終着駅が欠ける場合も公式停車駅案内で補う */
     const last=(other[0].arrive_times||[]).at(-1);
     if(other[0].final_destination_name&&last
      &&formalDest(last.station_name)!==formalDest(other[0].final_destination_name)){
      try{const sup=await odakyuFetchSupplementStops(otherCode,
        other[0].up_down,other[0].train_type);
       odakyuAppendSupplementStops(other,sup,p=>p.arrive_times,(p,stops)=>{
        p.arrive_times=stops.map(a=>a.passed===undefined
         ?{...a,passed:null,estimate_arrive_time:a.estimate_arrival_time??a.arrive_time}
         :a);});}catch(e){}}
     splitParts=[d,other[0]];}}}
  catch(e){/* 相手編成が取れなければ自編成のみ表示 */}}
 const allParts=splitParts||details;
 const originalFinals=[...new Set(allParts.map(x=>x.final_destination_name)
  .filter(Boolean).map(formalDest))].join("／");
 const actualDestRaw=odakyuActualDest(d);
 const actualDest=actualDestRaw?formalDest(actualDestRaw):actualDestRaw;
 const finalFormal=d.final_destination_name?formalDest(d.final_destination_name):d.final_destination_name;
 const finals=allParts.length>1?originalFinals
  :(actualDest&&actualDest!==finalFormal?actualDest:originalFinals);
 const firstPending=(d.arrive_times||[]).findIndex(a=>a.passed===null);
 let cars=firstPending>0?d.arrive_times[firstPending-1]?.estimate_number_of_cars
        :d.arrive_times?.[firstPending]?.estimate_number_of_cars;
 if(!cars)cars=Number(d.number_of_cars);
 const crowd=(d.arrive_times||[]).find(a=>a.passed===null)?.estimate_passenger_level;
 let inform="";
 for(const x of details){
  if(x.next_train_type&&x.next_train_type_name&&x.next_train_type!==0&&x.next_train_type!==x.train_type)
   inform+=`<p>${esc(x.destination_station_name)}駅から${esc(x.next_train_type_name)}になります</p>`;}
 if(allParts.length>1&&!mergeSections){
  const splitName=allParts[1].arrive_times?.[0]?.station_name;
  const partsText=allParts.map(x=>`${(x.train_name||x._heading)?esc(String(x.train_name||x._heading).replace(/・[^・]*行き$/,""))+"は":""}${esc(formalDest(x.final_destination_name||""))}行き`).join("、");
  inform+=`<p>${splitName?esc(splitName)+"で分割します。":""}${partsText}です。</p>`;}
 if(mergeSections)
  inform+=`<p>${esc(formalDest(d.destination_station_name||""))}で併結します。</p>`;
 else if(d.destination_station_name&&finalFormal&&formalDest(d.destination_station_name)!==finalFormal)
  inform+=`<p>運転区間終端：${esc(formalDest(d.destination_station_name))}（元の行先：${esc(finalFormal)}）</p>`;
 if(actualDest&&finalFormal&&actualDest!==finalFormal)
  inform+=`<p style="font-weight:700">${esc(actualDest)}止まりとなります（当初${esc(finalFormal)}行き）</p>`;
 if(d.suspend_from_station_name&&d.suspend_to_station_name)
  inform+=`<p style="font-weight:700">運休区間：${esc(d.suspend_from_station_name)} → ${esc(d.suspend_to_station_name)}</p>`;
 let timeline="",nextRowId=null;
 const sections=mergeSections||odakyuSplitSections(allParts);
 for(const section of sections){
  if(section.heading)timeline+=`<p style="font-weight:700;padding:10px 0 2px">${esc(section.heading)}</p>`;
  const stops=section.stops||[];
  for(let i=0;i<stops.length;i++){
   const a=stops[i];
   if(i>0){
    const path=routePath(stops[i-1].station_code,a.station_code);
    for(const code2 of path.slice(1,-1)){
     const st=stationByCode(code2);
     timeline+=`<div class="tl-row passing ${a.passed?"passed":""}" style="--line-color:#1484c9"><span class="tm pass-tag">通過</span><span class="tl-num">${odakyuStopNumHtml(code2,st?.station_name||code2)}</span>
      <span class="nm">${esc(st?.station_name||code2)}</span><span></span></div>`;}}
   const isNext=a.passed===null&&nextRowId===null;
   if(isNext)nextRowId="tl-next";
   const sched=a.arrive_time??a.departure_time;
   const est=a.estimate_arrive_time??a.estimate_departure_time;
   const susp=a.estimate_suspend_arrive===1||a.estimate_suspend_depart===1;
   let timeHtml;
   if(susp)timeHtml=`<span class="est">運休</span>`;
   else if(a.passed)timeHtml=`${fmtActual(a.passed)}${sched!=null?`<s>${fmtTime(sched)}</s>`:""}`;
   else if(est!=null&&sched!=null&&est-sched>=60)timeHtml=`<s>${fmtTime(sched)}</s><span class="est">${fmtTime(est)}</span>`;
   else timeHtml=fmtTime(sched??est);
   timeline+=`<div class="tl-row stop ${a.passed?"passed":""} ${isNext?"next":""}" ${isNext?'id="tl-next"':""} style="--line-color:#1484c9">
    <span class="tm">${timeHtml}</span><span class="tl-num">${odakyuStopNumHtml(a.station_code,a.station_name)}</span>
    <span class="nm">${esc(a.station_name)}</span>
    <span>${isNext?`<span class="tag next-tag">次駅</span>`:""} ${peopleHtml(a.estimate_passenger_level)}</span></div>`;}
  /* 打ち切り注記は区間ごとに出す（分割列車で片瀬江ノ島の後に
     箱根湯本行きの注記が出る誤表示の防止） */
  timeline+=truncationNoticeHtml(stops.at(-1)?.station_name,section.finalDest);
 }
 openSheet(`<div class="sheet-handle"></div>
  ${trainSheetHead({line:"小田急"+(LINES[lineTab]?.name||"線"),lineColor:"#1484c9",
   typeHtml:`<span class="type-chip t${d.train_type}">${esc(d.train_type_name||TYPES[d.train_type]?.name||"")}</span>`,
   trainName:allParts.length>1
    ?allParts.map(x=>String(x.train_name||x._heading||"").replace(/[（(].*[）)]$/,"").replace(/・[^・]*行き$/,"")).filter(Boolean).join("／")
     ||romanceName(code)||""
    :romanceName(code)||d.train_name||"",no:code,
   from:details[0]?.arrive_times?.[0]?.station_name||"",cars,
   destNumHtml:String(finals).split("／").map(destNumOdakyu).join(""),dest:finals,
   delay:d.delay_min>0?d.delay_min:0,
   womenHtml:womenLinkHtml({op:"odakyu",lineName:"小田急線",
    type:d.train_type_name||TYPES[d.train_type]?.name||"",
    dest:String(finals).split("／")[0],cars}),
   metaHtml:`${romanceMap.get(code)?.type?`<span>${esc(romanceMap.get(code).type)}</span>`:""}${inform}`})}
  ${crowdCardHtml(crowd,"次駅到着時・予測")}
  <div class="dialog-body" id="sheetBody" style="padding:0">
   ${timelineBox(timeline||"<p class='empty'>停車駅情報がありません</p>","#1484c9",
   `<p class="notice tl-notice">通過済み駅は実績時刻。種別・行先・遅延・混雑は実際と異なる場合があります。</p>`)}
  </div>
  <div class="dialog-actions"><button class="btn-text" onclick="closeSheet()">閉じる</button></div>`);
 scrollSheetToNext();}
/* ===== 会社選択（ホーム） ===== */
const OPERATOR_CARDS=[
 /* JR各社（北海道→四国、北から南） */
 {id:"jrhokkaido",name:"JR北海道",color:"#00a650",desc:"函館線・千歳線・学園都市線・北海道新幹線ほか"},
 {id:"jr",name:"JR東日本",color:"#009e60",desc:"関東・東北・信越の各路線"},
 {id:"jrcentral",name:"JR東海",color:"#ff7e1c",desc:"東海道線・中央線・関西線・紀勢線ほか（伊勢鉄道含む）"},
 {id:"jrwest",name:"JR西日本",color:"#0072bc",desc:"近畿・北陸・岡山・広島・山陰（45線区）"},
 {id:"jrshikoku",name:"JR四国",color:"#f8b500",desc:"予讃線・土讃線・高徳線・徳島線・鳴門線ほか"},
 /* 大手私鉄16社（関東→中部→近畿→九州の一般的列挙順。東京地下鉄＝東京メトロは大手私鉄に含まれる） */
 {id:"tobu",name:"東武鉄道",color:"#00418e",desc:"スカイツリーライン・東上線・アーバンパークラインほか"},
 {id:"seibu",name:"西武鉄道",color:"#ff6600",desc:"池袋線・新宿線・秩父線ほか"},
 {id:"keisei",name:"京成電鉄",color:"#0060b0",desc:"本線・成田スカイアクセス線・松戸線ほか"},
 {id:"keio",name:"京王電鉄",color:"#e6007e",desc:"京王線・相模原線・井の頭線ほか"},
 {id:"odakyu",name:"小田急電鉄",color:"#1484c9",desc:"小田原線・江ノ島線・多摩線"},
 {id:"tokyu",name:"東急電鉄",color:"#d1355d",desc:"東横線・目黒線・田園都市線・大井町線ほか"},
 {id:"keikyu",name:"京浜急行電鉄（京急）",color:"#33c2e4",desc:"本線・空港線・逗子線・久里浜線・大師線"},
 {id:"metro",name:"東京メトロ",color:"#009bbf",desc:"銀座線・丸ノ内線・日比谷線ほか9路線"},
 {id:"sotetsu",name:"相模鉄道（相鉄）",color:"#009ad6",desc:"本線・いずみ野線・新横浜線"},
 {id:"meitetsu",name:"名古屋鉄道（名鉄）",color:"#d12027",desc:"名古屋本線・犬山線・常滑線・河和線ほか"},
 {id:"kintetsu",name:"近畿日本鉄道（近鉄）",color:"#e60012",desc:"奈良線・大阪線・名古屋線・南大阪線ほか"},
 {id:"nankai",name:"南海電気鉄道",color:"#009944",desc:"南海線・高野線・泉北線・空港線ほか"},
 {id:"keihan",name:"京阪電気鉄道（京阪）",color:"#005bac",desc:"本線・鴨東線・中之島線・交野線・宇治線"},
 {id:"hankyu",name:"阪急電鉄",color:"#a31039",desc:"神戸本線・宝塚本線・京都本線・千里線ほか全9路線"},
 {id:"hanshin",name:"阪神電気鉄道",color:"#0068b7",desc:"本線・阪神なんば線・武庫川線"},
 {id:"nishitetsu",name:"西日本鉄道（西鉄）",color:"#e60012",desc:"天神大牟田線・太宰府線・甘木線"},
 /* 準大手私鉄は収録事業者に該当なし */
 /* 地下鉄（東から西） */
 {id:"toei",name:"都営地下鉄",color:"#c6035d",desc:"浅草線・三田線・新宿線・大江戸線"},
 {id:"yokohama",name:"横浜市営地下鉄",color:"#0a6dcb",desc:"ブルーライン・グリーンライン"},
 {id:"osakametro",name:"Osaka Metro",color:"#00418e",desc:"御堂筋線・谷町線・四つ橋線・中央線ほか全9路線"},
 /* その他 */
 {id:"tx",name:"つくばエクスプレス",color:"#003399",desc:"秋葉原〜つくば"},
 {id:"enoden",name:"江ノ島電鉄（江ノ電）",color:"#009944",desc:"藤沢〜鎌倉"},
 {id:"sakura",name:"東京さくらトラム",color:"#e6007e",desc:"三ノ輪橋〜早稲田（都電荒川線）"},
 {id:"igr",name:"IGRいわて銀河鉄道",color:"#e60012",desc:"盛岡〜目時"},
 {id:"aoimori",name:"青い森鉄道",color:"#0068b7",desc:"青森〜目時"},
 {id:"irishikawa",name:"IRいしかわ鉄道",color:"#e60012",desc:"大聖寺〜倶利伽羅"},
 {id:"ainokaze",name:"あいの風とやま鉄道",color:"#009944",desc:"石動〜越中宮崎"},
 {id:"tokimeki",name:"えちごトキめき鉄道",color:"#009944",desc:"日本海ひすいライン・妙高はねうまライン"},
 {id:"utsunomiya",name:"宇都宮ライトレール",color:"#f39800",desc:"宇都宮駅東口〜芳賀・高根沢工業団地"},
 {id:"hakodate",name:"函館市電",color:"#e60012",desc:"2系統・5系統"},
 {id:"toyama",name:"富山地方鉄道（市内電車）",color:"#e60012",desc:"市内軌道線・富山港線・環状線"},
 {id:"manyo",name:"万葉線",color:"#0080ff",desc:"高岡駅〜越ノ潟"},
 {id:"toyohashi",name:"豊橋鉄道",color:"#e60012",desc:"市内線・渥美線"},
 {id:"aikan",name:"愛知環状鉄道",color:"#f39800",desc:"岡崎〜高蔵寺"}];
function operatorName(op){
 /* どこトレ地方線区は別事業者に分けずJR東日本に統合。
    内部ID jrdoko は描画基盤の都合で保持し、表示名だけJR東日本にする */
 if(op==="jrdoko")return "JR東日本";
 return OPERATOR_CARDS.find(c=>c.id===op)?.name||op;}
function genLineDispName(op,line){
 if(!line)return "";
 return line.name;}
function myStationsAllHtml(){
 const items=[];
 for(const m of myStations||[]){const st=stationByCode(m.station);if(st)items.push({op:"odakyu",label:st.station_name,sub:"小田急・"+(DIRECTIONS[m.direction]?.name||""),color:"#1484c9",numHtml:odakyuNumHtml(st),go:[m.station,m.direction]});}
 for(const m of myStationsK||[]){const st=typeof keioStation==="function"?keioStation(m.station):null;if(st)items.push({op:"keio",label:st.name,sub:"京王・"+(m.dir==="up"?"上り":"下り"),color:"#e6007e",numHtml:numBadgeHtml(keioNumberingCode(m.station),keioLineColor()),go:[m.station,m.dir]});}
 for(const m of myStationsJ||[]){const scr=JR_SCREENS[m.screen];const st=scr?.stations.find(s=>s[2]===m.stationCode);if(st)items.push({op:"jr",label:st[1],sub:"JR・"+(scr.name||""),color:"#"+(scr.color||"009e60"),numHtml:jrStationNumHtml(st,scr),go:[m.screen,m.stationCode,m.dir||"down"]});}
 for(const m of myStationsT||[]){const l=TOEI_LINES.find(x=>x.id===m.line);const st=l?.stations.find(x=>x[0]===m.station);if(st)items.push({op:"toei",label:st[1],sub:"都営・"+l.name,color:l.color,numHtml:numBadgeHtml(m.station,l.color),go:[m.line,m.station,m.dir]});}
 for(const m of myStationsS||[]){const l=SOTETSU_LINES.find(x=>x.id===m.line);const st=l?.stations.find(x=>x[0]===m.station);if(st)items.push({op:"sotetsu",label:st[2],sub:"相鉄・"+l.name,color:l.color,numHtml:numBadgeHtml(st[1],l.color),go:[m.line,m.station,m.dir]});}
 items.push(...genMyItemsAll());
 if(!items.length)return"";
 return `<p class="section-title">My駅</p>`+muiHtml("myChips",{items},
  async(kind,i)=>{if(kind!=="pick")return;const it=items[i];if(it)await goStationItem(it);});}
async function goStationItem(it){
 if(it.op!==operator)await setOperator(it.op);
 const g=it.go||[];
 if(it.op==="odakyu")selectStation(g[0],g[1]);
 else if(it.op==="keio")await selectKeio(g[0],g[1]);
 else if(it.op==="jr")await selectJr(g[0],g[1],g[2]);
 else if(it.op==="toei"){selT={line:+g[0],station:g[1],dir:g[2]};store.set("toeiSel",selT);await refresh(true);selectToei(g[1],g[2]);}
 else if(it.op==="sotetsu"){selS={line:+g[0],station:+g[1],dir:g[2]};store.set("sotetsuSel",selS);selectSotetsu(+g[1],g[2]);}
 else if(GEN_OPS.includes(it.op))await selectGen(it.op,g[1],g[2],g[0]);
 setView(returnView==="location"?"location":"depart");}
/* ===== 現在地から近い駅・バス停 =====
   駅はHeartRails Express最寄駅API、バス停はOpenStreetMap（ODbL）を
   Worker /nearby 経由で取得する。駅は駅名＋路線名でアプリ内の
   駅画面へ照合し、照合できない駅は推測で開かず対応外と表示する。
   バス停は名前で既存の全社横断バス停検索へつなぐ。 */
let nearbyState={status:"idle",stations:[],busStops:[],error:"",
 stationError:false,busStopError:false,accuracy:null};
let nearbyMatched=[];
function nearbyDistText(m){
 if(m==null)return"";
 return m<1000?Math.round(m)+"m":"約"+(m/1000).toFixed(1)+"km";}
function stationIndexByName(){
 const map=new Map();
 const add=(name,entry)=>{const k=normStationName(name);if(!k)return;
  if(entry.seg==null)entry.seg=entry.lineName||"";
  if(!map.has(k))map.set(k,[]);map.get(k).push(entry);};
 for(const st of stations||[]){
  if(st.line_code>3)continue;
  add(st.station_name,{op:"odakyu",lineId:st.line_code===2?"tama":st.line_code===3?"enoshima":"odawara",label:st.station_name,short:"小田急",
   lineName:st.line_code===2?"小田急多摩線":st.line_code===3?"小田急江ノ島線":"小田急小田原線",
   color:"#1484c9",numHtml:odakyuNumHtml(st),
   go:[st.station_code,defaultDirection(st.station_code)]});}
 for(const l of KEIO_LINES)for(const code of l.stations){
  const st=keioStation(code);if(!st)continue;
  add(st.name,{op:"keio",lineId:l.id,label:st.name,short:"京王",lineName:"京王"+l.name,
   color:"#e6007e",numHtml:numBadgeHtml(keioNumberingCode(code),"#e6007e"),
   go:[code,"down"]});}
 for(const [screen,scr] of Object.entries(JR_SCREENS||{}))
  for(const st of scr.stations||[])
   add(st[1],{op:"jr",lineId:screen,label:st[1],short:"JR",lineName:scr.name||"",
    color:"#"+(scr.color||"009e60"),numHtml:jrStationNumHtml(st,scr),
    go:[screen,st[2],"down"]});
 for(const l of TOEI_LINES)for(const st of l.stations)
  add(st[1],{op:"toei",lineId:l.id,label:st[1],short:"都営",lineName:"都営"+l.name,
   color:l.color,numHtml:numBadgeHtml(st[0],l.color),go:[l.id,st[0],"down"]});
 for(const l of SOTETSU_LINES){if(l.id===3)continue;
  for(const st of l.stations)
   add(st[2],{op:"sotetsu",lineId:l.id,label:st[2],short:"相鉄",lineName:l.name,
    color:l.color,numHtml:numBadgeHtml(st[1],l.color),go:[l.id,st[0],"down"]});}
 for(const op of GEN_OPS){
  let lines=[];try{lines=genLines(op)||[];}catch(e){continue;}
  for(const l of lines)for(const st of l.stations||[])
   add(st[2],{op,lineId:l.id,label:st[2],short:GEN_META[op].short,
    lineName:genLineDispName(op,l),seg:st[4]||genLineDispName(op,l),color:l.color,
    numHtml:genNumHtml(st,l),go:[l.id,st[0],"down"]});}
 return map;}
/* HeartRails/OSMの路線欄は「東急田園都市線」のような路線名のことも、
   「東京急行電鉄」「小田急電鉄」のような会社名だけのこともある。
   会社名の表記ゆれを短縮名へ寄せて照合する。 */
const NEARBY_COMPANY_ALIAS={
 "東京急行電鉄":"東急","東急電鉄":"東急","小田急電鉄":"小田急",
 "京王電鉄":"京王","西武鉄道":"西武","東武鉄道":"東武","京成電鉄":"京成",
 "京浜急行電鉄":"京急","京急電鉄":"京急","東京地下鉄":"東京メトロ",
 "東京都交通局":"都営","相模鉄道":"相鉄","阪急電鉄":"阪急",
 "阪神電気鉄道":"阪神","南海電気鉄道":"南海","京阪電気鉄道":"京阪",
 "近畿日本鉄道":"近鉄","名古屋鉄道":"名鉄","西日本鉄道":"西鉄",
 "東日本旅客鉄道":"JR","西日本旅客鉄道":"JR","東海旅客鉄道":"JR",
 "北海道旅客鉄道":"JR","四国旅客鉄道":"JR","九州旅客鉄道":"JR",
 "首都圏新都市鉄道":"つくばエクスプレス","埼玉高速鉄道":"埼玉高速",
 "横浜市交通局":"横浜市営","大阪市高速電気軌道":"Osaka Metro"};
function nearbyNormLine(s){
 let t=String(s||"").normalize("NFKC").trim();
 for(const [full,short] of Object.entries(NEARBY_COMPANY_ALIAS))
  if(t.startsWith(full))t=short+t.slice(full.length);
 return t;}
function nearbyLineCore(s){
 return nearbyNormLine(s)
  .replace(/^(JR|小田急|京王|東急|西武|東武|京成|京急|東京メトロ|都営|相鉄|阪急|阪神|南海|京阪|近鉄|名鉄|Osaka Metro|横浜市営|埼玉高速)/,"")
  .replace(/[・\s]/g,"");}
function nearbyCandidateScore(st,c){
 const core=nearbyLineCore;
 let score=0;
 for(const rawHl of st.lines||[]){
  const hl=nearbyNormLine(rawHl);
  for(const target of [c.lineName,c.seg]){
   if(!target)continue;
   if(hl===target)score=Math.max(score,50);
   else if(core(hl)&&core(hl)===core(target))score=Math.max(score,45);
   else if(core(hl)&&core(target)&&
     (core(target).includes(core(hl))||core(hl).includes(core(target))))
    score=Math.max(score,35);}
  if(c.short&&hl.includes(c.short))score=Math.max(score,20);}
 /* 区間の自社画面を直通相手画面より優先する（例: 東急田園都市線の駅は
    半蔵門線直通画面ではなく田園都市線画面へ） */
 if(score>0&&core(c.seg)&&core(c.lineName).startsWith(core(c.seg)))score+=10;
 return score;}
/* 近い駅の路線表示名。区間名（実際の乗り入れ路線）を会社名付きで出す。
   例: 町田は「JR横浜線・根岸線」と「小田急小田原線」の2つ。 */
function nearbyLineLabel(c){
 const seg=nearbyNormLine(c.seg||c.lineName);
 if(!seg)return c.lineName||"";
 if(c.short&&seg.startsWith(c.short))return seg;
 if(/^(JR|東京メトロ|つくばエクスプレス|Osaka Metro|埼玉高速|横浜市営)/.test(seg))
  return seg;
 return (c.short||"")+seg;}
/* 複数路線が乗り入れる駅は、乗り入れ路線すべてを候補として返す。
   取得元の路線欄が1路線分しか無くても（例: 町田が横浜線・根岸線
   だけ）、同名駅の他路線を補って選択できるようにする。
   同名別駅は同名分離表のクラスタと地域で分け、判別できない場合は
   推測で開かない。直通画面違いの同一区間は1候補にまとめる。 */
function nearbyMatchStations(st,index){
 const group=transferKey(st.name);
 const pool=[];
 for(const cands of index.values())
  for(const c of cands)
   if(transferKey(c.label)===group)pool.push(c);
 if(!pool.length)return [];
 const scored=pool.map(c=>({c,score:nearbyCandidateScore(st,c)}));
 const bestScore=Math.max(...scored.map(x=>x.score));
 let anchor=null;
 if(bestScore>0)
  anchor=scored.filter(x=>x.score===bestScore).map(x=>x.c)
   .find(c=>nearbyLineCore(c.seg)&&
     nearbyLineCore(c.lineName).startsWith(nearbyLineCore(c.seg)))
   ||scored.find(x=>x.score===bestScore).c;
 let cands;
 if(anchor){
  const cluster=homonymClusterOf(group,anchor.op,String(anchor.lineId||""),
   anchor.lineName);
  cands=pool.filter(c=>
   homonymClusterOf(group,c.op,String(c.lineId||""),c.lineName)===cluster
   &&regionCompatible(c.op,anchor.op));}
 else{
  /* 路線情報が無い駅（OSM補完でoperator未記載等）は、同名別駅の
     分離対象でなく、地域も大きく離れていなければ同一駅とみなす。
     例: すずかけ台は直通画面違いの同一区間だけなので1候補になる。
     分離対象の同名駅は、どの駅か判別できないため開かない。 */
  if(HOMONYM_SPLITS[group])return [];
  const regions=new Set(pool.map(c=>opRegion(c.op)));
  if([...regions].some(r=>!regionCompatible(r==="kanto"?"jr":r==="kansai"?"jrwest"
    :r==="chubu"?"jrcentral":r==="tohoku"?"jrdoko":r==="hokkaido"?"jrhokkaido"
    :r==="shikoku"?"jrshikoku":"nishitetsu",pool[0].op)))return [];
  cands=pool;}
 /* 区間（実際の乗り入れ路線）ごとに1候補。自社画面・取得元と
    一致する画面を優先し、直通表記の画面は後回しにする。 */
 const bySeg=new Map();
 for(const c of cands){
  const key=nearbyLineCore(c.seg||c.lineName);
  if(!key)continue;
  const rank=(nearbyCandidateScore(st,c))*2
   +(nearbyLineCore(c.seg)&&
     nearbyLineCore(c.lineName).startsWith(nearbyLineCore(c.seg))?5:0)
   -(/直通/.test(c.lineName)?3:0)
   -Math.min(2,(c.lineName||"").length/40);
  const prev=bySeg.get(key);
  if(!prev||rank>prev.rank)bySeg.set(key,{c,rank});}
 let options=[...bySeg.values()].map(x=>x.c);
 /* 特急列車名の画面は路線ではないため、他に路線候補がある場合は出さない */
 const nonLimited=options.filter(c=>
  !/^(成田エクスプレス|踊り子|湘南$|あずさ|かいじ|ひたち|ときわ|あかぎ|草津)/.test(c.seg||""));
 if(nonLimited.length)options=nonLimited;
 /* 取得元の路線と一致する候補を先に、残りは台帳順 */
 options.sort((a,b)=>nearbyCandidateScore(st,b)-nearbyCandidateScore(st,a));
 return options;}
function nearbyMatchStation(st,index){
 return nearbyMatchStations(st,index)[0]||null;}
/* 近い駅は合計5駅、同一路線は2駅まで。同一路線判定は照合できた
   区間（直通表記の画面名ではなく実際の区間。例: つくし野の
   「東急田園都市線（半蔵門線・東武線直通）」も田園都市線として数える）。
   複数路線乗り入れ駅は乗り入れ路線すべてで数える（表示される路線が
   どれも2駅以内に収まるようにする）。候補が同一路線しか無い等で
   5駅に満たない場合は、残りを近い順に補って5駅出す。 */
function nearbySelectStations(stations,index){
 const byName=new Map();
 for(const st of stations){
  const prev=byName.get(st.name);
  if(!prev)byName.set(st.name,{...st,lines:[...(st.lines||[])]});
  else for(const l of st.lines||[])
   if(!prev.lines.includes(l))prev.lines.push(l);}
 const matched=[...byName.values()]
  .sort((a,b)=>a.distance-b.distance)
  .map(st=>({st,m:nearbyMatchStations(st,index)}));
 const lineKeys=({st,m})=>m.length
  ?[...new Set(m.map(c=>nearbyLineCore(c.seg||c.lineName)).filter(Boolean))]
  :[st.lines&&st.lines[0]?nearbyLineCore(st.lines[0]):"駅名:"+st.name];
 const picked=[],counts=new Map();
 for(const it of matched){
  if(picked.length>=5)break;
  const keys=lineKeys(it);
  if(keys.some(k=>(counts.get(k)||0)>=2))continue;
  for(const k of keys)counts.set(k,(counts.get(k)||0)+1);
  picked.push(it);}
 if(picked.length<5)
  for(const it of matched){
   if(picked.length>=5)break;
   if(!picked.includes(it))picked.push(it);}
 picked.sort((a,b)=>a.st.distance-b.st.distance);
 return{stations:picked.map(x=>x.st),matched:picked.map(x=>x.m)};}
function nearbyHtml(){
 const s=nearbyState;
 let body="";
 if(s.status==="loading")body=`<p class="loading loading-inline" role="status">現在地を取得しています…</p>`;
 else if(s.status==="error")body=`<p class="nearby-note nearby-error">${esc(s.error)}</p>`;
 else if(s.status==="done"){
  const stItems=s.stations.map((st,i)=>{
   const options=nearbyMatched[i]||[];
   /* 乗り入れ路線すべてを出す。取得元の路線欄が1路線分しか無い駅
      （町田の横浜線・根岸線だけ等）でも他路線を併記する。
      照合できない駅だけ取得元の路線名＋対応画面なしで出す。 */
   const dispLines=options.length?options.map(nearbyLineLabel)
    :(st.lines||[]).map(raw=>nearbyNormLine(raw));
   const sub=[...new Set(dispLines.filter(Boolean))].join("・")
    +(options.length?"":"（対応画面なし）");
   return `<button class="nearby-item" data-nearby-station="${i}"${options.length?"":" disabled"}>
    <span class="nearby-item-main"><span class="nearby-item-name">${esc(st.name)}駅</span>
    <span class="nearby-item-sub">${esc(sub)}</span></span>
    <span class="nearby-dist">${esc(nearbyDistText(st.distance))}</span></button>`;}).join("");
  const bsItems=s.busStops.map((bs,i)=>`
   <button class="nearby-item" data-nearby-bus="${i}">
    <span class="nearby-item-main"><span class="nearby-item-name">${esc(bs.name)}</span>
    ${bs.operator?`<span class="nearby-item-sub" title="${esc(bs.operator)}">${esc(busCompanyShort(bs.operator))}</span>`:""}</span>
    <span class="nearby-dist">${esc(nearbyDistText(bs.distance))}</span></button>`).join("");
  body=`<p class="nearby-head">近い駅</p>
   ${stItems||`<p class="nearby-note">${s.stationError?"駅情報を取得できませんでした。":"近い駅が見つかりませんでした。"}</p>`}
   <p class="nearby-head">近いバス停</p>
   ${bsItems||`<p class="nearby-note">${s.busStopError?"バス停情報を取得できませんでした。":"近いバス停が見つかりませんでした。"}</p>`}
   <p class="nearby-note">バス停は名前で検索するため、公式の停留所名と異なる場合は見つからないことがあります。出典は「もっと見る」の「データの出典」をご覧ください。</p>`;}
 return `<p class="section-title" data-nearby-title>現在地から探す</p>
  <div class="nearby-box" data-nearby-box>
   <button class="chip nearby-btn" data-nearby${s.status==="loading"?" disabled":""}>
    ${s.status==="done"?"現在地を更新して再検索":"現在地から近い駅・バス停を表示"}</button>
   ${body}
  </div>`;}
function nearbyRerender(scrollStartedAt){
 /* 読み込み・結果表示のたびに先頭へ戻さない。結果が出たときだけ
    次に押す駅・バス停ボタンが見える位置まで寄せる */
 if(view==="home")renderHome(true);
 else if(view==="bus")renderBus(true);
 else if(view==="stations")renderStations(true);
 if(scrollStartedAt){
  const pane=$("pane-"+view);
  scrollToNext(pane,"[data-nearby-title]",scrollStartedAt);}}
async function nearbySearch(){return withBusy("現在地を取得しています…",()=>nearbySearchInner());}
async function nearbySearchInner(){
 const startedAt=Date.now();
 if(!navigator.geolocation){
  nearbyState={...nearbyState,status:"error",
   error:"この端末・ブラウザでは現在地を取得できません。"};nearbyRerender(startedAt);return;}
 nearbyState={...nearbyState,status:"loading",error:""};nearbyRerender();
 let pos;
 try{
  pos=await new Promise((resolve,reject)=>
   navigator.geolocation.getCurrentPosition(resolve,reject,
    {enableHighAccuracy:true,timeout:15000,maximumAge:60000}));
 }catch(e){
  nearbyState={...nearbyState,status:"error",error:
   e&&e.code===1?"現在地の利用が許可されていません。ブラウザ・端末の位置情報設定をご確認ください。"
   :"現在地を取得できませんでした。時間をおいて再度お試しください。"};
  nearbyRerender(startedAt);return;}
 const {latitude:lat,longitude:lon,accuracy}=pos.coords;
 const [stRes,osmRes]=await Promise.allSettled([
  genFetchJson(API_BASE+"/nearby?lat="+lat.toFixed(6)+"&lon="+lon.toFixed(6)),
  nearbyOsm(lat,lon),
  keioLoaded?Promise.resolve():loadKeioMasters().catch(()=>{})]);
 const stations=stRes.status==="fulfilled"?[...(stRes.value.stations||[])]:[];
 let busStops=[];
 if(osmRes.status==="fulfilled"){
  busStops=osmRes.value.busStops;
  for(const s of osmRes.value.stations)
   if(!stations.some(x=>x.name===s.name))stations.push(s);
  stations.sort((a,b)=>a.distance-b.distance);}
 const index=stationIndexByName();
 const {stations:topStations,matched}=nearbySelectStations(stations,index);
 nearbyMatched=matched;
 nearbyState={status:"done",stations:topStations,busStops,
  error:"",stationError:stRes.status==="rejected"&&osmRes.status==="rejected",
  busStopError:osmRes.status==="rejected",
  accuracy:accuracy?Math.round(accuracy):null};
 nearbyRerender(startedAt);}
/* バス停と駅補完はOpenStreetMap（ODbL）をブラウザから直接検索する。
   HeartRailsは路線単位で5件しか返さないため、5駅に満たない分を
   OSM駅ノードで補う。 */
function nearbyHaversineM(lat1,lon1,lat2,lon2){
 const rad=d=>d*Math.PI/180;
 const a=Math.sin(rad(lat2-lat1)/2)**2+
  Math.cos(rad(lat1))*Math.cos(rad(lat2))*Math.sin(rad(lon2-lon1)/2)**2;
 return Math.round(6371000*2*Math.atan2(Math.sqrt(a),Math.sqrt(1-a)));}
/* Overpassは混雑時に502/504を返す（2026-12-24朝実測: overpass-api.de
   POSTは502、GETは成功と失敗が混在、kumiは504、openstreetmap.frは成功）。
   単一エンドポイント・単一方式だとバス停も駅補完も同時に死ぬため、
   複数ミラー×GET/POSTでフォールバックする。クエリも正規表現・nwrを
   避けた軽い形にする（重い形は容量エラーになりやすい）。 */
async function overpassQuery(q){
 const attempts=[
  ["https://overpass-api.de/api/interpreter","GET"],
  ["https://overpass.openstreetmap.fr/api/interpreter","GET"],
  ["https://overpass.kumi.systems/api/interpreter","POST"],
  ["https://overpass-api.de/api/interpreter","POST"]];
 let lastErr=null;
 for(const [ep,method] of attempts){
  const ctl=new AbortController();
  const timer=setTimeout(()=>ctl.abort(),18000);
  try{
   const r=method==="GET"
    ?await fetch(ep+"?data="+encodeURIComponent(q),
      {signal:ctl.signal,headers:{"Accept":"application/json"}})
    :await fetch(ep,{method:"POST",signal:ctl.signal,
      headers:{"Content-Type":"application/x-www-form-urlencoded",
       "Accept":"application/json"},
      body:"data="+encodeURIComponent(q)});
   if(!r.ok)throw new Error("overpass "+r.status);
   return await r.json();
  }catch(e){lastErr=e;}
  finally{clearTimeout(timer);}}
 throw lastErr||new Error("overpass unavailable");}
async function nearbyOsm(lat,lon){
 let busStops=[],stations=[];
 /* バス停は近距離、駅はHeartRails補完のため広めに取る。
    HeartRailsは路線単位で数件しか返らず同名統合で5駅に満たない
    ことがある（実測3駅）ため、駅補完が死ぬと駅も不足する。 */
 for(const [busRadius,stRadius] of [[1500,4000],[4000,8000],[8000,8000]]){
  const q=`[out:json][timeout:15];(`+
   `node["highway"="bus_stop"]["name"](around:${busRadius},${lat},${lon});`+
   `node["railway"="station"]["name"](around:${stRadius},${lat},${lon});`+
   `node["railway"="halt"]["name"](around:${stRadius},${lat},${lon});`+
   `node["railway"="tram_stop"]["name"](around:${stRadius},${lat},${lon});`+
   `);out body 400;`;
  const d=await overpassQuery(q);
  const busByName=new Map(),stByName=new Map();
  for(const el of d.elements||[]){
   const name=el.tags?.name;
   if(!name||el.lat==null)continue;
   const distance=nearbyHaversineM(lat,lon,el.lat,el.lon);
   if(el.tags.highway==="bus_stop"){
    const stop={name,operator:el.tags.operator||"",distance};
    const prev=busByName.get(name);
    if(!prev||distance<prev.distance)busByName.set(name,stop);
   }else{
    const stName=name.replace(/駅$/,"");
    const line=el.tags.operator||el.tags.network||"";
    const prev=stByName.get(stName);
    if(!prev||distance<prev.distance)
     stByName.set(stName,{name:stName,lines:line?[line]:[],distance});
    else if(line&&!prev.lines.includes(line))prev.lines.push(line);}}
  busStops=[...busByName.values()].sort((a,b)=>a.distance-b.distance);
  stations=[...stByName.values()].sort((a,b)=>a.distance-b.distance);
  /* 同一路線2駅までの制限で繰り上げる分、駅候補は多めに確保する */
  if(busStops.length>=5&&stations.length>=12)break;}
 return {busStops:busStops.slice(0,5),stations};}
/* 複数路線が乗り入れる駅は、開く路線を選ぶダイアログを出す */
function showNearbyLineDialog(st,options){
 openDialog(`<div class="dialog-head"><h2>${esc(st.name)}駅</h2>
  <p class="sub">どの路線の画面を開きますか？</p></div>
  <div class="dialog-body" style="padding:8px 0">
  ${muiHtml("list",{items:options.map(c=>({
    label:nearbyLineLabel(c),
    sub:c.label!==st.name?c.label+"駅":"",
    numHtml:c.numHtml||"",chevron:true}))},
   async(kind,i)=>{
    if(kind!=="pick")return;
    closeDialog();
    await goStationItem(options[i]);})}
  </div>
  <div class="dialog-actions"><button class="btn-text" onclick="closeDialog()">閉じる</button></div>`);}
function bindNearby(pane){
 pane.querySelector("[data-nearby]")?.addEventListener("click",nearbySearch);
 pane.querySelectorAll("[data-nearby-station]").forEach(b=>b.onclick=async()=>{
  const options=nearbyMatched[+b.dataset.nearbyStation]||[];
  if(options.length===1)await goStationItem(options[0]);
  else if(options.length>1)
   showNearbyLineDialog(nearbyState.stations[+b.dataset.nearbyStation],options);});
 pane.querySelectorAll("[data-nearby-bus]").forEach(b=>b.onclick=()=>{
  const bs=nearbyState.busStops[+b.dataset.nearbyBus];if(!bs)return;
  setView("bus");busSearch(bs.name);});}
/* 会社選択の地域タブ。JR各社は営業エリアが
   複数地域にまたがるため該当地域すべてに出す。 */
const HOME_REGIONS=[["all","すべて"],["hokkaido","北海道"],["tohoku","東北"],
 ["kanto","関東"],["chubu","中部"],["kansai","関西"],["chugoku","中国"],
 ["shikoku","四国"],["kyushu","九州"]];
const OPERATOR_REGIONS={
 jrhokkaido:["hokkaido"],jr:["tohoku","kanto","chubu"],jrcentral:["chubu","kanto"],
 jrwest:["kansai","chugoku","chubu"],jrshikoku:["shikoku"],
 tobu:["kanto"],seibu:["kanto"],keisei:["kanto"],keio:["kanto"],
 odakyu:["kanto"],tokyu:["kanto"],keikyu:["kanto"],metro:["kanto"],
 sotetsu:["kanto"],meitetsu:["chubu"],kintetsu:["kansai","chubu"],
 nankai:["kansai"],keihan:["kansai"],hankyu:["kansai"],hanshin:["kansai"],
 nishitetsu:["kyushu"],toei:["kanto"],yokohama:["kanto"],
 osakametro:["kansai"],tx:["kanto"],enoden:["kanto"],sakura:["kanto"],
 igr:["tohoku"],aoimori:["tohoku"],irishikawa:["chubu"],ainokaze:["chubu"],
 tokimeki:["chubu"],utsunomiya:["kanto"],
 hakodate:["hokkaido"],toyama:["chubu"],manyo:["chubu"],
 toyohashi:["chubu"],aikan:["chubu"]};
let homeRegion=store.get("homeRegion","all");
if(!HOME_REGIONS.some(([v])=>v===homeRegion))homeRegion="all";
function renderHome(keepScroll=true){
 const pane=$("pane-home");
 const _scroll=paneScrollCapture(pane,keepScroll);
 const cards=homeRegion==="all"?OPERATOR_CARDS
  :OPERATOR_CARDS.filter(c=>(OPERATOR_REGIONS[c.id]||[]).includes(homeRegion));
 pane.innerHTML=`<div class="home-wrap">
  <h2 class="home-title">会社を選んでください</h2>
  <p class="home-sub">発車案内・列車走行位置を表示します</p>
  ${nearbyHtml()}
  ${myStationsAllHtml()}
  ${muiHtml("segmented",{label:"地域",value:homeRegion,scrollable:true,
    options:HOME_REGIONS.map(([value,label])=>({value,label}))},
    v=>{homeRegion=v;store.set("homeRegion",v);renderHome(false);})}
  <div style="height:16px"></div>
  ${cards.length?muiHtml("homeCards",{cards,current:operator==="jrdoko"?"jr":operator},
    async(kind,op)=>{if(kind!=="pick")return;
     if(op===operator||(op==="jr"&&operator==="jrdoko")){store.set("operatorChosen",op);
      if(operatorHasLines(op)&&store.get("operatorChosen",null)!==op){store.set("operatorChosen",op);showLines();return;}
      setView(returnView&&returnView!=="home"?returnView:"depart");return;}
     store.set("operatorChosen",op);
     await setOperator(op);
     /* 複数路線の会社は路線選択画面へ（前回選択を記憶し現在路線を明示。
        そのまま表示も選べるので毎回強制にはならない） */
     if(operatorHasLines(op))showLines();
     else setView(returnView&&returnView!=="home"?returnView:"depart");})
   :`<p class="empty">この地域の会社はまだ収録されていません。</p>`}
 </div>`;
 bindNearby(pane);
 paneScrollRestore(pane,_scroll);}
function showHome(){if(view==="depart"||view==="location")returnView=view;view="home";document.body.dataset.view="home";
 ["depart","location","stations","more","home","lines","bus"].forEach(x=>$("pane-"+x)?.classList.toggle("active",x==="home"));
 renderHome(!!$("pane-home")?.innerHTML.trim());renderNav();navPush();}
function showLines(){if(view==="depart"||view==="location")returnView=view;setView("lines");}
/* ===== 事業者切替 ===== */
let operator=["keio","jr","toei","sotetsu","seibu","keisei","keikyu","tx","yokohama","metro","tokyu","tobu","jrwest","keihan","kintetsu","meitetsu","jrhokkaido","osakametro","nishitetsu","jrcentral","jrshikoku","jrdoko","hankyu","hanshin","nankai","enoden","sakura","igr","aoimori","irishikawa","ainokaze","tokimeki","utsunomiya","hakodate","toyama","manyo","toyohashi","aikan"].includes(params.get("operator"))?params.get("operator"):store.get("operator","odakyu");
if(!["odakyu","keio","jr","toei","sotetsu","seibu","keisei","keikyu","tx","yokohama","metro","tokyu","tobu","jrwest","keihan","kintetsu","meitetsu","jrhokkaido","osakametro","nishitetsu","jrcentral","jrshikoku","jrdoko","hankyu","hanshin","nankai","enoden","sakura","igr","aoimori","irishikawa","ainokaze","tokimeki","utsunomiya","hakodate","toyama","manyo","toyohashi","aikan"].includes(operator))operator="odakyu";
function operatorSwitchHtml(){
 const lineName=GEN_OPS.includes(operator)?genLineDispName(operator,genLine(operator))
  :operator==="jr"?(jrScreen()?.name||"")
  :operator==="keio"?(keioLineDef()?.name||"")
  :operator==="toei"?(toeiLineDef()?.name||"")
  :operator==="sotetsu"?(SOTETSU_LINES.find(l=>l.id===selS.line)?.name||"")
  :operator==="odakyu"?(LINES[lineTab]?.name||""):"";
 const lineBtn=operatorHasLines(operator)
  ?`<button class="operator-bar" data-lines aria-label="路線を変更する"><span class="operator-bar-name">${esc(lineName||"路線を選ぶ")}</span><span class="operator-bar-action">変更</span>${icon("chevron_right",16)}</button>`:"";
 return `<div class="operator-bars" role="group" aria-label="会社と路線の切り替え"><button class="operator-bar" data-home aria-label="会社を変更する"><span class="operator-bar-name">${esc(operatorName(operator))}</span><span class="operator-bar-action">変更</span>${icon("chevron_right",16)}</button>${lineBtn}</div>`;}
function bindOperatorSwitch(pane){
 pane.querySelectorAll("[data-home]").forEach(b=>b.onclick=()=>showHome());
 pane.querySelectorAll("[data-lines]").forEach(b=>b.onclick=()=>showLines());
 bindTransferChips(pane);}
async function setOperator(op){return withBusy("路線を読み込んでいます…",()=>setOperatorInner(op));}
async function setOperatorInner(op){
 const changed=operator!==op;
 operator=op;store.set("operator",op);
 expanded.clear();stopsCache.clear();pickerOpen=null;searchQuery="";
 closeDialog();
 updateAppBar();
 if(changed){
  for(const id of["pane-depart","pane-location"]){
   const pane=$(id);if(pane){pane.innerHTML=`<p class="loading">列車の位置を読み込んでいます…</p>`;pane.scrollTop=0;}}
 }
 if(op==="keio"&&!keioLoaded)await loadKeioMasters();
 await refresh(true);
 renderAll(false);
 emitState();}
function updateAppBar(){
 /* バス画面では選択中の鉄道会社名を出さない */
 if(view==="bus"){
  document.documentElement.style.setProperty("--line-color","#0017c1");
  $("appTitle").textContent="バス接近情報";
  $("appSubtitle").textContent="バス停への接近を表示します";
  emitState();return;}
 if(GEN_OPS.includes(operator)){
  const line=genLine(operator),st=genStation(operator,line),state=genEnsure(operator);
  document.documentElement.style.setProperty("--line-color",line.color);
  $("appTitle").textContent=GEN_META[operator].name;
  $("appSubtitle").textContent=`${genLineDispName(operator,line)}・${st[2]}・${genDirLabel(operator,state.sel.dir,line)}`;
  if(lang==="en"){$("appTitle").textContent=translateText($("appTitle").textContent);
   $("appSubtitle").textContent=translateText($("appSubtitle").textContent);}
  emitState();return;}
 const lc=operator==="keio"?(typeof keioLine!=="undefined"&&keioLine==="inokashira"?"#00418e":"#e6007e"):operator==="jr"?"#"+(jrScreen()?.color||"009e60"):operator==="toei"?toeiLineDef().color:operator==="sotetsu"?"#009ad6":"#1484c9";
 document.documentElement.style.setProperty("--line-color",lc);
 if(operator==="jr"){
  const scr=jrScreen(),st=jrStation();
  $("appTitle").textContent="JR東日本";
  $("appSubtitle").textContent=scr?`${scr.name}${st?"・"+st[1]:""}・${jrDirLabel(selJ.dir)}`:"発車案内・列車走行位置";
 }else if(operator==="toei"){
  $("appTitle").textContent="都営地下鉄";
  $("appSubtitle").textContent=`${toeiLineDef().name}・${toeiStationName(selT.station)}・${toeiDirLabel(selT.dir)}`;
 }else if(operator==="sotetsu"){
  $("appTitle").textContent="相鉄線";
  $("appSubtitle").textContent=`${sotetsuLineDef().name}・${sotetsuStationName(selS.station)}・${sotetsuDirLabel(selS.dir)}`;
 }else if(operator==="keio"){
  const st=keioStation(selK.station);
  $("appTitle").textContent="京王線";
  $("appSubtitle").textContent=st?`${st.name}・${selK.dir==="up"?"上り":"下り"}`:"発車案内・列車走行位置";
 }else{
  const st=stationByCode(sel.station);
  $("appTitle").textContent="小田急線";
  $("appSubtitle").textContent=st?`${st.station_name}・${DIRECTIONS[sel.direction].name}`:"発車案内・列車走行位置";

 }
 if(lang==="en"){$("appTitle").textContent=translateText($("appTitle").textContent);
  $("appSubtitle").textContent=translateText($("appSubtitle").textContent);}
 emitState();}
/* ===== 直通系統リンク（分岐ピル） =====
   台帳は throughLinks.js。ピルを押すと直通先事業者・路線の走行位置へ遷移する。
   遷移先が取得エラー（メトロ403等）でも駅一覧・路線一覧は開ける形を保つ。 */
/* ===== 分岐方向の判定 =====
   ピルは「分岐先へ向かう列車の進行方向」側に置く（下り分岐は駅の下、
   上り分岐は駅の上）。判定は駅順から行う:
   1. 分岐先路線の駅順で、分岐駅から行先（toStation／ラベルの方面）への向き
   2. 現在画面と分岐先路線で共通する駅が2つ以上あれば、駅順の向きが
      同じか逆かで画面の上下へ変換する（例: 千代田線画面の多摩線分岐は上り）
   共通駅が1つだけの支線は、分岐先路線の駅順の向きをそのまま使う。 */
function lineStationNames(op,line){
 try{
  if(op==="odakyu"){const n={odawara:1,tama:2,enoshima:3}[line]||1;
   return lineStations(n).map(s=>s.station_name);}
  if(op==="keio"){const l=KEIO_LINES.find(x=>x.id===line);
   return l?l.stations.map(c=>keioStation(c)?.name||c):[];}
  if(op==="jr"){const scr=JR_SCREENS[line];return scr?scr.stations.map(s=>s[1]):[];}
  if(op==="toei"){const l=TOEI_LINES.find(x=>String(x.id)===String(line));
   return l?l.stations.map(s=>s[1]):[];}
  if(op==="sotetsu"){const l=SOTETSU_LINES.find(x=>String(x.id)===String(line));
   return l?l.stations.map(s=>s[2]):[];}
  if(GEN_OPS.includes(op)){const l=genLines(op).find(x=>String(x.id)===String(line));
   return l?l.stations.map(s=>s[2]):[];}
 }catch(e){}
 return[];}
const BRANCH_DIR_OVERRIDES={
 /* 丸ノ内支線画面（方南町→中野坂上）から本線へは池袋方面へ進む */
 "metro|marunouchi-branch|中野坂上":"down",
 /* 相鉄本線・JR埼京線直通画面から新横浜線へは下り列車が分岐する */
 "sotetsu|1|西谷":"down",
 "jr|43|羽沢横浜国大":"down",
 /* 中央線（東京〜長野）画面の分岐は下り列車が分岐する */
 "jrcentral|chuo-tokyo-nagano|立川":"down",
 "jrcentral|chuo-tokyo-nagano|八王子":"down",
 "jrcentral|chuo-tokyo-nagano|甲府":"down",
 "jrcentral|chuo-tokyo-nagano|塩尻":"down",
 /* 京王線新宿から京王新線へは新宿の先（上り側）へ進む */
 "keio|keio|新宿":"up",
 /* 総武快速画面の船橋から東西線へは上り列車が市川との間で分岐する */
 "jr|52|船橋":"up",
 /* 練馬（上下逆）: メトロ直通画面から
    西武池袋線（池袋方面）へは上り側。西武池袋線画面の練馬分岐
    （豊島線・西武有楽町線）はどちらも下り列車が分岐する */
 "metro|fukutoshin-seibu|練馬":"up",
 "metro|yurakucho-seibu|練馬":"up",
 "seibu|L001|練馬":"down",
};
function branchDir(op,line,station,toOp,toLine,toStation,label){
 const ov=BRANCH_DIR_OVERRIDES[op+"|"+line+"|"+station];
 if(ov)return ov;
 const fromNames=lineStationNames(op,line).map(normStationName);
 const toNames=lineStationNames(toOp,toLine).map(normStationName);
 const st=normStationName(station);
 const ti=toNames.indexOf(st);
 if(ti<0)return"down";
 let dest=-1;
 const ts=normStationName(toStation||"");
 if(ts&&ts!==st)dest=toNames.indexOf(ts);
 if(dest<0||dest===ti){
  /* ラベルの「（○○・△△方面）」から分岐先路線内の駅を探す */
  const m=String(label||"").match(/[（(]([^）)]*?)方面[）)]/);
  if(m)for(const part of m[1].split(/[・、／/]/)){
   const i=toNames.indexOf(normStationName(part.trim()));
   if(i>=0&&i!==ti){dest=i;break;}}}
 if(dest<0||dest===ti){
  /* 行先が取れない場合は分岐駅が端にある側の反対へ進むとみなす */
  dest=ti===0?toNames.length-1:ti===toNames.length-1?0:-1;}
 if(dest<0)return"down";
 let dir=dest>ti?"down":"up";
 /* 共通駅の並びが逆なら画面の上下も逆になる */
 const common=fromNames.filter((n,i)=>n&&fromNames.indexOf(n)===i&&toNames.includes(n));
 if(common.length>=2){
  const a=common[0],b=common[common.length-1];
  if(toNames.indexOf(a)>toNames.indexOf(b))dir=dir==="down"?"up":"down";}
 return dir;}
function branchStackHtml(pillsByDir){
 let html="";
 for(const dir of["down","up"]){
  /* 同じ表示名のピルが複数系統分重なって出ないよう先頭だけ残す */
  const seen=new Set(),pills=(pillsByDir[dir]||[]).filter(h=>{
   const text=(h.match(/>([^<]*)</)||[])[1]||h;
   if(seen.has(text))return false;seen.add(text);return true;});
  if(!pills.length)continue;
  const up=dir==="up"?" up":"";
  html+=`<span class="branch-curve to-right${up}"></span><span class="branch-stack${up}">${pills.join("")}</span>`;}
 return html;}
/* 分岐駅の発車案内チップ: 同一会社の別路線へ分岐する方面を、路線を
   切り替えなくても選べるよう方面チップとして出す（台帳の同一会社リンク由来）。
   valueは "branch|路線ID|方向"。方向は分岐先路線の駅順での上下。 */
function branchDirChips(op,lineId,stationName){
 const seen=new Set(),out=[];
 for(const e of THROUGH_LINKS){
  if(e.fromOp!==op||e.toOp!==op)continue;
  if(normStationName(e.fromStation)!==normStationName(stationName))continue;
  if(String(e.toLine)===String(lineId))continue;
  const names=lineStationNames(op,e.toLine);
  const norm=names.map(normStationName);
  const ti=norm.indexOf(normStationName(stationName));
  if(ti<0)continue;
  let dest=-1;
  const ts=normStationName(e.toStation||"");
  if(ts&&ts!==normStationName(stationName))dest=norm.indexOf(ts);
  const m=String(e.label||"").match(/[（(]([^）)]*?)方面[）)]/);
  if(dest<0&&m)for(const part of m[1].split(/[・、／/]/)){
   const i=norm.indexOf(normStationName(part.trim()));
   if(i>=0&&i!==ti){dest=i;break;}}
  if(dest<0||dest===ti)dest=ti===0?names.length-1:0;
  const dir=dest>ti?"down":"up";
  const key=e.toLine+"|"+dir;
  if(seen.has(key))continue;seen.add(key);
  const label=m?m[1]+"方面":names[dir==="down"?names.length-1:0]+"方面";
  out.push({value:"branch|"+e.toLine+"|"+dir,label,line:e.toLine,dir});}
 return out;}
/* 分岐ピルの表示名: 会社名・ナンバリング・経由駅を除き「路線名方面」に短縮する。
   同じ駅で同名になる場合だけ方面駅を付けて区別する。正式名はtitleに残す。 */
function shortBranchLabel(label,withDir){
 let s=String(label||"").replace(/へ$/,"").replace(/1画面$/,"");
 const dm=[...s.matchAll(/[（(]([^）)]*?)方面[）)]/g)];
 let dir=dm.length?dm[dm.length-1][1].split(/[・、／/]/).pop().trim():"";
 let core=s.split(/[（(]/)[0];
 if(s.includes("飯田線"))core="飯田線";
 else if(core==="東海道線・上野東京ライン・宇都宮線")core="東海道・宇都宮線";
 else if(core.includes("中央・総武"))core="中央・総武各停";
 else core=core.split("・")[0];
 /* 会社名除去で「相鉄線直通」→「線直通」のように路線名が壊れる場合は除去しない */
 const stripCompany=t=>{const u=t.trim().replace(/^(JR東日本|JR西日本|JR東海|JR北海道|JR四国|JR九州|JR|東京メトロ|都営|東急|小田急|相鉄|東武|西武|京成|京急|阪急|阪神|近鉄|南海|名鉄|京阪)/,"");
  /* 西武有楽町線→有楽町線のように他社路線名と紛れる場合は会社名を残す */
  return(!u||u.startsWith("線")||u==="有楽町線"||u==="副都心線")?t.trim():u;};
 core=stripCompany(core).replace(/各駅停車$/,"各停").replace(/直通$/,"");
 dir=stripCompany(dir);
 if(withDir&&dir&&dir!==core)return core+"・"+dir+"方面";
 return core+"方面";}
function throughPillsHtml(op,line,station,extraByDir){
 /* メトロ千代田・東西は直通区間を同一画面に接続済みのため境界ピルは出さない。
    ただし千代田線画面では、多摩線・江ノ島線への分岐と、同一画面に含まれない
    北綾瀬支線への分岐ピルを出す。 */
 if(op==="metro"&&line==="tozai")return extraByDir?branchStackHtml(extraByDir):"";
 let links=throughLinksFor(op,line,station);
 /* 直通画面では他社区間の駅行にも分岐がある（副都心線画面の日吉→
    新横浜線、東横線画面の小竹向原→西武線等）。台帳のfromLineは
    区間会社の路線IDのため画面IDと一致せずピルが出なかった
    （2027-01-01実機指摘）。駅の区間会社と台帳のfromOpが一致する
    リンクも拾う。直通接続済み区間は下のpartners除外で消える。 */
 try{
  const cur0=GEN_OPS.includes(op)
   ?genLines(op).find(l=>String(l.id)===String(line)):null;
  const stRow=cur0?.stations.find(s=>normStationName(s[2])===normStationName(station));
  const secOp=stRow?sectionOpFromLabel(stRow[4]):"";
  if(secOp){
   const seen=new Set(links.map(e=>[e.toOp,e.toLine,e.toStation].join("|")));
   const curNames=new Set(cur0.stations.map(s=>normStationName(s[2])));
   const secLabel=String(stRow[4]||"").replace(/^(東京メトロ|東急|西武|東武|相鉄|京王|小田急|京成|京急)/,"");
   for(const e of THROUGH_LINKS){
    if(e.fromOp!==secOp)continue;
    if(normStationName(e.fromStation)!==normStationName(station))continue;
    const k=[e.toOp,e.toLine,e.toStation].join("|");
    if(seen.has(k))continue;
    /* 遷移先画面の駅の大半が今の画面に既に含まれる場合は同一画面への
       冗長リンク（副都心線・西武直通画面→副都心線画面等）なので出さない */
    try{
     const dest=GEN_OPS.includes(e.toOp)
      ?genLines(e.toOp).find(l=>String(l.id)===String(e.toLine)):null;
     if(dest&&dest.stations.length){
      const hit=dest.stations.filter(s=>curNames.has(normStationName(s[2]))).length;
      /* 直通画面同士は相手区間が重なるのが普通なので、同社の画面違いは
         半分超、他社はほぼ全体が含まれる場合だけ冗長として落とす */
      if(hit/dest.stations.length>(e.toOp===op?0.5:0.85))continue;}
     /* 自社区間では、駅行の区間路線名と台帳fromLineの路線が一致する
        ものだけ拾う（目黒線画面の日吉に東横線ピルを増やさない。
        みなとみらい線画面の日吉は東横線区間なので新横浜線ピルは出る） */
     if(secOp===op&&secLabel){
      const from=genLines(secOp).find(l=>String(l.id)===String(e.fromLine));
      const fromName=String(from?.name||"").split("（")[0]
       .replace(/^(東京メトロ|東急|西武|東武|相鉄|京王|小田急|京成|京急)/,"");
      if(fromName&&!fromName.includes(secLabel)&&!secLabel.includes(fromName))continue;}
    }catch(_){}
    seen.add(k);links.push(e);}}
 }catch(_){}
 if(op==="metro"&&line==="chiyoda")
  links=links.filter(e=>
   (["新百合ヶ丘","相模大野","伊勢原"].includes(station)&&e.toOp==="odakyu")||
   (station==="綾瀬"&&e.toLine==="chiyoda-branch"));
 /* 小田急の多摩線・江ノ島線・小田原線分岐は内部ピルで出すため重複させない */
 if(op==="odakyu")links=links.filter(e=>e.toOp!=="odakyu");
 /* 直通接続済み（同一画面に直通区間を含む）区間では分岐ピルを出さない */
 try{
  const cur=GEN_OPS.includes(op)
   ?genLines(op).find(l=>String(l.id)===String(line)):null;
  const partners=cur?.partners||[];
  links=links.filter(e=>!(e.toOp===op&&String(e.toLine)===String(line))
   &&!partners.some(pt=>pt.op===e.toOp&&(pt.lines||[]).map(String).includes(String(e.toLine))));
 }catch(_){}
 const byDir={down:[...(extraByDir?.down||[])],up:[...(extraByDir?.up||[])]};
 if(!links.length)return branchStackHtml(byDir);
 const shorts=links.map(e=>shortBranchLabel(e.label,false));
 for(const [i,e] of links.entries()){
  const dup=shorts.filter(x=>x===shorts[i]).length>1;
  const dir=branchDir(op,line,station,e.toOp,e.toLine,e.toStation,e.label);
  byDir[dir].push(`<button class="branch-pill right" data-through="${THROUGH_LINKS.indexOf(e)}" title="${esc(e.label)}">${esc(shortBranchLabel(e.label,dup))}</button>`);}
 return branchStackHtml(byDir);}
function bindThroughPills(pane){
 pane.querySelectorAll("[data-through]").forEach(b=>b.onclick=()=>{
  const e=THROUGH_LINKS[+b.dataset.through];if(e)navigateThrough(e);});}
function centerCurrentStation(){
 requestAnimationFrame(()=>{
  if(GEN_OPS.includes(operator))centerGenStation(true);
  else if(operator==="keio")centerKeioStation(true);
  else if(operator==="jr")centerJrStation(true);
  else if(operator==="toei")centerToeiStation(true);
  else if(operator==="sotetsu")centerSotetsuStation(true);
  else centerStation(true);});}
async function navigateThrough(e){return withBusy("路線を読み込んでいます…",()=>navigateThroughInner(e));}
async function navigateThroughInner(e){
 let dir=(operator==="odakyu"?(DIRECTIONS[sel.direction].upDown==="01"?"up":"down")
  :operator==="keio"?selK.dir:operator==="jr"?selJ.dir:operator==="toei"?selT.dir
  :operator==="sotetsu"?selS.dir:GEN_OPS.includes(operator)?genEnsure(operator).sel.dir:"down");
 /* 常磐線各駅停車への遷移は直通1画面へ寄せる（分岐ピルは撤去済みだが
    乗換チップ等の経路でもJR画面49単独表示にしない） */
 if(e.toOp==="jr"&&String(e.toLine)==="49"){
  await openJobanThrough(e.toStation,operator==="metro"?(dir==="up"?"down":"up"):dir);
  setView("location");centerCurrentStation();return;}
 /* 先に遷移先の選択状態を作ってから事業者を切り替える（refreshが正しい画面を取る） */
 if(e.toOp==="odakyu"){
  const code=e.toCode||stations.find(s=>s.station_name===e.toStation)?.station_code;
  if(code){sel={station:code,direction:preservedDirection(code)};
   history=[sel,...history.filter(h=>!(h.station===code&&h.direction===sel.direction))].slice(0,20);
   store.set("history",history);lineTab=lineTabForStation(code);}}
 else if(e.toOp==="keio"){
  keioLine=e.toLine;store.set("keioLine",keioLine);
  selK={station:e.toCode,dir};store.set("keioSel",selK);}
 else if(e.toOp==="jr"){
  const scr=JR_SCREENS[e.toLine];
  const st=scr?.stations.find(s=>s[1]===e.toStation);
  if(st){selJ={screen:e.toLine,stationCode:st[2],dir};store.set("jrSel",selJ);}}
 else if(e.toOp==="toei"){
  selT={line:+e.toLine,station:e.toCode,dir};store.set("toeiSel",selT);}
 else if(e.toOp==="sotetsu"){
  selS={line:+e.toLine,station:+e.toCode,dir};store.set("sotetsuSel",selS);}
 else if(GEN_OPS.includes(e.toOp)){
  const st=genEnsure(e.toOp);
  const line=genLines(e.toOp).find(l=>l.id===e.toLine);
  const station=line?.stations.find(s=>s[2]===e.toStation);
  if(line&&station){st.sel={line:line.id,station:station[0],dir};store.set(e.toOp+"Sel",st.sel);}}
 expanded.clear();stopsCache.clear();pickerOpen=null;
 if(e.toOp!==operator)await setOperator(e.toOp);
 else{updateAppBar();await refresh(true);renderAll(false);}
 setView("location");
 centerCurrentStation();}
/* ===== 乗換路線チップ（会社関係なく同一駅グループで切り替え） =====
   駅名が異なる同一駅（京王稲田堤/稲田堤、京王多摩センター/小田急多摩センター等）は
   別名表＋会社名接頭辞の除去で同一グループ化する。チップは路線記号＋路線名。 */
const TRANSFER_ALIAS={
 "京王よみうりランド":"読売ランド前","明治神宮前":"原宿","三田":"田町","大門":"浜松町",
 "岩本町":"秋葉原","仲御徒町":"御徒町","上野広小路":"御徒町","上野御徒町":"上野",
 "馬喰横山":"東日本橋","馬喰町":"東日本橋","市川真間":"市川","千葉中央":"千葉",
 "新秋津":"秋津","本川越":"川越","東飯能":"飯能","新杉田":"新杉田","杉田":"新杉田",
 "仲木戸":"東神奈川","新江古田":"江古田","後楽園":"春日","築地":"築地市場",
 "汐留":"新橋","国立競技場":"千駄ケ谷","千駄ヶ谷":"千駄ケ谷","新御徒町":"御徒町",
 "西武立川":"西武立川","西武秩父":"西武秩父","西武園":"西武園","京成高砂":"京成高砂",
 "京成大久保":"京成大久保","小田急相模原":"小田急相模原","京急大津":"京急大津",
 "押上":"押上","羽田空港第1・第2ターミナル":"羽田空港第1・第2ターミナル",
 /* 他地域の同一駅エリア（会社名接頭辞の違い等） */
 "近鉄奈良":"奈良","近鉄名古屋":"名古屋","名鉄名古屋":"名古屋","近鉄四日市":"四日市",
 "名鉄岐阜":"岐阜","近鉄丹波橋":"丹波橋","近鉄郡山":"郡山","近鉄八田":"八田",
 "名鉄一宮":"一宮","名鉄津島":"津島","名鉄弥富":"弥富","名鉄蟹江":"蟹江",
 "大阪梅田":"梅田","大阪難波":"なんば","神戸三宮":"三宮"};
function transferKey(name){
 let n=normStationName(name).replace(/駅$/,"");
 if(TRANSFER_ALIAS[n])return TRANSFER_ALIAS[n];
 const m=n.match(/^(京王|小田急|西武|京成|京急)(.+)$/);
 if(m&&m[2].length>=2)n=m[2];
 return TRANSFER_ALIAS[n]||n;}
/* 同名別駅の分離表。transferKey が同じでも物理的に別の駅は
   クラスタに分け、乗換チップ・行先ナンバリング・停車駅番号で
   混ぜない（例: 水戸線大和と小田急・相鉄大和、JR大宮と阪急大宮）。
   形式: 駅名(transferKey) -> クラスタ配列。各クラスタはマッチャ配列。
   マッチャ: "op" / "op:lineId" / "op~/路線名正規表現/"。
   どのクラスタにも一致しない事業者は単独クラスタになる。
   近距離で公式乗換扱いの駅（三田=田町、京成船橋=船橋、宇治・黄檗等の
   JR/京阪近接駅など）は意図的に分けていない。 */
const HOMONYM_SPLITS={
 "大和":[["odakyu","sotetsu","jr:43"],["jr:66"]],
 "大宮":[["jr","tobu"],["hankyu"]],
 "愛宕":[["jr"],["tobu"]],
 "霞ケ関":[["metro"],["tobu"]],
 "小川町":[["keio","toei"],["jr","tobu"]],
 "山下":[["jr"],["tokyu"]],
 "入谷":[["jr"],["metro"]],
 "中川":[["jr"],["yokohama"]],
 "中山":[["keisei"],["jr","yokohama"]],
 "大和田":[["keisei"],["tobu"],["keihan"]],
 "富岡":[["jr"],["keikyu"]],
 "新杉田":[["jr~/京浜東北|横浜線/","keikyu"],["jr~/東北本線/"]],
 "大久保":[["jr~/中央・総武/"],["jr~/奥羽/"],["jrwest"],["kintetsu"]],
 "小岩":[["jr"],["keisei"]],
 "佐倉":[["jr"],["keisei"]],
 "幕張":[["jr"],["keisei"]],
 "久里浜":[["jr"],["keikyu"]],
 "新田":[["jr~/東北本線/"],["tobu"],["jrwest"]],
 "九条":[["kintetsu"],["osakametro","hanshin"]],
 "古市":[["jrwest"],["kintetsu"]],
 "曽根":[["jrwest"],["hankyu"]],
 "橋本":[["jr"],["keihan"],["nankai","jrwest"]],
 "加太":[["jrwest"],["nankai"]],
 "桜井":[["hankyu"],["jrwest","kintetsu"],["meitetsu"]],
 "竹田":[["jrwest"],["kintetsu"]],
 "尼崎":[["jrwest"],["hanshin"]],
 "伊丹":[["jrwest"],["hankyu"]],
 "西宮":[["jrwest"],["hanshin"]],
 "吹田":[["jrwest"],["hankyu"]],
 "平野":[["jrwest"],["osakametro"]],
 "東松江":[["jrwest"],["nankai"]],
 "柏原":[["jrwest~/福知山|宝塚/"],["jrwest~/大和路線/","kintetsu"],["jrcentral"]],
 "清水":[["meitetsu"],["osakametro"],["jrcentral"]],
 "羽場":[["meitetsu"],["jrcentral"]],
 "六軒":[["meitetsu"],["jrcentral"]],
 "桜":[["kintetsu"],["meitetsu"]],
 "黒田":[["kintetsu"],["meitetsu"]],
 "矢田":[["kintetsu"],["meitetsu"]],
 "瓢箪山":[["kintetsu"],["meitetsu"]],
 "船津":[["kintetsu"],["jrcentral"]],
 "島田":[["jrwest"],["jrcentral"]],
 "こどもの国":[["tokyu"],["meitetsu"]],
 "羽黒":[["jr"],["meitetsu"]],
 "榎戸":[["jr"],["meitetsu"]],
 "菊川":[["keio","toei"],["jrcentral"]],
 "牛田":[["tobu"],["meitetsu"]],
 "若林":[["tokyu"],["meitetsu"]],
 "森下":[["keio","toei"],["meitetsu"]],
 "長浦":[["jr"],["meitetsu"]],
 "日進":[["jr"],["meitetsu"]],
 "南桜井":[["tobu"],["meitetsu"]],
 "白沢":[["jr"],["meitetsu"]],
 "八幡":[["keisei"],["meitetsu"]],
 "江南":[["jrwest"],["meitetsu"]],
 "国府":[["jrwest"],["meitetsu"]],
 "名和":[["jrwest"],["meitetsu"]],
 "山崎":[["jrwest"],["meitetsu"],["jrhokkaido"]],
 "三郷":[["jr"],["jrwest"],["meitetsu"]],
 "富田":[["jr"],["jrcentral"],["hankyu"]],
 "蒲池":[["meitetsu"],["nishitetsu"]],
 "朝倉":[["meitetsu"],["jrshikoku"]],
 "観音寺":[["meitetsu"],["jrshikoku"]],
 "喜多山":[["meitetsu"],["jrshikoku"]],
 "昭和町":[["osakametro"],["jrshikoku"]],
 "府中":[["jrwest"],["jrshikoku"]],
 "本郷":[["jrwest"],["nishitetsu"]],
 "黄金":[["kintetsu"],["jrhokkaido"]],
 "御影":[["jrhokkaido"],["hankyu","hanshin"]],
 "池田":[["jrhokkaido"],["hankyu"]],
 "岡本":[["jr"],["hankyu"]],
 "小俣":[["jr"],["kintetsu"]],
 "小林":[["jr"],["hankyu"]],
 "上牧":[["jr"],["hankyu"]],
 "松尾":[["jr"],["kintetsu"]],
 "学園前":[["keisei"],["kintetsu"]],
 "関屋":[["keisei"],["kintetsu"]],
 "大町":[["keisei"],["jrwest"]],
 "船岡":[["jr"],["jrwest"]],
 "草野":[["jr"],["jrwest"]],
 "大河原":[["jr"],["jrwest"]],
 "広野":[["jr"],["jrwest"]],
 "黒井":[["jr"],["jrwest"]],
 "今川":[["jr"],["kintetsu"]],
 "高田":[["yokohama"],["jrwest"]],
 "日吉":[["yokohama","tokyu"],["jrwest"]],
 "西条":[["jr"],["jrwest"]],
 "千歳":[["jr"],["jrhokkaido"]],
 "白石":[["jr"],["jrhokkaido"]],
 "追分":[["jr"],["jrhokkaido"]],
 "富浦":[["jr"],["jrhokkaido"]],
 "森林公園":[["tobu"],["jrhokkaido"]],
 "桜台":[["seibu"],["nishitetsu"]],
 "野崎":[["jr"],["jrwest"]],
 "郡山":[["jr"],["jrwest","kintetsu"]],
 "福島":[["jr"],["jrwest","hanshin"]],
 "田町":[["jr","toei","keisei"],["jrwest"]],
 "浜松町":[["jr","toei","keisei"],["jrwest"]],
 "三条":[["jr"],["keihan"]],
 "十条":[["jr"],["kintetsu"]],
 "住吉":[["keio","toei","metro"],["jrwest","hanshin"]],
 "日本橋":[["toei","keisei","metro"],["osakametro"]],
 "京橋":[["metro"],["jrwest","keihan","osakametro"]],
 "高津":[["tokyu"],["jrwest"]],
 "長原":[["tokyu"],["osakametro"]],
 "平林":[["jr"],["osakametro"]],
 "旭":[["jr"],["jrshikoku"]],
 "浦安":[["metro"],["jrwest"]],
 "加茂":[["jr"],["jrwest"],["kintetsu"]],
 "戸田":[["jr"],["jrwest"],["kintetsu"]],
 "三本松":[["kintetsu"],["jrshikoku"]],
};
function homonymMatcherHit(matcher,op,lineId,lineName){
 const m=String(matcher).match(/^([a-z]+)(?::(.+)|\/~(.+)\/)?$/);
 if(!m||m[1]!==op)return false;
 if(m[2]!=null)return String(lineId||"")===m[2];
 if(m[3]!=null)return new RegExp(m[3]).test(String(lineName||""));
 return true;}
function homonymClusterOf(group,op,lineId,lineName){
 const clusters=HOMONYM_SPLITS[group];
 if(!clusters)return group;
 const idx=clusters.findIndex(c=>c.some(m=>homonymMatcherHit(m,op,lineId,lineName)));
 return group+"#"+(idx>=0?idx:"x:"+op+":"+(lineId||""));}
function homonymClusterHasOp(group,cluster,op){
 const clusters=HOMONYM_SPLITS[group];
 if(!clusters||!op)return false;
 const idx=Number(String(cluster).split("#")[1]);
 if(isNaN(idx)||!clusters[idx])return false;
 return clusters[idx].some(m=>String(m).split(/[:~]/)[0]===op);}
function transferEntries(){
 const out=[],seen=new Set();
 const add=(op,lineId,lineName,color,symbol,name,go,num,numScope,symScope)=>{
  if(!name)return;
  const key=op+"|"+lineId+"|"+name;
  if(seen.has(key))return;seen.add(key);
  /* symScope=路線記号の所属スコープ。駅記号スコープ(numScope)と分ける
     （阪急・高速神戸駅のチップに阪神HS記号が出る等の誤画像防止） */
  const group=transferKey(name);
  out.push({op,lineId:String(lineId),lineName,color,symbol:symbol||"",name,go,num:num||"",
   numScope:numScope||"",symScope:symScope??numScope??"",region:opRegion(op),group,
   cluster:homonymClusterOf(group,op,String(lineId),lineName)});};
 const symOf=code=>String(code||"").match(/^[A-Za-z]+/)?.[0]||"";
 for(const st of stations||[]){
  const ln={1:["odawara","小田原線","OH"],2:["tama","多摩線","OT"],3:["enoshima","江ノ島線","OE"]}[st.line_code];
  if(ln)add("odakyu",ln[0],"小田急"+ln[1],"#1484c9",ln[2],st.station_name,[st.station_code],st.station_numbering||"");
  /* 分岐駅は支線側も乗換対象にする */
  if(st.station_code==="023")add("odakyu","tama","小田急多摩線","#1484c9","OT",st.station_name,[st.station_code],st.station_numbering||"");
  if(st.station_code==="028")add("odakyu","enoshima","小田急江ノ島線","#1484c9","OE",st.station_name,[st.station_code],st.station_numbering||"");}
 for(const line of KEIO_LINES)for(const code of line.stations){
  const st=keioStation(code);if(!st)continue;
  add("keio",line.id,line.id==="shinjuku"?line.name:"京王"+line.name,
   line.color||"#e6007e",line.id==="inokashira"?"IN":line.id==="shinjuku"?"S":"KO",
   st.name,[code],keioNumberingCode(code)||(TOEI_STATIONS[code]?code:""));}
 for(const[code,scr]of Object.entries(JR_SCREENS))for(const st of scr.stations){
  const comp=jrComplementedNum(st,scr);
  /* チップ記号は駅の記号ではなく路線の記号（大宮の宇都宮線チップに
     湘南新宿ラインJS、三鷹の中央・総武線チップに中央線快速JC等を出さない） */
  add("jr",code,scr.name,comp.color||"#"+(scr.color||"009e60"),JR_SCREEN_SYMBOL[code]||"",
   st[1],[code,st[2]],comp.code);}
 for(const l of TOEI_LINES)for(const[code,name]of l.stations)
  add("toei",l.id,"都営"+l.name,l.color,symOf(code),name,[l.id,code],code);
 for(const l of SOTETSU_LINES)for(const st of l.stations)
  add("sotetsu",l.id,l.name,l.color,symOf(st[1]),st[2],[l.id,st[0]],st[1]);
 for(const op of GEN_OPS)for(const l of GEN_DATA[op])for(const st of l.stations)
  add(op,l.id,(op==="metro"?"メトロ":GEN_META[op].short)+genLineDispName(op,l),l.color,
   l.symbol||symOf(st[1]),st[2],[l.id,st[0]],st[1],st[5]||l.numScope||"",l.numScope||"");
 return out;}
function currentStationName(){
 if(operator==="odakyu")return stationByCode(sel.station)?.station_name||"";
 if(operator==="keio")return keioStation(selK.station)?.name||"";
 if(operator==="jr")return jrStation()?.[1]||"";
 if(operator==="toei")return toeiStationName(selT.station);
 if(operator==="sotetsu")return sotetsuStationName(selS.station);
 if(GEN_OPS.includes(operator))return genStation(operator)[2];
 return "";}
let transferList=[];
function shortLineName(n){
 return String(n||"")
  .replace(/埼京線・川越線・相鉄線直通/,"埼京線")
  .replace(/中央・総武線各駅停車/,"中央・総武線")
  .replace(/各駅停車$/,"")
  .replace(/（[^）]*直通）/,"")
  .replace(/線直通$/,"線");}
function transferChipsHtml(){
 const name=currentStationName();if(!name)return"";
 const group=transferKey(name),curLine=String(currentLineId(operator)).replace(/^doko:/,"");
 const entries=transferEntries();
 /* 同名別駅は現在駅のクラスタ内だけを乗換として出す
    （水戸線大和に小田急・相鉄大和を出さない等） */
 const curEntry=entries.find(e=>e.group===group&&e.op===operator
  &&e.lineId===String(curLine));
 const curCluster=curEntry?curEntry.cluster
  :homonymClusterOf(group,operator,String(curLine),"");
 const others=entries.filter(e=>e.group===group&&e.cluster===curCluster
  &&regionCompatible(e.op,operator)
  &&!(e.op===operator&&e.lineId===String(curLine)));
 /* 同一会社・同一路線名の重複（JR画面違い等）は路線名でまとめる */
 const uniq=[],seen=new Set();
 for(const e of others){
  const k=e.op+"|"+e.lineName+"|"+e.name;
  if(seen.has(k))continue;seen.add(k);uniq.push(e);}
 /* 乗換チップは自社線優先（現在表示中の会社の他路線を先に、他社線は後）。
    同じ会社内では特急系画面を通常路線より一段下げる。安定ソートのため
    同順位は台帳順（路線の並び）を保つ。バス接近情報チップは末尾固定。 */
 const rank=e=>/踊り子|湘南|あずさ|かいじ|成田エクスプレス|ひたち|ときわ|あかぎ|草津/.test(e.lineName)?1:0;
 const selfRank=e=>e.op===operator?0:1;
 uniq.sort((a,b)=>selfRank(a)-selfRank(b)||rank(a)-rank(b));
 transferList=uniq.slice(0,16);
 const chips=transferList.map((e,i)=>{
  const img=e.symbol?routeSymbolImg(e.symbol,e.symScope??e.numScope??""):"";
  const badge=img?`<img class="num-img transfer-num ${numSymClass(e.symbol+"00")}" src="${img}" alt="${esc(e.symbol)}">`
   :e.symbol?textBadgeHtml(e.symbol,e.color,"transfer-num",e.symScope??e.numScope??"")
   :lineColorSquareHtml(e.color,"transfer-num");
  return `<button class="chip transfer-chip" data-transfer="${i}">${badge}<span>${esc(shortLineName(e.lineName))}${e.name!==name?"・"+esc(e.name):""}</span></button>`;}).join("");
 /* 駅からバス接近情報へ飛べる導線（小田急アプリ式） */
 const busChip=`<button class="chip transfer-chip" data-bus-chip="${esc(name)}"><span>バス接近情報</span></button>`;
 return `<div class="transfer-wrap"><span class="transfer-label">乗換</span><div class="transfer-chips">${chips}${busChip}</div></div>`;}
async function navigateTransfer(e){return withBusy("路線を読み込んでいます…",()=>navigateTransferInner(e));}
async function navigateTransferInner(e){
 const dir=(operator==="odakyu"?(DIRECTIONS[sel.direction].upDown==="01"?"up":"down")
  :operator==="keio"?selK.dir:operator==="jr"?selJ.dir:operator==="toei"?selT.dir
  :operator==="sotetsu"?selS.dir:GEN_OPS.includes(operator)?genEnsure(operator).sel.dir:"down");
 const keepView=(view==="location"||view==="depart")?view:"depart";
 if(e.op!==operator)await setOperator(e.op);
 const g=e.go;
 if(e.op==="odakyu"){
  const cands=directionCandidates(g[0]);
  const d=cands.find(x=>(DIRECTIONS[x].upDown==="01"?"up":"down")===dir)??preservedDirection(g[0]);
  selectStation(g[0],d);}
 else if(e.op==="keio"){keioLine=e.lineId;store.set("keioLine",keioLine);await selectKeio(g[0],dir);}
 else if(e.op==="jr")await selectJr(g[0],g[1],dir);
 else if(e.op==="toei"){selT={line:+g[0],station:g[1],dir};store.set("toeiSel",selT);
  await refresh(true);selectToei(g[1],dir);}
 else if(e.op==="sotetsu"){selS={line:+g[0],station:+g[1],dir};store.set("sotetsuSel",selS);
  selectSotetsu(+g[1],dir);}
 else if(GEN_OPS.includes(e.op))await selectGen(e.op,g[1],dir,g[0]);
 setView(keepView);centerCurrentStation();}
function bindTransferChips(pane){
 pane.querySelectorAll("[data-transfer]").forEach(b=>b.onclick=()=>{
  const e=transferList[+b.dataset.transfer];if(e)navigateTransfer(e);});
 pane.querySelectorAll("[data-bus-chip]").forEach(b=>b.onclick=()=>
  openBusForStation(b.dataset.busChip));}
/* ===== 路線選択（会社選択→路線選択→駅選択/表示） =====
   前回選択は各事業者の選択状態として記憶済み。路線選択は強制せず、
   「路線を変更」からいつでも開ける。駅選択画面とは分離する。 */
function operatorHasLines(op){
 if(op==="tx")return false;
 return ["odakyu","keio","jr","toei","sotetsu","seibu","keisei","keikyu","yokohama","metro",
  "tokyu","tobu",
  "jrwest","keihan","kintetsu","meitetsu","jrhokkaido","osakametro",
  "nishitetsu","jrcentral","jrshikoku","jrdoko","hankyu","hanshin","nankai","enoden","sakura","igr","aoimori","irishikawa","ainokaze","tokimeki","utsunomiya","hakodate","toyama","manyo","toyohashi","aikan"].includes(op);}
function currentLineId(op){
 if(op==="odakyu")return["tama","odawara","enoshima"][lineTab];
 if(op==="keio")return keioLine;
 if(op==="jr")return selJ.screen;
 if(op==="toei")return String(selT.line);
 if(op==="sotetsu")return String(selS.line);
 if(op==="jrdoko")return "doko:"+genEnsure(op).sel.line;
 if(GEN_OPS.includes(op))return genEnsure(op).sel.line;
 return "";}
function operatorLineGroups(op){
 if(op==="odakyu")return[{title:"小田急線",lines:[
  {id:"odawara",label:"小田原線",sub:"新宿 〜 小田原",color:"#1484c9",symbol:"OH"},
  {id:"tama",label:"多摩線",sub:"新百合ヶ丘 〜 唐木田",color:"#1484c9",symbol:"OT"},
  {id:"enoshima",label:"江ノ島線",sub:"相模大野 〜 片瀬江ノ島",color:"#1484c9",symbol:"OE"}]}];
 if(op==="keio")return[{title:"京王線",lines:KEIO_LINES.map(l=>({id:l.id,label:l.name,
  sub:`${keioStation(l.stations[0])?.name||""} 〜 ${keioStation(l.stations[l.stations.length-1])?.name||""}`,
  color:l.color||"#e6007e",symbol:l.id==="inokashira"?"IN":l.id==="shinjuku"?"S":"KO"}))}];
 if(op==="jr"||op==="jrdoko"){
  /* JR東日本公式運行情報のカテゴリ分類に合わせる（
     参照: traininfo.jreast.co.jp 関東/東北/信越/新幹線/在来線特急等）。
     公式では複数カテゴリに重複掲載される路線（京浜東北線・武蔵野線等）は
     路線選択では最初のカテゴリに1回だけ出す。どこトレ地方線区は
     別事業者に分けず各カテゴリへ統合する。
     idはJR画面code、どこトレは "doko:<線区ID>"。 */
  const item=code=>{const scr=JR_SCREENS[code];if(!scr)return null;
   /* 画面57は大月以西（中央本線・篠ノ井線）まで拡張表示する */
   if(code==="57")return{id:code,label:"中央線快速・中央本線・篠ノ井線（東京～長野）",
    sub:"東京 〜 長野",color:"#"+(scr.color||"009e60"),symbol:"JC"};
   if(code==="102-12")return{id:code,label:"上野東京ライン・宇都宮線（黒磯～熱海）",
    sub:"黒磯 〜 熱海",color:"#"+(scr.color||"A9267C"),symbol:"JU"};
   /* 常磐線各駅停車は千代田線・小田急線と直通1画面で表示する */
   if(code==="49")return{id:code,label:"常磐線各駅停車（千代田線・小田急線直通）",
    sub:"伊勢原 〜 取手",color:"#"+(scr.color||"8a9399"),symbol:"JL"};
   return{id:code,label:scr.name+(scr.sub?"（"+scr.sub+"）":""),
    sub:`${scr.stations[0]?.[1]||""} 〜 ${scr.stations[scr.stations.length-1]?.[1]||""}`,
    color:"#"+(scr.color||"009e60"),symbol:JR_SCREEN_SYMBOL[code]||""};};
  const doko=id=>{const l=genLines("jrdoko").find(x=>String(x.id)===String(id));
   if(!l)return null;
   return{id:"doko:"+l.id,label:l.name,
    sub:`${l.stations[0][2]} 〜 ${l.stations[l.stations.length-1][2]}`,
    color:l.color,symbol:l.symbol||"",numScope:l.numScope||""};};
  const G=(title,ids)=>({title,lines:ids.map(id=>String(id).startsWith("doko:")
    ?doko(String(id).slice(5)):item(id)).filter(Boolean)});
  const groups=[
   G("関東エリア・山手線",["68"]),
   G("関東エリア・直通サービス",["102-12","102-8","102-16","46-2","46-1"]),
   G("関東エリア・東海道方面",["60","40","69","63","70","32","44",
    "doko:1591","doko:1592","doko:1593","doko:158"]),
   G("関東エリア・東北・高崎方面",["34","55","43","67-1","67-2","45",
    "doko:143","doko:132","doko:140","65","doko:141","71"]),
   G("関東エリア・中央方面",["57","56","58","31","35","42","doko:1422"]),
   G("関東エリア・常磐方面",["47","49","doko:2031","doko:2032","66"]),
   G("関東エリア・総武方面",["52","53","41","33","doko:155","doko:157","54",
    "doko:156","62-1","62-2","62-3"]),
   G("東北エリア",["4","5-1","5-2","6","14","16","17","103",
    "21-5","21-3","21-2","21-4","21-1","doko:905","doko:116","doko:117",
    "doko:900","doko:120","doko:123","doko:112","doko:118","doko:125",
    "doko:124","doko:110","doko:133","doko:122","doko:111","doko:121",
    "doko:106","doko:119","doko:115","doko:114","doko:113","doko:108"]),
   G("信越エリア",["73","79","78","77","82","doko:804","doko:136",
    "doko:127","doko:134","doko:3001","doko:3002"]),
   G("新幹線",["88","90-1","86-1","89","87"]),
   G("在来線特急等",["101-1","101-3","901","902","903","904","905"])];
  /* 分類漏れがあれば末尾に出す（画面・線区を落とさない） */
  const listed=new Set(groups.flatMap(g=>g.lines.map(l=>l.id)));
  const rest=[...Object.keys(JR_SCREENS).filter(c=>!listed.has(c)).map(item),
   ...genLines("jrdoko").filter(l=>!listed.has("doko:"+l.id)).map(l=>doko(l.id))]
   .filter(Boolean);
  if(rest.length)groups.push({title:"その他の路線",lines:rest});
  return groups;}
 if(op==="toei")return[{title:"都営地下鉄",lines:TOEI_LINES.map(l=>({id:String(l.id),label:l.name,
  sub:`${l.stations[0][1]} 〜 ${l.stations[l.stations.length-1][1]}`,color:l.color,
  symbol:(l.stations[0][0]||"").replace(/\d+$/,"")}))}];
 if(op==="sotetsu")return[{title:"相鉄線",lines:SOTETSU_LINES.map(l=>({id:String(l.id),label:l.name,
  sub:`${l.stations[0][2]} 〜 ${l.stations[l.stations.length-1][2]}`,color:l.color,symbol:"SO"}))}];
 if(GEN_OPS.includes(op))return[{title:GEN_META[op].name,lines:genLines(op).map(l=>({id:l.id,label:genLineDispName(op,l),
  sub:`${l.stations[0][2]} 〜 ${l.stations[l.stations.length-1][2]}`,color:l.color,symbol:l.symbol||"",
  numScope:l.numScope||""}))}];
 return[];}
let lineQuery="";
function renderLines(keepScroll=true){
 const pane=$("pane-lines");if(!pane)return;
 const _scroll=paneScrollCapture(pane,keepScroll);
 const op=operator,cur=currentLineId(op),q=lineQuery.trim();
 const groups=operatorLineGroups(op).map(g=>({title:g.title,
  lines:g.lines.filter(l=>!q||l.label.includes(q)||l.sub.includes(q))})).filter(g=>g.lines.length);
 pane.innerHTML=`<div class="home-wrap">
  ${operatorSwitchHtml()}
  <h2 class="home-title">${esc(operatorName(op))}の路線を選んでください</h2>
  <p class="home-sub">前回の選択を記憶しています。そのまま表示することもできます。</p>
  ${muiHtml("search",{value:lineQuery,placeholder:"路線名で検索"},
    v=>{lineQuery=v;renderLines(false);})}
  <button class="operator-bar" data-line-keep>${icon("train",16)}<span>現在の路線のまま表示</span>${icon("chevron_right",16)}</button>
  ${groups.map(g=>sectionTitleHtml("",g.title,"")+muiHtml("list",
    {items:g.lines.map(l=>({label:l.label,sub:l.sub+(l.id===cur?"・表示中":""),
      star:l.id===cur,starOn:l.id===cur,chevron:true,
      numHtml:sectionTitleHtml(l.symbol,"",l.color,l.numScope||"").replace(/<p[^>]*>|<\/p>|<span><\/span>/g,"")}))},
    (kind,i)=>{if(kind==="pick")pickLine(op,g.lines[i].id);})).join("")}
  ${groups.length?"":`<p class="empty">該当する路線がありません</p>`}
  <div style="height:24px"></div></div>`;
 bindOperatorSwitch(pane);
 const keep=pane.querySelector("[data-line-keep]");
 if(keep)keep.onclick=()=>setView(returnView&&returnView!=="home"&&returnView!=="lines"?returnView:"depart");
 paneScrollRestore(pane,_scroll);}
async function pickLine(op,id){return withBusy("路線を読み込んでいます…",()=>pickLineInner(op,id));}
async function pickLineInner(op,id){
 const changed=id!==currentLineId(op);
 await selectLine(op,id);
 /* 路線を変えたら駅選択へ、同じ路線なら表示へ戻る */
 if(changed)setView("stations");
 else setView(returnView&&returnView!=="home"&&returnView!=="lines"?returnView:"depart");}
async function selectLine(op,id){
 expanded.clear();stopsCache.clear();pickerOpen=null;
 /* JR東日本に統合したどこトレ線区は内部事業者jrdokoで描画する */
 if(op==="jr"&&String(id).startsWith("doko:")){
  await setOperator("jrdoko");return selectLine("jrdoko",id);}
 if(op==="jrdoko"&&!String(id).startsWith("doko:")){
  await setOperator("jr");return selectLine("jr",id);}
 if(op==="jrdoko")id=String(id).slice(5);
 if(op==="odakyu"){
  lineTab={tama:0,odawara:1,enoshima:2}[id]??1;
  const list=lineStations(LINES[lineTab].lineNumber);
  if(list.length&&!list.some(s=>s.station_code===sel.station)){
   const st=list[Math.floor(list.length/2)];
   sel={station:st.station_code,direction:preservedDirection(st.station_code)};}
  updateAppBar();await refresh(true);renderAll(false);return;}
 if(op==="keio"){
  keioLine=id;store.set("keioLine",keioLine);
  const line=keioLineDef();
  if(!line.stations.includes(selK.station)){
   selK={station:line.stations[Math.floor(line.stations.length/2)],dir:selK.dir};
   store.set("keioSel",selK);}
  updateAppBar();await refresh(true);renderAll(false);return;}
 if(op==="jr"){
  const scr=JR_SCREENS[id];if(!scr)return;
  if(String(id)==="49"){
   const curName=selJ.screen==="49"?jrStation()?.[1]:"北千住";
   await openJobanThrough(curName||"北千住",selJ.dir);return;}
  const curName=jrStation()?.[1];
  const target=scr.stations.find(s=>s[1]===curName)||scr.stations[Math.floor(scr.stations.length/2)];
  await selectJr(id,target[2],selJ.dir);return;}
 if(op==="toei"){
  const line=TOEI_LINES.find(l=>l.id===+id);if(!line)return;
  const curName=toeiStationName(selT.station);
  const same=line.stations.find(s=>s[1]===curName);
  selT={line:line.id,station:(same||line.stations[0])[0],dir:selT.dir};
  store.set("toeiSel",selT);updateAppBar();await refresh(true);renderAll(false);return;}
 if(op==="sotetsu"){
  const line=SOTETSU_LINES.find(l=>l.id===+id);if(!line)return;
  const curName=sotetsuStationName(selS.station);
  const same=line.stations.find(s=>s[2]===curName);
  selS={line:line.id,station:(same||line.stations[0])[0],dir:selS.dir};
  store.set("sotetsuSel",selS);updateAppBar();renderAll(false);return;}
 if(GEN_OPS.includes(op)){
  const st=genEnsure(op),line=genLines(op).find(l=>l.id===id);if(!line)return;
  const curName=genStation(op)[2];
  const same=line.stations.find(s=>s[2]===curName);
  st.sel={line:id,station:(same||line.stations[Math.floor(line.stations.length/2)])[0],dir:st.sel.dir};
  store.set(op+"Sel",st.sel);updateAppBar();
  /* 直通相手列車は路線ごとに取り込むため、同一会社内の路線切替でも
     必ず取り直す。取り直さないと田園都市線等で半蔵門線・東武線区間が
     次の自動更新まで空になり、逆に前路線の相手列車が残る。 */
  await refresh(true);
  return;}}
/* ===== 駅選択・My駅 ===== */
function selectStation(code,direction){
 sel={station:code,direction};
 history=[sel,...history.filter(h=>!(h.station===code&&h.direction===direction))].slice(0,20);
 store.set("history",history);
 lineTab=lineTabForStation(code);
 expanded.clear();stopsCache.clear();
 updateAppBar();withBusy("発車案内を読み込んでいます…",()=>refresh(true));
 if(view==="stations")setView(returnView||"depart");
 requestAnimationFrame(()=>centerStation(true));}
function isMyStation(code,direction){return myStations.some(m=>m.station===code&&m.direction===direction);}
function toggleMyStation(code,direction){
 if(isMyStation(code,direction))myStations=myStations.filter(m=>!(m.station===code&&m.direction===direction));
 else myStations=[...myStations,{station:code,direction}];
 myStationStore.save("odakyu",myStations);renderStations();}
function renderStations(keepScroll=true){
 if(GEN_OPS.includes(operator))return renderGenStations(operator,keepScroll);
 if(operator==="keio")return renderKeioStations(keepScroll);
 if(operator==="jr")return renderJrStations(keepScroll);
 if(operator==="toei")return renderToeiStations(keepScroll);
 if(operator==="sotetsu")return renderSotetsuStations(keepScroll);
 const pane=$("pane-stations");
 const _scroll=paneScrollCapture(pane,keepScroll);
 const q=searchQuery.trim();
 const all=stations.filter(s=>s.line_code<=3)
  .filter(s=>!q||s.station_name.includes(q)||(s.station_kana||"").includes(q));
 /* lineTabはLINES順（多摩0/小田原1/江ノ島2）。グループもLINESから引く（並び違い防止） */
 const groups=[[LINES[lineTab].lineNumber,LINES[lineTab].name,{1:"OH",2:"OT",3:"OE"}[LINES[lineTab].lineNumber]]];
 const myItems=myStations.map(m=>{const st=stationByCode(m.station);return st?{
  label:st.station_name,numHtml:odakyuNumHtml(st),star:true,starOn:true,
  sub:(DIRECTIONS[m.direction].upDown==="01"?"上り":"下り")+"・"+DIRECTIONS[m.direction].name,
  go:[m.station,m.direction]}:null;}).filter(Boolean);
 const histItems=history.slice(0,5).map(h=>{const st=stationByCode(h.station);return st?{
  label:st.station_name,sub:DIRECTIONS[h.direction].name,go:[h.station,h.direction]}:null;}).filter(Boolean);
 pane.innerHTML=`${operatorSwitchHtml()}
  ${!q?nearbyHtml():""}
  ${muiHtml("search",{value:searchQuery,placeholder:"駅名・かなで検索"},
    v=>{searchQuery=v;renderStations(false);})}
  ${!q&&myItems.length?`<p class="section-title">My駅</p>`+muiHtml("list",{items:myItems},
    (kind,i)=>{if(kind==="pick")selectStation(myItems[i].go[0],myItems[i].go[1]);}):""}
  ${!q&&histItems.length?`<p class="section-title">履歴</p>`+muiHtml("list",{items:histItems},
    (kind,i)=>{if(kind==="pick")selectStation(histItems[i].go[0],histItems[i].go[1]);}):""}
  ${groups.map(([lc,name,sym])=>{
    const items=lineStations(lc).filter(st=>!q||st.station_name.includes(q)||(st.station_kana||"").includes(q));
    if(!items.length)return"";
    const list=items.map(st=>{
     const dirs=directionCandidates(st.station_code);
     return{label:st.station_name,sub:st.station_kana||"",numHtml:odakyuNumHtml(st),
      star:true,starOn:dirs.some(d=>isMyStation(st.station_code,d)),
      choices:dirs.flatMap(d=>[
       {label:(DIRECTIONS[d].upDown==="01"?"上り":"下り")+"・"+DIRECTIONS[d].name,kind:"pick",d},
       {label:isMyStation(st.station_code,d)?"My駅登録済み":"My駅に登録",star:true,
        pressed:isMyStation(st.station_code,d),kind:"my",d}])};});
    const openIndex=items.findIndex(st=>pickerOpen===st.station_code);
    return sectionTitleHtml(sym,name,"#1484c9")+muiHtml("list",{items:list,openIndex},
     (kind,i,j)=>{
      if(kind==="pick"){pickerOpen=pickerOpen===items[i].station_code?null:items[i].station_code;renderStations();}
      else if(kind==="star"){pickerOpen=items[i].station_code;renderStations();}
      else if(kind==="choice"){const c=list[i].choices[j];
       if(c.kind==="pick")selectStation(items[i].station_code,c.d);
       else toggleMyStation(items[i].station_code,c.d);}});}).join("")}
  ${all.length?"":`<p class="empty">該当する駅がありません</p>`}
  <div style="height:24px"></div>`;
 bindOperatorSwitch(pane);bindNearby(pane);
 paneScrollRestore(pane,_scroll);}

/* ===== ログイン同期（SNS連携・Cloudflare Worker /sync） =====
   My駅・バスお気に入り・履歴・テーマ等（odakyuM3.* のうち同期対象）を
   SNSログインで端末間同期する。Google は Identity Services のIDトークン、
   GitHub / Discord / LINE / X は Worker が OAuth を仲介して発行する
   セッショントークンを使う。保存は Worker + KV。有効な社は Worker の
   /sync/providers が返し、未設定の間は準備中表示。 */
const SYNC_KEY_RE=/^odakyuM3\.(myStations|busFavorites|history|theme|auto)/;
/* ログインセッションは localStorage に保持する。sessionStorage だと
   タブ／PWAを閉じたときやSW更新後の再起動で消え、バージョンが変わる
   たびに再ログインが必要になっていた。旧 sessionStorage 分は移行する。
   同期対象キー（odakyuM3.*）とは別名にし、トークン自体は同期しない。 */
function syncStoreSave(){
 try{
  if(syncState.token){
   localStorage.setItem("syncToken",syncState.token);
   localStorage.setItem("syncProvider",syncState.provider||"");
   localStorage.setItem("syncEmail",syncState.email||"");
  }else{
   localStorage.removeItem("syncToken");
   localStorage.removeItem("syncProvider");
   localStorage.removeItem("syncEmail");}
  sessionStorage.removeItem("syncToken");
  sessionStorage.removeItem("syncProvider");
  sessionStorage.removeItem("syncEmail");
 }catch(e){}}
let syncState={email:localStorage.getItem("syncEmail")||
   sessionStorage.getItem("syncEmail")||"",
 provider:localStorage.getItem("syncProvider")||
   sessionStorage.getItem("syncProvider")||"",
 token:localStorage.getItem("syncToken")||
   sessionStorage.getItem("syncToken")||"",msg:""};
if(syncState.token)syncStoreSave();
function syncCollect(){
 const data={};
 for(let i=0;i<localStorage.length;i++){
  const k=localStorage.key(i);
  if(k&&SYNC_KEY_RE.test(k))data[k]=localStorage.getItem(k);}
 return data;}
function syncApply(data){
 for(const[k,v]of Object.entries(data||{}))
  if(SYNC_KEY_RE.test(k)&&typeof v==="string")localStorage.setItem(k,v);}
async function syncRequest(method,body){
 const r=await fetch(API_BASE+"/sync",{method,
  headers:{Authorization:"Bearer "+syncState.token,
   ...(body?{"Content-Type":"application/json"}:{})},
  body:body?JSON.stringify(body):undefined});
 if(!r.ok)throw new Error("sync "+r.status);
 return r.json();}
async function syncNow(){
 if(!syncState.token)return;
 try{
  const remote=await syncRequest("GET");
  const localAt=+localStorage.getItem("odakyuM3.syncUpdatedAt")||0;
  if(remote.data&&remote.updatedAt>localAt){
   syncApply(remote.data);
   localStorage.setItem("odakyuM3.syncUpdatedAt",String(remote.updatedAt));
   syncState.msg="同期しました（サーバーから取得）。再読み込みします";
   renderMore();setTimeout(()=>location.reload(),800);return;}
  const now=Date.now();
  const res=await syncRequest("PUT",{data:syncCollect(),updatedAt:now});
  if(res.ok)localStorage.setItem("odakyuM3.syncUpdatedAt",String(now));
  syncState.msg="同期しました";
 }catch(e){syncState.msg="同期に失敗しました（"+e.message+"）";}
 renderMore();}
/* OAuthコールバック（Workerから #sync_token=... で戻る）の取り込み */
(function(){
 const h=new URLSearchParams(location.hash.replace(/^#/,""));
 const t=h.get("sync_token");
 if(!t)return;
 syncState.token=t;
 syncState.provider=h.get("sync_provider")||"";
 syncState.email=h.get("sync_label")||"";
 syncStoreSave();
 window.history.replaceState(null,"",location.pathname+location.search);
 setTimeout(()=>syncNow(),0);})();
function syncSectionHtml(){
 const cid=window.GOOGLE_CLIENT_ID||"";
 const loggedIn=!!syncState.token;
 return`<p class="section-title">ログイン同期</p>
  <p class="notice" style="padding:4px 20px">${loggedIn
   ?"ログイン中: "+esc(syncState.email||"")+
    (syncState.provider?"（"+esc(syncState.provider)+"）":"")
   :"SNSアカウントでログインすると、My駅やバスのお気に入りを複数の端末で共有できます。"}
  ${syncState.msg?"<br>"+esc(syncState.msg):""}</p>
  ${loggedIn?"":`<div id="syncBtn" style="padding:4px 20px"></div>
  <div id="syncProviders" style="padding:4px 20px;display:flex;flex-wrap:wrap;gap:8px"></div>
  ${cid?"":`<p class="notice" id="syncPrepNote" style="padding:4px 20px">現在は準備中です。</p>`}`}
  ${loggedIn?`<p style="padding:4px 20px"><button class="btn-text" id="syncNowBtn">今すぐ同期</button>
  <button class="btn-text" id="syncOutBtn">ログアウト</button></p>`:""}`;}
function bindSyncSection(){
 const cid=window.GOOGLE_CLIENT_ID||"";
 const nowBtn=$("syncNowBtn"),outBtn=$("syncOutBtn");
 if(nowBtn)nowBtn.onclick=()=>syncNow();
 if(outBtn)outBtn.onclick=()=>{
  fetch(API_BASE+"/sync/session",{method:"DELETE",
   headers:{Authorization:"Bearer "+syncState.token}}).catch(()=>{});
  syncState={email:"",provider:"",token:"",msg:""};
  syncStoreSave();
  renderMore();};
 if(syncState.token)return;
 /* Google以外のSNS（Worker /sync/providers で有効な社だけ表示） */
 (async()=>{
  try{
   const r=await fetch(API_BASE+"/sync/providers");
   if(!r.ok)return;
   const providers=(await r.json()).providers||[];
   const box=$("syncProviders");if(!box)return;
   if(providers.length){const note=$("syncPrepNote");if(note)note.remove();}
   for(const pr of providers){
    const b=document.createElement("button");
    b.className="chip";b.textContent=pr.label+"でログイン";
    b.onclick=()=>{location.href=API_BASE+"/sync/auth/"+pr.id+
     "?return="+encodeURIComponent(location.origin+location.pathname);};
    box.appendChild(b);}
  }catch(e){}})();
 if(!cid)return;
 const init=()=>{
  if(!window.google?.accounts?.id)return;
  window.google.accounts.id.initialize({client_id:cid,
   callback:async resp=>{
    syncState.token=resp.credential;
    try{
     const payload=JSON.parse(atob(resp.credential.split(".")[1]
      .replace(/-/g,"+").replace(/_/g,"/")));
     syncState.email=payload.email||"";
    }catch(e){}
    syncState.provider="Google";
    syncStoreSave();
    await syncNow();}});
  const el=$("syncBtn");
  if(el)window.google.accounts.id.renderButton(el,
   {theme:"outline",size:"large",text:"signin_with",locale:"ja"});};
 if(window.google?.accounts?.id)init();
 else{
  const sc=document.createElement("script");
  sc.src="https://accounts.google.com/gsi/client";sc.async=true;
  sc.onload=init;document.head.appendChild(sc);}}
/* 変更を検知して自動push（ログイン中のみ、15秒間隔で差分確認） */
let syncLastHash="";
setInterval(()=>{
 if(!syncState.token)return;
 const h=JSON.stringify(syncCollect());
 if(syncLastHash&&h!==syncLastHash){
  localStorage.setItem("odakyuM3.syncUpdatedAt",String(Date.now()));
  syncRequest("PUT",{data:syncCollect(),updatedAt:Date.now()}).catch(()=>{});}
 syncLastHash=h;},15000);
/* ===== もっと見る ===== */
function renderMore(keepScroll=true){
 const pane=$("pane-more");
 const _scroll=paneScrollCapture(pane,keepScroll);
 const bus=operator==="odakyu"?busList.find(b=>b.station_code===sel.station):null;
 const links=GEN_OPS.includes(operator)?GEN_META[operator].links:operator==="toei"?[
  ["運行情報（東京都交通局公式）","https://www.kotsu.metro.tokyo.jp/subway/schedule/"],
  ["列車走行位置（都営公式）","https://static.toei.navitime.biz/train-position/?lineId=3"],
  ["東京都交通局公式サイト","https://www.kotsu.metro.tokyo.jp/"],
 ]:operator==="jr"?[
  ["運行情報（JR東日本公式）","https://traininfo.jreast.co.jp/train_info/"],
  ["列車走行位置（JR東日本公式）","https://www.jreast.co.jp/"],
  ["時刻表（JR東日本公式）","https://timetables.jreast.co.jp/"],
  ["JR東日本公式サイト","https://www.jreast.co.jp/"],
 ]:operator==="odakyu"?[
  ["運行情報詳細","",()=>showStatusDialog()],
  ["遅延証明書",`https://certificate.odakyu-rt.jp/delay/certificates?station_code=${sel.station}`],
  ["時刻表（公式）","https://www.odakyu.jp/railway/timetable/"],
  ["駅公式ページ","https://www.odakyu.jp/station/"],
  ...(bus&&(bus.collaboration_url||bus.station_url)?[["バス案内",bus.collaboration_url||bus.station_url]]:[]),
  ["駅構内案内表示器","https://www.odakyu-rt.jp/guide-display/index.html"],
  ["小田急公式サイト","https://www.odakyu.jp/"],
 ]:operator==="sotetsu"?[
  ["運行情報（相鉄公式）","https://www.sotetsu.co.jp/train/status/"],
  ["時刻表（相鉄公式）","https://www.sotetsu.co.jp/train/timetable/"],
  ["相鉄公式サイト","https://www.sotetsu.co.jp/"],
 ]:[
  ["運行情報（京王公式）","https://www.keio.co.jp/unkou/unkou_pc.html"],
  ["時刻表（京王公式）","https://www.keio.co.jp/railway/timetable/"],
  ["京王公式サイト","https://www.keio.co.jp/"],
  ["列車走行位置（京王公式）","https://i.opentidkeio.jp/html/zaisen_keio.html"],
 ];
 pane.innerHTML=`${operatorSwitchHtml()}
  <p class="section-title">リンク</p>
  ${muiHtml("list",{items:links.map(([label])=>({label,chevron:true}))},
    (kind,i)=>{if(kind!=="pick")return;const[,url,fn]=links[i];
     if(fn)fn();else if(url)window.open(url,"_blank","noopener");})}
  <p class="section-title">設定</p>
  ${muiHtml("list",{items:[
     {label:"テーマ",sub:({auto:"自動",light:"ライト",dark:"ダーク"})[themePref],chevron:true},
     {label:"自動更新（30秒）",sub:autoRefresh?"ON":"OFF",chevron:true}]},
    (kind,i)=>{if(kind!=="pick")return;
     if(i===0){cycleTheme();renderMore();}else{setAuto(!autoRefresh);renderMore();}})}
  <p class="section-title">バージョン</p>
  <p class="notice" id="appVersion" style="padding:4px 20px">バージョンを確認しています…</p>
  ${syncSectionHtml()}
  <p class="section-title">開発者コンタクト</p>
  ${muiHtml("list",{items:[
     {label:"メール",sub:"mamouna.inori@outlook.jp",chevron:true},
     {label:"Twitter（X）",sub:"@Mamouna_inori",chevron:true}]},
    (kind,i)=>{if(kind!=="pick")return;
     if(i===0)window.location.href="mailto:mamouna.inori@outlook.jp";
     else window.open("https://x.com/Mamouna_inori","_blank","noopener");})}
  <p class="section-title">オープンソースライセンス</p>
  <p class="notice" style="padding:4px 20px">本アプリは以下のオープンソースソフトウェアを利用しています。各ライセンスの全文はリンク先をご覧ください。<br>
  ・<a href="https://github.com/facebook/react/blob/main/LICENSE" target="_blank" rel="noopener">React / React DOM</a>（MIT License）<br>
  ・<a href="https://github.com/mui/material-ui/blob/master/LICENSE" target="_blank" rel="noopener">MUI（Material UI）</a>（MIT License）<br>
  ・<a href="https://github.com/google/material-design-icons/blob/master/LICENSE" target="_blank" rel="noopener">Material Icons</a>（Apache License 2.0）<br>
  ・<a href="https://github.com/emotion-js/emotion/blob/main/LICENSE" target="_blank" rel="noopener">Emotion</a>（MIT License）<br>
  ・<a href="https://github.com/vitejs/vite/blob/main/LICENSE" target="_blank" rel="noopener">Vite</a>（MIT License、ビルドに使用）<br>
  ・<a href="https://fonts.google.com/noto/specimen/Noto+Sans+JP/license" target="_blank" rel="noopener">Noto Sans JP</a>（SIL Open Font License 1.1）<br>
  ・<a href="https://design.digital.go.jp/" target="_blank" rel="noopener">デジタル庁デザインシステム</a>（デザイントークンの値を利用）<br>
  データ・画像の出典とライセンスは下記の「データの出典」「画像の出典」「路線記号アイコンの出典」をご覧ください。</p>
  ${window.ROUTE_ICON_CREDITS_HTML||""}
  <p class="section-title">このサイトについて</p>
  <p class="notice" style="padding:4px 20px">全国の鉄道・バスの走行位置と発車案内を、
  ひとつの画面で見られるようにした非公式の情報サイトです。各事業者が公開している
  列車位置・運行情報・時刻表をもとに表示しています。表示内容は実際の運行と
  異なる場合がありますので、ご利用の際は各事業者の公式情報もあわせてご確認ください。
  本サイトは各鉄道・バス事業者とは関係ありません。</p>
  <p class="section-title">データの出典</p>
  <p class="notice" style="padding:4px 20px">列車・バスの位置情報、運行情報、時刻表は、
  各事業者の公式サイト・公式アプリで公開されている情報を利用しています。
  東京さくらトラムの列車ロケーション情報は東京都交通局・公共交通オープンデータ協議会
  「東京都交通局 列車ロケーション情報」（CC BY 4.0）、都営バスの位置情報は
  東京都交通局・公共交通オープンデータ協議会「東京都交通局 バスロケーション情報」
  （CC BY 4.0）を利用しています。京王バス・西武バスの位置情報は
  公共交通オープンデータ協議会のGTFSリアルタイム／バスロケーション情報
  （公共交通オープンデータ基本ライセンス）を利用しています。
  バス接近情報は各社公式バスロケーションを
  利用し、別会社・別系統でも同じ区間を行くバスは運行会社名付きでまとめて
  表示します。収録会社は都営バス、神奈川中央交通、小田急バス、京王バス、
  関東バス、川崎市バス、臨港バス、相鉄バス、関東自動車、
  新京成バス、東洋バス、小湊バス、江ノ電バス、立川バス、伊豆箱根バス、
  仙台市バス、山交バス、八戸市営バス、会津バス、函館バス、東急バス、
  横浜市営バス、西武バス、東武バス、京成バス、国際興業バス、
  朝日自動車、京都バス、宮城交通、一畑バス・松江市営バス、徳島バス、
  伊丹市営バス、宇部市営バス、伊予鉄バス、三重交通、大阪シティバス、
  両備バス・岡電バス・中鉄バス、茨城交通、南部バス、福島交通、
  南海バス、和歌山バス、中国バス・鞆鉄バス、越後交通、
  産交バス・熊本都市バス・熊本バス・熊本電鉄バス、岩手県北バス、
  神姫バス、神戸市バス（神姫バス・山陽バスとの共同運行便を含みます）、
  京成バス東京、琉球バス交通・沖縄バス・那覇バス・東陽バス、
  秋田中央交通、大分交通・大分バス・亀の井バス、京成バス千葉ウエスト、
  茨城急行自動車、岐阜バス、
  京阪バス・京阪京都交通・京都京阪バス・江若交通です。
  神戸市バスは公式配信が当サイトのサーバーからの接続を遮断しているため、
  現在は検索・接近とも表示できません（遮断が解ければそのまま表示されます）。
  バス接近情報は各社の公式バスロケーション（公式バスナビ／
  Bus-Vision等）を利用しています。
  函館市電の位置情報は
  公共交通オープンデータ協議会のGTFSリアルタイム（CC BY 4.0）、
  富山地方鉄道市内電車・万葉線の静的GTFSはCC0 1.0で公開されているデータを
  利用しています。現在地から近い駅の検索にはHeartRails Express、
  近いバス停の検索にはOpenStreetMap（© OpenStreetMap contributors、ODbL）
  のデータを利用しています。現在地は検索のときだけ送信され、保存されません。
  駅ナンバリングや路線記号の画像は、Wikimedia Commons などの
  公開素材を利用しています（出典・ライセンスは上記の各欄をご覧ください）。</p>
  <p class="section-title">発車案内の補完情報の出典</p>
  <p class="notice" style="padding:4px 20px">発車案内では、在線列車だけでは
  先の列車が足りない場合に、時刻表をもとに列車を補って表示します
  （補完列車）。補完列車の時刻・種別・行先と、開いたときの停車駅・時刻は、
  次の取得元を利用しています。<br>
  ・小田急・西武・相鉄・東急・京成・京急・阪急・阪神・南海・JR北海道・
  JR東海・JR四国・JR東日本（どこトレ区間）: 各社の公式アプリ／公式サイトの
  時刻表・列車詳細<br>
  ・京王・つくばエクスプレス: NAVITIMEの時刻表（列車ごとの停車駅・時刻は
  京王・つくばエクスプレスの公式データ）<br>
  ・東京メトロ・都営地下鉄: 東京メトロ公式アプリ向けNAVITIMEの時刻表・
  列車詳細<br>
  ・京成・埼玉高速鉄道: 各社の公式時刻表（駅探の仕組みを利用）<br>
  ・横浜市営地下鉄: 駅探（ekitan）の時刻表<br>
  ・東武: 東武鉄道公式時刻表。在線列車の時刻は種別・行先・現在位置から時刻表と照合できた場合のみ「(推定)」付きで表示<br>
  ・JR東日本（在来線・新幹線）: JR東日本公式アプリの経路検索・
  JR東海公式の新幹線発車情報<br>
  ・江ノ島電鉄: 公式走行位置の列車番号と現在位置を、保持している
  時刻表（全日共通ダイヤ）と照合し、合致した場合のみ行先・時刻を
  「(推定)」として表示します。合致しない場合は方面のみ表示します<br>
  ・愛知環状鉄道: 駅探（ekitan）の時刻表。在線列車の行先・時刻は
  現在位置・遅延から照合できた場合のみ「(推定)」付きで表示<br>
  ・えちごトキめき鉄道: 公式「本日の運行状況」の当日時刻表を
  列車番号で照合し、種別・停車駅時刻を表示（遅延加算分は推定）<br>
  ・青い森鉄道・IRいしかわ鉄道・あいの風とやま鉄道: 駅探（ekitan）の
  時刻表。IRいしかわ・あいの風は列車番号で、青い森は種別・行先・
  現在位置から照合できた場合のみ見込み時刻を「(推定)」付きで表示<br>
  ・富山地方鉄道市内電車・万葉線: 静的GTFS（CC0）とGTFSリアルタイムを
  trip_idで照合し、停車駅・時刻・行先を表示（遅延加算分は推定）<br>
  ・函館市電: GTFS・GTFSリアルタイム（CC BY 4.0）をtrip_idで照合<br>
  ・東京さくらトラム: 列車ロケーション情報・時刻表（CC BY 4.0）を
  列車番号で照合<br>
  ・宇都宮ライトレール: 公式Lロケの時刻表・在線情報を照合<br>
  ・豊橋鉄道: GTFS時刻表と直近通過停留所・通過時刻・行先から
  候補が一意に絞れる場合のみ「(推定)」付きで表示<br>
  在線情報に時刻が無い列車は、種別・行先・現在位置・遅延から
  駅時刻表と照合でき、候補が一意に絞れる場合のみ見込み時刻を
  「(推定)」付きで表示します。絞れない場合は表示しません。<br>
  補完列車の列車番号は、取得元に列車番号がある場合のみ表示します
  （東急は列車番号ではなく運用番号を表示します）。取得元に停車駅・時刻が
  無い列車は、種別ごとの停車駅パターン（下記）で表示するか、
  取得できない旨を表示し、推測では表示しません。</p>
  <p class="section-title">停車駅パターンについて</p>
  <p class="notice" style="padding:4px 20px">列車ごとの停車駅・時刻が
  取得できない列車では、種別ごとの停車駅パターン（時刻なし）で
  停車駅を表示する場合があります。パターンは各事業者の公式
  停車駅案内をもとに保持しています（最終更新: ${STOP_PATTERNS_UPDATED}）。
  臨時停車や運転見合わせ等により、実際の運行と異なる場合があります。</p>
  <p class="section-title">画像・商標について</p>
  <p class="notice" style="padding:4px 20px">「Fライナー」は東武鉄道・西武鉄道・
  東京メトロ・東急電鉄・横浜高速鉄道の登録商標です。その他の会社名・路線名・
  ロゴ等は、各社の商標または登録商標です。</p>
  <p class="section-title">対応していない事業者について</p>
  <p class="notice" style="padding:4px 20px">公式に列車の走行位置が公開されていない
  事業者は、表示の対象外としています。主なものは次のとおりです。<br>
  ・JR九州、山陽電車、阪堺電車<br>
  ・福岡・名古屋・京都・神戸・仙台・札幌の市営地下鉄、札幌市電<br>
  ・日暮里・舎人ライナー<br>
  ・伊予鉄道市内電車、広島電鉄（停留所ごとの到着予測のみ公開のため）<br>
  対応範囲は今後も見直していきます。</p>
`;
 bindOperatorSwitch(pane);bindSyncSection();fillAppVersion();
 paneScrollRestore(pane,_scroll);}
/* バージョン表記は sw.js のキャッシュ名（train-location-shell-vNN）から
   実行時に取得する。swを上げるたびに自動で追随し、手書き固定にしない。
   取得できない場合は実際に保持しているキャッシュ名から読む。 */
async function fillAppVersion(){
 const el=$("appVersion");if(!el)return;
 const show=v=>{if(el.isConnected)el.textContent="バージョン v"+v;};
 try{
  const res=await fetch(new URL("sw.js",location.href),{cache:"no-store"});
  if(res.ok){
   const m=(await res.text()).match(/train-location-shell-v(\d+)/);
   if(m){show(m[1]);return;}}
 }catch(e){}
 try{
  const keys=await caches.keys();
  const vs=keys.map(k=>k.match(/^train-location-shell-v(\d+)$/)).filter(Boolean)
   .map(m=>Number(m[1]));
  if(vs.length){show(Math.max(...vs));return;}
 }catch(e){}
 if(el.isConnected)el.textContent="バージョンを取得できませんでした";}
/* ===== バス接近情報（公式バスロケ統合・2026-12-23） =====
   「バスあと何分」の使いやすい点（バス停検索・お気に入り・まとめて表示・
   ○個前の停留所表示）を取り入れ、電車とは分けた別画面にした。
   駅画面の乗換チップから駅名でバス検索へ飛べる（小田急アプリ式）。
   同名停留所は複数会社・複数系統をまとめて同時表示する（共同運行対応）。 */
const BUS_COMPANIES=[
 {id:"toei",name:"都営バス",short:"都営",color:"#009944",
  stopsUrl:q=>API_BASE+"/bus/toei/stops?q="+encodeURIComponent(q),
  approachUrl:s=>API_BASE+"/bus/toei/approach?stop="+encodeURIComponent(s)},
 {id:"kanachu",name:"神奈川中央交通",short:"神奈中",color:"#e60012",needsTo:true,
  stopsUrl:q=>API_BASE+"/bus/kanachu/stops?q="+encodeURIComponent(q),
  approachUrl:(s,to)=>API_BASE+"/bus/kanachu/approach?from="+
   encodeURIComponent(s)+"&to="+encodeURIComponent(to)},
 {id:"odakyubus",name:"小田急バス",short:"小田急",color:"#00418e",needsTo:true,
  stopsUrl:q=>API_BASE+"/bus/odakyubus/stops?q="+encodeURIComponent(q),
  approachUrl:(s,to)=>API_BASE+"/bus/odakyubus/approach?from="+
   encodeURIComponent(s)+"&to="+encodeURIComponent(to)},
 {id:"keiobus",name:"京王バス",short:"京王",color:"#dd0077",needsTo:true,
  stopsUrl:q=>API_BASE+"/bus/keiobus/stops?q="+encodeURIComponent(q),
  approachUrl:(s,to)=>API_BASE+"/bus/keiobus/approach?from="+
   encodeURIComponent(s)+"&to="+encodeURIComponent(to)},
 {id:"kantobus_tokyo",name:"関東バス",short:"関東",color:"#00a0e9",needsTo:true,
  stopsUrl:q=>API_BASE+"/bus/kantobus_tokyo/stops?q="+encodeURIComponent(q),
  approachUrl:(s,to)=>API_BASE+"/bus/kantobus_tokyo/approach?from="+
   encodeURIComponent(s)+"&to="+encodeURIComponent(to)},
 {id:"kawasakibus",name:"川崎市バス",short:"川崎市",color:"#009944",needsTo:true,
  stopsUrl:q=>API_BASE+"/bus/kawasakibus/stops?q="+encodeURIComponent(q),
  approachUrl:(s,to)=>API_BASE+"/bus/kawasakibus/approach?from="+
   encodeURIComponent(s)+"&to="+encodeURIComponent(to)},
 {id:"rinkobus",name:"臨港バス",short:"臨港",color:"#e60012",needsTo:true,
  stopsUrl:q=>API_BASE+"/bus/rinkobus/stops?q="+encodeURIComponent(q),
  approachUrl:(s,to)=>API_BASE+"/bus/rinkobus/approach?from="+
   encodeURIComponent(s)+"&to="+encodeURIComponent(to)},
 {id:"sotetsubus",name:"相鉄バス",short:"相鉄",color:"#00418e",needsTo:true,
  stopsUrl:q=>API_BASE+"/bus/sotetsubus/stops?q="+encodeURIComponent(q),
  approachUrl:(s,to)=>API_BASE+"/bus/sotetsubus/approach?from="+
   encodeURIComponent(s)+"&to="+encodeURIComponent(to)},
 {id:"kantobus_tochigi",name:"関東自動車",short:"栃木関東",color:"#f39800",needsTo:true,
  stopsUrl:q=>API_BASE+"/bus/kantobus_tochigi/stops?q="+encodeURIComponent(q),
  approachUrl:(s,to)=>API_BASE+"/bus/kantobus_tochigi/approach?from="+
   encodeURIComponent(s)+"&to="+encodeURIComponent(to)},
 {id:"shinkeiseibus",name:"新京成バス",short:"新京成",color:"#e6007e",needsTo:true,
  stopsUrl:q=>API_BASE+"/bus/shinkeiseibus/stops?q="+encodeURIComponent(q),
  approachUrl:(s,to)=>API_BASE+"/bus/shinkeiseibus/approach?from="+
   encodeURIComponent(s)+"&to="+encodeURIComponent(to)},
 {id:"toyobus",name:"東洋バス",short:"東洋",color:"#009944",needsTo:true,
  stopsUrl:q=>API_BASE+"/bus/toyobus/stops?q="+encodeURIComponent(q),
  approachUrl:(s,to)=>API_BASE+"/bus/toyobus/approach?from="+
   encodeURIComponent(s)+"&to="+encodeURIComponent(to)},
 {id:"kominatobus",name:"小湊バス",short:"小湊",color:"#e60012",needsTo:true,
  stopsUrl:q=>API_BASE+"/bus/kominatobus/stops?q="+encodeURIComponent(q),
  approachUrl:(s,to)=>API_BASE+"/bus/kominatobus/approach?from="+
   encodeURIComponent(s)+"&to="+encodeURIComponent(to)},
 {id:"enodenbus",name:"江ノ電バス",short:"江ノ電",color:"#009944",needsTo:true,
  stopsUrl:q=>API_BASE+"/bus/enodenbus/stops?q="+encodeURIComponent(q),
  approachUrl:(s,to)=>API_BASE+"/bus/enodenbus/approach?from="+
   encodeURIComponent(s)+"&to="+encodeURIComponent(to)},
 {id:"tachikawabus",name:"立川バス",short:"立川",color:"#00418e",needsTo:true,
  stopsUrl:q=>API_BASE+"/bus/tachikawabus/stops?q="+encodeURIComponent(q),
  approachUrl:(s,to)=>API_BASE+"/bus/tachikawabus/approach?from="+
   encodeURIComponent(s)+"&to="+encodeURIComponent(to)},
 {id:"izuhakonebus",name:"伊豆箱根バス",short:"伊豆箱根",color:"#e60012",needsTo:true,
  stopsUrl:q=>API_BASE+"/bus/izuhakonebus/stops?q="+encodeURIComponent(q),
  approachUrl:(s,to)=>API_BASE+"/bus/izuhakonebus/approach?from="+
   encodeURIComponent(s)+"&to="+encodeURIComponent(to)},
 {id:"sendaibus",name:"仙台市バス",short:"仙台市",color:"#009944",needsTo:true,
  stopsUrl:q=>API_BASE+"/bus/sendaibus/stops?q="+encodeURIComponent(q),
  approachUrl:(s,to)=>API_BASE+"/bus/sendaibus/approach?from="+
   encodeURIComponent(s)+"&to="+encodeURIComponent(to)},
 {id:"yamakobus",name:"山交バス",short:"山交",color:"#00418e",needsTo:true,
  stopsUrl:q=>API_BASE+"/bus/yamakobus/stops?q="+encodeURIComponent(q),
  approachUrl:(s,to)=>API_BASE+"/bus/yamakobus/approach?from="+
   encodeURIComponent(s)+"&to="+encodeURIComponent(to)},
 {id:"hachinohebus",name:"八戸市営バス",short:"八戸市営",color:"#009944",needsTo:true,
  stopsUrl:q=>API_BASE+"/bus/hachinohebus/stops?q="+encodeURIComponent(q),
  approachUrl:(s,to)=>API_BASE+"/bus/hachinohebus/approach?from="+
   encodeURIComponent(s)+"&to="+encodeURIComponent(to)},
 {id:"aizubus",name:"会津バス",short:"会津",color:"#e60012",needsTo:true,
  stopsUrl:q=>API_BASE+"/bus/aizubus/stops?q="+encodeURIComponent(q),
  approachUrl:(s,to)=>API_BASE+"/bus/aizubus/approach?from="+
   encodeURIComponent(s)+"&to="+encodeURIComponent(to)},
 {id:"hakobus",name:"函館バス",short:"函館",color:"#00418e",needsTo:true,
  stopsUrl:q=>API_BASE+"/bus/hakobus/stops?q="+encodeURIComponent(q),
  approachUrl:(s,to)=>API_BASE+"/bus/hakobus/approach?from="+
   encodeURIComponent(s)+"&to="+encodeURIComponent(to)},
 {id:"tokyubus",name:"東急バス",short:"東急",color:"#e60012",needsTo:true,
  stopsUrl:q=>API_BASE+"/bus/tokyubus/stops?q="+encodeURIComponent(q),
  approachUrl:(s,to)=>API_BASE+"/bus/tokyubus/approach?from="+
   encodeURIComponent(s)+"&to="+encodeURIComponent(to)},
 {id:"yokohamabus",name:"横浜市営バス",short:"横浜市営",color:"#009944",needsTo:true,
  stopsUrl:q=>API_BASE+"/bus/yokohamabus/stops?q="+encodeURIComponent(q),
  approachUrl:(s,to)=>API_BASE+"/bus/yokohamabus/approach?from="+
   encodeURIComponent(s)+"&to="+encodeURIComponent(to)},
 {id:"seibubus",name:"西武バス",short:"西武",color:"#00418e",needsTo:true,
  stopsUrl:q=>API_BASE+"/bus/seibubus/stops?q="+encodeURIComponent(q),
  approachUrl:(s,to)=>API_BASE+"/bus/seibubus/approach?from="+
   encodeURIComponent(s)+"&to="+encodeURIComponent(to)},
 {id:"tobubus",name:"東武バス",short:"東武",color:"#00418e",needsTo:true,
  stopsUrl:q=>API_BASE+"/bus/tobubus/stops?q="+encodeURIComponent(q),
  approachUrl:(s,to)=>API_BASE+"/bus/tobubus/approach?from="+
   encodeURIComponent(s)+"&to="+encodeURIComponent(to)},
 {id:"keiseibus",name:"京成バス",short:"京成",color:"#00418e",needsTo:true,
  stopsUrl:q=>API_BASE+"/bus/keiseibus/stops?q="+encodeURIComponent(q),
  approachUrl:(s,to)=>API_BASE+"/bus/keiseibus/approach?from="+
   encodeURIComponent(s)+"&to="+encodeURIComponent(to)},
 {id:"kokusaibus",name:"国際興業バス",short:"国際興業",color:"#009944",needsTo:true,
  stopsUrl:q=>API_BASE+"/bus/kokusaibus/stops?q="+encodeURIComponent(q),
  approachUrl:(s,to)=>API_BASE+"/bus/kokusaibus/approach?from="+
   encodeURIComponent(s)+"&to="+encodeURIComponent(to)},
 /* 2026-12-28追加収録: WGP系公式バスナビ */
 {id:"asahibus",name:"朝日自動車",short:"朝日",color:"#e60012",needsTo:true,
  stopsUrl:q=>API_BASE+"/bus/asahibus/stops?q="+encodeURIComponent(q),
  approachUrl:(s,to)=>API_BASE+"/bus/asahibus/approach?from="+
   encodeURIComponent(s)+"&to="+encodeURIComponent(to)},
 {id:"kyotobus",name:"京都バス",short:"京都",color:"#009944",needsTo:true,
  stopsUrl:q=>API_BASE+"/bus/kyotobus/stops?q="+encodeURIComponent(q),
  approachUrl:(s,to)=>API_BASE+"/bus/kyotobus/approach?from="+
   encodeURIComponent(s)+"&to="+encodeURIComponent(to)},
 {id:"miyakou",name:"宮城交通",short:"宮城交通",color:"#00418e",needsTo:true,
  stopsUrl:q=>API_BASE+"/bus/miyakou/stops?q="+encodeURIComponent(q),
  approachUrl:(s,to)=>API_BASE+"/bus/miyakou/approach?from="+
   encodeURIComponent(s)+"&to="+encodeURIComponent(to)},
 {id:"ichibata",name:"一畑バス・松江市営バス",short:"一畑松江",color:"#f39800",needsTo:true,
  stopsUrl:q=>API_BASE+"/bus/ichibata/stops?q="+encodeURIComponent(q),
  approachUrl:(s,to)=>API_BASE+"/bus/ichibata/approach?from="+
   encodeURIComponent(s)+"&to="+encodeURIComponent(to)},
 {id:"tokushimabus",name:"徳島バス",short:"徳島",color:"#009944",needsTo:true,
  stopsUrl:q=>API_BASE+"/bus/tokushimabus/stops?q="+encodeURIComponent(q),
  approachUrl:(s,to)=>API_BASE+"/bus/tokushimabus/approach?from="+
   encodeURIComponent(s)+"&to="+encodeURIComponent(to)},
 {id:"itamicitybus",name:"伊丹市営バス",short:"伊丹市営",color:"#00418e",needsTo:true,
  stopsUrl:q=>API_BASE+"/bus/itamicitybus/stops?q="+encodeURIComponent(q),
  approachUrl:(s,to)=>API_BASE+"/bus/itamicitybus/approach?from="+
   encodeURIComponent(s)+"&to="+encodeURIComponent(to)},
 {id:"ubebus",name:"宇部市営バス",short:"宇部市営",color:"#e60012",needsTo:true,
  stopsUrl:q=>API_BASE+"/bus/ubebus/stops?q="+encodeURIComponent(q),
  approachUrl:(s,to)=>API_BASE+"/bus/ubebus/approach?from="+
   encodeURIComponent(s)+"&to="+encodeURIComponent(to)},
 /* 2026-12-28追加収録: BusVision系 */
 {id:"sancobus",name:"三重交通",short:"三重交通",color:"#00418e",needsTo:true,
  stopsUrl:q=>API_BASE+"/bus/sancobus/stops?q="+encodeURIComponent(q),
  approachUrl:(s,to)=>API_BASE+"/bus/sancobus/approach?from="+
   encodeURIComponent(s)+"&to="+encodeURIComponent(to)},
 {id:"osakacitybus",name:"大阪シティバス",short:"大阪市営",color:"#e60012",needsTo:true,
  stopsUrl:q=>API_BASE+"/bus/osakacitybus/stops?q="+encodeURIComponent(q),
  approachUrl:(s,to)=>API_BASE+"/bus/osakacitybus/approach?from="+
   encodeURIComponent(s)+"&to="+encodeURIComponent(to)},
 {id:"okayamabus",name:"両備バス・岡電バス・中鉄バス",short:"岡山3社",color:"#009944",needsTo:true,
  stopsUrl:q=>API_BASE+"/bus/okayamabus/stops?q="+encodeURIComponent(q),
  approachUrl:(s,to)=>API_BASE+"/bus/okayamabus/approach?from="+
   encodeURIComponent(s)+"&to="+encodeURIComponent(to)},
 {id:"ibarakibus",name:"茨城交通",short:"茨城交通",color:"#00418e",needsTo:true,
  stopsUrl:q=>API_BASE+"/bus/ibarakibus/stops?q="+encodeURIComponent(q),
  approachUrl:(s,to)=>API_BASE+"/bus/ibarakibus/approach?from="+
   encodeURIComponent(s)+"&to="+encodeURIComponent(to)},
 {id:"nanbubus",name:"南部バス",short:"南部",color:"#e60012",needsTo:true,
  stopsUrl:q=>API_BASE+"/bus/nanbubus/stops?q="+encodeURIComponent(q),
  approachUrl:(s,to)=>API_BASE+"/bus/nanbubus/approach?from="+
   encodeURIComponent(s)+"&to="+encodeURIComponent(to)},
 {id:"fukushimabus",name:"福島交通",short:"福島交通",color:"#009944",needsTo:true,
  stopsUrl:q=>API_BASE+"/bus/fukushimabus/stops?q="+encodeURIComponent(q),
  approachUrl:(s,to)=>API_BASE+"/bus/fukushimabus/approach?from="+
   encodeURIComponent(s)+"&to="+encodeURIComponent(to)},
 {id:"iyotetsubus",name:"伊予鉄バス",short:"伊予鉄",color:"#f39800",needsTo:true,
  stopsUrl:q=>API_BASE+"/bus/iyotetsubus/stops?q="+encodeURIComponent(q),
  approachUrl:(s,to)=>API_BASE+"/bus/iyotetsubus/approach?from="+
   encodeURIComponent(s)+"&to="+encodeURIComponent(to)},
 {id:"nankaibus",name:"南海バス",short:"南海",color:"#00418e",needsTo:true,
  stopsUrl:q=>API_BASE+"/bus/nankaibus/stops?q="+encodeURIComponent(q),
  approachUrl:(s,to)=>API_BASE+"/bus/nankaibus/approach?from="+
   encodeURIComponent(s)+"&to="+encodeURIComponent(to)},
 {id:"wakayamabus",name:"和歌山バス",short:"和歌山",color:"#009944",needsTo:true,
  stopsUrl:q=>API_BASE+"/bus/wakayamabus/stops?q="+encodeURIComponent(q),
  approachUrl:(s,to)=>API_BASE+"/bus/wakayamabus/approach?from="+
   encodeURIComponent(s)+"&to="+encodeURIComponent(to)},
 {id:"fukuyamabus",name:"中国バス・鞆鉄バス",short:"中国鞆鉄",color:"#e60012",needsTo:true,
  stopsUrl:q=>API_BASE+"/bus/fukuyamabus/stops?q="+encodeURIComponent(q),
  approachUrl:(s,to)=>API_BASE+"/bus/fukuyamabus/approach?from="+
   encodeURIComponent(s)+"&to="+encodeURIComponent(to)},
 {id:"nagaokabus",name:"越後交通",short:"越後交通",color:"#00418e",needsTo:true,
  stopsUrl:q=>API_BASE+"/bus/nagaokabus/stops?q="+encodeURIComponent(q),
  approachUrl:(s,to)=>API_BASE+"/bus/nagaokabus/approach?from="+
   encodeURIComponent(s)+"&to="+encodeURIComponent(to)},
 {id:"kumamotobus",name:"産交バス・熊本都市バス・熊本バス・熊本電鉄バス",short:"熊本共同",color:"#e60012",needsTo:true,
  stopsUrl:q=>API_BASE+"/bus/kumamotobus/stops?q="+encodeURIComponent(q),
  approachUrl:(s,to)=>API_BASE+"/bus/kumamotobus/approach?from="+
   encodeURIComponent(s)+"&to="+encodeURIComponent(to)},
 {id:"iwatekenpokubus",name:"岩手県北バス",short:"岩手県北",color:"#009944",needsTo:true,
  stopsUrl:q=>API_BASE+"/bus/iwatekenpokubus/stops?q="+encodeURIComponent(q),
  approachUrl:(s,to)=>API_BASE+"/bus/iwatekenpokubus/approach?from="+
   encodeURIComponent(s)+"&to="+encodeURIComponent(to)},
 /* 2026-12-30追加収録: 神姫バス（神姫バスNavi）・神戸市バス
    （神戸市交通局バスロケーション、神姫・山陽共同運行便含む） */
 {id:"shinkibus",name:"神姫バス",short:"神姫",color:"#e60012",needsTo:true,
  stopsUrl:q=>API_BASE+"/bus/shinkibus/stops?q="+encodeURIComponent(q),
  approachUrl:(s,to)=>API_BASE+"/bus/shinkibus/approach?from="+
   encodeURIComponent(s)+"&to="+encodeURIComponent(to)},
 {id:"kobecitybus",name:"神戸市バス",short:"神戸市営",color:"#009944",needsTo:true,
  stopsUrl:q=>API_BASE+"/bus/kobecitybus/stops?q="+encodeURIComponent(q),
  approachUrl:(s,to)=>API_BASE+"/bus/kobecitybus/approach?from="+
   encodeURIComponent(s)+"&to="+encodeURIComponent(to)},
 /* 2026-12-30追加収録: 京成バス東京（WGP系）、mobustation系5件
    （沖縄・秋田中央交通・大分・京成バス千葉ウエスト・茨城急行自動車）、
    岐阜バス、京阪グループバス */
 {id:"keiseitownbus",name:"京成バス東京",short:"京成東京",color:"#00418e",needsTo:true,
  stopsUrl:q=>API_BASE+"/bus/keiseitownbus/stops?q="+encodeURIComponent(q),
  approachUrl:(s,to)=>API_BASE+"/bus/keiseitownbus/approach?from="+
   encodeURIComponent(s)+"&to="+encodeURIComponent(to)},
 {id:"okinawabus",name:"琉球バス交通・沖縄バス・那覇バス・東陽バス",short:"沖縄共同",color:"#e60012",needsTo:true,
  stopsUrl:q=>API_BASE+"/bus/okinawabus/stops?q="+encodeURIComponent(q),
  approachUrl:(s,to)=>API_BASE+"/bus/okinawabus/approach?from="+
   encodeURIComponent(s)+"&to="+encodeURIComponent(to)},
 {id:"akitabus",name:"秋田中央交通",short:"秋田中央",color:"#009944",needsTo:true,
  stopsUrl:q=>API_BASE+"/bus/akitabus/stops?q="+encodeURIComponent(q),
  approachUrl:(s,to)=>API_BASE+"/bus/akitabus/approach?from="+
   encodeURIComponent(s)+"&to="+encodeURIComponent(to)},
 {id:"oitabus",name:"大分交通・大分バス・亀の井バス",short:"大分共同",color:"#f39800",needsTo:true,
  stopsUrl:q=>API_BASE+"/bus/oitabus/stops?q="+encodeURIComponent(q),
  approachUrl:(s,to)=>API_BASE+"/bus/oitabus/approach?from="+
   encodeURIComponent(s)+"&to="+encodeURIComponent(to)},
 {id:"keiseichibawest",name:"京成バス千葉ウエスト",short:"京成千葉",color:"#00418e",needsTo:true,
  stopsUrl:q=>API_BASE+"/bus/keiseichibawest/stops?q="+encodeURIComponent(q),
  approachUrl:(s,to)=>API_BASE+"/bus/keiseichibawest/approach?from="+
   encodeURIComponent(s)+"&to="+encodeURIComponent(to)},
 {id:"ibakyubus",name:"茨城急行自動車",short:"茨城急行",color:"#009944",needsTo:true,
  stopsUrl:q=>API_BASE+"/bus/ibakyubus/stops?q="+encodeURIComponent(q),
  approachUrl:(s,to)=>API_BASE+"/bus/ibakyubus/approach?from="+
   encodeURIComponent(s)+"&to="+encodeURIComponent(to)},
 {id:"gifubus",name:"岐阜バス",short:"岐阜",color:"#e60012",needsTo:true,
  stopsUrl:q=>API_BASE+"/bus/gifubus/stops?q="+encodeURIComponent(q),
  approachUrl:(s,to)=>API_BASE+"/bus/gifubus/approach?from="+
   encodeURIComponent(s)+"&to="+encodeURIComponent(to)},
 {id:"keihanbus",name:"京阪バス・京阪京都交通・京都京阪バス・江若交通",short:"京阪共同",color:"#009944",needsTo:true,
  stopsUrl:q=>API_BASE+"/bus/keihanbus/stops?q="+encodeURIComponent(q),
  approachUrl:(s,to)=>API_BASE+"/bus/keihanbus/approach?from="+
   encodeURIComponent(s)+"&to="+encodeURIComponent(to)}];
/* 会社名はバッジ等では4文字までの短縮名で出す（正式名はtitle属性）。
   接近情報の会社名文字列（共同運行便など）も名前照合で短縮する。 */
function busCompanyShort(idOrName){
 if(!idOrName)return"";
 const byId=BUS_COMPANIES.find(c=>c.id===idOrName);
 if(byId)return byId.short||byId.name;
 const name=String(idOrName).trim();
 const byName=BUS_COMPANIES.find(c=>c.name===name||c.short===name||
  c.name.split("・").includes(name));
 if(byName)return byName.short||byName.name;
 const alias={"西東京バス":"西東京","京成トランジットバス":"京成Ｔ",
  "神奈川中央交通":"神奈中","国際興業":"国際興業",
  "一畑バス":"一畑","松江市営バス":"松江市営",
  "両備バス":"両備","岡電バス":"岡電","中鉄バス":"中鉄",
  "神姫バス株式会社":"神姫","神戸市交通局":"神戸市営","山陽バス":"山陽",
  "琉球バス交通":"琉球","那覇バス":"那覇","東陽バス":"東陽",
  "大分交通":"大分交通","亀の井バス":"亀の井",
  "京阪京都交通":"京阪京都","京都京阪バス":"京都京阪","江若交通":"江若"};
 if(alias[name])return alias[name];
 const stripped=name.replace(/^(株式会社|有限会社)/,"")
  .replace(/(バス|交通|自動車)$/,"");
 return [...stripped].length<=4?stripped:[...stripped].slice(0,4).join("");}
function busCompanyBadgeHtml(idOrName){
 const c=BUS_COMPANIES.find(x=>x.id===idOrName||x.name===idOrName);
 const full=c?c.name:String(idOrName||"");
 return `<span class="bus-company-badge" title="${esc(full)}">${esc(busCompanyShort(idOrName))}</span>`;}
let busQuery="",busStop="",busStopCode="",busStopCompany="",busApproach=null,
 busStopHits=null,busLoading=false,busLoadingKind="",busError="",busFailedCompanies=[],
 busToQuery="",busToStop="",busToCode="",busToHits=null;
let busFavorites=store.get("busFavorites",[]);
function busFavKey(f){return f.company+"|"+f.stop;}
/* バス停検索は前方一致または後方一致のみ。各社の検索APIは読み仮名や
   部分一致で無関係な停留所も返す（「南中学校前」検索で「東」「旭駅」
   等が混ざっていた）ため、表示側で一致するものだけに絞る。 */
/* 英数字・カタカナの全角/半角は入力・停留所名のどちらでも吸収する。
   照合はNFKC正規化（全角英数字→半角、半角カナ→全角）＋英字大小無視。
   ただし各社の検索API自体は表記ゆれを吸収しないことが多い
   （半角カナや半角数字では候補が返らない会社を実測）ため、
   検索語の表記ゆれを複数送って結果を統合する。 */
function busNormText(x){
 return String(x||"").normalize("NFKC").replace(/[\s　]/g,"").toLowerCase();}
function busStopMatches(q,stop){
 const nq=busNormText(q),ns=busNormText(stop);
 return !!nq&&(ns.startsWith(nq)||ns.endsWith(nq));}
const BUS_HALF_KANA={"ァ":"ｧ","ィ":"ｨ","ゥ":"ｩ","ェ":"ｪ","ォ":"ｫ",
 "ャ":"ｬ","ュ":"ｭ","ョ":"ｮ","ッ":"ｯ","ー":"ｰ","ア":"ｱ","イ":"ｲ","ウ":"ｳ",
 "エ":"ｴ","オ":"ｵ","カ":"ｶ","キ":"ｷ","ク":"ｸ","ケ":"ｹ","コ":"ｺ","サ":"ｻ",
 "シ":"ｼ","ス":"ｽ","セ":"ｾ","ソ":"ｿ","タ":"ﾀ","チ":"ﾁ","ツ":"ﾂ","テ":"ﾃ",
 "ト":"ﾄ","ナ":"ﾅ","ニ":"ﾆ","ヌ":"ﾇ","ネ":"ﾈ","ノ":"ﾉ","ハ":"ﾊ","ヒ":"ﾋ",
 "フ":"ﾌ","ヘ":"ﾍ","ホ":"ﾎ","マ":"ﾏ","ミ":"ﾐ","ム":"ﾑ","メ":"ﾒ","モ":"ﾓ",
 "ヤ":"ﾔ","ユ":"ﾕ","ヨ":"ﾖ","ラ":"ﾗ","リ":"ﾘ","ル":"ﾙ","レ":"ﾚ","ロ":"ﾛ",
 "ワ":"ﾜ","ヲ":"ｦ","ン":"ﾝ","・":"･","ガ":"ｶﾞ","ギ":"ｷﾞ","グ":"ｸﾞ","ゲ":"ｹﾞ",
 "ゴ":"ｺﾞ","ザ":"ｻﾞ","ジ":"ｼﾞ","ズ":"ｽﾞ","ゼ":"ｾﾞ","ゾ":"ｿﾞ","ダ":"ﾀﾞ",
 "ヂ":"ﾁﾞ","ヅ":"ﾂﾞ","デ":"ﾃﾞ","ド":"ﾄﾞ","バ":"ﾊﾞ","ビ":"ﾋﾞ","ブ":"ﾌﾞ",
 "ベ":"ﾍﾞ","ボ":"ﾎﾞ","パ":"ﾊﾟ","ピ":"ﾋﾟ","プ":"ﾌﾟ","ペ":"ﾍﾟ","ポ":"ﾎﾟ",
 "ヴ":"ｳﾞ"};
function busQueryVariants(q){
 const raw=String(q||"").trim();
 const nfkc=raw.normalize("NFKC");
 const fullAlnum=s=>s.replace(/[!-~]/g,
  ch=>String.fromCharCode(ch.charCodeAt(0)+0xFEE0));
 const halfKana=s=>[...s].map(ch=>BUS_HALF_KANA[ch]||ch).join("");
 const forms=[nfkc];
 if(/[ァ-ヶー・]/.test(nfkc))forms.push(halfKana(nfkc));
 if(/[!-~]/.test(nfkc))forms.push(fullAlnum(nfkc));
 if(/[a-z]/.test(nfkc))forms.push(nfkc.toUpperCase(),
  fullAlnum(nfkc.toUpperCase()));
 forms.push(raw);
 return [...new Set(forms)].filter(Boolean);}
async function busSearchStops(companyId,q){
 const c=BUS_COMPANIES.find(x=>x.id===companyId);
 const variants=busQueryVariants(q);
 const results=await Promise.all(variants.map(async v=>{
  try{const d=await genFetchJson(c.stopsUrl(v));return d.stops||[];}
  catch(e){return null;}}));
 if(results.every(r=>r===null))throw new Error("bus stops search failed");
 const seen=new Set(),out=[];
 for(const stops of results){
  if(!stops)continue;
  for(const s of stops){
   const h=typeof s==="string"
    ?{company:companyId,stop:s,code:s}
    :{company:companyId,stop:s.name,code:s.code};
   const key=h.code+"|"+h.stop;
   if(seen.has(key)||!busStopMatches(q,h.stop))continue;
   seen.add(key);out.push(h);}}
 return out;}
/* 収録会社が増えたため、全社一斉取得は同時実行数を制限する。
   ブラウザの同一ホスト接続数でキュー待ちし、タイムアウトで
   失敗扱いになるのを防ぐ。 */
async function busPool(items,limit,fn){
 const out=new Array(items.length);let next=0;
 await Promise.all(Array.from({length:Math.min(limit,items.length)},
  async()=>{while(next<items.length){const i=next++;out[i]=await fn(items[i]);}}));
 return out;}
/* 接近情報は乗車バス停を持つ会社だけに問い合わせる（共同運行・
   同区間他社の同時表示は維持しつつ、無関係な全社取得を避ける）。
   候補会社はバス停検索結果の完全一致から決め、お気に入り等の
   直接表示では一度だけ全社検索してキャッシュする。 */
const busCandidateCache={};
async function busCandidateCompanies(stop,selectedId){
 if(busCandidateCache[stop])return busCandidateCache[stop];
 let ids=[];
 if(busStopHits&&busStopHits.some(h=>h.stop===stop)){
  ids=[...new Set(busStopHits.filter(h=>h.stop===stop)
   .map(h=>h.company))];
 }else{
  const perCompany=await busPool(
   BUS_COMPANIES.filter(c=>c.needsTo),8,async c=>{
    try{const hits=await busSearchStops(c.id,stop);
     return hits.some(h=>h.stop===stop)?c.id:null;}
    catch(e){return null;}});
  ids=perCompany.filter(Boolean);}
 if(selectedId&&!ids.includes(selectedId))ids.push(selectedId);
 busCandidateCache[stop]=ids;
 return ids;}
async function busSearch(q){return withBusy("バス停を検索しています…",()=>busSearchInner(q));}
async function busSearchInner(q){
 const startedAt=Date.now();
 busQuery=q;busLoading=true;busLoadingKind="search";busError="";busApproach=null;busStop="";
 busToStop="";busToHits=null;
 renderBus(true);
 try{
  let failCount=0;
  const perCompany=await busPool(BUS_COMPANIES,8,async c=>{
   try{return await busSearchStops(c.id,q);}
   catch(e){failCount++;return[];/* 1社の失敗で全体を落とさない */}});
  if(failCount>=BUS_COMPANIES.length)throw new Error("all companies failed");
  const hits=perCompany.flat();
  /* 表示は上位10件に絞るため、完全一致→前方一致→後方一致の順に並べる */
  const nq=busNormText(q);
  const rank=h=>busNormText(h.stop)===nq?0
   :busNormText(h.stop).startsWith(nq)?1:2;
  hits.sort((a,b)=>rank(a)-rank(b)||a.stop.length-b.stop.length||
   a.stop.localeCompare(b.stop,"ja"));
  busStopHits=hits;
 }catch(e){busError="バス停を取得できませんでした。時間をおいて再度お試しください。";busStopHits=[];}
 busLoading=false;busLoadingKind="";renderBus(true);scrollBusHits("busHits",startedAt);}
async function busOpenStop(company,stop,code,toStop,toCode,opts){
 const silent=!!opts?.silent;
 const startedAt=Date.now();
 busStop=stop;busStopCode=code||stop;busStopCompany=company;
 busToStop=toStop||"";busToCode=toCode||"";
 busToHits=null;busToQuery=busToStop;
 const c=BUS_COMPANIES.find(x=>x.id===company);
 if(c?.needsTo&&!busToCode){busApproach=null;busError="";renderBus(true);
  /* 次は降車バス停の検索欄。検索結果一覧の下にあるため寄せる */
  scrollToNext($("pane-bus"),"[data-bus-to-title]",startedAt);return;}
 busLoading=true;busLoadingKind="approach";busError="";
 if(!silent)busApproach=null;
 renderBus(true);
 const endApproachBusy=silent?()=>{}:beginBusy("バス接近情報を読み込んでいます…");
 /* 接近情報の見出しを先に見せる。取得完了後の再描画で位置が
    ずれる場合があるため、完了時にも寄せ直す（手動スクロール時は除く）。 */
 if(!silent)scrollToNext($("pane-bus"),"[data-bus-approach-title]",startedAt);
 try{
  if(c?.needsTo){
   /* 別会社・別系統でも同じ区間を行くバスをまとめて表示する。
      乗車・降車バス停名で全社を横断検索して接近順にマージする。 */
   busFailedCompanies=[];
   const candidateIds=await busCandidateCompanies(stop,company);
   const candidates=BUS_COMPANIES.filter(
    x=>x.needsTo&&candidateIds.includes(x.id));
   const perCompany=await busPool(candidates,8,async cc=>{
     try{
      const d=await genFetchJson(cc.approachUrl(stop,busToStop));
      return (d.buses||[]).map(b=>({...b,companyId:cc.id}));
     }catch(e){busFailedCompanies.push(cc.short||cc.name);
      return[];/* 1社の失敗で全体を落とさない。ただし無言で欠けさせず注記する */}});
   const all=perCompany.flat();
   const seen=new Set();
   busApproach=all.filter(b=>{
    const key=[b.company,b.route,b.dest,b.depTime,b.note].join("|");
    if(seen.has(key))return false;seen.add(key);return true;});
   busApproach.sort((a,b)=>
    (a.minutes??a.stopsAway??99)-(b.minutes??b.stopsAway??99)||
    String(a.depTime||"").localeCompare(String(b.depTime||"")));
  }else{
   /* 共同運行: 同名停留所を持つ全会社の接近情報をまとめて表示する */
   const all=[];
   for(const cc of BUS_COMPANIES.filter(x=>!x.needsTo)){
    try{
     const d=await genFetchJson(cc.approachUrl(stop));
     for(const b of d.buses||[])all.push({...b,companyId:cc.id});}
    catch(e){/* 1社の失敗で全体を落とさない */}}
   all.sort((a,b)=>(a.stopsAway??99)-(b.stopsAway??99));
   busApproach=all;}
 }catch(e){busError="接近情報を取得できませんでした。";busApproach=[];}
 finally{endApproachBusy();}
 busLoading=false;busLoadingKind="";renderBus(true);
 if(!silent)scrollToNext($("pane-bus"),"[data-bus-approach-title]",startedAt);}
async function busSearchTo(q){return withBusy("降車バス停を検索しています…",()=>busSearchToInner(q));}
async function busSearchToInner(q){
 const startedAt=Date.now();
 busToQuery=q;busLoading=true;busLoadingKind="to";busError="";renderBus(true);
 try{busToHits=await busSearchStops(busStopCompany,q);}
 catch(e){busError="降車バス停を取得できませんでした。";busToHits=null;}
 busLoading=false;busLoadingKind="";renderBus(true);scrollToNext($("pane-bus"),"[data-bus-to-title]",startedAt);}
/* 検索後は検索結果の先頭へスクロール移動する（結果は10件・最上部表示）。
   scrollIntoViewはページ全体も動かし得るため、ペイン内スクロールに統一し
   スクロール保持タイマーとの競合も止める。 */
function scrollBusHits(id,startedAt){
 scrollToNext($("pane-bus"),"#"+id,startedAt);}
function openBusForStation(name){
 if(!name)return;
 setView("bus");
 busSearch(name);}
function busApproachLabel(b){
 if(b.minutes!=null)return b.minutes<=0?"まもなく到着":"あと約"+b.minutes+"分";
 if(b.stopsAway===1)return "まもなく";
 if(b.stopsAway>1)return b.stopsAway+"個前の停留所";
 return "接近中";}
function renderBus(keepScroll=true){
 const pane=$("pane-bus");if(!pane)return;
 const _scroll=paneScrollCapture(pane,keepScroll);
 const favHtml=busFavorites.length?`<p class="section-title">★ お気に入りバス停</p>
  <div class="bus-favs">${busFavorites.map((f,i)=>`
   <div class="bus-fav">
    <button class="bus-fav-main" data-bus-fav="${i}">
     ${busCompanyBadgeHtml(f.company)}
     <span>${esc(f.stop)}${f.toStop?" → "+esc(f.toStop):""}</span></button>
    <button class="bus-fav-btn" data-bus-fav-up="${i}" aria-label="上へ移動">↑</button>
    <button class="bus-fav-btn" data-bus-fav-down="${i}" aria-label="下へ移動">↓</button>
    <button class="bus-fav-btn" data-bus-fav-del="${i}" aria-label="削除">×</button>
   </div>`).join("")}</div>`:"";
 const hitsHtml=busStopHits==null?"":busStopHits.length?
  `<p class="section-title" id="busHits">バス停（${busStopHits.length>10
    ?`全${busStopHits.length}件中10件`:`${busStopHits.length}件`}）</p>
   <div class="bus-stop-list">${busStopHits.slice(0,10).map((h,i)=>`
    <button class="bus-stop-item" data-bus-stop="${i}">
     ${busCompanyBadgeHtml(h.company)}
     <span>${esc(h.stop)}</span></button>`).join("")}</div>`
  :`<p class="empty" id="busHits">「${esc(busQuery)}」に一致するバス停がありません。</p>`;
 const isFav=busStop&&busFavorites.some(f=>f.company===busStopCompany&&f.stop===busStop&&(f.toStop||"")===busToStop);
 const needsTo=BUS_COMPANIES.find(c=>c.id===busStopCompany)?.needsTo;
 const toHtml=(busStop&&needsTo)?`
  <p class="section-title" data-bus-to-title>${busToStop?`降車バス停: ${esc(busToStop)}（変更する場合は再検索）`:`${esc(busStop)} から乗車 → 降車バス停を指定`}</p>
  <div class="bus-search">
   <input id="busToQuery" type="search" value="${esc(busToQuery)}"
    placeholder="降車バス停名で検索" aria-label="降車バス停名">
   <button class="chip" data-bus-to-search aria-pressed="true">検索</button>
  </div>
  ${busLoading&&busLoadingKind==="to"?`<p class="loading loading-inline" role="status">降車バス停を検索しています…</p>`:""}
  ${busError&&busLoadingKind!=="approach"?`<p class="empty">${esc(busError)}</p>`:""}
  ${busToHits==null?"":busToHits.length?
   `<div class="bus-stop-list" id="busToHits">${busToHits.slice(0,10).map((h,i)=>`
     <button class="bus-stop-item" data-bus-to-stop="${i}"><span>${esc(h.stop)}</span></button>`).join("")}</div>`
   :`<p class="empty" id="busToHits">一致する降車バス停がありません。</p>`}`:"";
 const approachHtml=(!busStop||(needsTo&&!busToCode))?"":`
  <p class="section-title bus-approach-title" data-bus-approach-title><span>${esc(busStop)}${busToStop?" → "+esc(busToStop):""} の接近情報</span>
   <button class="chip bus-fav-toggle" data-bus-fav-toggle aria-pressed="${isFav?"true":"false"}">${isFav?"★ お気に入り登録済み":"☆ お気に入りに追加"}</button>
   ${needsTo&&busToStop?`<button class="chip" data-bus-to-change>降車を変更</button>`:""}
   <button class="chip" data-bus-reload>再読み込み</button></p>
  ${busLoading&&busLoadingKind==="approach"?`<p class="loading loading-inline" role="status">バス接近情報を読み込んでいます…</p>`:""}
  ${busApproach==null?"":busApproach.length?
   `<div class="bus-approach-list">${busApproach.map(b=>`
     <div class="bus-approach-card">
      <div class="bus-approach-main">
       <span class="bus-route">${esc(b.route||"")}</span>
       <span class="bus-dest">${esc(b.dest||"")}行</span>
       ${b.company||b.companyId?busCompanyBadgeHtml(b.company||b.companyId):""}
      </div>
      <div class="bus-approach-sub">
       <span class="bus-eta">${esc(b.note||busApproachLabel(b))}</span>
       ${b.via?`<span>${esc(b.via)}経由</span>`:""}
       ${b.fromStop?`<span>${esc(b.fromStop)}を通過</span>`:""}
       ${b.depTime?`<span>${esc(b.depTime)}発車予測</span>`:""}
       ${b.rideMinutes?`<span>所要約${b.rideMinutes}分</span>`:""}
       ${b.pole?`<span>${esc(b.pole)}</span>`:""}
       ${b.delay?`<span class="bus-delay">${b.delay}分遅れ</span>`:""}
       ${b.vehicle?`<span>車両 ${esc(b.vehicle)}</span>`:""}
      </div>
     </div>`).join("")}</div>`
   :busError?`<p class="empty">${esc(busError)}</p>`
   :`<p class="empty">接近中のバスはありません。</p>`}
  ${busApproach!=null&&busFailedCompanies.length?`<p class="notice" style="padding:4px 20px">${esc([...new Set(busFailedCompanies)].join("・"))}の接近情報は現在取得できませんでした（公式配信に接続できないため）。表示されていないバスがある場合があります。</p>`:""}`;
 pane.innerHTML=`<div class="home-wrap">
  <h2 class="home-title">バス接近情報</h2>
  <p class="home-sub">公式バスロケーションから、バス停への接近を表示します。別会社・別系統でも同じ区間を行くバスをまとめて表示します。</p>
  <div class="bus-search">
   <input id="busQuery" type="search" value="${esc(busQuery)}"
    placeholder="バス停名で検索（例: 渋谷駅前）" aria-label="バス停名">
   <button class="chip" data-bus-search aria-pressed="true">検索</button>
  </div>
  ${busLoading&&busLoadingKind==="search"?`<p class="loading" role="status">バス停を検索しています…</p>`:""}
  ${busError?`<p class="empty">${esc(busError)}</p>`:""}
  ${/* 検索結果は10件に絞って一番上（検索欄の直下）に出す。
       バス接近情報も現在地セクションより上に出し、現在地は下に置く。 */hitsHtml}
  ${toHtml}
  ${approachHtml}
  ${favHtml}
  ${nearbyHtml()}
  <p class="notice" style="padding:16px 20px">出典・収録会社は「もっと見る」の「データの出典」をご覧ください。</p>
 </div>`;
 bindNearby(pane);
 const input=pane.querySelector("#busQuery");
 const doSearch=()=>busSearch(input.value.trim());
 pane.querySelector("[data-bus-search]").onclick=doSearch;
 input.onkeydown=e=>{if(e.key==="Enter")doSearch();};
 pane.querySelectorAll("[data-bus-stop]").forEach(b=>b.onclick=()=>{
  const h=busStopHits[+b.dataset.busStop];if(h)busOpenStop(h.company,h.stop,h.code);});
 const toInput=pane.querySelector("#busToQuery");
 if(toInput){
  const doTo=()=>busSearchTo(toInput.value.trim());
  pane.querySelector("[data-bus-to-search]").onclick=doTo;
  toInput.onkeydown=e=>{if(e.key==="Enter")doTo();};}
 pane.querySelectorAll("[data-bus-to-stop]").forEach(b=>b.onclick=()=>{
  const h=busToHits[+b.dataset.busToStop];
  if(h)busOpenStop(busStopCompany,busStop,busStopCode,h.stop,h.code);});
 pane.querySelectorAll("[data-bus-fav]").forEach(b=>b.onclick=()=>{
  const f=busFavorites[+b.dataset.busFav];
  if(f)busOpenStop(f.company,f.stop,f.code,f.toStop,f.toCode);});
 const toChangeBtn=pane.querySelector("[data-bus-to-change]");
 if(toChangeBtn)toChangeBtn.onclick=()=>{
  busApproach=null;busToHits=null;busError="";renderBus(true);
  scrollToNext(pane,"[data-bus-to-title]",Date.now());};
 const reloadBtn=pane.querySelector("[data-bus-reload]");
 if(reloadBtn)reloadBtn.onclick=()=>
  busOpenStop(busStopCompany,busStop,busStopCode,busToStop,busToCode);
 const saveFavs=()=>{store.set("busFavorites",busFavorites);renderBus(true);};
 pane.querySelectorAll("[data-bus-fav-del]").forEach(b=>b.onclick=()=>{
  busFavorites.splice(+b.dataset.busFavDel,1);saveFavs();});
 pane.querySelectorAll("[data-bus-fav-up]").forEach(b=>b.onclick=()=>{
  const i=+b.dataset.busFavUp;if(i>0){
   [busFavorites[i-1],busFavorites[i]]=[busFavorites[i],busFavorites[i-1]];saveFavs();}});
 pane.querySelectorAll("[data-bus-fav-down]").forEach(b=>b.onclick=()=>{
  const i=+b.dataset.busFavDown;if(i<busFavorites.length-1){
   [busFavorites[i+1],busFavorites[i]]=[busFavorites[i],busFavorites[i+1]];saveFavs();}});
 const tog=pane.querySelector("[data-bus-fav-toggle]");
 if(tog)tog.onclick=()=>{
  if(isFav)busFavorites=busFavorites.filter(f=>!(f.company===busStopCompany&&f.stop===busStop&&(f.toStop||"")===busToStop));
  else busFavorites.push({company:busStopCompany,stop:busStop,code:busStopCode,
   toStop:busToStop,toCode:busToCode});
  saveFavs();};
 paneScrollRestore(pane,_scroll);}

/* ===== 京王 ===== */
const KEIO_BASE="https://i.opentidkeio.jp";
const KEIO_TYPES={1:"特急",2:"急行",3:"快速",5:"区間急行",6:"各駅停車",9:"京王ライナー",10:"臨時",11:"Mt.TAKAO",99:"複数"};
const KEIO_NUMBERING={"001":"KO-01","033":"KO-01","034":"KO-02","035":"KO-03","002":"KO-04","003":"KO-05","004":"KO-06","005":"KO-07","006":"KO-08","007":"KO-09","008":"KO-10","009":"KO-11","010":"KO-12","011":"KO-13","012":"KO-14","013":"KO-15","014":"KO-16","015":"KO-17","016":"KO-18","017":"KO-19","018":"KO-20","019":"KO-21","020":"KO-22","021":"KO-23","022":"KO-24","023":"KO-25","024":"KO-26","025":"KO-27","026":"KO-28","027":"KO-29","028":"KO-30","029":"KO-31","030":"KO-32","031":"KO-33","032":"KO-34","044":"KO-35","045":"KO-36","046":"KO-37","047":"KO-38","048":"KO-39","049":"KO-40","050":"KO-41","051":"KO-42","052":"KO-43","053":"KO-44","054":"KO-45","036":"KO-46","037":"KO-47","038":"KO-48","039":"KO-49","040":"KO-50","041":"KO-51","042":"KO-52","043":"KO-53"};
function keioRange(a,b){const r=[];for(let i=a;i<=b;i++)r.push(String(i).padStart(3,"0"));return r;}
const KEIO_LINES=[
 {id:"keio",name:"京王線",stations:keioRange(1,32),downLabel:"京王八王子方面",upLabel:"新宿方面"},
 {id:"sagamihara",name:"相模原線",stations:["016",...keioRange(44,54)],downLabel:"橋本方面",upLabel:"調布・新宿方面"},
 {id:"inokashira",name:"井の頭線",color:"#00418e",stations:keioRange(81,97),downLabel:"吉祥寺方面",upLabel:"渋谷方面"},
 {id:"takao",name:"高尾線",stations:["031",...keioRange(38,43)],downLabel:"高尾山口方面",upLabel:"北野・新宿方面"},
 {id:"keibajo",name:"競馬場線",stations:["021","036"],downLabel:"府中競馬正門前方面",upLabel:"東府中・新宿方面"},
 {id:"dobutsuen",name:"動物園線",stations:["027","037"],downLabel:"多摩動物公園方面",upLabel:"高幡不動・新宿方面"},
 {id:"shinjuku",name:"京王新線・都営新宿線",stations:[...Array.from({length:20},(_,i)=>"S"+String(21-i).padStart(2,"0")),"033","034","035",...keioRange(2,32)],downLabel:"京王八王子方面",upLabel:"本八幡方面"},
];
let keioLoaded=false,keioPos={},keioIkisaki={},keioTrains=[],keioUnkou="",keioUpdated=null;
let keioLine=store.get("keioLine","keio");
let selK=store.get("keioSel",{station:"016",dir:"down"});
let myStationsK=myStationStore.load("keio");
let keioDepart=[],keioDepartNote="",keioDepartExhaustive=false;
let keioToeiSupplement=[],keioToeiExhaustive=false;
/* 都営新宿線（京王新線画面の東側延長。S02新宿三丁目〜S21本八幡） */
const TOEI_STATIONS={S01:"新宿",S02:"新宿三丁目",S03:"曙橋",S04:"市ヶ谷",S05:"九段下",S06:"神保町",S07:"小川町",S08:"岩本町",S09:"馬喰横山",S10:"浜町",S11:"森下",S12:"菊川",S13:"住吉",S14:"西大島",S15:"大島",S16:"東大島",S17:"船堀",S18:"一之江",S19:"瑞江",S20:"篠崎",S21:"本八幡"};
const TOEI_COLOR="#b0c144",TOEI_DARK="#6d7d14";
let toeiTrains=[];
function toeiTrainIndex(t){
 // positions id: 奇数=駅(S01=1..S21=41)、偶数=駅間。画面indexはS21=0..S02=19、新線新宿=20
 const n=parseInt(t.id,10);if(isNaN(n)||n<3)return null;
 return 21-(n+1)/2;}
const diaCache=new Map();
function keioStation(code){
 if(TOEI_STATIONS[code])return{code,name:TOEI_STATIONS[code]};
 const p=keioPos["E"+code];
 return p?{code,name:p.name.replace("笹塚","笹塚")}:null;}
function keioNumberingImg(code){
 const imgs=window.NUMBERING_IMAGES||{};
 if(code>="081"&&code<="097")return imgs[`IN-${String(+code-80).padStart(2,"0")}`]||"";
 const n=KEIO_NUMBERING[code];
 return n?(imgs[n]||""):"";}
function keioNumberingCode(code){
 if(code>="081"&&code<="097")return "IN"+String(+code-80).padStart(2,"0");
 return (KEIO_NUMBERING[code]||"").replace("-","");}
function keioCodeByName(name){
 for(const k of Object.keys(keioPos||{})){
  if(k.startsWith("E")&&normStationName(keioPos[k].name)===normStationName(name))return k.slice(1);}
 return "";}
async function keioFetch(path){
 const r=await fetch(KEIO_BASE+path);
 if(!r.ok)throw new Error("京王API "+r.status);
 return r;}
async function loadKeioMasters(){
 try{
  const[pos,iki]=await Promise.all([
   keioFetch("/config/position.json?ver=2.20").then(r=>r.json()),
   keioFetch("/config/ikisaki.json?ver=2.20").then(r=>r.json())]);
  keioPos={};for(const p of pos.pos)keioPos[p.ID]=p;
  keioIkisaki={};for(const i of iki.ikisaki)keioIkisaki[i.code]=i.name.replace("笹塚","笹塚");
  keioLoaded=true;
 }catch(e){snack("京王マスタ取得失敗: "+e.message);}}
async function refreshKeio(){
 if(!keioLoaded)await loadKeioMasters();
 const [traffic,unkou]=await Promise.all([
  keioFetch(`/data/traffic_info.json?ts=${Date.now()}`).then(r=>r.json()),
  keioFetch("/unkouinf/unkou_pub.csv").then(r=>r.text()).catch(()=>keioUnkou)]);
 keioTrains=[];
 for(const group of[...(traffic.TS||[]),...(traffic.TB||[])]){
  for(const ps of group.ps||[]){
   if(["4","7","8"].includes(ps.sy)||["4","7","8"].includes(ps.sy_tr))continue;
   keioTrains.push({posId:group.id,code:(ps.tr||"").trim(),sy:ps.sy,syTr:ps.sy_tr,
    up:ps.ki==="0",bs:ps.bs,delay:parseInt(ps.dl||"0",10)||0,
    ik:ps.ik,ikTr:ps.ik_tr,cars:ps.sr,inf:ps.inf||""});}}
 if(keioLine==="shinjuku"||String(selK.station).startsWith("S")){
  try{
   const td=await fetch(API_BASE+"/toei/train/3").then(r=>{if(!r.ok)throw new Error(r.status);return r.json();});
   toeiTrains=(td.trains||[]).map(t=>({no:t.no,type:normalizeTypeName(t.type)||"各駅停車",
    up:t.direction==="right",id:t.id,delay:parseInt(t.delay_minutes||"0",10)||0,
    dest:t.destination||"",from:t.departure||""}));
  }catch(e){toeiTrains=[];/* 都営取得失敗時は京王区間のみ表示 */}}
 const dt=traffic.up?.[0]?.dt?.[0];
 keioUpdated=dt?`${dt.hh}:${dt.mm}:${dt.ss}`:null;
 const m=unkou.match(/"([^"]+)"/);
 keioUnkou=m?m[1]:"";
 await buildKeioDepart();}
function keioLineDef(){return KEIO_LINES.find(l=>l.id===keioLine)||KEIO_LINES[0];}
function keioLineColor(){return keioLineDef().color||"#e6007e";}
function keioTrainIndex(t,line){
 const list=line.stations;
 if(t.posId.startsWith("E")){
  const i=list.indexOf(t.posId.slice(1));return i<0?null:i;}
 const p=keioPos[t.posId];if(!p)return null;
 const[a,b]=p.name.replace(/笹塚/g,"笹塚").split("～");
 const nameToCode={};
 for(const code of list){const s=keioStation(code);if(s)nameToCode[s.name]=code;}
 const ia=list.indexOf(nameToCode[a]),ib=list.indexOf(nameToCode[b]);
 if(ia<0||ib<0)return null;
 return(ia+ib)/2;}
function keioDest(t){
 if(t.destOverride)return formalDest(t.destOverride);
 // ik は方面コード（300/400/500番台＝「○○方面」）の場合があるため、
 // 具体駅を示す ik_tr（変更後・最終行先）を優先し、方面しか無い場合のみ方面表示にする
 const isDirection=c=>{const n=parseInt(c,10);return isNaN(n)||n===0||n===999||(n>=300&&n<=306)||(n>=400&&n<=403)||(n>=500&&n<=502);};
 const code=!isDirection(t.ikTr)&&keioIkisaki[t.ikTr]?t.ikTr
   :!isDirection(t.ik)&&keioIkisaki[t.ik]?t.ik
   :(keioIkisaki[t.ik]?t.ik:t.ikTr);
 const name=keioIkisaki[code]||"";
 return name.replace("京王線新宿","新宿");}
async function fetchDia(t){
 const line=keioLineDef();
 let code=t.code;
 if(line.id==="inokashira"&&code.startsWith("0"))code=code.slice(1);
 if(diaCache.has(code))return diaCache.get(code);
 try{
  const d=await keioFetch(`/dia/${encodeURIComponent(code)}.json?ts=${Date.now()}`).then(r=>r.json());
  diaCache.set(code,d.dy||[]);return d.dy||[];
 }catch(e){diaCache.set(code,[]);return[];}}
function timeToMin(hhmm){
 if(!hhmm)return null;
 const[h,m]=hhmm.split(":").map(Number);
 let v=h*60+m;if(v<240)v+=1440;return v;}
async function buildKeioDepart(){
 keioDepartExhaustive=false;
 if(String(selK.station).startsWith("S")){
  /* 都営新宿線区間: 都営側の駅時刻表補完（メトロ時刻表API）を流用する。
     京王 dir up=本八幡方面=都営down、down=京王八王子方面=都営up */
  keioDepart=[];keioToeiSupplement=[];keioToeiExhaustive=false;
  try{
   const tl=TOEI_LINES.find(l=>l.id===3);
   const lineObj={id:tl.id,stations:tl.stations.map(x=>[x[0],x[0],x[1]])};
   const station=lineObj.stations.find(x=>x[0]===selK.station);
   if(station){
    const entries=await fetchTimetableSupplement("toei",lineObj,station,
     selK.dir==="up"?"down":"up");
    keioToeiSupplement=[...entries];
    keioToeiExhaustive=!!entries.exhaustive;}
  }catch(e){/* 補完失敗時は在線のみ */}
  keioDepartNote=keioToeiSupplement.length?""
   :"都営新宿線区間は在線列車の接近順で表示しています。";
  return;}
 const line=keioLineDef();
 const stIdx=line.stations.indexOf(selK.station);
 const now=new Date();let nowMin=now.getHours()*60+now.getMinutes();if(nowMin<240)nowMin+=1440;
 const candidates=keioTrains
  .filter(t=>t.up===(selK.dir==="up"))
  .map(t=>({t,idx:keioTrainIndex(t,line)}))
  .filter(x=>x.idx!=null&&(selK.dir==="down"?x.idx<=stIdx+0.01:x.idx>=stIdx-0.01))
  .sort((a,b)=>selK.dir==="down"?b.idx-a.idx:a.idx-b.idx)
  .slice(0,36);
 const results=[];
 await Promise.all(candidates.map(async({t})=>{
  const dia=await fetchDia(t);
  const entry=dia.find(e=>String(+e.st)===String(+selK.station)&&e.pa==="1"&&e.ht);
  if(!entry)return;
  const di=dia.indexOf(entry);
  if(!dia.slice(di+1).some(e=>e.pa==="1"))return; /* 当駅終着は発車案内に出さない */
  const dep=timeToMin(entry.ht);
  if(dep==null||dep+t.delay<nowMin-2)return;
  results.push({t,entry,dep,dia});}));
 results.sort((a,b)=>(a.dep+a.t.delay)-(b.dep+b.t.delay));
 /* NAVITIME時刻表JSONで始発・未出発列車を補完し40本に近づける */
 if(results.length<40){
  try{
   const stName=keioStation(selK.station)?.name||"";
   const hit=KEIO_NAVITIME[stName];
   if(hit){
    let navLine=hit[1];
    if(selK.dir==="up"&&[3,4,5,6].includes(navLine))navLine=1;
    if(line.id==="shinjuku")navLine=2;
    const navDir=navLine===2?(selK.dir==="down"?0:1):(selK.dir==="down"?1:0);
    const json=await genFetchJson(
     `${API_BASE}/navitime/timetable/keio/${hit[0]}/${navLine}/${navDir}?target=${timetableTarget()}`);
    const entries=futureTimetableEntries(parseNavitimeTimetable(json,true),stName);
    const have=new Set(results.map(x=>normTrainNo("keio",x.t.code)).filter(Boolean));
    const syByType={"特急":1,"急行":2,"快速":3,"区間急行":5,"各駅停車":6,"京王ライナー":9,"臨時":10,"Mt.TAKAO":11};
    for(const e of entries){
     if(results.length>=40)break;
     if(e.no&&have.has(normTrainNo("keio",e.no)))continue;
     if(results.some(x=>Math.min(Math.abs(x.dep-genTimeMin(e.time)),
        Math.abs((x.dep+(x.t.delay||0))-genTimeMin(e.time)))<=3
        &&destsEquivalent(keioDest(x.t),e.dest)
        &&typesEquivalent(KEIO_TYPES[x.t.sy]||"",e.type)))continue;
     results.push({t:{code:e.no,sy:syByType[e.type]||6,delay:0,cars:"",inf:e.guide||"",
       destOverride:e.dest,up:selK.dir==="up",posId:""},
      entry:{ht:e.time},dep:genTimeMin(e.time),dia:[],supplement:true,platform:e.platform});
     if(e.no)have.add(normTrainNo("keio",e.no));}
    results.sort((a,b)=>(a.dep+(a.t.delay||0))-(b.dep+(b.t.delay||0)));
    /* 時刻表の今後の列車を40本上限で切らずに全部処理できたら終電まで網羅 */
    keioDepartExhaustive=results.length<40;}
  }catch(e){/* 補完失敗時は在線のみ */}}
 keioDepart=results.slice(0,40);
 keioDepartNote="";}
function keioBanner(){
 if(!keioUnkou||/平常/.test(keioUnkou))return"";
 return `<button class="banner yellow" id="keioBannerBtn">運行情報あり</button>`;}
async function loadKeioStops(t){
 const dia=await fetchDia(t);
 let start=dia.findIndex(e=>String(+e.st)===String(+selK.station));
 if(start<0)start=0;
 return dia.slice(start).map((e,i)=>{
  const kc=keioCodeByName(e.sn);
  const knum={numCode:kc?keioNumberingCode(kc):"",numColor:keioLineColor(),numImg:kc?keioNumberingImg(kc):""};
  if(e.pa!=="1")return stopRowHtml({name:e.sn.replace("笹塚","笹塚"),passing:true,...knum});
  const sched=e.tt||e.ht;
  const v=timeToMin(sched);
  const est=v!=null&&t.delay?fmtTime((v+t.delay)*60):null;
  return stopRowHtml({name:e.sn.replace("笹塚","笹塚"),current:i===0,...knum,
   timeLabel:i===0?"発車予定":"到着予定",
   timeHtml:est?`<s>${esc(sched)}</s> <span class="est">${est}</span>`:esc(sched)});}).join("")
  +truncationNoticeHtml(dia[dia.length-1]?.sn?.replace("笹塚","笹塚"),keioDest(t));}
function toeiDepartCards(){
 const stIdx=21-parseInt(selK.station.slice(1),10);
 const live=toeiTrains.map(t=>({t,idx:toeiTrainIndex(t)}))
  .filter(x=>x.idx!=null&&x.t.up===(selK.dir==="up"))
  .filter(x=>selK.dir==="up"?x.idx>=stIdx-0.01:x.idx<=stIdx+0.01)
  .filter(x=>formalDest(x.t.dest)!==TOEI_STATIONS[selK.station]);
 const list=live.map(x=>({...x,
  depMin:jrNowMin()+Math.abs(x.idx-stIdx)*2+(x.t.delay||0)}));
 const haveNo=new Set(list.map(x=>normTrainNo("toei",x.t.no)).filter(Boolean));
 const used=new Set();
 for(const e of keioToeiSupplement){
  if(list.length>=40)break;
  if(e.no&&haveNo.has(normTrainNo("toei",e.no)))continue;
  const dupIdx=list.findIndex((x,xi)=>!used.has(xi)&&!x.supplement
   &&destsEquivalent(x.t.dest,e.dest)&&typesEquivalent(x.t.type,e.type)
   &&Math.abs(x.depMin-genTimeMin(e.time))<=3);
  if(dupIdx>=0){used.add(dupIdx);continue;}
  list.push({t:{no:e.no,type:e.type||"各駅停車",up:selK.dir==="up",
    delay:0,dest:e.dest,from:e.fromName==="__START__"?TOEI_STATIONS[selK.station]:""},
   idx:stIdx,depMin:genTimeMin(e.time),supplement:true,depTime:e.time});
  if(e.no)haveNo.add(normTrainNo("toei",e.no));}
 list.sort((a,b)=>a.depMin-b.depMin);
 const trimmed=list.slice(0,40);
 const line=keioLineDef();
 const finalFlags=(keioToeiExhaustive&&trimmed.length&&trimmed.length<40)
  ?finalTrainFlags(trimmed.map(x=>({dest:x.t.dest,depMin:x.depMin})),
    line.stations.map(c=>keioStation(c)?.name||c),
    line.stations.indexOf(selK.station),selK.dir==="up"?-1:1)
  :[];
 return trimmed.map(({t,idx,supplement,depTime},i)=>{
  const dist=Math.round(Math.abs(idx-stIdx));
  return departRowHtml({
   key:"t_"+t.no,badgeCls:"",badgeStyle:typeStyleCss(typeStyleFor("toei",displayTypeName(t.type),TOEI_COLOR)),
   typeHtml:typeNameHtml(t.type,typeStyleFor("toei",displayTypeName(t.type),TOEI_COLOR)),
   typeName:t.type,dest:t.dest,destNumHtml:destNumToei(t.dest,3),order:`${i+1}番目の列車`,
   timeHtml:supplement?`${esc(depTime)}<span class="suffix"> 発</span>`
    :dist===0?`停車中<span class="suffix"> 現在</span>`:`${dist}<span class="suffix"> 駅先</span>`,
   subHtml:`<span class="train-no">列車番号 ${esc(t.no)}</span>${t.delay?`<span class="delay-pill">+${t.delay}分</span>`:""}`,
   metaHtml:`<span>${t.from?esc(t.from)+"発":""}</span>`,
   guideHtml:guideHtml([
    finalFlags[i]?"最終列車です。":"",
    t.from?`${t.from}発です。`:""]),
   womenHtml:womenLinkHtml({op:"toei",lineName:"都営新宿線",type:t.type,dest:t.dest}),
   posHtml:supplement?"":posLineHtml(describePos(
    Array.from({length:21},(_,i)=>TOEI_STATIONS["S"+String(21-i).padStart(2,"0")]),
    idx,stIdx,t.up))});}).join("");}
function renderKeioDepart(keepScroll=true){
 const pane=$("pane-depart"),scroll=pane.scrollTop;keepPaneHeight(pane);
 const st=keioStation(selK.station),line=keioLineDef();
 const keioFinalFlags=(keioDepartExhaustive&&keioDepart.length&&keioDepart.length<40)
  ?finalTrainFlags(keioDepart.map(({t,dia,dep})=>({dest:keioDest(t),
     depMin:dep!=null?dep+(t.delay||0):null,
     passes:destName=>{
      const hit=(dia||[]).find(e=>genNormName(String(e.sn||"").replace("笹塚","笹塚"))
       ===genNormName(destName));
      return hit?hit.pa!=="1":null;}})),
    line.stations.map(c=>keioStation(c)?.name||c),
    line.stations.indexOf(selK.station),selK.dir==="up"?-1:1)
  :[];
 const cards=String(selK.station).startsWith("S")?toeiDepartCards():keioDepart.map(({t,entry,dia,supplement},i)=>{
  const di=(dia||[]).indexOf(entry);
  const nextStop=di>=0&&(dia||[])[di+1]&&(dia||[])[di+1].pa!=="1"?(dia||[]).slice(di+1).find(e=>e.pa==="1")?.sn?.replace("笹塚","笹塚"):"";
  const typeChange=t.syTr&&t.syTr!==t.sy&&KEIO_TYPES[t.syTr]
   ?`途中で${KEIO_TYPES[t.syTr]}になります。`:"";
  const destNow=keioIkisaki[t.ik]||"",destFinal=keioDest(t);
  const destChange=destNow&&destFinal&&destNow!==destFinal&&!/方面$/.test(destNow)
   ?`途中で${destFinal}行きになります。`:"";
  return departRowHtml({
  key:"k_"+t.code,badgeCls:"k"+t.sy,typeName:KEIO_TYPES[t.sy]||"",dest:keioDest(t),destNumHtml:destNumKeio(keioDest(t)),
  posHtml:supplement?"":posLineHtml(describePos(line.stations.map(c=>keioStation(c)?.name||c),
   keioTrainIndex(t,line),line.stations.indexOf(selK.station),t.up)),
  order:`${i+1}番目の列車`,
  timeHtml:`${esc(entry.ht)}<span class="suffix"> 発</span>`,
  subHtml:`<span class="train-no">列車番号 ${esc(t.code)}</span>${t.delay?`<span class="delay-pill">+${t.delay}分</span>`:""}`,
  metaHtml:`<span>${t.cars&&t.cars!=="0"?esc(t.cars)+"両":""}</span>`,
  womenHtml:womenLinkHtml({op:"keio",lineName:line.name,type:KEIO_TYPES[t.sy]||"",dest:keioDest(t),cars:t.cars}),
  guideHtml:guideHtml([keioFinalFlags[i]?"最終列車です。":"",
   nextStopGuide(nextStop),typeChange,destChange,t.inf])});}).join("");
 pane.innerHTML=`${operatorSwitchHtml()}${keioBanner()}
  ${transferChipsHtml()}
  <button class="card station-head" id="keioStationHead">
   ${keioNumberingImg(selK.station)?`<img class="num-img" src="${keioNumberingImg(selK.station)}" alt="">`
     :TOEI_STATIONS[selK.station]?numBadgeHtml(selK.station,TOEI_DARK):""}
   <span><span class="nm">${esc(st?.name||selK.station)}</span><br>
   <span class="dir">${line.name}・${selK.dir==="up"?"上り":"下り"}（${selK.dir==="up"?line.upLabel:line.downLabel}）</span></span>
   <span class="swap">${icon("swap_vert",24)}</span></button>
  ${muiHtml("chips",{value:selK.dir,extra:"駅を変更",
    options:[{value:"up",label:"上り・"+line.upLabel},{value:"down",label:"下り・"+line.downLabel},
     ...keioBranchChips(selK.station)]
    .filter(o=>!(st&&o.label.endsWith(st.name+"方面")))},
    v=>{if(v==="__extra")return setView("stations");
     if(String(v).startsWith("branch|")){
      const[,lineId,dir]=String(v).split("|");
      keioLine=lineId;store.set("keioLine",keioLine);
      return selectKeio(selK.station,dir);}
     selectKeio(selK.station,v);})}
  ${keioUpdated?`<p class="updated">${keioUpdated} 更新</p>`:""}
  <div class="depart-list">${cards||`<p class="empty">表示できる発車列車がありません。</p>`}
   ${noteDetailsHtml(keioDepartNote)}</div>`;
 bindOperatorSwitch(pane);
 bindDepartToggles(pane,key=>{
  if(key.startsWith("t_")){
   const t=toeiTrains.find(x=>x.no===key.slice(2));
   if(t)toggleDepart(key,async()=>toeiStopsHtml(t));return;}
  const t=keioTrains.find(x=>x.code===key.slice(2))
   ||keioDepart.find(x=>x.t.code===key.slice(2))?.t;
  if(t)toggleDepart(key,()=>loadKeioStops(t));});
 const _kb=$("keioBannerBtn");if(_kb)_kb.onclick=()=>openDialog(`<div class="dialog-head"><h2>運行情報</h2></div>
  <div class="dialog-body">${esc(keioUnkou||"情報がありません")}</div>
  <div class="dialog-actions"><button class="btn-text" onclick="closeDialog()">閉じる</button></div>`);
 $("keioStationHead").onclick=()=>selectKeio(selK.station,selK.dir==="up"?"down":"up");
 if(keepScroll)restoreScroll(pane,scroll);}
/* 京王の分岐駅では別支線の方面もチップで選べるようにする */
function keioBranchChips(code){
 const map={
  "002":[["shinjuku","up","京王新線・都営新宿線方面"]],
  "004":[["inokashira","up","渋谷方面"],["inokashira","down","吉祥寺方面"],
         ["keio","up","新宿方面"],["keio","down","京王八王子方面"]],
  "016":[["sagamihara","down","橋本方面"],["keio","down","京王八王子方面"]],
  "021":[["keibajo","down","府中競馬正門前方面"],["keio","down","京王八王子方面"]],
  "027":[["dobutsuen","down","多摩動物公園方面"],["keio","down","京王八王子方面"]],
  "031":[["takao","down","高尾山口方面"],["keio","down","京王八王子方面"]],
 };
 return (map[code]||[])
  .filter(([id,dir])=>!(id===keioLine))
  .map(([id,dir,label])=>({value:"branch|"+id+"|"+dir,label}));}
function renderKeioLocation(keepScroll=true){
 const pane=$("pane-location"),scroll=pane.scrollTop;keepPaneHeight(pane);
 const line=keioLineDef();
 const branchPills={
  "002":[["shinjuku","京王新線方面"]],
  "016":[["sagamihara","相模原線方面"],["keio","京王線方面"]],
  "021":[["keibajo","競馬場線方面"],["keio","京王線方面"]],
  "027":[["dobutsuen","動物園線方面"],["keio","京王線方面"]],
  "031":[["takao","高尾線方面"],["keio","京王線方面"]],
 };
 const rows=line.stations.map((code,i)=>{
  const s=keioStation(code);
  const pillList=(branchPills[code]||[]).filter(([id])=>id!==keioLine);
  const pillUp=pillList.length&&pillList.every(([id])=>id==="keio"||id==="shinjuku");
  const extraByDir={down:[],up:[]};
  for(const[id,label]of pillList)
   extraByDir[pillUp?"up":"down"].push(`<button class="branch-pill right" data-kbranch="${id}">${label}</button>`);
  return `<div class="st-row ${i%2?"alt":""} ${code===selK.station?"current":""}" data-kstation="${code}">
   ${throughPillsHtml("keio",keioLine,s?.name||"",extraByDir)}
   <button class="st-label" data-kpick="${code}">
    <span class="nm">${esc(s?.name||code)}</span><br>
    ${keioNumberingImg(code)?`<img class="num-img" src="${keioNumberingImg(code)}" alt="">`
      :TOEI_STATIONS[code]?numBadgeHtml(code,TOEI_DARK):""}
   </button><span class="st-dot" ${TOEI_STATIONS[code]?`style="border-color:${TOEI_DARK}"`:""}></span></div>`;}).join("");
 const shownAll=keioTrains.map(t=>({t,idx:keioTrainIndex(t,line)})).filter(x=>x.idx!=null);
 const posGroupsK={};
 shownAll.forEach(x=>{const k=x.idx+"_"+x.t.up;(posGroupsK[k]=posGroupsK[k]||[]).push(x);});
 const shown=Object.values(posGroupsK).map(g=>g[0]);
 const laneLastK={true:[],false:[]};
 shown.slice().sort((a,b)=>a.idx-b.idx).forEach(x=>{
  const y=LOC_PAD+x.idx*ROW_H+ROW_H/2;
  const lanes=laneLastK[x.t.up];
  let lane=lanes.findIndex(lastY=>y-lastY>=96);
  if(lane<0){lane=lanes.length;lanes.push(y);}else lanes[lane]=y;
  x.lane=lane;});
 stackGroups={};
 const cards=shown.map(({t,idx,lane})=>{
  const y=LOC_PAD+idx*ROW_H+ROW_H/2;
  const group=posGroupsK[idx+"_"+t.up];
  const cars=t.cars&&t.cars!=="0"?`${t.cars}両`:"";
  const band=bandHtml(`${KEIO_TYPES[t.sy]||""}・${keioDest(t)}`,cars,destNumKeio(keioDest(t)));
  const delay=t.delay?`<span class="delay-bubble">+${t.delay}分</span>`:"";
  const sub=`<div class="sub">${trainIconSvg()}${cardPeopleHtml(0)}${womenBadgeHtml({op:"keio",lineName:line.name,type:KEIO_TYPES[t.sy]||"",dest:keioDest(t),cars:t.cars})}</div>`;
  const layers=group.slice(1,3).map((g,i)=>
   `<span class="stack-wrap" style="transform:translate(${(i+1)*7}px,${(i+1)*8}px);z-index:${-1-i}"><span class="stack-layer k${g.t.sy}"></span></span>`).join("");
  const count="";/* 同一区間複数本は重ね輪郭のみで本数表示なし（デザイン仕様） */
  let attr=`data-keio-train="${esc(t.code)}"`;
  if(group.length>1){
   const key="k_"+idx+"_"+t.up;
   stackGroups[key]=group.map(g=>({operator:"keio",code:g.t.code,cls:"k"+g.t.sy,
    type:KEIO_TYPES[g.t.sy]||"",dest:keioDest(g.t),numHtml:destNumKeio(keioDest(g.t)),
    sub:`${g.t.cars&&g.t.cars!=="0"?g.t.cars+"両 ":""}${g.t.code}`,delay:g.t.delay||0}));
   attr=`data-stack="${key}"`;}
  return `<button class="train-card ${t.up?"up":"down"} k${t.sy}" ${attr}
   style="top:${y}px;z-index:3">
   ${layers}${delay}${count}${trainCardBodyHtml(t.up,band,sub)}
  </button>`;}).join("");
 let toeiCards="",toeiSeg="";
 if(keioLine==="shinjuku"){
  toeiSeg=`<div style="position:absolute;left:56%;width:8px;margin-left:-4px;border-radius:4px;z-index:1;background:${TOEI_COLOR};top:${LOC_PAD+ROW_H/2}px;height:${20*ROW_H}px"></div>`;
  const tg={};
  toeiTrains.map(t=>({t,idx:toeiTrainIndex(t)})).filter(x=>x.idx!=null)
   .forEach(x=>{const k=x.idx+"_"+x.t.up;(tg[k]=tg[k]||[]).push(x);});
  toeiCards=Object.values(tg).map(g=>{
   const{t,idx}=g[0];const y=LOC_PAD+idx*ROW_H+ROW_H/2;
   const style=typeStyleFor("toei",displayTypeName(t.type),TOEI_COLOR);
   const band=bandHtml(`${t.type}・${formalDest(t.dest)}`,"",destNumToei(t.dest,3),"",style);
   const delay=t.delay?`<span class="delay-bubble">+${t.delay}分</span>`:"";
   const layers=g.slice(1,3).map((x,i)=>
    `<span class="stack-wrap" style="transform:translate(${(i+1)*7}px,${(i+1)*8}px);z-index:${-1-i}"><span class="stack-layer"></span></span>`).join("");
   const count="";/* 同一区間複数本は重ね輪郭のみで本数表示なし（デザイン仕様） */
   let attr=`data-toei-train="${esc(t.no)}"`;
   if(g.length>1){const key="toei_"+idx+"_"+t.up;
    stackGroups[key]=g.map(x=>{const xs=typeStyleFor("toei",displayTypeName(x.t.type),TOEI_COLOR);
     return{operator:"toei",code:x.t.no,cls:"",style:typeStyleCss(xs),typeHtml:typeNameHtml(x.t.type,xs),
      type:x.t.type,dest:formalDest(x.t.dest),numHtml:destNumToei(x.t.dest,3),sub:x.t.no,delay:x.t.delay||0};});
    attr=`data-stack="${key}"`;}
   return `<button class="train-card ${t.up?"up":"down"}" ${attr}
    style="${typeStyleCss(style)};top:${y}px;z-index:3">
    ${layers}${delay}${count}${trainCardBodyHtml(t.up,band,`<div class="sub">${trainIconSvg()}${cardPeopleHtml(0)}${womenBadgeHtml({op:"toei",lineName:typeof l!=="undefined"&&l?l.name:"都営新宿線",type:t.type,dest:t.dest})}</div>`)}
   </button>`;}).join("");}
 pane.innerHTML=`<div class="loc-head">${operatorSwitchHtml()}${keioBanner()}
  ${muiHtml("segmented",{label:"路線",value:keioLine,
    options:KEIO_LINES.slice(0,3).map(l=>({value:l.id,label:l.name}))},
    v=>{keioLine=v;store.set("keioLine",keioLine);updateAppBar();renderKeioLocation(false);centerKeioStation(true);})}
  ${!KEIO_LINES.slice(0,3).some(l=>l.id===keioLine)?`<p class="updated" style="text-align:left;padding-left:16px">表示中：${line.name}</p>`:""}
  ${keioUpdated?`<p class="updated">${keioUpdated} 現在</p>`:""}
  </div><div class="dir-label top"><span>${line.upLabel}</span></div>
  <div class="loc-wrap" style="height:${line.stations.length*ROW_H+LOC_PAD*2}px">
   <div class="loc-line" style="background:${keioLineColor()}"></div>${toeiSeg}<div class="loc-rows">${rows}</div>${cards}${toeiCards}</div>
  <div class="dir-label bottom"><span>${line.downLabel}</span></div>
  <p class="notice" style="padding:8px 16px 20px">回送・試運転は表示しません。${keioLine==="shinjuku"?"新宿三丁目〜本八幡は都営新宿線のデータで表示しています。":""}</p>`;
 bindOperatorSwitch(pane);
 pane.querySelectorAll("[data-kbranch]").forEach(b=>b.onclick=()=>{keioLine=b.dataset.kbranch;store.set("keioLine",keioLine);updateAppBar();renderKeioLocation(false);centerKeioStation(true);});
 bindThroughPills(pane);
 pane.querySelectorAll("[data-kpick]").forEach(b=>b.onclick=()=>selectKeio(b.dataset.kpick,selK.dir));
 pane.querySelectorAll("[data-keio-train]").forEach(b=>b.onclick=()=>{
  const t=keioTrains.find(x=>x.code===b.dataset.keioTrain);if(t)showKeioTrainSheet(t);});
 pane.querySelectorAll("[data-toei-train]").forEach(b=>b.onclick=()=>{
  const t=toeiTrains.find(x=>x.no===b.dataset.toeiTrain);if(t)showToeiTrainSheet(t);});
 pane.querySelectorAll("[data-stack]").forEach(b=>b.onclick=()=>showStackSheet(b.dataset.stack));
 const bb=pane.querySelector("#keioBannerBtn");if(bb)bb.onclick=()=>renderKeioDepart(false);
 if(keepScroll)restoreScroll(pane,scroll);}
function centerKeioStation(smooth){
 const pane=$("pane-location");cancelPaneScrollRestore(pane);
 const row=pane.querySelector(`[data-kstation="${selK.station}"]`);
 if(!row)return;
 pane.scrollTo({top:Math.max(0,row.offsetTop+LOC_PAD-(pane.clientHeight+locHeadH(pane))/2+ROW_H/2),behavior:smooth&&!reducedMotion()?"smooth":"auto"});}
async function selectKeio(code,dir){return withBusy("発車案内を読み込んでいます…",()=>selectKeioInner(code,dir));}
async function selectKeioInner(code,dir){
 selK={station:code,dir};store.set("keioSel",selK);
 if(String(code).startsWith("S")||["033","034","035"].includes(code)){
  keioLine="shinjuku";store.set("keioLine",keioLine);
  if(!toeiTrains.length)await refreshKeio();}
 expanded.clear();stopsCache.clear();
 const line=KEIO_LINES.find(l=>l.stations.includes(code)&&["keio","sagamihara","inokashira"].includes(l.id));
 if(line&&!keioLineDef().stations.includes(code)){keioLine=line.id;store.set("keioLine",keioLine);}
 updateAppBar();
 await buildKeioDepart();renderAll(false);
 if(view==="stations")setView(returnView||"depart");
 requestAnimationFrame(()=>centerKeioStation(true));}
function renderKeioStations(keepScroll=true){
 const pane=$("pane-stations");
 const _scroll=paneScrollCapture(pane,keepScroll);
 const q=searchQuery.trim();
 const groups=[keioLineDef()]
  .map(line=>({line,items:line.stations.map(keioStation).filter(Boolean)
   /* 駅選択は京王の駅のみ（都営新宿線区間の駅は出さない） */
   .filter(st=>!TOEI_STATIONS[st.code])
   .filter(st=>!q||st.name.includes(q))}))
  .filter(g=>g.items.length);
 const myItems=myStationsK.map(m=>{const st=keioStation(m.station);return st?{
  label:st.name,sub:m.dir==="up"?"上り":"下り",star:true,starOn:true,
  numHtml:keioNumberingImg(m.station)?`<img class="num-img" src="${keioNumberingImg(m.station)}" alt="">`:"",
  go:[m.station,m.dir]}:null;}).filter(Boolean);
 pane.innerHTML=`${operatorSwitchHtml()}
  ${!q?nearbyHtml():""}
  ${muiHtml("search",{value:searchQuery,placeholder:"駅名で検索"},
    v=>{searchQuery=v;renderKeioStations(false);})}
  ${!q&&myItems.length?`<p class="section-title">My駅</p>`+muiHtml("list",{items:myItems},
    (kind,i)=>{if(kind==="pick")selectKeio(myItems[i].go[0],myItems[i].go[1]);}):""}
  ${groups.map(g=>{
    const list=g.items.map(st=>({
     label:st.name,star:true,starOn:myStationsK.some(m=>m.station===st.code),
     numHtml:keioNumberingImg(st.code)?`<img class="num-img" src="${keioNumberingImg(st.code)}" alt="">`
       :TOEI_STATIONS[st.code]?numBadgeHtml(st.code,TOEI_DARK):"",
     choices:[
      {label:"上り",kind:"pick",dir:"up"},{label:"下り",kind:"pick",dir:"down"},
      {label:"My駅（上り）",star:true,kind:"my",dir:"up",
       pressed:myStationsK.some(m=>m.station===st.code&&m.dir==="up")},
      {label:"My駅（下り）",star:true,kind:"my",dir:"down",
       pressed:myStationsK.some(m=>m.station===st.code&&m.dir==="down")}]}));
    const openIndex=g.items.findIndex(st=>pickerOpen==="k"+g.line.id+"_"+st.code);
    return sectionTitleHtml(g.line.id==="inokashira"?"IN":g.line.id==="shinjuku"?"S":"KO",g.line.name,keioLineColor())+muiHtml("list",{items:list,openIndex},
     (kind,i,j)=>{
      const st=g.items[i];
      if(kind==="pick"||kind==="star"){
       pickerOpen=pickerOpen==="k"+g.line.id+"_"+st.code?null:"k"+g.line.id+"_"+st.code;
       renderKeioStations();}
      else if(kind==="choice"){const c=list[i].choices[j];
       if(c.kind==="pick")selectKeio(st.code,c.dir);
       else{
        if(myStationsK.some(m=>m.station===st.code&&m.dir===c.dir))
         myStationsK=myStationsK.filter(m=>!(m.station===st.code&&m.dir===c.dir));
        else myStationsK=[...myStationsK,{station:st.code,dir:c.dir}];
        myStationStore.save("keio",myStationsK);renderKeioStations();}}});}).join("")}
  <div style="height:24px"></div>`;
 bindOperatorSwitch(pane);bindNearby(pane);
 paneScrollRestore(pane,_scroll);}
function toeiStopsHtml(t){
 const codes=Object.keys(TOEI_STATIONS).filter(c=>c!=="S01");
 const seq=t.up?codes:[...codes].reverse();
 const idx=toeiTrainIndex(t);
 return seq.filter(c=>{const ci=21-parseInt(c.slice(1),10);
   return !(idx!=null&&(t.up?ci>idx+0.01:ci<idx-0.01));}).map(c=>{
  const ci=21-parseInt(c.slice(1),10);
  const current=idx!=null&&Math.abs(ci-idx)<0.01;
  return stopRowHtml({name:TOEI_STATIONS[c],current,numCode:c,numColor:TOEI_DARK,
   timeLabel:current?"現在位置":"",timeHtml:""});}).join("")
  +truncationNoticeHtml(TOEI_STATIONS[seq[seq.length-1]],t.dest);}
function showToeiTrainSheet(t){
 const idx=toeiTrainIndex(t);
 const codes=Object.keys(TOEI_STATIONS).filter(c=>c!=="S01");
 const seq=t.up?codes:[...codes].reverse();
 const rows=seq.filter(c=>{const ci=21-parseInt(c.slice(1),10);
   return !(idx!=null&&(t.up?ci>idx+0.01:ci<idx-0.01));}).map(c=>{
  const ci=21-parseInt(c.slice(1),10);
  const current=idx!=null&&Math.abs(ci-idx)<0.51;
  return `<div class="tl-row stop ${current?"next":""}" ${current?'id="tl-next"':""}>
   <span class="tm"></span>${tlNumHtml(c,TOEI_DARK,{})}
   <span class="nm">${esc(TOEI_STATIONS[c])}</span>
   <span>${current?`<span class="tag next-tag">現在位置付近</span>`:""}</span></div>`;}).join("");
 openSheet(`<div class="sheet-handle"></div>
  ${trainSheetHead({line:"都営新宿線",lineColor:TOEI_DARK,
   typeHtml:typeChipHtml(typeStyleFor("toei",displayTypeName(t.type),TOEI_COLOR),displayTypeName(t.type)),
   no:t.no,from:t.from||"",destNumHtml:destNumToei(t.dest,3),dest:t.dest,delay:t.delay||0,
   womenHtml:womenLinkHtml({op:"toei",lineName:"都営新宿線",type:t.type,dest:t.dest}),
   metaHtml:""})}
  <div class="dialog-body" id="sheetBody" style="padding:0">
   ${timelineBox(rows,TOEI_DARK,`<p class="notice tl-notice">都営新宿線区間は時刻情報がありません。</p>`)}
  </div>
  <div class="dialog-actions"><button class="btn-text" onclick="closeSheet()">閉じる</button></div>`);
 scrollSheetToNext();}
async function showKeioTrainSheet(t){
 openSheet(`<div class="sheet-handle"></div><div class="dialog-body" style="padding:24px"><p class="loading">列車の位置を読み込んでいます…</p></div>`);
 const dia=await fetchDia(t);
 const now=new Date();let nowMin=now.getHours()*60+now.getMinutes();if(nowMin<240)nowMin+=1440;
 let nextIdx=dia.findIndex(e=>{const v=timeToMin(e.ht||e.tt);return v!=null&&v+t.delay>=nowMin;});
 if(nextIdx<0)nextIdx=dia.length-1;
 /* 都営新宿線直通区間も含め、停車駅列から経路を特定して番号を解決 */
 const routeNums=routeNumberingForStops(dia.map(e=>({name:e.sn||""})),
  {op:"keio",lineId:keioLine,originOp:"keio",originLine:keioLine});
 const rows=dia.map((e,i)=>{
  const sched=e.tt||e.ht;
  const v=timeToMin(sched);
  const passed=i<nextIdx;
  const est=v!=null&&t.delay?fmtTime((v+t.delay)*60):null;
  const timeHtml=e.pa!=="1"?`<span class="pass-tag">通過</span>`:passed?`${est||esc(sched)}${t.delay?`<s>${esc(sched)}</s>`:""}`
   :(t.delay?`<s>${esc(sched)}</s><span class="est">${est}</span>`:esc(sched));
  const rn=routeNums[i];
  const kc=keioCodeByName(e.sn);
  const code=rn?rn.code:(kc?keioNumberingCode(kc):"");
  return `<div class="tl-row ${e.pa==="1"?"stop":"passing"} ${passed?"passed":""} ${i===nextIdx?"next":""}" ${i===nextIdx?'id="tl-next"':""}>
   <span class="tm">${timeHtml}</span>${tlNumHtml(code,(rn&&rn.color)||keioLineColor(),{passing:e.pa!=="1",passed,img:rn?(rn.img||""):(kc?keioNumberingImg(kc):""),scope:rn?rn.scope:""})}
   <span class="nm">${esc(e.sn)}</span>
   <span>${i===nextIdx?`<span class="tag next-tag">次駅</span>`:""}</span></div>`;}).join("");
 /* 詳細の路線名は実際の系統で出す（京王新線・都営新宿線画面でも
    都営直通でない列車は京王新線／京王線、本八幡行きは直通系統名） */
 const systemLabel=keioLine!=="shinjuku"?"京王"+keioLineDef().name
  :keioDest(t)==="本八幡"?"京王新線・都営新宿線"
  :(()=>{const idx=keioTrainIndex(t,keioLineDef());
    return idx!=null&&idx<23.5?"京王新線":"京王線";})();
 openSheet(`<div class="sheet-handle"></div>
  ${trainSheetHead({line:systemLabel,lineColor:keioLineColor(),
   typeHtml:`<span class="type-chip k${t.sy}">${esc(KEIO_TYPES[t.sy]||"")}</span>`,
   no:t.code,from:dia[0]?.sn||"",cars:t.cars&&t.cars!=="0"?t.cars:"",
   destNumHtml:destNumKeio(keioDest(t)),dest:keioDest(t),delay:t.delay||0,
   womenHtml:womenLinkHtml({op:"keio",lineName:systemLabel,
    type:KEIO_TYPES[t.sy]||"",dest:keioDest(t),cars:t.cars}),
   metaHtml:`${t.inf?`<span>${esc(naturalGuide(t.inf))}</span>`:""}`})}
  <div class="dialog-body" id="sheetBody" style="padding:0">
   ${timelineBox((rows||"<p class='empty'>時刻表情報がありません</p>")
    +truncationNoticeHtml(dia[dia.length-1]?.sn?.replace("笹塚","笹塚"),keioDest(t)),keioLineColor(),
   `<p class="notice tl-notice">通過済み駅の時刻は定刻＋遅延分の近似です。</p>`)}
  </div>
  <div class="dialog-actions"><button class="btn-text" onclick="closeSheet()">閉じる</button></div>`);
 scrollSheetToNext();}
/* ===== JR東日本 =====
   画面定義は jr-screens-data.js（window.JR_SCREENS、68画面）。
   列車位置は Worker の /jr/train/<screenCode> 経由（User-IDはWorker側で保持）。
   stations要素: [tileId, 駅名, 駅コード, ナンバリング, 駅別ラインカラー]
   方向: dir="down"=画面下方向（footer方面／山手線は内回り）、"up"=画面上方向（header方面／外回り） */
const JR_SCREENS=window.JR_SCREENS||{};
const JR_MAIN_SCREENS=["68","40","57","56","43","46-1","46-2","102-8","102-12","47","49","63","70","52","69","41","35","31","44","34","55","60","54","33","67-1","67-2"];
let selJ=store.get("jrSel",{screen:"70",stationCode:1429,dir:"down"});
if(!JR_SCREENS[selJ.screen])selJ={screen:"70",stationCode:1429,dir:"down"};
let myStationsJ=myStationStore.load("jr");
let jrTrains=[],jrUpdated=null,jrStatusTexts=[],jrError="",jrScreenQuery="";
/* 中央線快速画面57は大月で切らず、中央本線58（みどり湖〜初狩）・
   篠ノ井線77（長野〜塩尻）を繋いで東京〜長野を1画面で表示する。
   列車は57/58/77の3画面から取り込み、駅名で拡張画面indexへ写像する。 */
let jrChuoExtendedCache=null;
function jrChuoExtendedScreen(){
 if(jrChuoExtendedCache)return jrChuoExtendedCache;
 const s57=JR_SCREENS["57"],s58=JR_SCREENS["58"],s77=JR_SCREENS["77"];
 if(!s57||!s58||!s77)return s57||null;
 const midStart=s58.stations.findIndex(s=>s[1]==="みどり湖");
 const midEnd=s58.stations.findIndex(s=>s[1]==="初狩");
 const stations=[...s77.stations,
  ...s58.stations.slice(midStart,midEnd+1),...s57.stations];
 const idxByName=new Map(stations.map((s,i)=>[s[1],i]));
 const branches=[];
 for(const src of[s77,s58,s57])for(const b of src.branches||[]){
  if(["57","58","77"].includes(String(b[2])))continue;
  const name=src.stations[b[0]]?.[1];
  const idx=name!=null?idxByName.get(name):null;
  if(idx!=null)branches.push([idx,b[1],b[2],b[3],b[4]]);}
 jrChuoExtendedCache={...s57,_code:"57",name:"中央線快速・中央本線・篠ノ井線",
  sub:"東京～長野",header:"甲府・松本・長野方面",footer:"東京方面",
  stations,branches};
 return jrChuoExtendedCache;}
/* 上野東京ライン画面102-12は宇都宮で切らず、宇都宮線画面34の
   黒磯〜岡本を繋いで黒磯〜熱海を1画面で連続表示する。
   列車は102-12/34の2画面から取り込み、駅名で拡張画面indexへ
   写像し、宇都宮〜上野の重なる区間の同一列車は1本にする。
   ナンバリングはJU（大宮JU07・上野JU02・東京JU01）→JTの公式記号、
   大宮以北は公式番号が無いため空のまま（他社記号で補わない）。 */
let jrUtsunomiyaExtendedCache=null;
function jrUtsunomiyaExtendedScreen(){
 if(jrUtsunomiyaExtendedCache)return jrUtsunomiyaExtendedCache;
 const s34=JR_SCREENS["34"],s102=JR_SCREENS["102-12"];
 if(!s34||!s102)return s102||null;
 const utsuIdx=s34.stations.findIndex(s=>s[1]==="宇都宮");
 const stations=[...s34.stations.slice(0,utsuIdx),...s102.stations];
 const idxByName=new Map(stations.map((s,i)=>[s[1],i]));
 const branches=[],seenBranch=new Set();
 for(const src of[s34,s102])for(const b of src.branches||[]){
  if(["34","102-12"].includes(String(b[2])))continue;
  const name=src.stations[b[0]]?.[1];
  const idx=name!=null?idxByName.get(name):null;
  if(idx==null)continue;
  const k=idx+"|"+b[1]+"|"+b[2];
  if(seenBranch.has(k))continue;seenBranch.add(k);
  branches.push([idx,b[1],b[2],b[3],b[4]]);}
 jrUtsunomiyaExtendedCache={...s102,_code:"102-12",
  name:"上野東京ライン・宇都宮線",sub:"黒磯～熱海",
  header:"宇都宮・黒磯方面",footer:s102.footer,
  stations,branches};
 return jrUtsunomiyaExtendedCache;}
/* 常磐線各駅停車画面49: 綾瀬〜北千住は千代田線区間として扱う
   。北千住はJJ05ではなくC18、綾瀬〜北千住間の
   快速並走線・快速列車表記は消し、千代田線・小田急線直通ビューへ
   ピルでつなげる。生データはJR公式マスタの写しなので触らない。 */
let jrJobanLocalCache=null;
function jrJobanLocalScreen(){
 if(jrJobanLocalCache)return jrJobanLocalCache;
 const src=JR_SCREENS["49"];if(!src)return null;
 const stations=src.stations.map(st=>{
  const c=[...st];
  if(Array.isArray(st[5]))c[5]=[...st[5]];
  if(c[1]==="北千住"){c[3]="C18";if(c[5])c[5][2]="";}
  if(c[1]==="綾瀬"&&c[5])c[5][2]="";
  return c;});
 jrJobanLocalCache={...src,_code:"49",footer:"綾瀬・北千住方面",stations};
 return jrJobanLocalCache;}
function jrScreen(){
 if(selJ.screen==="49")return jrJobanLocalScreen();
 if(selJ.screen==="57")return jrChuoExtendedScreen();
 if(selJ.screen==="102-12")return jrUtsunomiyaExtendedScreen();
 return JR_SCREENS[selJ.screen]||null;}
function jrStation(){
 const scr=jrScreen();if(!scr)return null;
 return scr.stations.find(s=>s[2]===selJ.stationCode)||scr.stations[0]||null;}
function jrStationIdx(){
 const scr=jrScreen(),st=jrStation();if(!scr||!st)return 0;
 return Math.max(0,scr.stations.indexOf(st));}
function jrDirLabel(dir){
 if(selJ.screen==="68")return dir==="down"?"内回り":"外回り";
 const scr=jrScreen();if(!scr)return dir==="down"?"下り":"上り";
 return (dir==="down"?scr.footer:scr.header)||(dir==="down"?"下り方面":"上り方面");}
/* JR東日本の種別表示は系統ごとに色が違う（実車フルカラーLED基準）。
   快速: 中央・東海道=橙、京浜東北・横浜・南武=桃、埼京=青、
   総武快速=赤、京葉=緑、常磐=エメラルド。各停: 中央・南武=黄地黒文字、
   京浜東北=水色、横浜=黄緑、埼京・総武=緑、京葉=青、常磐=エメラルド。
   相鉄直通列車は無地（黒地）に緑文字。 */
function jrTypeStyle(typeName,lineColor,train,screenName){
 const n=typeName||"";
 const scr=String(screenName||train?.lineName||"");
 const S=(bg,fg,bd)=>({bg,fg:fg||"#fff",bd:bd||bg});
 if(train&&train.sotetsu&&/特急|各駅停車|各停|普通/.test(n))
  return S("#222222","#4caf50","#009944");
 if(/中央特快/.test(n))return S("#005bac");
 if(/青梅特快/.test(n))return S("#009944");
 if(/ホリデー快速/.test(n))return S("#e75480");
 if(/通勤特快/.test(n))return S("#e75480");
 if(/特別快速/.test(n))return S(/常磐/.test(scr)?"#d82116":"#29a7d8");
 if(/特急|新幹線/.test(n))return S("#d7003a");
 if(/区間快速/.test(n))return S("#00a0a0");
 const isChuo=/中央|青梅|五日市/.test(scr)
  ||String(lineColor||"").replace("#","").toLowerCase()==="ff5611";
 if(/通勤快速/.test(n)){
  if(/埼京|川越/.test(scr))return S("#e75480");
  if(isChuo)return S("#c2185b");
  return S("#7d3c98");}
 if(/快速/.test(n)){
  if(/京浜東北|根岸|横浜線|南武/.test(scr))return S("#e75480");
  if(/埼京|川越/.test(scr))return S("#1565c0");
  if(/総武|横須賀/.test(scr))return S("#d82116");
  if(/京葉/.test(scr))return S("#009944");
  if(/常磐/.test(scr))return S("#00a651");
  if(isChuo||/東海道|宇都宮|高崎|上野東京|湘南新宿/.test(scr))return S("#f15a22");
  return S("#0072bc");}
 if(/急行/.test(n))return S("#d7003a");
 if(/臨時/.test(n))return S("#7d3c98");
 if(/回送|試運転/.test(n))return S("#888888");
 if(/各駅停車|各停|普通/.test(n)){
  if(isChuo||/南武/.test(scr))return S("#fdbc00","#222222");
  if(/京浜東北|根岸/.test(scr))return S("#00b2e5");
  if(/横浜線/.test(scr))return S("#9acd32","#26300a");
  if(/埼京|川越|総武|横須賀/.test(scr))return S("#009944");
  if(/京葉/.test(scr))return S("#1565c0");
  if(/常磐/.test(scr))return S("#00a651");
  if(/東海道|宇都宮|高崎|上野東京|湘南新宿/.test(scr))return S("#009944");}
 const bg=lineColor||"#5a646c";
 return S(bg,(bg==="#b0c144"||bg==="#d8c339"||bg==="#efa82c")?"#26300a":"#fff");}
function jrTypeColor(typeName,lineColor,train,screenName){
 return jrTypeStyle(typeName,lineColor,train,screenName).bg;}
function jrTileIdx(scr,tileId,screenCode){
 const sts=scr.stations,tid=+tileId;
 if((screenCode||selJ.screen)==="68"&&tid===1)return sts.length-0.5; // 新大久保〜新宿間（環状の継ぎ目）
 let prev=null;
 for(let i=0;i<sts.length;i++){
  if(sts[i][0]===tid)return i;
  if(sts[i][0]<tid)prev=i;
  else if(prev!=null){
   const a=sts[prev][0],b=sts[i][0];
   return prev+(tid-a)/(b-a);}}
 return prev==null?0:prev;}
/* 愛称＋号数の正規化。愛称自体に号数が含まれる場合や nicknameNo が
   「27号」形式でも二重に付けない。バッジには入れず meta/guide に出す
   （成田エクスプレス27号でバッジが行先ナンバリングに重なったため）。 */
function jrNicknameLabel(t){
 let name=String(t?.nickname||"").trim();
 if(!name)return"";
 let no=String(t?.nicknameNo??"").trim().replace(/号$/,"");
 const m=name.match(/^(.*?)(\d+)号$/);
 if(m){if(!no)no=m[2];name=m[1];}
 return name+(no?no+"号":"");}
function jrNormalize(data,screenCode){
 /* tileId写像は元画面定義で行う（拡張画面57の駅順では引けない） */
 const scr=JR_SCREENS[screenCode||selJ.screen];if(!scr)return[];
 const nameToIdx={};scr.stations.forEach((s,i)=>{if(!(s[1] in nameToIdx))nameToIdx[s[1]]=i;});
 const out=[];
 for(const ti of data.trainInfo||[]){
  const idx=jrTileIdx(scr,ti.tileId,screenCode);
  for(const sideName of["rightSide","leftSide","innerCircle","outerCircle"]){
   const side=ti[sideName];if(!side)continue;
   for(const laneName of["lane1","lane2"]){
    // lane2 は並走する別系統（画面定義のlineL/lineR。中央・総武画面の中央快速/総武快速等）。
    // 公式画面でも並走線として表示されるため除外しない。
    for(const t of side[laneName]?.trains||[]){
     const basic=(t.organizationBasicInfo||[])[0]||{};
     /* 新幹線は timetableInfo.kiten(Tokyo)kataHensei.timetableInfo.timetable に入る
        （併結時は shutenkataHensei にも同内容）。在来線は timetableInfo.timetable。 */
     const _ttInfo=t.organizationDetail?.timetableInfo||{};
     const timetable=_ttInfo.timetable
      ||_ttInfo["kiten(Tokyo)kataHensei"]?.timetableInfo?.timetable
      ||_ttInfo.shutenkataHensei?.timetableInfo?.timetable||[];
     let up;
     if(sideName==="innerCircle")up=false;       // 内回り=画面下方向（tileId増加）
     else if(sideName==="outerCircle")up=true;   // 外回り=画面上方向
     else{
      const nextName=timetable[0]?.stationName?.ja;
      const ni=nextName!=null?nameToIdx[nextName]:null;
      if(ni!=null&&Math.abs(ni-idx)>0.01)up=ni<idx;
      else up=sideName==="leftSide";}             // 判定不能時は右=下り/左=上り（49で確定した対応）
     const cong=basic.congestionRate||{};
     const greenCong=basic.greenCarCongestionRate||{};
     out.push({
      trainNo:String(t.trainNo||"").trim(),
      typeFull:t.type?.fullName?.ja||"",typeAbbr:t.type?.abbreviated?.ja||t.type?.fullName?.ja||"",
      dest:stripPrefecture(basic.destination?.fullName?.ja||""),destAbbr:stripPrefecture(basic.destination?.abbreviated?.ja||""),
      nickname:basic.nickname?.valid?basic.nickname.ja||basic.nickname.name||"":"",
      nicknameNo:basic.nicknameNo?.valid?basic.nicknameNo.value??basic.nicknameNo.no??"":"",
      delay:t.delayMinute?.valid?t.delayMinute.value||0:0,
      cars:t.cars?.valid?t.cars.value:null,
      congClass:cong.valid?cong.class:null,congRate:cong.valid?cong.rate:null,
      hasGreenCars:!!greenCong.hasGreenCars,
      greenCongClass:greenCong.valid?greenCong.class:null,
      greenCongRate:greenCong.valid?greenCong.rate:null,
      lineColor:basic.lineColorCode?"#"+basic.lineColorCode:"#"+(scr.color||"009e60"),
      lineName:basic.lineName?.ja||"",lineCode:basic.lineCode,
      side:sideName,lane:laneName,tileId:ti.tileId,idx,up,
      timetable,carsInfo:t.organizationDetail?.carsInfo||null,
      /* 夜間停泊中の初電: 次駅見込が大幅に先の列車は発車前として扱う */
      preDepart:(()=>{const v=jrTimeMin(timetable[0]?.prospectArrival||timetable[0]?.planArrival);
       return v!=null&&v-jrNowMin()>90;})(),
     });}}}}
 return out;}
let jrExtraTrains=[];
/* 共通区間マージ・経路補完で許可する系統名。
   画面名の構成要素＋「選択駅に停車する自画面列車」の lineName のみ。
   並走・乗換他社（山手線・井の頭線・副都心線等）はここに入らない。 */
function jrNormLineName(name){
 return String(name||"").replace(/^(?:ＪＲ|JR)/,"").replace(/[\s　]/g,"")
  .replace(/直通$/,"").replace(/快速電車$/,"").replace(/各駅停車$/,"");}
function jrAllowedLineNames(stName){
 const scr=jrScreen(),allowed=new Set();
 if(scr)for(const part of String(scr.name||"").split(/[・／/]/)){
  const n=jrNormLineName(part.replace(/（[^）]*）/g,""));
  if(n){allowed.add(n);allowed.add(n.replace(/快速$/,""));}}
 for(const t of jrTrains){
  if(!t.lineName)continue;
  if(stName&&!t.timetable.some(x=>x.stationName?.ja===stName&&x.pass===0))continue;
  allowed.add(jrNormLineName(t.lineName));}
 return allowed;}
function jrCommonScreens(){
 const scr=jrScreen(),st=jrStation();if(!scr||!st)return[];
 const i=scr.stations.findIndex(x=>x[1]===st[1]);
 const neigh=[scr.stations[i-1]?.[1],scr.stations[i+1]?.[1]].filter(Boolean);
 return Object.entries(JR_SCREENS).filter(([code,other])=>{
  if(code===selJ.screen||code==="68")return false;
  /* 拡張画面57は58/77を統合済み。あずさ画面903も同一列車の重複になる */
  if(selJ.screen==="57"&&["58","77","903"].includes(code))return false;
  /* 拡張画面102-12は宇都宮線34（黒磯〜上野）を統合済み */
  if(selJ.screen==="102-12"&&code==="34")return false;
  /* 選択駅を含む連続区間（選択駅と隣接駅が相手画面でも隣接）を共有する画面のみ。
     駅と隣駅が別々に存在するだけの画面は共通区間ではない。 */
  const names=other.stations.map(x=>x[1]);
  const j=names.indexOf(st[1]);
  if(j<0)return false;
  return neigh.some(n=>names[j-1]===n||names[j+1]===n);
 }).map(([code])=>code).slice(0,6);}
async function refreshJr(){
 try{
  const data=await api(`/jr/train/${encodeURIComponent(selJ.screen)}`);
  jrTrains=jrNormalize(data,selJ.screen);
  if(selJ.screen==="49")
   jrTrains=jrTrains.filter(t=>!(t.lane==="lane2"&&t.idx>13));
  if(selJ.screen==="57"){
   /* 大月以西（中央本線58・篠ノ井線77）の列車も取り込み、
      駅名で拡張画面indexへ写像して連続表示する */
   const ext=jrChuoExtendedScreen();
   const extIdx=new Map(ext.stations.map((s,i)=>[s[1],i]));
   const remap=(trains,code)=>{
    const src=JR_SCREENS[code];
    for(const t of trains){
     const lo=Math.max(0,Math.min(src.stations.length-1,Math.floor(t.idx)));
     const hi=Math.max(0,Math.min(src.stations.length-1,Math.ceil(t.idx)));
     const vlo=extIdx.get(src.stations[lo][1]),vhi=extIdx.get(src.stations[hi][1]);
     t.idx=(vlo==null||vhi==null)?null:vlo+(vhi-vlo)*(t.idx-lo);
     t.tileId=code+"_"+t.tileId;}
    return trains.filter(t=>t.idx!=null);};
   jrTrains=remap(jrTrains,"57");
   const parts=await Promise.all(["58","77"].map(code=>
    api(`/jr/train/${code}`).then(d=>remap(jrNormalize(d,code),code)).catch(()=>[])));
   for(const list of parts)for(const t of list){
    /* 境界駅（大月・松本・塩尻）で重なる同一列車は1本にする */
    if(t.trainNo&&jrTrains.some(x=>x.trainNo===t.trainNo
      &&genNormName(x.dest)===genNormName(t.dest)
      &&Math.abs(x.idx-t.idx)<0.6))continue;
    jrTrains.push(t);}}
  if(selJ.screen==="102-12"){
   /* 黒磯〜岡本（宇都宮線34）の列車も取り込み、駅名で拡張画面
      indexへ写像して黒磯〜熱海を連続表示する。宇都宮〜上野で
      両画面に居る同一列車は列車番号＋行先＋位置で1本にする */
   const ext=jrUtsunomiyaExtendedScreen();
   const extIdx=new Map(ext.stations.map((s,i)=>[s[1],i]));
   const remap=(trains,code)=>{
    const src=JR_SCREENS[code];
    for(const t of trains){
     const lo=Math.max(0,Math.min(src.stations.length-1,Math.floor(t.idx)));
     const hi=Math.max(0,Math.min(src.stations.length-1,Math.ceil(t.idx)));
     const vlo=extIdx.get(src.stations[lo][1]),vhi=extIdx.get(src.stations[hi][1]);
     t.idx=(vlo==null||vhi==null)?null:vlo+(vhi-vlo)*(t.idx-lo);
     t.tileId=code+"_"+t.tileId;}
    return trains.filter(t=>t.idx!=null);};
   jrTrains=remap(jrTrains,"102-12");
   const north=await api(`/jr/train/34`)
    .then(d=>remap(jrNormalize(d,"34"),"34")).catch(()=>[]);
   for(const t of north){
    if(t.trainNo&&jrTrains.some(x=>x.trainNo===t.trainNo
      &&genNormName(x.dest)===genNormName(t.dest)
      &&Math.abs(x.idx-t.idx)<0.6))continue;
    jrTrains.push(t);}}
  if(selJ.screen==="43")jrTrains=await sotetsuMerge(jrTrains);
  /* 共通区間（千葉〜蘇我の内房/外房等）は他系統画面の列車も発車案内にまとめる */
  jrExtraTrains=[];
  const common=jrCommonScreens();
  if(common.length){
   const stName=jrStation()?.[1];
   const allowed=jrAllowedLineNames(stName);
   const seen=new Set(jrTrains.map(t=>t.trainNo+"|"+t.dest));
   const seenTime=new Set(jrTrains.map(t=>{
    const e=t.timetable.find(x=>x.stationName?.ja===stName&&x.pass===0);
    return e?jrTimeMin(e.prospectArrival||e.planArrival)+"|"+formalDest(t.dest)+"|"+(t.typeAbbr||t.typeFull):"";}));
   const results=await Promise.all(common.map(code=>
    api(`/jr/train/${encodeURIComponent(code)}`)
     .then(d=>jrNormalize(d,code)).catch(()=>[])));
   for(const list of results)for(const t of list){
    const k=t.trainNo+"|"+t.dest;
    if(seen.has(k))continue;
    const e=t.timetable.find(x=>x.stationName?.ja===stName&&x.pass===0);
    if(!e)continue;
    /* 系統名が許可集合に無い列車（並走・別系統）は取り込まない */
    if(t.lineName&&allowed.size&&!allowed.has(jrNormLineName(t.lineName)))continue;
    const tk=jrTimeMin(e.prospectArrival||e.planArrival)+"|"+formalDest(t.dest)+"|"+(t.typeAbbr||t.typeFull);
    if(seenTime.has(tk))continue;
    seen.add(k);seenTime.add(tk);jrExtraTrains.push(t);}}
  jrError="";
  const dt=data.dateTime?new Date(String(data.dateTime).replace(",",".")):null;
  jrUpdated=dt&&!isNaN(dt)?dt.toLocaleTimeString("ja-JP",{hour12:false,timeZone:"Asia/Tokyo"}):null;
  jrStatusTexts=[];
  for(const si of data.statusInfo||[]){
   for(const info of[...(si.mainLineInfo||[]),...(si.subLineInfo||[])]){
    const text=info.text?.ja||info.name?.ja;
    if(text&&!jrStatusTexts.includes(text))jrStatusTexts.push(text);}}
 }catch(e){
  jrError=e.message;jrTrains=[];
  throw e;}}
const SOTETSU_KINDS={0:"特急",1:"急行",2:"快速",4:"各駅停車",5:"通勤特急",6:"通勤急行",7:"快速",8:"特急"};
const SOTETSU_STATIONS={"74": "渋谷", "73": "代官山", "72": "中目黒", "71": "祐天寺", "70": "学芸大学", "69": "都立大学", "68": "自由が丘", "67": "田園調布", "66": "多摩川", "65": "新丸子", "64": "武蔵小杉", "63": "元住吉", "62": "日吉", "79": "和光市", "78": "地下鉄成増", "77": "小竹向原", "76": "池袋", "75": "新宿三丁目", "86": "小川町", "85": "森林公園", "84": "高坂", "83": "坂戸", "82": "川越市", "81": "上福岡", "80": "志木", "97": "西武球場前", "96": "武蔵丘", "95": "飯能", "94": "入間市", "93": "小手指", "92": "西所沢", "91": "所沢", "90": "清瀬", "89": "保谷", "88": "石神井公園", "87": "練馬", "124": "目黒", "123": "不動前", "122": "武蔵小山", "121": "西小山", "120": "洗足", "119": "大岡山", "118": "奥沢", "117": "田園調布", "116": "多摩川", "115": "新丸子", "114": "武蔵小杉", "113": "元住吉", "131": "赤羽岩淵", "130": "王子神谷", "129": "駒込", "128": "市ヶ谷", "127": "溜池山王", "126": "麻布十番", "125": "白金高輪", "133": "浦和美園", "132": "鳩ケ谷", "141": "西高島平", "140": "高島平", "139": "本蓮沼", "138": "新板橋", "137": "巣鴨", "136": "日比谷", "135": "御成門", "134": "三田", "29": "新横浜", "28": "羽沢横浜国大", "8": "西谷", "1": "横浜", "2": "平沼橋", "3": "西横浜", "4": "天王町", "5": "星川", "6": "和田町", "7": "上星川", "9": "鶴ヶ峰", "10": "二俣川", "11": "希望ヶ丘", "12": "三ツ境", "13": "瀬谷", "14": "大和", "15": "相模大塚", "16": "さがみ野", "17": "かしわ台", "19": "海老名", "21": "南万騎が原", "22": "緑園都市", "23": "弥生台", "24": "いずみ野", "25": "いずみ中央", "26": "ゆめが丘", "27": "湘南台", "48": "川越", "47": "南古谷", "46": "大宮", "45": "武蔵浦和", "44": "赤羽", "43": "池袋", "42": "新宿", "10773": "渋谷", "10279": "恵比寿", "41": "大崎"};
const SOTETSU_SEGMENT={28:"羽沢横浜国大",8:"西谷",9:"鶴ヶ峰",10:"二俣川",11:"希望ヶ丘",12:"三ツ境",13:"瀬谷",14:"大和",15:"相模大塚",16:"さがみ野",17:"かしわ台",19:"海老名"};
async function sotetsuMerge(trains){
 try{
  const scr=jrScreen();if(!scr)return trains;
  const nameIdx={};scr.stations.forEach((st,i)=>nameIdx[st[1]]=i);
  const hazawaIdx=nameIdx["羽沢横浜国大"];if(hazawaIdx==null)return trains;
  const list=await fetchSotetsuTrains();
  const seg=[];
  for(const st of list){
   const atId=st.station_id,nextId=st.next_station_id;
   let idx=null;
   if(atId!=null&&SOTETSU_SEGMENT[atId])idx=nameIdx[SOTETSU_SEGMENT[atId]];
   else if(nextId!=null&&SOTETSU_SEGMENT[nextId]){
    const ni=nameIdx[SOTETSU_SEGMENT[nextId]];
    idx=st.direction==="down"?ni-0.5:ni+0.5;}
   if(idx==null||idx<hazawaIdx-0.51)continue;
   const kind=SOTETSU_KINDS[st.train_kind_id]||"各駅停車";
   const dest=SOTETSU_STATIONS[st.destination_station_id]||"";
   seg.push({trainNo:String(st.train_number||""),typeFull:kind,
    typeAbbr:kind==="各駅停車"?"各停":kind,dest,destAbbr:dest,nickname:"",nicknameNo:"",
    delay:st.delay||0,cars:st.train_length_id||null,congClass:null,congRate:null,
    lineColor:"#009ad6",lineName:"相鉄線",lineCode:1801,side:st.direction==="down"?"rightSide":"leftSide",
    lane:"lane1",tileId:"sot"+st.train_number,idx,up:st.direction!=="down",timetable:[],carsInfo:null,
    sotetsu:true,sotetsuKind:st.train_kind_id,destId:st.destination_station_id,
    stationId:atId,nextId});}
  if(!seg.length)return trains;
  await Promise.all(seg.map(t=>sotetsuStopsFor(t)));
  const kept=trains.filter(t=>t.idx<hazawaIdx-0.01);
  return kept.concat(seg);
 }catch(e){return trains;}}
function jrBanner(){
 if(!jrError&&!jrStatusTexts.length)return"";
 const text=jrError?`JRの列車位置を取得できませんでした（${jrError}）`:jrStatusTexts[0];
 return `<button class="banner yellow" id="jrBannerBtn">${jrError?esc(text):"運行情報あり"}</button>`;}
function jrPeopleHtml(t){
 const green=greenCarMetaHtml(t);
 if(t.congClass==null)return green;
 const level=Math.min(5,Math.max(1,t.congClass+1));
 return peopleHtml(level)+green;}
function jrTimeMin(hhmm){
 if(!hhmm)return null;
 const[h,m]=hhmm.split(":").map(Number);
 if(isNaN(h)||isNaN(m))return null;
 let v=h*60+m;
 const nowRaw=jrNowRawMin();
 if(v<240)v+=1440;                       // 0-4時は深夜（前日ダイヤ）
 else if(nowRaw<240&&v<720)v+=1440;      // 深夜帯の初電（4-12時）は翌朝
 return v;}
function jrNowRawMin(){
 const parts=new Intl.DateTimeFormat("ja-JP",{timeZone:"Asia/Tokyo",hour:"numeric",minute:"numeric",hour12:false}).formatToParts(new Date());
 const h=+parts.find(x=>x.type==="hour").value%24,m=+parts.find(x=>x.type==="minute").value;
 return h*60+m;}
function jrNowMin(){
 let v=jrNowRawMin();if(v<240)v+=1440;return v;}
const jrRouteSupplementCache=new Map();
/* 補完キャッシュは5分バケットで期限を切る（終電間際に古い補完で
   最終判定しないため） */
function supplementBucket(){return Math.floor(Date.now()/300000);}
function jrDepartList(){
 const st=jrStation();if(!st)return[];
 const now=jrNowMin(),wantUp=selJ.dir==="up";
 const list=[];
 const scr=jrScreen();
 const idxByName={};scr.stations.forEach((x,i)=>{if(!(x[1] in idxByName))idxByName[x[1]]=i;});
 for(const t of[...jrTrains,...jrExtraTrains]){
  if(selJ.screen==="49"&&t.lane==="lane2"
   &&(st[1]==="北千住"||st[1]==="綾瀬"))continue;
  let up=t.up;
  const ti=t.timetable.findIndex(x=>x.stationName?.ja===st[1]);
  if(ti>=0){
   const after=t.timetable.slice(ti+1).find(x=>idxByName[x.stationName?.ja]!=null);
   const before=[...t.timetable.slice(0,ti)].reverse()
    .find(x=>idxByName[x.stationName?.ja]!=null);
   if(after)up=idxByName[after.stationName.ja]<idxByName[st[1]];
   else if(before)up=idxByName[before.stationName.ja]>idxByName[st[1]];}
  if(up!==wantUp)continue;
  const e=t.timetable.find(x=>x.stationName?.ja===st[1]&&x.pass===0);
  if(!e)continue;
  if(formalDest(t.dest)===st[1])continue;
  const ei=t.timetable.indexOf(e);
  if(!t.timetable.slice(ei+1).some(x=>x.pass===0))continue;
  const prospect=jrTimeMin(e.prospectArrival),plan=jrTimeMin(e.planArrival);
  const sortKey=prospect??plan;
  if(sortKey==null||sortKey<now-2)continue;
  list.push({t,e,plan,prospect,sortKey});}
 const suppKey=[selJ.screen,st[1],selJ.dir,supplementBucket()].join("|");
 /* 5分バケット境界・取得失敗で補完が消えないよう、前バケットの
    未発車分を引き継ぐ（新しい取得が終われば差し替わる） */
 let supp=jrRouteSupplementCache.get(suppKey)||[];
 if(!supp.length){
  const prev=jrRouteSupplementCache.get(
   [selJ.screen,st[1],selJ.dir,supplementBucket()-1].join("|"))||[];
  supp=prev.filter(e=>genTimeMin(e.time)!=null&&genTimeMin(e.time)>=now-2);}
 const have=new Set(list.map(x=>normTrainNo("jr",x.t.trainNo)).filter(Boolean));
 const usedLive=new Set();
 const seenJrSupplement=new Set();
 for(const e of supp){
  if(list.length>=40)break;
  const eNo=normTrainNo("jr",e.no);
  if(eNo&&have.has(eNo))continue;
  const sKey=[e.time,formalDest(e.dest||""),eNo].join("|");
  if(seenJrSupplement.has(sKey))continue;
  seenJrSupplement.add(sKey);
  /* 列番が無い補完は時刻の近さ（±3分）・行先・種別で在線と同一判定する */
  const eMin=genTimeMin(e.time);
  const dup=list.findIndex((x,xi)=>!usedLive.has(xi)&&eMin!=null&&x.sortKey!=null
   &&Math.min(Math.abs(x.sortKey-eMin),
     x.plan!=null?Math.abs(x.plan-eMin):Infinity)<=3
   &&formalDest(x.t.dest)===formalDest(e.dest)
   &&(!e.type||!x.t.typeAbbr||e.type===x.t.typeAbbr||e.type===x.t.typeFull
      ||(e.type==="普通"&&/普通|各駅停車|各停/.test(x.t.typeFull||x.t.typeAbbr||""))));
  if(dup>=0){usedLive.add(dup);continue;}
  list.push({t:{trainNo:e.no,typeAbbr:e.type,typeFull:e.type,dest:e.dest,delay:e.delay||0,
    cars:null,up:selJ.dir==="up",idx:jrStationIdx(),timetable:[],lineColor:"#"+(scr.color||"009e60"),
    lineName:e.lineName||"",
    supplement:true,platform:e.platform||""},
   e:{prospectArrival:e.time,planArrival:e.time,pass:0},plan:genTimeMin(e.time),
   prospect:genTimeMin(e.time),sortKey:genTimeMin(e.time)});
  if(eNo)have.add(eNo);}
 list.sort((a,b)=>a.sortKey-b.sortKey);
 return list.slice(0,40);}
async function fetchJrRouteSupplement(){
 const scr=jrScreen(),st=jrStation();if(!scr||!st)return;
 const key=[selJ.screen,st[1],selJ.dir,supplementBucket()].join("|");
 if(jrRouteSupplementCache.has(key))return;
 for(const k of jrRouteSupplementCache.keys())
  if(+k.split("|").pop()<supplementBucket()-1)jrRouteSupplementCache.delete(k);
 const end=selJ.dir==="up"?scr.stations[0]:scr.stations[scr.stations.length-1];
 if(!end||end[1]===st[1]){jrRouteSupplementCache.set(key,[]);return;}
 try{
  const d=await genFetchJson(`${API_BASE}/jr/routes?fromName=${encodeURIComponent(st[1])}&toName=${encodeURIComponent(end[1])}`);
  /* 経路検索は乗換経路を返すため、そのままでは別路線が混入する
     （埼京線渋谷に副都心線急行等）。選択駅発・許可系統・画面内方面の
     第1区間だけを補完に使う。 */
  const allowed=[...jrAllowedLineNames(st[1])].sort((a,b)=>b.length-a.length);
  const stIdx=scr.stations.findIndex(x=>x[1]===st[1]);
  const entries=[];
  let eligibleCount=0,hasNextDay=false;
  for(const route of d.routes||[]){
   const leg=(route.lines||[])[0];if(!leg)continue;
   if(stripPrefecture(leg.from?.name||"")!==st[1])continue;
   const legName=jrNormLineName(leg.name||"");
   const lineHit=allowed.find(a=>legName.startsWith(a));
   if(!lineHit)continue; /* 許可系統外経路は補完にも件数判定にも入れない */
   const toName=stripPrefecture(leg.to?.name||"");
   const toIdx=scr.stations.findIndex(x=>x[1]===toName);
   if(toIdx>=0&&(selJ.dir==="up"?toIdx>stIdx:toIdx<stIdx))continue;
   const time=String(leg.from?.date||leg.from?.onTimeDate||"").slice(11,16);
   if(!validClockTime(time))continue;
   eligibleCount++;
   /* 翌朝分（4時境界の向こう側）は補完に入れないが、終電を越えて
      翌朝まで見えている証明として件数判定に使う */
   const th=+time.slice(0,2);
   if(th>=4&&th<=9&&genTimeMin(time)<jrNowMin()-120){hasNextDay=true;continue;}
   const type=legName.slice(lineHit.length).replace(/電車$/,"")||"普通";
   entries.push({time,type,lineName:leg.name||"",
    dest:stripPrefecture(String(leg.boundFor||"").replace(/行$/,"")),no:"",
    platform:String(leg.from?.platform?.number||""),
    delay:leg.from?.delayMinutes||0});}
  const supp=futureTimetableEntries(entries,st[1]).slice(0,7);
  /* Val経路検索は最大7経路。許可系統の当日分が7件未満で、かつ
     全経路も7件未満（窓で切れていない）か、翌朝分まで見えている
     場合だけ終電まで網羅とみなす。取得失敗時は exhaustive=false。 */
  supp.exhaustive=hasNextDay
   ||((d.routes||[]).length<7&&eligibleCount<7);
  jrRouteSupplementCache.set(key,supp);
 }catch(e){jrRouteSupplementCache.set(key,[]);}}
function jrScreenHeadHtml(){
 const scr=jrScreen();
 return muiHtml("segmented",{label:"路線",value:"current",
  options:[{value:"current",label:scr?scr.name+(scr.sub?"（"+scr.sub+"）":""):"路線"},
           {value:"all",label:"路線を変更"}]},
  ()=>showLines());}
function bindJrCommon(pane){
 bindOperatorSwitch(pane);
 const bb=pane.querySelector("#jrBannerBtn");
 if(bb)bb.onclick=()=>openDialog(`<div class="dialog-head"><h2>運行情報</h2></div>
  <div class="dialog-body" style="white-space:pre-wrap">${esc(jrStatusTexts.join("\n\n")||"この画面に関する運行情報はありません。平常どおり運転しています。")}</div>
  <div class="dialog-actions"><button class="btn-text" onclick="closeDialog()">閉じる</button></div>`);
 const sb=pane.querySelector("#jrScreenBtn"),ab=pane.querySelector("#jrAllScreens");
 if(sb)sb.onclick=()=>setView("stations");
 if(ab)ab.onclick=()=>setView("stations");}
function jrStopsHtml(t){
 // timetableInfo は次駅以降。選択駅以降を停車駅案内として出す
 const st=jrStation();
 let start=st?t.timetable.findIndex(x=>x.stationName?.ja===st[1]):0;
 if(start<0)start=0;
 /* 番号は停車駅列全体から経路を特定して解決する（現在画面外の
    駅に他社・他路線記号を付けない。例: 東海道線画面の常磐線列車） */
 const routeNums=routeNumberingForStops(
  t.timetable.map(e=>({name:e.stationName?.ja||""})),
  {op:"jr",lineId:selJ.screen,train:t,originOp:"jr",originLine:selJ.screen});
 return t.timetable.slice(start).map((e,i)=>{
  const rn=routeNums[start+i];
  const jnum=rn&&rn.code?{numCode:rn.code,numColor:rn.color,
    numImg:rn.img||jrNumberingImg(rn.code),numScope:rn.scope,lineColor:rn.color}
   :{numCode:"",numColor:"#888",numImg:"",lineColor:(rn&&rn.color)||"#"+(jrScreen()?.color||"009e60")};
  if(e.pass!==0)return stopRowHtml({name:e.stationName?.ja||"",passing:true,...jnum});
  const plan=e.planArrival,prospect=e.prospectArrival;
  const late=plan&&prospect&&jrTimeMin(prospect)>jrTimeMin(plan);
  return stopRowHtml({name:e.stationName?.ja||"",current:i===0,...jnum,
   timeLabel:i===0?"発車見込":"到着予定",
   timeHtml:late?`<s>${esc(plan)}</s> <span class="est">${esc(prospect)}</span>`:esc(prospect||plan||"")});}).join("")
  +truncationNoticeHtml(t.timetable[t.timetable.length-1]?.stationName?.ja,t.dest);}
function jrYamanoteStopsHtml(t){
 if(t.carsInfo&&t.carsInfo.length)
  return `<p style="font-weight:700;padding:6px 0">号車別混雑</p>
   <div class="car-infos" style="padding:0;flex-wrap:wrap">${t.carsInfo.map(c=>{
    const cr=c.congestionRate||{},eq=c.equipment||{};
    const tags=[eq.weaklyAirConCar?.valid?"弱冷":"",eq.wheelchair?.valid?"車椅子":"",eq.stroller?.valid?"ベビーカー":""].filter(Boolean).join("・");
    return `<div class="car-cell" style="min-width:56px"><b>${c.carNo}号車</b>
     ${cr.valid?peopleHtml(Math.min(5,(cr.class||1)+1))+"<br>"+(cr.rate!=null?cr.rate+"%":""):"－"}
     <br>${c.temperature?.valid?c.temperature.value+"℃":"-"}${tags?`<br>${tags}`:""}</div>`;}).join("")}</div>
   <p class="notice">山手線は時刻表データが無いため、停車駅時刻は表示できません。</p>`;
 return `<p class="empty">山手線は時刻表データが無いため、停車駅時刻は表示できません。</p>`;}
function renderJrDepart(keepScroll=true){
 const pane=$("pane-depart"),scroll=pane.scrollTop;keepPaneHeight(pane);
 const scr=jrScreen(),st=jrStation();
 const upCount=jrTrains.filter(t=>t.up).length,downCount=jrTrains.length-upCount;
 const maxDelay=jrTrains.reduce((m,t)=>Math.max(m,t.delay||0),0);
 let listHtml;
 if(selJ.screen==="68"){
  // 山手線は時刻表が無く発車時刻を組めないため、接近順のみ表示する
  const stIdx=jrStationIdx(),wantUp=selJ.dir==="up",n=scr.stations.length;
  const approaching=jrTrains.filter(t=>t.up===wantUp).map(t=>{
   /* 外回り(up)は駅添字増加方向、内回りは減少方向。接近距離は
      進行方向に測る（神田停車中 d=0 が先頭）。 */
   let d=wantUp?stIdx-t.idx:t.idx-stIdx;
   d=((d%n)+n)%n;
   return{t,d};}).sort((a,b)=>a.d-b.d).slice(0,10);
  listHtml=`<p class="empty">山手線は列車位置データに時刻表が含まれないため、<br>発車時刻は表示できません。接近順のみ表示します。</p>
   <div class="depart-list">${approaching.map(({t,d},i)=>{
    const style=jrTypeStyle(t.typeFull,t.lineColor,t,scr.name);
    return departRowHtml({key:"j_"+selJ.screen+"_"+t.trainNo,
     badgeStyle:typeStyleCss(style),typeHtml:typeNameHtml(t.typeAbbr||t.typeFull,style),
     typeName:t.typeAbbr,dest:t.dest,destNumHtml:destNumJr(t.dest,scr,t.lineColor,t),destSuffix:false,
     order:`${i+1}番目に接近`,
     timeHtml:d<1?"まもなく":`あと${Math.round(d)}駅`,timeStyle:"font-size:22px",
     subHtml:t.trainNo?`<span class="train-no">列車番号 ${esc(genNoDisp(t.tokyu?"tokyu":"sotetsu",t.trainNo))}</span>`:"",
     metaHtml:`<span>${t.cars?t.cars+"両":""}</span>${jrPeopleHtml(t)}`,
     posHtml:posLineHtml((()=>{const names=scr.stations.map(x=>x[1]);
       const lo=Math.floor(t.idx),hi=Math.ceil(t.idx);
       const remain=d<0.51?"まもなく到着":`あと約${Math.max(1,Math.round(d))}駅`;
       const where=Math.abs(t.idx-lo)<0.01?`${names[lo%n]}駅 停車中`
        :t.up?`${names[lo%n]}〜${names[hi%n]}間を走行中`
             :`${names[hi%n]}〜${names[lo%n]}間を走行中`;
       return `現在 ${where}（${remain}）`;})()),
     /* 全列車各駅停車のため「次は○○」は全列車同一で情報量が無く出さない */
     womenHtml:womenLinkHtml({op:t.sotetsu?"sotetsu":"jr",lineName:scr.name,type:t.typeFull,dest:t.dest,cars:t.cars}),
     hasStops:!!(t.carsInfo&&t.carsInfo.length),stopsLabel:"号車別混雑",
     stopsHtml:jrYamanoteStopsHtml(t)});}).join("")}</div>`;
 }else{
  const list=jrDepartList();
  if(list.length<40&&!jrRouteSupplementCache.has([selJ.screen,st?.[1],selJ.dir,supplementBucket()].join("|")))
   fetchJrRouteSupplement().then(()=>{if(operator==="jr")renderJrDepart(true);});
  /* JR東日本 最終列車判定: Val補完が終電まで網羅でき、表示が40本で
     切れていない場合だけ。停車・通過は列車時刻表の pass で確定する。 */
  const jrSupp=jrRouteSupplementCache.get([selJ.screen,st?.[1],selJ.dir,supplementBucket()].join("|"))||[];
  const jrFinalFlags=(jrSupp.exhaustive&&list.length&&list.length<40)
   ?finalTrainFlags(list.map(({t,sortKey})=>({dest:t.dest,
     depMin:sortKey,preDepart:!!t.preDepart,
     passes:destName=>{
      const hit=(t.timetable||[]).find(x=>genNormName(x.stationName?.ja||"")
       ===genNormName(destName));
      return hit?hit.pass!==0:null;}})),
    scr.stations.map(x=>x[1]),jrStationIdx(),selJ.dir==="up"?-1:1)
   :[];
  listHtml=list.length?`<div class="depart-list">${list.map(({t,e,plan,prospect},i)=>{
   const style=jrTypeStyle(t.typeFull,t.lineColor,t,scr.name);
   const late=plan!=null&&prospect!=null&&prospect>plan;
   return departRowHtml({key:"j_"+selJ.screen+"_"+t.trainNo,
    badgeStyle:typeStyleCss(style),typeHtml:typeNameHtml(t.typeAbbr||t.typeFull,style),
    typeName:t.typeAbbr||t.typeFull,
    dest:t.dest,destNumHtml:t.sotetsu?destNumSotetsu(t.dest,t):destNumJr(t.dest,scr,t.lineColor,t),order:`${i+1}番目の列車`,
    timeHtml:`${esc(e.prospectArrival||e.planArrival||"-")}<span class="suffix"> 頃発</span>`,
    subHtml:(t.trainNo?`<span class="train-no">列車番号 ${esc(t.trainNo)}</span>`:"")
     +(late?`<span>定刻 ${esc(e.planArrival)} 到着</span>`:"")
     +(t.delay?`<span class="delay-pill">+${t.delay}分</span>`:""),
    metaHtml:`<span>${t.cars?t.cars+"両":""}</span>${jrNicknameLabel(t)?`<span>${esc(jrNicknameLabel(t))}</span>`:""}${jrPeopleHtml(t)}`,
    posHtml:t.supplement?"":posLineHtml(t.preDepart?`発車前（${scr.stations[Math.round(t.idx)]?.[1]||""}駅で停泊中）`
     :describePos(scr.stations.map(x=>x[1]),t.idx,jrStationIdx(),t.up)),
    guideHtml:guideHtml([
     jrFinalFlags[i]?"最終列車です。":"",
     t.preDepart?"夜間停泊中の初電です。":"",
     nextStopGuide((()=>{const st=jrStation();
      const start=st?t.timetable.findIndex(x=>x.stationName?.ja===st[1]):-1;
      if(start<0)return"";
      const after=t.timetable.slice(start+1);
      /* 隣駅に停まる各停では全列車同一表示になるため、通過駅が
         ある場合だけ次停車駅を案内する */
      return after.length&&after[0].pass!==0
       ?after.find(x=>x.pass===0)?.stationName?.ja:"";})()),
     t.dest&&!scr.stations.some(x=>x[1]===t.dest)?`${displayDest(t.dest)}方面へ直通します。`:"",
     jrNicknameLabel(t)?`${jrNicknameLabel(t)}です。`:""]),
    womenHtml:womenLinkHtml({op:t.sotetsu?"sotetsu":"jr",lineName:scr.name,type:t.typeFull,dest:t.dest,cars:t.cars}),
    stopsHtml:jrStopsHtml(t)});}).join("")}
   ${noteDetailsHtml("在線列車の到着見込から構成した近似表示です（発車時刻・のりばは含まれません）。夜間停泊中の初電も含みます。")}</div>`
   :`<p class="empty">表示できる発車列車がありません。<br>終電後、または在線列車がこの駅に停車しない場合があります。</p>
     ${noteDetailsHtml("在線列車の到着見込から構成した近似表示です。夜間停泊中の初電も含みます。")}`;}
 pane.innerHTML=`<div class="loc-head">${operatorSwitchHtml()}${jrBanner()}
  ${jrUpdated?`<p class="updated">${jrUpdated} 現在</p>`:""}</div>
  ${transferChipsHtml()}
  <button class="card station-head" id="jrStationHead">
   ${st?jrStationNumHtml(st,scr):""}
   <span><span class="nm">${esc(st?st[1]:selJ.stationCode)}</span><br>
   <span class="dir">${esc(scr?scr.name:"")}・${esc(jrDirLabel(selJ.dir))}</span></span>
   <span class="swap">${icon("swap_vert",24)}</span></button>
  ${muiHtml("chips",{value:selJ.dir,extra:"駅を変更",
    options:[{value:"up",label:jrDirLabel("up")},{value:"down",label:jrDirLabel("down")},
     ...jrBranchChips(scr,st)]},
    v=>{if(v==="__extra")return setView("stations");
     if(String(v).startsWith("branch|")){
      const[,screen,code,dir]=String(v).split("|");
      return selectJr(screen,+code,dir);}
     selectJr(selJ.screen,selJ.stationCode,v);})}
  ${listHtml}`;
 bindJrCommon(pane);
 bindDepartToggles(pane,key=>toggleDepart(key));
 $("jrStationHead").onclick=()=>selectJr(selJ.screen,selJ.stationCode,selJ.dir==="up"?"down":"up");
 if(keepScroll)restoreScroll(pane,scroll);}
/* 分岐ピルは画面定義マスタのbranchLines（公式の分岐定義）由来のみ出す。
   複数系統が集まる画面（中央・総武の中央快速/総武快速分岐等）では公式どおりに現れ、
   ヒューリスティックな推定ピルは出さない。 */
/* JRの分岐駅では分岐先画面の方面もチップで選べるようにする */
function jrBranchChips(scr,st){
 if(!scr||!st)return[];
 const idx=scr.stations.findIndex(x=>x[2]===st[2]);
 const seen=new Set(),out=[];
 for(const[bi,label,target,stationCode]of scr.branches||[]){
  if(bi!==idx||jrBranchIsCrossOperator(label))continue;
  const resolved=resolveJrBranch(JR_SCREENS,selJ.screen,st[1],label,target,stationCode);
  if(!resolved||resolved.screen===selJ.screen)continue;
  const dir=branchDir("jr",selJ.screen,st[1],"jr",resolved.screen,"",label);
  const key=resolved.screen+"|"+dir;
  if(seen.has(key))continue;seen.add(key);
  out.push({value:"branch|"+resolved.screen+"|"+resolved.stationCode+"|"+dir,
   label:label+"方面"});}
 return out;}
function jrBranchPills(scr){
 const out={};
 const seen=new Set();
 for(const[idx,label,target,stationCode,color]of scr.branches||[]){
  const key=idx+"_"+label+"_"+target;
  if(seen.has(key))continue;seen.add(key);
  /* 相鉄・東京メトロへの直通は台帳（throughLinks.js）のピルでリンク化する */
  if(jrBranchIsCrossOperator(label))continue;
  const resolved=resolveJrBranch(JR_SCREENS,selJ.screen,scr.stations[idx]?.[1],label,target,stationCode);
  const pill=resolved
   ?`<button class="branch-pill right" data-jbranch="${resolved.screen}" data-jbstation="${resolved.stationCode}" title="${esc(label)}へ">${esc(shortBranchLabel(label,false))}</button>`
   :`<span class="branch-pill right static" title="この路線の画面はありません">${esc(shortBranchLabel(label,false))}</span>`;
  const dir=resolved
   ?branchDir("jr",selJ.screen,scr.stations[idx]?.[1],"jr",resolved.screen,"",label)
   :"down";
  const byDir=out[idx]=out[idx]||{down:[],up:[]};
  byDir[dir].push(pill);}
 return out;}
function jrParallelLines(scr,loop){
 // 画面定義のlineL/lineR（並走系統線）を区間ごとに描く
 let html="";
 const copies=loop?3:1,n=scr.stations.length;
 for(const[li,off]of[[0,-20],[2,20]]){
  let start=null,color="";
  for(let i=0;i<=n;i++){
   const c=i<n?(scr.stations[i][5]?.[li]||""):"";
   if(c&&start==null){start=i;color=c;}
   if((!c||c!==color)&&start!=null){
    for(let copy=0;copy<copies;copy++){
     const top=LOC_PAD+(copy*n+start)*ROW_H+ROW_H/2;
     const h=(i-start)*ROW_H;
     html+=`<div style="position:absolute;left:calc(56% + ${off}px);width:6px;margin-left:-3px;border-radius:3px;z-index:1;background:#${color};top:${top}px;height:${h}px"></div>`;}
    start=c?i:null;color=c;}}}
 return html;}
function jrLaneOffset(scr,t){
 if(t.lane!=="lane2")return 0;
 const i=Math.max(0,Math.min(scr.stations.length-1,Math.round(t.idx)));
 for(let d=0;d<scr.stations.length;d++){
  for(const j of[i-d,i+d]){
   const lines=scr.stations[j]?.[5]||[];
   if(lines[0])return -32;
   if(lines[2])return 32;}}
 return 32;}
function renderJrLocation(keepScroll=true){
 const pane=$("pane-location"),scroll=pane.scrollTop;keepPaneHeight(pane);
 const scr=jrScreen();if(!scr){pane.innerHTML=`<p class="empty">路線データがありません</p>`;return;}
 const stIdx=jrStationIdx();
 const branchMap=jrBranchPills(scr);
 const loop=selJ.screen==="68",nSt=scr.stations.length;
 const rowHtml=(s,i,copy)=>{
  const color=s[4]?"#"+s[4]:"#"+(scr.color||"009e60");
  return `<div class="st-row ${i%2?"alt":""} ${copy===0&&i===stIdx?"current":""}" data-jstation="${s[2]}"${copy!==0?' aria-hidden="true"':""}>
   <button class="st-label" data-jpick="${s[2]}"${copy!==0?' tabindex="-1"':""}>
    <span class="nm">${esc(s[1])}</span><br>
    ${jrStationNumHtml(s,scr)}
   </button><span class="st-dot" style="border-color:${color}"></span>${copy===0?throughPillsHtml("jr",selJ.screen,s[1],branchMap[i]):""}</div>`;};
 const rows=loop
  ?[-1,0,1].map(copy=>scr.stations.map((s,i)=>rowHtml(s,i,copy)).join("")).join("")
  :scr.stations.map((s,i)=>rowHtml(s,i,0)).join("");
 const posGroups={};
 jrTrains.forEach(t=>{const k=t.tileId+"_"+t.up+"_"+t.lane;(posGroups[k]=posGroups[k]||[]).push(t);});
 const front=Object.values(posGroups).map(g=>g[0]);
 const laneLast={true:[],false:[]};
 front.slice().sort((a,b)=>a.idx-b.idx).forEach(t=>{
  const y=LOC_PAD+t.idx*ROW_H+ROW_H/2;
  const lanes=laneLast[t.up];
  let lane=lanes.findIndex(lastY=>y-lastY>=96);
  if(lane<0){lane=lanes.length;lanes.push(y);}else lanes[lane]=y;
  t._lane=lane;});
 stackGroups={};
 const cardCopies=loop?[-1,0,1]:[0];
 const cards=cardCopies.map(copy=>front.map(t=>{
  const y=LOC_PAD+(t.idx+(copy+ (loop?1:0))* (loop?nSt:0))*ROW_H+ROW_H/2;
  const group=posGroups[t.tileId+"_"+t.up+"_"+t.lane];
  const style=jrTypeStyle(t.typeFull,t.lineColor,t,scr.name);
  const cars=t.cars?`${t.cars}両`:"";
  const dest=t.destAbbr&&t.dest.length>5?t.destAbbr:t.dest;
  const band=bandHtml(`${t.typeAbbr||t.typeFull||""}・${dest}`,cars,t.sotetsu?destNumSotetsu(dest,t):destNumJr(dest,scr,t.lineColor,t),"",style);
  const delay=t.delay?`<span class="delay-bubble">+${t.delay}分</span>`:"";
  const sub=`<div class="sub">${trainIconSvg()}${cardPeopleHtml(t.congClass==null?0:Math.min(5,t.congClass+1))}${womenBadgeHtml({op:t.sotetsu?"sotetsu":"jr",lineName:scr.name,type:t.typeFull,dest:t.dest,cars:t.cars})}</div>`;
  const layers=group.slice(1,3).map((g,i)=>
   `<span class="stack-wrap" style="transform:translate(${(i+1)*7}px,${(i+1)*8}px);z-index:${-1-i}"><span class="stack-layer"></span></span>`).join("");
  const count="";/* 同一区間複数本は重ね輪郭のみで本数表示なし（デザイン仕様） */
  let attr=`data-jr-train="${esc(t.trainNo)}"`;
  if(group.length>1){
   const key="j_"+t.tileId+"_"+t.up+"_"+t.lane;
   stackGroups[key]=group.map(g=>{const gs=jrTypeStyle(g.typeFull,g.lineColor,g,scr.name);return{operator:"jr",code:g.trainNo,cls:"",
    style:typeStyleCss(gs),typeHtml:typeNameHtml(g.typeFull,gs),
    type:g.typeFull,dest:formalDest(g.dest),numHtml:g.sotetsu?destNumSotetsu(g.dest,g):destNumJr(g.dest,scr,g.lineColor,g),sub:`${jrNicknameLabel(g)?jrNicknameLabel(g)+" ":""}${g.cars?g.cars+"両 ":""}${g.trainNo}`,delay:g.delay||0};});
   attr=`data-stack="${key}"`;}
  return `<button class="train-card ${t.up?"up":"down"}" ${attr}${loop&&copy!==0?' aria-hidden="true" tabindex="-1"':""}
   style="${typeStyleCss(style)};top:${y}px;z-index:3;${jrLaneOffset(scr,t)?`margin-${t.up?"right":"left"}:${t.up?-jrLaneOffset(scr,t):jrLaneOffset(scr,t)}px;`:""}">
   ${layers}${delay}${count}${trainCardBodyHtml(t.up,band,sub)}
  </button>`;}).join("")).join("");
 pane.innerHTML=`<div class="loc-head">${operatorSwitchHtml()}${jrBanner()}
  ${jrUpdated?`<p class="updated">${jrUpdated} 現在</p>`:""}
  </div><div class="dir-label top"><span>${esc(jrDirLabel("up"))}</span></div>
  <div class="loc-wrap" style="height:${(loop?nSt*3:scr.stations.length)*ROW_H+LOC_PAD*2}px">
   <div class="loc-line" style="background:#${esc(scr.color||"009e60")}"></div>${jrParallelLines(scr,loop)}
   <div class="loc-rows">${rows}</div>${cards}</div>
  <div class="dir-label bottom"><span>${esc(jrDirLabel("down"))}</span></div>
  ${noteDetailsHtml("列車位置はJR東日本アプリの公開データを中継表示しています。実際の位置・遅延と異なる場合があります。")}`;
 bindJrCommon(pane);
 pane.querySelectorAll("[data-jpick]").forEach(b=>b.onclick=()=>selectJr(selJ.screen,+b.dataset.jpick,selJ.dir));
 pane.querySelectorAll("[data-jbranch]").forEach(b=>b.onclick=()=>selectJr(b.dataset.jbranch,+b.dataset.jbstation,selJ.dir));
 bindThroughPills(pane);
 pane.querySelectorAll("[data-jr-train]").forEach(b=>b.onclick=()=>{
  const t=jrTrains.find(x=>x.trainNo===b.dataset.jrTrain);if(t)showJrTrainSheet(t);});
 pane.querySelectorAll("[data-stack]").forEach(b=>b.onclick=()=>showStackSheet(b.dataset.stack));
 if(loop){
  const loopH=nSt*ROW_H;
  pane.onscroll=()=>{
   if(pane.scrollTop<loopH*0.5)pane.scrollTop+=loopH;
   else if(pane.scrollTop>loopH*2.5)pane.scrollTop-=loopH;};
  if(keepScroll&&scroll>0){
   let sc=scroll;
   while(sc<loopH*0.5)sc+=loopH;
   while(sc>loopH*2.5)sc-=loopH;
   pane.scrollTop=sc;
  }else{
   pane.scrollTop=LOC_PAD+(nSt+stIdx)*ROW_H-(pane.clientHeight+locHeadH(pane))/2+ROW_H/2;
  }
 }else{
  pane.onscroll=null;
  if(keepScroll)restoreScroll(pane,scroll);
 }}
function centerJrStation(smooth){
 const pane=$("pane-location");cancelPaneScrollRestore(pane);
 const rows=pane.querySelectorAll(`[data-jstation="${selJ.stationCode}"]`);
 const row=selJ.screen==="68"&&rows.length>1?rows[1]:rows[0];
 if(!row)return;
 pane.scrollTo({top:Math.max(0,row.offsetTop+LOC_PAD-(pane.clientHeight+locHeadH(pane))/2+ROW_H/2),behavior:smooth&&!reducedMotion()?"smooth":"auto"});}
async function selectJr(screen,stationCode,dir){return withBusy("発車案内を読み込んでいます…",()=>selectJrInner(screen,stationCode,dir));}
/* 常磐線各駅停車は千代田線・小田急線と直通1画面（
   「1画面化が本意」）。JR画面49への入口（路線選択・駅選択・My駅・
   乗換チップ・初期表示）はすべて伊勢原〜取手の直通ビューへ寄せる。
   北千住はC18、綾瀬〜北千住間の快速列車は直通ビュー側で除外済み
   （lane2を取り込まない）。dirはJR49の上下（down=綾瀬・北千住方面）で、
   直通ビュー（駅列 伊勢原→取手、down=取手方面）とは向きが逆。 */
async function openJobanThrough(stationName,jrDir){
 const line=genLines("metro").find(l=>l.id==="chiyoda");
 if(!line)return;
 const st=line.stations.find(s=>s[2]===stationName)
  ||line.stations.find(s=>s[2]==="北千住");
 const gst=genEnsure("metro");
 gst.sel={line:"chiyoda",station:st[0],dir:jrDir==="down"?"up":"down"};
 store.set("metroSel",gst.sel);
 expanded.clear();stopsCache.clear();pickerOpen=null;
 if(operator!=="metro")await setOperator("metro");
 else{updateAppBar();await refresh(true);renderAll(false);}
 if(view==="stations")setView(returnView||"depart");
 requestAnimationFrame(()=>centerGenStation(true));}
async function selectJrInner(screen,stationCode,dir){
 if(String(screen)==="49"){
  const st=(JR_SCREENS["49"]?.stations||[]).find(s=>s[2]===stationCode);
  selJ={screen:"49",stationCode,dir};store.set("jrSel",selJ);
  return openJobanThrough(st?st[1]:"北千住",dir);}
 expanded.clear();stopsCache.clear();
 const screenChanged=screen!==selJ.screen;
 selJ={screen,stationCode,dir};store.set("jrSel",selJ);
 updateAppBar();
 if(screenChanged){jrTrains=[];await refresh(true);}
 else renderAll(false);
 if(view==="stations")setView(returnView||"depart");
 requestAnimationFrame(()=>centerJrStation(true));}
function jrScreenListItem(code){
 const scr=JR_SCREENS[code];if(!scr)return null;
 const first=scr.stations[0],last=scr.stations[scr.stations.length-1];
 return{label:code==="57"?"中央線快速・中央本線・篠ノ井線（東京～長野）"
   :code==="102-12"?"上野東京ライン・宇都宮線（黒磯～熱海）"
   :scr.name+(scr.sub?"（"+scr.sub+"）":""),
  sub:code==="57"?"東京 〜 長野":code==="102-12"?"黒磯 〜 熱海"
   :(first?first[1]:"")+" 〜 "+(last?last[1]:""),
  numHtml:(()=>{const sym=JR_SCREEN_SYMBOL[code]||"";
   const rep=sym?(scr.stations.map(x=>jrComplementedNum(x,scr).code)
    .find(c=>(c.match(/^[A-Za-z]+/)?.[0]||"")===sym)||""):"";
   const symImg=sym?extraNumberingImg(sym+"00"):"";
   return symImg?`<img class="num-img num-jr" src="${symImg}" alt="${esc(sym)}">`
    :rep?jrNumHtml(rep,"#"+(scr.color||"009e60"))
    :numBadgeHtml(scr.name.slice(0,2),"#"+(scr.color||"009e60"));})(),
  star:code===selJ.screen,starOn:code===selJ.screen,code};}
function renderJrStations(keepScroll=true){
 const pane=$("pane-stations");
 const _scroll=paneScrollCapture(pane,keepScroll);
 const scr=jrScreen();
 const q=searchQuery.trim();
 const stationItems=(scr?scr.stations:[])
  /* 駅選択はJRの駅のみ（相鉄区間のSO記号駅は出さない。羽沢横浜国大は境界駅として残す） */
  .filter(st=>!/^SO\d/.test(String(st[3]||""))||st[1]==="羽沢横浜国大")
  .filter(st=>!q||st[1].includes(q));

 const myItems=myStationsJ.map(m=>{
  const ms=JR_SCREENS[m.screen];if(!ms)return null;
  const st=ms.stations.find(x=>x[2]===m.stationCode);if(!st)return null;
  return{label:st[1],sub:ms.name+"・"+(m.dir==="up"?"上方向":"下方向"),
   numHtml:jrStationNumHtml(st,ms),star:true,starOn:true,
   go:[m.screen,m.stationCode,m.dir]};}).filter(Boolean);
 const stList=stationItems.map(st=>({
  label:st[1],numHtml:jrStationNumHtml(st,scr),
  star:true,starOn:myStationsJ.some(m=>m.screen===selJ.screen&&m.stationCode===st[2]),
  choices:[
   {label:jrDirLabel("up"),kind:"pick",dir:"up"},
   {label:jrDirLabel("down"),kind:"pick",dir:"down"},
   {label:"My駅（"+jrDirLabel("up")+"）",star:true,kind:"my",dir:"up",
    pressed:myStationsJ.some(m=>m.screen===selJ.screen&&m.stationCode===st[2]&&m.dir==="up")},
   {label:"My駅（"+jrDirLabel("down")+"）",star:true,kind:"my",dir:"down",
    pressed:myStationsJ.some(m=>m.screen===selJ.screen&&m.stationCode===st[2]&&m.dir==="down")}]}));
 pane.innerHTML=`${operatorSwitchHtml()}
  ${!q?nearbyHtml():""}
  ${!q&&myItems.length?`<p class="section-title">My駅</p>`+muiHtml("list",{items:myItems},
    (kind,i)=>{if(kind==="pick")selectJr(myItems[i].go[0],myItems[i].go[1],myItems[i].go[2]);}):""}
  ${sectionTitleHtml(JR_SCREEN_SYMBOL[selJ.screen]||"",(scr?scr.name:"")+" の駅","#"+(scr?.color||"009e60"))}
  ${muiHtml("search",{value:searchQuery,placeholder:"駅名で検索"},
    v=>{searchQuery=v;renderJrStations(false);})}
  ${stationItems.length?muiHtml("list",
    {items:stList,openIndex:stationItems.findIndex(st=>pickerOpen==="j"+st[2])},
    (kind,i,j)=>{
     const st=stationItems[i];
     if(kind==="pick"||kind==="star"){
      pickerOpen=pickerOpen==="j"+st[2]?null:"j"+st[2];renderJrStations();}
     else if(kind==="choice"){const c=stList[i].choices[j];
      if(c.kind==="pick")selectJr(selJ.screen,st[2],c.dir);
      else{
       const item={screen:selJ.screen,stationCode:st[2],dir:c.dir};
       if(myStationsJ.some(m=>m.screen===item.screen&&m.stationCode===item.stationCode&&m.dir===c.dir))
        myStationsJ=myStationsJ.filter(m=>!(m.screen===item.screen&&m.stationCode===item.stationCode&&m.dir===c.dir));
       else myStationsJ=[...myStationsJ,item];
       myStationStore.save("jr",myStationsJ);renderJrStations();}}})
   :`<p class="empty">該当する駅がありません</p>`}
  <div style="height:24px"></div>`;
 bindOperatorSwitch(pane);bindNearby(pane);
 paneScrollRestore(pane,_scroll);}
function showJrTrainSheet(t){
 const scr=jrScreen();
 const style=jrTypeStyle(t.typeFull,t.lineColor,t,scr.name);
 let bodyHtml;
 if(t.carsInfo&&t.carsInfo.length){
  // 山手線: 号車別混雑・温度・設備
  bodyHtml=`<div class="timeline"><p style="font-weight:700;padding:6px 0">号車別混雑</p>
   <div class="car-infos" style="padding:0;flex-wrap:wrap">${t.carsInfo.map(c=>{
    const cr=c.congestionRate||{},eq=c.equipment||{};
    const tags=[eq.weaklyAirConCar?.valid?"弱冷":"",eq.wheelchair?.valid?"車椅子":"",eq.stroller?.valid?"ベビーカー":""].filter(Boolean).join("・");
    return `<div class="car-cell" style="min-width:56px"><b>${c.carNo}号車</b>
     ${cr.valid?peopleHtml(Math.min(5,(cr.class||1)+1))+"<br>"+(cr.rate!=null?cr.rate+"%":""):"－"}
     <br>${c.temperature?.valid?c.temperature.value+"℃":"-"}${tags?`<br>${tags}`:""}</div>`;}).join("")}</div>
   <p class="notice">山手線は時刻表データが無いため、停車駅時刻は表示できません。</p></div>`;
 }else{
  if(t.sotetsu&&t.sotetsuStops&&t.sotetsuStops.length){
   let nextMarked=false;
   const routeHint2=sotetsuRouteHint(t.sotetsuStops);
   const passedFlags2=sotetsuPassedFlags(t.sotetsuStops,t);
   const rows2=t.sotetsuStops.map((x,xi)=>{
    const plan=x.supposed_arrival_time||null,est=x["estimated_arrival_time_ja"]||plan;
    const passed=passedFlags2[xi];
    const isNext=x.will_stop&&!passed&&!nextMarked;if(isNext)nextMarked=true;
    const late=plan&&est&&jrTimeMin(est)>jrTimeMin(plan);
    const timeHtml=!x.will_stop?`<span class="pass-tag">通過</span>`:late?`<s>${esc(plan)}</s><span class="est">${esc(est)}</span>`:esc(est||plan||"");
    /* 東急直通区間の駅は東急の記号（武蔵小杉TY11/MG11・渋谷TY01）。
       JR画面の駅マスタ（JS15/JA10）で引かない */
    const comp2=sotetsuStationNum(x.name_ja,x.station_id,t.destId,routeHint2,{stops:t.sotetsuStops,passed,dest:t.dest});
    return `<div class="tl-row ${x.will_stop?"stop":"passing"} ${passed?"passed":""} ${isNext?"next":""}" ${isNext?'id="tl-next"':""} style="--line-color:${comp2?.color||"#009ad6"}">
     <span class="tm">${timeHtml}</span>${tlNumHtml(comp2?comp2.code:"",comp2?comp2.color:"#009ad6",{passing:!x.will_stop,passed})}
     <span class="nm">${esc(x.name_ja)}</span>
     <span>${isNext?`<span class="tag next-tag">次駅</span>`:passed&&x.will_stop?`<span class="tag">通過済み</span>`:""}</span></div>`;}).join("");
   bodyHtml=timelineBox(rows2+truncationNoticeHtml(t.sotetsuStops[t.sotetsuStops.length-1]?.name_ja,t.dest),
    "#009ad6",`<p class="notice tl-notice">時刻は到着定刻／見込です。</p>`);
  }else{
  const routeNums=routeNumberingForStops(
   t.timetable.map(e=>({name:e.stationName?.ja||""})),
   {op:"jr",lineId:selJ.screen,train:t,originOp:"jr",originLine:selJ.screen});
  const rows=t.timetable.map((e,i)=>{
   const plan=e.planArrival,prospect=e.prospectArrival;
   const late=plan&&prospect&&jrTimeMin(prospect)>jrTimeMin(plan);
   const timeHtml=e.pass!==0?`<span class="pass-tag">通過</span>`
    :late?`<s>${esc(plan)}</s><span class="est">${esc(prospect)}</span>`
    :esc(prospect||plan||"");
   const rn=routeNums[i];
   return `<div class="tl-row ${e.pass===0?"stop":"passing"} ${i===0?"next":""}" ${i===0?'id="tl-next"':""} style="--line-color:${(rn&&rn.color)||"#"+(scr?.color||"009e60")}">
    <span class="tm">${timeHtml}</span>${tlNumHtml(rn?rn.code:"",(rn&&rn.color)||"#"+(scr?.color||"009e60"),{passing:e.pass!==0,img:rn&&rn.code?(rn.img||jrNumberingImg(rn.code)):"",scope:rn?rn.scope:""})}
    <span class="nm">${esc(stripPrefecture(e.stationName?.ja||""))}</span>
    <span>${i===0?`<span class="tag next-tag">次駅</span>`:""}</span></div>`;}).join("");
  bodyHtml=timelineBox((rows||"<p class='empty'>停車駅情報がありません</p>")
   +truncationNoticeHtml(t.timetable[t.timetable.length-1]?.stationName?.ja,t.dest),
   t.lineColor,`<p class="notice tl-notice">時刻は到着定刻／見込です（通過済み駅は表示しません）。</p>`,
   {runningBeforeNext:!t.preDepart});}}
 openSheet(`<div class="sheet-handle"></div>
  ${trainSheetHead({line:t.lineName||scr?.name||"JR線",lineColor:t.lineColor,
   typeHtml:typeChipHtml(style,t.typeFull),
   trainName:jrNicknameLabel(t)||"",no:t.trainNo,cars:t.cars||"",
   destNumHtml:t.sotetsu?destNumSotetsu(t.dest,t):destNumJr(t.dest,scr,t.lineColor,t),
   dest:t.dest,destSuffix:!/方面$/.test(t.dest),delay:t.delay||0,
   womenHtml:womenLinkHtml({op:t.sotetsu?"sotetsu":"jr",
    lineName:scr?.name||t.lineName||"",type:t.typeFull,dest:t.dest,cars:t.cars}),
   metaHtml:`${t.preDepart?`<span>発車前（夜間停泊・初電）</span>`:""}`})}
  ${crowdCardHtml(t.congClass!=null?Math.min(5,Math.max(1,t.congClass+1)):0,t.congRate!=null?`混雑率 ${t.congRate}%`:"",t)}
  <div class="dialog-body" id="sheetBody" style="padding:0">${bodyHtml}</div>
  <div class="dialog-actions"><button class="btn-text" onclick="closeSheet()">閉じる</button></div>`);
 scrollSheetToNext();}

/* ===== 都営地下鉄 ===== */
const TOEI_LINES=[{"id": 4, "name": "浅草線", "color": "#e14131", "stations": [["A01", "西馬込"], ["A02", "馬込"], ["A03", "中延"], ["A04", "戸越"], ["A05", "五反田"], ["A06", "高輪台"], ["A07", "泉岳寺"], ["A08", "三田"], ["A09", "大門"], ["A10", "新橋"], ["A11", "東銀座"], ["A12", "宝町"], ["A13", "日本橋"], ["A14", "人形町"], ["A15", "東日本橋"], ["A16", "浅草橋"], ["A17", "蔵前"], ["A18", "浅草"], ["A19", "本所吾妻橋"], ["A20", "押上"]]}, {"id": 2, "name": "三田線", "color": "#006cb6", "stations": [["I01", "目黒"], ["I02", "白金台"], ["I03", "白金高輪"], ["I04", "三田"], ["I05", "芝公園"], ["I06", "御成門"], ["I07", "内幸町"], ["I08", "日比谷"], ["I09", "大手町"], ["I10", "神保町"], ["I11", "水道橋"], ["I12", "春日"], ["I13", "白山"], ["I14", "千石"], ["I15", "巣鴨"], ["I16", "西巣鴨"], ["I17", "新板橋"], ["I18", "板橋区役所前"], ["I19", "板橋本町"], ["I20", "本蓮沼"], ["I21", "志村坂上"], ["I22", "志村三丁目"], ["I23", "蓮根"], ["I24", "西台"], ["I25", "高島平"], ["I26", "新高島平"], ["I27", "西高島平"]]}, {"id": 3, "name": "新宿線", "color": "#b0c144", "stations": [["S01", "新宿"], ["S02", "新宿三丁目"], ["S03", "曙橋"], ["S04", "市ヶ谷"], ["S05", "九段下"], ["S06", "神保町"], ["S07", "小川町"], ["S08", "岩本町"], ["S09", "馬喰横山"], ["S10", "浜町"], ["S11", "森下"], ["S12", "菊川"], ["S13", "住吉"], ["S14", "西大島"], ["S15", "大島"], ["S16", "東大島"], ["S17", "船堀"], ["S18", "一之江"], ["S19", "瑞江"], ["S20", "篠崎"], ["S21", "本八幡"]]}, {"id": 1, "name": "大江戸線", "color": "#c6035d", "stations": [["E28", "都庁前"], ["E01", "新宿西口"], ["E02", "東新宿"], ["E03", "若松河田"], ["E04", "牛込柳町"], ["E05", "牛込神楽坂"], ["E06", "飯田橋"], ["E07", "春日"], ["E08", "本郷三丁目"], ["E09", "上野御徒町"], ["E10", "新御徒町"], ["E11", "蔵前"], ["E12", "両国"], ["E13", "森下"], ["E14", "清澄白河"], ["E15", "門前仲町"], ["E16", "月島"], ["E17", "勝どき"], ["E18", "築地市場"], ["E19", "汐留"], ["E20", "大門"], ["E21", "赤羽橋"], ["E22", "麻布十番"], ["E23", "六本木"], ["E24", "青山一丁目"], ["E25", "国立競技場"], ["E26", "代々木"], ["E27", "新宿"], ["E28", "都庁前"], ["E29", "西新宿五丁目"], ["E30", "中野坂上"], ["E31", "東中野"], ["E32", "中井"], ["E33", "落合南長崎"], ["E34", "新江古田"], ["E35", "練馬"], ["E36", "豊島園"], ["E37", "練馬春日町"], ["E38", "光が丘"]]}];
let selT=store.get("toeiSel",{line:3,station:"S10",dir:"down"});
let toeiOpTrains=[],toeiUpdated=null,myStationsT=myStationStore.load("toei");
function toeiLineDef(){return TOEI_LINES.find(l=>l.id===selT.line)||TOEI_LINES[2];}
function toeiStationName(code){const st=toeiLineDef().stations.find(x=>x[0]===code);return st?st[1]:code;}
function toeiDirLabel(dir){const l=toeiLineDef();
 return dir==="down"?l.stations[l.stations.length-1][1]+"方面":l.stations[0][1]+"方面";}
async function refreshToei(){
 const td=await fetch(API_BASE+"/toei/train/"+selT.line).then(r=>{if(!r.ok)throw new Error("都営API "+r.status);return r.json();});
 const posStation={};for(const pp of td.positions||[])if(pp.station)posStation[pp.id]=pp.station.id;
 toeiOpTrains=(td.trains||[]).map(t=>({no:t.no,type:normalizeTypeName(t.type)||"各駅停車",
  up:t.direction==="left",idx:(parseInt(t.id,10)-1)/2,posId:t.id,direction:t.direction,
  stationId:posStation[t.id]||posStation[String(parseInt(t.id,10)+1)]||posStation[String(parseInt(t.id,10)-1)]||"",
  delay:parseInt(t.delay_minutes||"0",10)||0,dest:t.destination||"",from:t.departure||""}))
  .filter(t=>!isNaN(t.idx));
 const n=new Date();
 toeiUpdated=`${String(n.getHours()).padStart(2,"0")}:${String(n.getMinutes()).padStart(2,"0")}:${String(n.getSeconds()).padStart(2,"0")}`;}
function toeiBanner(){return"";}
function toeiLineTabs(){
 return muiHtml("segmented",{label:"路線",value:selT.line,
  options:TOEI_LINES.map(l=>({value:l.id,label:l.name}))},
  async v=>{selT={line:+v,station:TOEI_LINES.find(l=>l.id===+v).stations[0][0],dir:selT.dir};
   store.set("toeiSel",selT);updateAppBar();await refresh(true);});}
function bindToeiCommon(pane){
 bindOperatorSwitch(pane);
 const bb=pane.querySelector("#toeiBannerBtn");
 if(bb)bb.onclick=()=>window.open("https://www.kotsu.metro.tokyo.jp/subway/schedule/","_blank","noopener");}
/* 都営: 実車表示（新宿線急行=赤地白文字、各停=青地白文字、浅草線系統は
   5社共通の色地白文字、普通=黒地白文字） */
function toeiTypeStyleObj(t){
 const type=displayTypeName(t.type||"");
 const hit=TYPE_STYLE_TABLE.toei[type];
 if(hit)return typeStyleFor("toei",type);
 if(/急行/.test(type))return typeStyleFor("toei","急行");
 return{bg:toeiLineDef().color,fg:"#fff",bd:toeiLineDef().color};}
function toeiTypeStyle(t){return typeStyleCss(toeiTypeStyleObj(t));}
const toeiSupplementCache=new Map();
function renderToeiDepart(keepScroll=true){
 const pane=$("pane-depart"),scroll=pane.scrollTop;keepPaneHeight(pane);
 const l=toeiLineDef();
 const stIdx=l.stations.findIndex(x=>x[0]===selT.station);
 const suppKey=[l.id,selT.station,selT.dir,supplementBucket()].join("|");
 if(!toeiSupplementCache.has(suppKey)){
  toeiSupplementCache.set(suppKey,[]);
  fetchTimetableSupplement("toei",{id:l.id,stations:l.stations.map(x=>[x[0],x[0],x[1]])},
   [selT.station,selT.station,l.stations[stIdx][1]],selT.dir)
   .then(entries=>{for(const k of toeiSupplementCache.keys())
     if(+k.split("|").pop()<supplementBucket()-1)toeiSupplementCache.delete(k);
    toeiSupplementCache.set(suppKey,entries);
    if(operator==="toei"&&entries.length)renderToeiDepart(true);})
   .catch(()=>{});}
 const list=toeiOpTrains.filter(t=>t.up===(selT.dir==="up"))
  .filter(t=>selT.dir==="up"?t.idx>=stIdx-0.01:t.idx<=stIdx+0.01)
  .filter(t=>formalDest(t.dest)!==l.stations[stIdx][1])
  .filter(t=>{const di=l.stations.findIndex(x=>x[1]===formalDest(t.dest));
   return di<0||(selT.dir==="up"?di<stIdx:di>stIdx);})
  .sort((a,b)=>selT.dir==="up"?a.idx-b.idx:b.idx-a.idx).slice(0,40);
 const haveNo=new Set(list.map(t=>normTrainNo("toei",t.no)).filter(Boolean));
 const usedToei=new Set();
 const seenToeiSupplement=new Set();
 /* 5分バケット境界で補完が消えないよう前バケットの未発車分を引き継ぐ */
 const cachedToeiSupp=toeiSupplementCache.get(suppKey);
 const toeiSuppEntries=(cachedToeiSupp&&cachedToeiSupp.length)?cachedToeiSupp:
  (toeiSupplementCache.get([l.id,selT.station,selT.dir,supplementBucket()-1].join("|"))||[])
   .filter(e=>genTimeMin(e.time)!=null&&genTimeMin(e.time)>=jrNowMin()-2);
 for(const e of toeiSuppEntries){
  if(list.length>=40)break;
  if(e.no&&haveNo.has(normTrainNo("toei",e.no)))continue;
  const sKey=[e.time,formalDest(e.dest||""),normTrainNo("toei",e.no)].join("|");
  if(seenToeiSupplement.has(sKey))continue;
  seenToeiSupplement.add(sKey);
  const dupIdx=list.findIndex((t,ti)=>!usedToei.has(ti)&&!t.supplement
   &&destsEquivalent(t.dest,e.dest)&&typesEquivalent(t.type,e.type)
   &&Math.abs((jrNowMin()+Math.abs(t.idx-stIdx)*2+(t.delay||0))-genTimeMin(e.time))<=3);
  if(dupIdx>=0){usedToei.add(dupIdx);continue;}
  list.push({no:e.no,type:e.type||"各駅停車",up:selT.dir==="up",idx:stIdx,delay:0,
   dest:e.dest,from:e.fromName==="__START__"?l.stations[stIdx][1]:"",depTime:e.time,supplement:true,
   stopsLoader:supplementStopsLoader("metro",e,[selT.station,selT.station,l.stations[stIdx][1]],null)});
  if(e.no)haveNo.add(normTrainNo("toei",e.no));}
 list.sort((a,b)=>{
  const av=a.depTime?genTimeMin(a.depTime):jrNowMin()+Math.abs(a.idx-stIdx)*2+(a.delay||0);
  const bv=b.depTime?genTimeMin(b.depTime):jrNowMin()+Math.abs(b.idx-stIdx)*2+(b.delay||0);
  return av-bv||Math.abs(a.idx-stIdx)-Math.abs(b.idx-stIdx);});
 const toeiSupp=toeiSupplementCache.get(suppKey)||[];
 const toeiFinalFlags=(toeiSupp.exhaustive&&list.length&&list.length<40)
  ?finalTrainFlags(list.map(t=>({dest:t.dest,
     depMin:t.depTime?genTimeMin(t.depTime)
      :jrNowMin()+Math.abs(t.idx-stIdx)*2+(t.delay||0)})),
     l.stations.map(x=>x[1]),stIdx,selT.dir==="up"?-1:1)
  :[];
 const cards=list.map((t,i)=>{
  const dist=Math.round(Math.abs(t.idx-stIdx));
  return departRowHtml({key:"to_"+t.no,badgeCls:"",badgeStyle:toeiTypeStyle(t),
   typeHtml:typeNameHtml(t.type,toeiTypeStyleObj(t)),
   typeName:t.type,dest:t.dest,destNumHtml:destNumToei(t.dest,l.id),order:`${i+1}番目の列車`,
   timeHtml:t.depTime?`${esc(t.depTime)}<span class="suffix"> 発</span>`:dist===0?`停車中<span class="suffix"> 現在</span>`:`${dist}<span class="suffix"> 駅先</span>`,
   subHtml:`<span class="train-no">列車番号 ${esc(t.no)}</span>${t.delay?`<span class="delay-pill">+${t.delay}分</span>`:""}`,
   metaHtml:`<span>${t.from?esc(t.from)+"発":""}</span>`,
   posHtml:t.supplement?"":posLineHtml(describePos(l.stations.map(x=>x[1]),t.idx,stIdx,t.up)),
   guideHtml:guideHtml([toeiFinalFlags[i]?"最終列車です。":"",
    t.dest&&!l.stations.some(x=>x[1]===t.dest)?`${displayDest(t.dest)}方面へ直通します。`:"",
    t.from?`${t.from}発です。`:""]),
   womenHtml:womenLinkHtml({op:"toei",lineName:l.name,type:t.type,dest:t.dest}),
    hasStops:!!t.stopsLoader});}).join("");
 pane.innerHTML=`${operatorSwitchHtml()}${toeiBanner()}
  ${transferChipsHtml()}
  <button class="card station-head" id="toeiStationHead" style="border-left-color:${l.color}">
   ${numBadgeHtml(selT.station,l.color)}
   <span><span class="nm">${esc(toeiStationName(selT.station))}</span><br>
   <span class="dir">${esc(l.name)}・${esc(toeiDirLabel(selT.dir))}</span></span>
   <span class="swap">${icon("swap_vert",24)}</span></button>
  ${muiHtml("chips",{value:selT.dir,extra:"駅を変更",
    options:[{value:"up",label:toeiDirLabel("up")},{value:"down",label:toeiDirLabel("down")}]},
    v=>v==="__extra"?setView("stations"):selectToei(selT.station,v))}
  ${toeiUpdated?`<p class="updated">${toeiUpdated} 更新</p>`:""}
  <div class="depart-list">${cards||`<p class="empty">表示できる列車がありません。</p>`}
   </div>`;
 bindToeiCommon(pane);
 bindDepartToggles(pane,key=>toggleDepart(key,async()=>{
  const t=list.find(x=>"to_"+x.no===key);
  if(!t?.stopsLoader)return "";
  const stops=await t.stopsLoader().catch(()=>null);
  if(!stops?.length)return `<p class="empty">停車駅情報を取得できませんでした</p>`;
  const si=stops.findIndex(x=>genNormName(x.name)===genNormName(l.stations[stIdx][1]));
  return stops.slice(si>=0?si:0).map(x=>stopRowHtml({name:x.name,passing:x.passing,
   numCode:x.num||"",numColor:l.color,lineColor:l.color,
   timeHtml:x.passing?"":esc(x.time||x.plan||"")})).join("");}));
 $("toeiStationHead").onclick=()=>selectToei(selT.station,selT.dir==="up"?"down":"up");
 if(keepScroll)restoreScroll(pane,scroll);}
function toeiOpStopsHtml(t){
 const l=toeiLineDef();
 const seq=t.up?[...l.stations].reverse():l.stations;
 return seq.filter(([code])=>{const ci=l.stations.findIndex(x=>x[0]===code);
   return !(t.up?ci>t.idx+0.01:ci<t.idx-0.01);}).map(([code,name])=>{
  const ci=l.stations.findIndex(x=>x[0]===code);
  const current=Math.abs(ci-t.idx)<0.01;
  return stopRowHtml({name,current,numCode:code,numColor:l.color,timeLabel:current?"現在位置":"",timeHtml:""});}).join("")
  +truncationNoticeHtml(seq[seq.length-1]?.[1],t.dest);}
function renderToeiLocation(keepScroll=true){
 stackGroups={};
 const pane=$("pane-location"),scroll=pane.scrollTop;keepPaneHeight(pane);
 const l=toeiLineDef();
 const rows=l.stations.map(([code,name],i)=>`
  <div class="st-row ${i%2?"alt":""} ${code===selT.station?"current":""}" data-tstation="${code}">
   <button class="st-label" data-tpick="${code}">
    <span class="nm">${esc(name)}</span><br>${numBadgeHtml(code,l.color)}
   </button><span class="st-dot" style="border-color:${l.color}"></span>${throughPillsHtml("toei",String(l.id),name)}</div>`).join("");
 const groups={};
 toeiOpTrains.forEach(t=>{const k=t.idx+"_"+t.up;(groups[k]=groups[k]||[]).push(t);});
 const cards=Object.values(groups).map(g=>{
  const t=g[0],y=LOC_PAD+t.idx*ROW_H+ROW_H/2;
  const band=bandHtml(`${t.type}・${formalDest(t.dest)}`,"",destNumToei(t.dest,l.id));
  const delay=t.delay?`<span class="delay-bubble">+${t.delay}分</span>`:"";
  const layers=g.slice(1,3).map((x,i)=>
   `<span class="stack-wrap" style="transform:translate(${(i+1)*7}px,${(i+1)*8}px);z-index:${-1-i}"><span class="stack-layer"></span></span>`).join("");
  const count="";/* 同一区間複数本は重ね輪郭のみで本数表示なし（デザイン仕様） */
  let attr=`data-toei-op-train="${esc(t.no)}"`;
  if(g.length>1){const key="toeiOp_"+t.idx+"_"+t.up;
   stackGroups[key]=g.map(x=>({operator:"toeiOp",code:x.no,cls:"",style:toeiTypeStyle(x),
    type:x.type,dest:formalDest(x.dest),numHtml:destNumToei(x.dest,l.id),sub:x.no,delay:x.delay||0}));
   attr=`data-stack="${key}"`;}
  return `<button class="train-card ${t.up?"up":"down"}" ${attr}
   style="${toeiTypeStyle(t)};top:${y}px;z-index:3">
   ${layers}${delay}${count}${trainCardBodyHtml(t.up,band,`<div class="sub">${trainIconSvg()}${cardPeopleHtml(0)}${womenBadgeHtml({op:"toei",lineName:typeof l!=="undefined"&&l?l.name:"都営新宿線",type:t.type,dest:t.dest})}</div>`)}
  </button>`;}).join("");
 pane.innerHTML=`<div class="loc-head">${operatorSwitchHtml()}${toeiBanner()}
  ${toeiUpdated?`<p class="updated">${toeiUpdated} 現在</p>`:""}
  </div><div class="dir-label top"><span>${esc(toeiDirLabel("up"))}</span></div>
  <div class="loc-wrap" style="height:${l.stations.length*ROW_H+LOC_PAD*2}px">
   <div class="loc-line" style="background:${l.color}"></div>
   <div class="loc-rows">${rows}</div>${cards}</div>
  <div class="dir-label bottom"><span>${esc(toeiDirLabel("down"))}</span></div>
  ${noteDetailsHtml("都営地下鉄の列車位置データを中継表示しています。")}`;
 bindToeiCommon(pane);
 pane.querySelectorAll("[data-tpick]").forEach(b=>b.onclick=()=>selectToei(b.dataset.tpick,selT.dir));
 bindThroughPills(pane);
 pane.querySelectorAll("[data-toei-op-train]").forEach(b=>b.onclick=()=>{
  const t=toeiOpTrains.find(x=>x.no===b.dataset.toeiOpTrain);if(t)showToeiOpSheet(t);});
 pane.querySelectorAll("[data-stack]").forEach(b=>b.onclick=()=>showStackSheet(b.dataset.stack));
 if(keepScroll)restoreScroll(pane,scroll);}
function centerToeiStation(smooth){
 const pane=$("pane-location");cancelPaneScrollRestore(pane);
 const row=pane.querySelector(`[data-tstation="${selT.station}"]`);
 if(!row)return;
 pane.scrollTo({top:Math.max(0,row.offsetTop+LOC_PAD-(pane.clientHeight+locHeadH(pane))/2+ROW_H/2),behavior:smooth&&!reducedMotion()?"smooth":"auto"});}
async function selectToei(code,dir){
 selT={...selT,station:code,dir};store.set("toeiSel",selT);
 expanded.clear();stopsCache.clear();updateAppBar();renderAll(false);
 if(view==="stations")setView(returnView||"depart");
 requestAnimationFrame(()=>centerToeiStation(true));}
function renderToeiStations(keepScroll=true){
 const pane=$("pane-stations");
 const _scroll=paneScrollCapture(pane,keepScroll);
 const q=searchQuery.trim();
 const myItems=myStationsT.map(m=>{
  const l=TOEI_LINES.find(x=>x.id===m.line);if(!l)return null;
  const st=l.stations.find(x=>x[0]===m.station);if(!st)return null;
  return{label:st[1],sub:l.name+"・"+(m.dir==="up"?"上方向":"下方向"),
   numHtml:numBadgeHtml(m.station,l.color),star:true,starOn:true,
   go:[m.line,m.station,m.dir]};}).filter(Boolean);
 const goToei=async(line,code,dir)=>{
  if(+line!==selT.line){selT={line:+line,station:code,dir};store.set("toeiSel",selT);await refresh(true);}
  selectToei(code,dir);};
 pane.innerHTML=`${operatorSwitchHtml()}
  ${!q?nearbyHtml():""}
  ${muiHtml("search",{value:searchQuery,placeholder:"駅名で検索"},
    v=>{searchQuery=v;renderToeiStations(false);})}
  ${!q&&myItems.length?`<p class="section-title">My駅</p>`+muiHtml("list",{items:myItems},
    (kind,i)=>{if(kind==="pick")goToei(...myItems[i].go);}):""}
  ${[toeiLineDef()].map(l=>{
    const items=l.stations.filter(([c,n])=>!q||n.includes(q));
    if(!items.length)return"";
    const list=items.map(([code,name])=>({
     label:name,numHtml:numBadgeHtml(code,l.color),
     star:true,starOn:myStationsT.some(m=>m.line===l.id&&m.station===code),
     choices:[
      {label:"上方向",kind:"pick",dir:"up"},{label:"下方向",kind:"pick",dir:"down"},
      {label:"My駅（上方向）",star:true,kind:"my",dir:"up",
       pressed:myStationsT.some(m=>m.line===l.id&&m.station===code&&m.dir==="up")},
      {label:"My駅（下方向）",star:true,kind:"my",dir:"down",
       pressed:myStationsT.some(m=>m.line===l.id&&m.station===code&&m.dir==="down")}]}));
    return sectionTitleHtml((l.stations[0][0]||"").replace(/\d+$/,""),l.name,l.color)+muiHtml("list",
     {items:list,openIndex:items.findIndex(([code])=>pickerOpen==="t"+l.id+"_"+code)},
     (kind,i,j)=>{
      const[code]=items[i];
      if(kind==="pick"||kind==="star"){
       pickerOpen=pickerOpen==="t"+l.id+"_"+code?null:"t"+l.id+"_"+code;renderToeiStations();}
      else if(kind==="choice"){const c=list[i].choices[j];
       if(c.kind==="pick")goToei(l.id,code,c.dir);
       else{
        const item={line:l.id,station:code,dir:c.dir};
        if(myStationsT.some(m=>m.line===item.line&&m.station===code&&m.dir===c.dir))
         myStationsT=myStationsT.filter(m=>!(m.line===item.line&&m.station===code&&m.dir===c.dir));
        else myStationsT=[...myStationsT,item];
        myStationStore.save("toei",myStationsT);renderToeiStations();}}});}).join("")}
  <div style="height:24px"></div>`;
 bindOperatorSwitch(pane);bindNearby(pane);
 paneScrollRestore(pane,_scroll);}
async function showToeiOpSheet(t){
 const l=toeiLineDef();
 openSheet(`<div class="sheet-handle"></div><div class="dialog-body" style="padding:24px"><p class="loading">停車駅情報を読み込んでいます…</p></div>`);
 let stops=null;
 try{
  const q=new URLSearchParams({train_no:t.no,position_id:t.posId,position_direction:t.direction,station_id:t.stationId||""});
  const r=await fetch(API_BASE+`/toei/stops/${l.id}?`+q);
  if(r.ok){const d=await r.json();stops=d.stops||null;}
 }catch(e){}
 let rows,notice;
 if(stops&&stops.length){
  const now=Date.now();let nextMarked=false;
  /* APIの番号より停車駅列から特定した経路の記号を優先する */
  const routeNums=routeNumberingForStops(stops.map(x=>({name:x.name||""})),
   {op:"toei",lineId:String(l.id),originOp:"toei",originLine:String(l.id)});
  rows=stops.map((x,xi)=>{
   const dep=x.departure_time?new Date(x.departure_time):null;
   const arr=x.arrive_time?new Date(x.arrive_time):null;
   const base=arr||dep;
   const passed=base&&base.getTime()<now-60000;
   const isNext=!passed&&!nextMarked;if(isNext)nextMarked=true;
   const fmt=d=>d?d.toLocaleTimeString("ja-JP",{hour:"2-digit",minute:"2-digit",hour12:false,timeZone:"Asia/Tokyo"}):"";
   const plan=fmt(base);
   const est=base&&t.delay?fmt(new Date(base.getTime()+t.delay*60000)):plan;
   const timeHtml=t.delay&&plan?`<s>${plan}</s><span class="est">${est}</span>`:plan;
   const rn=routeNums[xi];
   const code=rn?rn.code:(x.numbers?x.numbers.symbol+x.numbers.number:"");
   return `<div class="tl-row stop ${passed?"passed":""} ${isNext?"next":""}" ${isNext?'id="tl-next"':""}>
    <span class="tm">${timeHtml}</span>${tlNumHtml(code,(rn&&rn.color)||x.numbers?.background_color||l.color,{passed,img:rn?rn.img:"",scope:rn?rn.scope:""})}
    <span class="nm">${esc(x.name)}</span>
    <span>${isNext?`<span class="tag next-tag">次駅</span>`:passed?`<span class="tag">通過済み</span>`:""}</span></div>`;}).join("");
  notice="時刻は定刻／遅延分を加えた見込です。";
 }else{
  rows="";
  notice="停車駅・時刻情報は取得できません。";}
 openSheet(`<div class="sheet-handle"></div>
  ${trainSheetHead({line:"都営"+l.name,lineColor:l.color,
   typeHtml:typeChipHtml(toeiTypeStyleObj(t),displayTypeName(t.type)),
   no:t.no,from:t.from||"",destNumHtml:destNumToei(t.dest,l.id),dest:t.dest,delay:t.delay||0,
   womenHtml:womenLinkHtml({op:"toei",lineName:l.name,type:t.type,dest:t.dest}),
   metaHtml:""})}
  <div class="dialog-body" id="sheetBody" style="padding:0">
   ${timelineBox((rows||`<p class="empty">${notice}</p>`)
     +(stops&&stops.length?truncationNoticeHtml(stops[stops.length-1]?.name,t.dest):""),
     l.color,rows?`<p class="notice tl-notice">${notice}</p>`:"")}
  </div>
  <div class="dialog-actions"><button class="btn-text" onclick="closeSheet()">閉じる</button></div>`);
 scrollSheetToNext();}
/* ===== 相鉄線 ===== */
const SOTETSU_LINES=[
 {id:1,name:"相鉄本線",color:"#009ad6",stations:[[1,"SO01","横浜"],[2,"SO02","平沼橋"],[3,"SO03","西横浜"],[4,"SO04","天王町"],[5,"SO05","星川"],[6,"SO06","和田町"],[7,"SO07","上星川"],[8,"SO08","西谷"],[9,"SO09","鶴ヶ峰"],[10,"SO10","二俣川"],[11,"SO11","希望ヶ丘"],[12,"SO12","三ツ境"],[13,"SO13","瀬谷"],[14,"SO14","大和"],[15,"SO15","相模大塚"],[16,"SO16","さがみ野"],[17,"SO17","かしわ台"],[19,"SO18","海老名"]]},
 {id:2,name:"いずみ野線",color:"#009ad6",stations:[[10,"SO10","二俣川"],[21,"SO31","南万騎が原"],[22,"SO32","緑園都市"],[23,"SO33","弥生台"],[24,"SO34","いずみ野"],[25,"SO35","いずみ中央"],[26,"SO36","ゆめが丘"],[27,"SO37","湘南台"]]},
 /* 東急新横浜線と相鉄新横浜線は直通1画面（日吉〜海老名）。
    日吉〜羽沢横浜国大は東急の在線、羽沢〜海老名は相鉄の在線で表示する。 */
 {id:3,name:"新横浜線（東急・相鉄直通）",color:"#009ad6",stations:[
  [62,"SH03","日吉"],["sh02","SH02","新綱島"],[29,"SO52","新横浜"],[28,"SO51","羽沢横浜国大"],
  [8,"SO08","西谷"],[9,"SO09","鶴ヶ峰"],[10,"SO10","二俣川"],[11,"SO11","希望ヶ丘"],
  [12,"SO12","三ツ境"],[13,"SO13","瀬谷"],[14,"SO14","大和"],[15,"SO15","相模大塚"],
  [16,"SO16","さがみ野"],[17,"SO17","かしわ台"],[19,"SO18","海老名"]]}];
let selS=store.get("sotetsuSel",{line:1,station:10,dir:"down"});
let sotetsuOpTrains=[],sotetsuTokyuTrains=[],sotetsuUpdated=null,myStationsS=myStationStore.load("sotetsu");
function sotetsuLineDef(){return SOTETSU_LINES.find(l=>l.id===selS.line)||SOTETSU_LINES[0];}
function sotetsuStationName(id){
 return SOTETSU_STATIONS[id]
  ||SOTETSU_LINES.flatMap(l=>l.stations).find(x=>x[0]===id)?.[2]||String(id);}
/* 駅順は全線とも上り終端側（横浜・二俣川・日吉）が画面上。
   dirはAPIの上下（up=横浜・日吉方面）で、上り列車は画面上方へ進む。
   新横浜線直通画面も日吉が上・海老名が下なので符号は本線と同じ。 */
function sotetsuUpSign(l){return -1;}
function sotetsuDirLabel(dir){const l=sotetsuLineDef();
 if(l.id===3){
  if(dir==="up"){
   if(selS.station===62)return"目黒方面";
   if(selS.station==="sh02")return"日吉・目黒方面";
   if(selS.station===29)return"日吉方面";
   if(selS.station===28||selS.station===8)return"新横浜・JR線方面";
   return"新横浜・日吉方面";}
  return selS.station===19?"海老名方面":"海老名方面";}
 return dir==="down"?l.stations[l.stations.length-1][2]+"方面":l.stations[0][2]+"方面";}
async function fetchSotetsuTrains(){
 const r=await fetch("https://external-data.sotetsuapp.com/tid/trains.json?"+Date.now());
 if(!r.ok)throw new Error("相鉄API "+r.status);
 const d=await r.json();return d.trains||[];}
async function sotetsuStopsFor(t){
 if(t.sotetsuStops)return t.sotetsuStops;
 if(t.tokyuStopsLoader){
  try{
   const stops=await t.tokyuStopsLoader();
   t.sotetsuStops=(stops||[]).map(x=>({name_ja:x.name,will_stop:!x.passing,
    supposed_arrival_time:x.plan||x.time||null,
    "estimated_arrival_time_ja":x.time||x.plan||null}));
   const now=jrNowMin();
   t.timetable=t.sotetsuStops.filter(x=>x.will_stop).map(x=>({
    stationName:{ja:x.name_ja},pass:0,planArrival:x.supposed_arrival_time,
    prospectArrival:x["estimated_arrival_time_ja"]}))
    .filter(x=>{const v=jrTimeMin(x.prospectArrival||x.planArrival);
     return v!=null&&v>=now-2;});
  }catch(e){t.sotetsuStops=[];}
  return t.sotetsuStops;}
 try{
  const rr=await fetch("https://api.sotetsuapp.com/api/v1/trains/"+encodeURIComponent(t.trainNo)+"/stop_stations");
  if(!rr.ok)return null;
  const dd=await rr.json();t.sotetsuStops=dd.stop_stations||[];
  const now=jrNowMin();
  t.timetable=t.sotetsuStops.filter(x=>x.will_stop).map(x=>({
   stationName:{ja:x.name_ja},pass:0,planArrival:x.supposed_arrival_time||null,
   prospectArrival:x["estimated_arrival_time_ja"]||x.supposed_arrival_time||null}))
   .filter(x=>{const v=jrTimeMin(x.prospectArrival||x.planArrival);return v!=null&&v>=now-2;});
  return t.sotetsuStops;
 }catch(e){return null;}}
async function fetchTokyuShForSotetsu(){
 /* 東急新横浜線（sh）の在線を相鉄直通画面の日吉〜羽沢区間へ写像する。
    sh駅順は目黒(0)〜日吉(12)〜新横浜(14)〜羽沢(15)〜二俣川(18)。
    羽沢以南は相鉄側の在線と重なるため東急側は羽沢までで切る。 */
 try{
  const d=await genFetchJson(API_BASE+"/tokyu/trackings/sh");
  const out=[];
  for(const slot of d.slots||[]){
   const idx=slot.index/2-12;
   if(idx<-0.5||idx>3.01)continue;
   for(const tr of slot.trains||[]){
    const t={trainNo:String(tr.tid_train_number||""),
     typeFull:TOKYU_KINDS[tr.kind]||"",
     dest:String(tr.destination||"").replace(/\[.*\]$/,""),
     destId:null,delay:+tr.delay_time||0,
     cars:tr.number_of_cars&&+tr.number_of_cars>0?+tr.number_of_cars:null,
     up:tr.direction==="UP",idx:Math.max(0,idx),sotetsu:true,tokyu:true,
     timetable:[],sotetsuStops:null};
    t.typeAbbr=t.typeFull==="各駅停車"?"各停":t.typeFull;
    t.destAbbr=t.dest;
    t.tokyuStopsLoader=async()=>{
     const q={line_id:"sh",
      tid_operation_number:String(tr.tid_operation_number??""),
      tid_train_number:String(tr.tid_train_number||""),
      train_kind:tr.kind||"LOCAL",delay_time:String(tr.delay_time||0),
      direction:tr.direction||"DOWN",position_id:slot.position_id||"",
      position_type:slot.type||"STATION",
      tid_orchestration_number:String(tr.tid_orchestration_number||""),
      tid_affiliation:String(tr.tid_affiliation||""),
      number_of_cars:String(tr.number_of_cars||"")};
     const dd=await tokyuTrackingDetail(q);
     return (dd.planning||[]).map(x=>({name:x.station?.name||"",
      time:(x.expected_time||x.departure_time||"").slice(0,5),
      plan:(x.departure_time||"").slice(0,5),
      passing:!!x.nonstop})).filter(x=>x.name);};
    out.push(t);}}
  sotetsuTokyuTrains=out;
 }catch(e){sotetsuTokyuTrains=[];}}
async function refreshSotetsu(){
 const tokyuPromise=fetchTokyuShForSotetsu();
 const list=await fetchSotetsuTrains();
 await tokyuPromise;
 sotetsuOpTrains=list.map(st=>{
  const kind=SOTETSU_KINDS[st.train_kind_id]||"各駅停車";
  const dest=SOTETSU_STATIONS[st.destination_station_id]||"";
  return{trainNo:String(st.train_number||""),typeFull:kind,typeAbbr:kind==="各駅停車"?"各停":kind,
   dest,destAbbr:dest,destId:st.destination_station_id,delay:st.delay||0,cars:st.train_length_id||null,
   up:st.direction!=="down",stationId:st.station_id,nextId:st.next_station_id,
   lineId:st.line_id,sotetsu:true,timetable:[],sotetsuStops:null};});
 const n=new Date();
 sotetsuUpdated=`${String(n.getHours()).padStart(2,"0")}:${String(n.getMinutes()).padStart(2,"0")}:${String(n.getSeconds()).padStart(2,"0")}`;}
function sotetsuTrainsOnLine(l){
 const ids=l.stations.map(s=>s[0]);
 const base=sotetsuOpTrains.map(t=>{
  let idx=null;
  if(t.stationId!=null&&ids.includes(t.stationId))idx=ids.indexOf(t.stationId);
  else if(t.nextId!=null&&ids.includes(t.nextId)){const ni=ids.indexOf(t.nextId);
   idx=ni-(t.up?sotetsuUpSign(l):-sotetsuUpSign(l))*0.5;}
  return idx==null?null:{...t,idx};}).filter(Boolean);
 return l.id===3?[...base,...sotetsuTokyuTrains]:base;}
function sotetsuBanner(){return"";}
function sotetsuLineTabs(){
 return muiHtml("segmented",{label:"路線",value:selS.line,
  options:SOTETSU_LINES.map(l=>({value:l.id,label:l.name}))},
  v=>{const l=SOTETSU_LINES.find(x=>x.id===+v);
   selS={line:l.id,station:l.stations[0][0],dir:selS.dir};store.set("sotetsuSel",selS);
   updateAppBar();renderAll(false);requestAnimationFrame(()=>centerSotetsuStation(false));});}
function bindSotetsuCommon(pane){
 bindOperatorSwitch(pane);
 const bb=pane.querySelector("#sotetsuBannerBtn");
 if(bb)bb.onclick=()=>window.open("https://www.sotetsu.co.jp/train/status/","_blank","noopener");}
/* 相鉄: 線内完結は色地白文字（特急橙・快速青・急行/通勤急行赤・各停灰）、
   他社直通（特急・通勤特急・各停）は無地（黒地）に方面色文字
   （東横方面=ピンク、目黒方面=水色、JR方面=緑）。東急車は東急の種別色。 */
function sotetsuTypeStyle(t){
 const type=t.typeFull||t.type||"";
 if(t.tokyu)return typeStyleFor("tokyu",type);
 if(/特急|各駅停車|各停/.test(type)){
  const dest=formalDest(t.dest||"");
  const fg=/^(渋谷|池袋|和光市|川越市|森林公園|小竹向原|志木|朝霞台|新木場|豊洲|住吉|押上|北千住|綾瀬|日吉|武蔵小杉|多摩川|自由が丘|中目黒|元町・中華街|横浜)$/.test(dest)?"#ff4da6"
   :/^(目黒|浦和美園|西高島平|白金高輪|白金台|飯田橋|巣鴨|赤羽岩淵|鳩ヶ谷|東川口)$/.test(dest)?"#29b6f6"
   :/^(新宿|大宮|宇都宮|高崎|籠原|古河|小金井|国分寺|大崎|恵比寿|品川)$/.test(dest)?"#4caf50":null;
  /* 横浜行きは線内完結（色地）として扱う */
  if(fg&&dest!=="横浜")return{bg:"#222222",fg,bd:fg};}
 return typeStyleFor("sotetsu",type,"#5a646c");}
function sotetsuTypeColor(t){return sotetsuTypeStyle(t).bg;}
async function renderSotetsuDepart(keepScroll=true){
 const pane=$("pane-depart"),scroll=pane.scrollTop;keepPaneHeight(pane);
 const l=sotetsuLineDef();
 const stIdx=l.stations.findIndex(x=>x[0]===selS.station);
 const stName=l.stations[stIdx]?.[2]||"";
 const sign=selS.dir==="up"?sotetsuUpSign(l):-sotetsuUpSign(l);
 let list=sotetsuTrainsOnLine(l).filter(t=>t.up===(selS.dir==="up"))
  .filter(t=>(t.idx-stIdx)*sign<=0.01)
  .filter(t=>formalDest(t.dest)!==stName)
  .filter(t=>{const di=l.stations.findIndex(x=>x[2]===formalDest(t.dest));
   return di<0||(di-stIdx)*sign>0;})
  .sort((a,b)=>Math.abs(a.idx-stIdx)-Math.abs(b.idx-stIdx)).slice(0,40);
 await Promise.all(list.map(t=>sotetsuStopsFor(t)));
 /* 相鉄stations timetablesで未出発列車を補完する */
 let sotetsuSupplement=[],sotetsuExhaustive=false;
 try{
  const sd=typeof selS.station==="number"?await genFetchJson(`https://api.sotetsuapp.com/api/v1/stations/${selS.station}`):{timetables:[]};
  const wantToward=selS.dir==="up"?"up":"down";
  for(const tt of sd.timetables||[]){
   if(!String(tt.navitime_timetable_url||"").includes("direction="+wantToward))continue;
   for(const x of tt.trains||[]){
    const time=new Date((x.time||0)*1000).toLocaleTimeString("ja-JP",
     {hour:"2-digit",minute:"2-digit",hour12:false,timeZone:"Asia/Tokyo"});
    sotetsuSupplement.push({time,type:x.kind_name_ja==="各停"?"各駅停車":x.kind_name_ja||"",
     dest:x.destination_station_name_ja||"",destId:x.destination_station_id,
     no:String(x.train_no||""),
     platform:String(x.platform||""),delay:x.delay||0,cars:x.train_length||null});}}
  /* 相鉄 stations timetables は次発型（上限7本）。rawが7本未満、
     または翌朝分を含む場合だけ終電まで網羅とみなす */
  sotetsuExhaustive=supplementProof({fetchOk:true,nextTrainLimit:7,
   rawCount:sotetsuSupplement.length,
   rawTimes:sotetsuSupplement.map(x=>x.time)});
  sotetsuSupplement=futureTimetableEntries(sotetsuSupplement,stName);
 }catch(e){sotetsuSupplement=[];sotetsuExhaustive=false;}
 list=list.map(t=>{
  const e=(t.timetable||[]).find(x=>x.stationName.ja===stName);
  return{t,e,sortKey:e?jrTimeMin(e.prospectArrival||e.planArrival):null};})
  .filter(x=>x.e).sort((a,b)=>(a.sortKey??9999)-(b.sortKey??9999));
 const haveSotetsu=new Set(list.map(x=>normTrainNo("sotetsu",x.t.trainNo)).filter(Boolean));
 const usedSotetsu=new Set();
 const seenSotetsuSupplement=new Set();
 for(const e of sotetsuSupplement){
  if(list.length>=40)break;
  if(e.no&&haveSotetsu.has(normTrainNo("sotetsu",e.no)))continue;
  const sKey=[e.time,formalDest(e.dest||""),normTrainNo("sotetsu",e.no)].join("|");
  if(seenSotetsuSupplement.has(sKey))continue;
  seenSotetsuSupplement.add(sKey);
  const dupIdx=list.findIndex((x,xi)=>!usedSotetsu.has(xi)&&!x.t.supplement
   &&x.sortKey!=null&&Math.min(Math.abs(x.sortKey-genTimeMin(e.time)),
     Math.abs((x.sortKey-(x.t.delay||0))-genTimeMin(e.time)))<=3
   &&destsEquivalent(x.t.dest,e.dest)&&typesEquivalent(x.t.typeFull,e.type));
  if(dupIdx>=0){usedSotetsu.add(dupIdx);continue;}
  list.push({t:{trainNo:e.no,typeFull:e.type,typeAbbr:e.type,dest:e.dest,destId:e.destId,delay:e.delay||0,
    cars:e.cars,up:selS.dir==="up",idx:stIdx,supplement:true,platform:e.platform,sotetsuStops:null},
   e:{planArrival:e.time,prospectArrival:e.time},sortKey:genTimeMin(e.time)});
  if(e.no)haveSotetsu.add(normTrainNo("sotetsu",e.no));}
 list.sort((a,b)=>(a.sortKey??9999)-(b.sortKey??9999));
 const sotetsuFinalFlags=(sotetsuExhaustive&&list.length&&list.length<40)
  ?finalTrainFlags(list.map(({t,sortKey})=>({dest:t.dest,depMin:sortKey,
     passes:destName=>{
      const hit=(t.sotetsuStops||[]).find(x=>genNormName(x.name_ja||"")
       ===genNormName(destName));
      return hit?!hit.will_stop:null;}})),
    l.stations.map(x=>x[2]),stIdx,sign)
  :[];
 const cards=list.map(({t,e},i)=>{
  const late=e.planArrival&&e.prospectArrival&&jrTimeMin(e.prospectArrival)>jrTimeMin(e.planArrival);
  const style=sotetsuTypeStyle(t);
  return departRowHtml({key:"so_"+t.trainNo,badgeCls:"",badgeStyle:typeStyleCss(style),
   typeHtml:typeNameHtml(t.typeFull,style),
   typeName:t.typeFull,dest:t.dest,destNumHtml:destNumSotetsu(t.dest,t),order:`${i+1}番目の列車`,
   timeHtml:`${late?`<s>${esc(e.planArrival)}</s> `:""}${esc(e.prospectArrival||e.planArrival||"")}<span class="suffix"> 頃発</span>`,
   subHtml:`<span class="train-no">列車番号 ${esc(genNoDisp(t.tokyu?"tokyu":"sotetsu",t.trainNo))}</span>${t.delay?`<span class="delay-pill">+${t.delay}分</span>`:""}`,
   metaHtml:`<span>${t.cars?t.cars+"両":""}</span>`,
   posHtml:t.supplement?"":posLineHtml(describePos(l.stations.map(x=>x[2]),t.idx,stIdx,(t.up?sotetsuUpSign(l):-sotetsuUpSign(l))<0)),
   guideHtml:guideHtml([
    sotetsuFinalFlags[i]?"最終列車です。":"",
    nextStopGuide((()=>{const stops=t.sotetsuStops||[];
     const si=stops.findIndex(x=>x.name_ja===stName);
     return si>=0&&stops[si+1]&&!stops[si+1].will_stop
      ?stops.slice(si+1).find(x=>x.will_stop)?.name_ja:"";})()),
    t.dest&&!SOTETSU_LINES.flatMap(x=>x.stations).some(x=>x[2]===t.dest)
     ?`${displayDest(t.dest)}方面へ直通します。`:""]),
   womenHtml:womenLinkHtml({op:"sotetsu",lineName:l.name,type:t.typeFull,dest:t.dest,cars:t.cars}),
   hasStops:!!(t.sotetsuStops&&t.sotetsuStops.length)||!!t.supplement,
   stopsHtml:t.sotetsuStops?sotetsuStopsHtml(t):undefined});}).join("");
 pane.innerHTML=`${operatorSwitchHtml()}${sotetsuBanner()}
  ${transferChipsHtml()}
  <button class="card station-head" id="sotetsuStationHead" style="border-left-color:${l.color}">
   ${numBadgeHtml(l.stations[stIdx]?.[1]||"",l.color)}
   <span><span class="nm">${esc(stName)}</span><br>
   <span class="dir">${esc(l.name)}・${esc(sotetsuDirLabel(selS.dir))}</span></span>
   <span class="swap">${icon("swap_vert",24)}</span></button>
  ${muiHtml("chips",{value:selS.dir,extra:"駅を変更",
    options:[{value:"up",label:sotetsuDirLabel("up")},{value:"down",label:sotetsuDirLabel("down")},
     ...branchDirChips("sotetsu",String(l.id),stName)
      .filter(c=>![sotetsuDirLabel("up"),sotetsuDirLabel("down")].includes(c.label))]},
    v=>{if(v==="__extra")return setView("stations");
     if(String(v).startsWith("branch|")){
      const[,lineId,screenDir]=String(v).split("|");
      const nl=SOTETSU_LINES.find(x=>String(x.id)===lineId);
      const nst=nl?.stations.find(x=>x[2]===stName);
      if(nl&&nst){selS={line:nl.id,station:nst[0],
        dir:nl.id===3?(screenDir==="down"?"up":"down"):screenDir};
       store.set("sotetsuSel",selS);updateAppBar();renderAll(false);return;}}
     selectSotetsu(selS.station,v);})}
  ${sotetsuUpdated?`<p class="updated">${sotetsuUpdated} 更新</p>`:""}
  <div class="depart-list">${cards||`<p class="empty">表示できる列車がありません。</p>`}
   </div>`;
 bindSotetsuCommon(pane);
 bindDepartToggles(pane,key=>toggleDepart(key,async()=>{
  const hit=list.find(x=>"so_"+x.t.trainNo===key);
  if(!hit)return "";
  if(!hit.t.sotetsuStops)await sotetsuStopsFor(hit.t);
  return sotetsuStopsHtml(hit.t);}));
 $("sotetsuStationHead").onclick=()=>selectSotetsu(selS.station,selS.dir==="up"?"down":"up");
 if(keepScroll)restoreScroll(pane,scroll);}
function sotetsuPassedFlags(stops,t){
 /* 通過駅は時刻が無いため、後方の停車駅の見込時刻が過ぎていれば
    その手前の通過駅も通過済みとして扱う（帯位置・灰色表示の基準）。
    ただし優等列車では次の停車駅の時刻が過ぎるまで帯が進まないため、
    位置データ（次駅ID・停車駅ID）でも通過済みを決める
    （事例: 特急3131、さがみ野通過済みでも帯が大和の後） */
 const now=jrNowMin();let laterPassed=false;const flags=new Array(stops.length).fill(false);
 for(let i=stops.length-1;i>=0;i--){const x=stops[i];
  const v=jrTimeMin(x["estimated_arrival_time_ja"]||x.supposed_arrival_time||null);
  if(v!=null&&v<now-1)laterPassed=true;
  flags[i]=laterPassed;}
 if(t){
  const idIdx=id=>id==null?-1:stops.findIndex(x=>+x.station_id===+id);
  let boundary=-1;
  const ni=idIdx(t.nextId);
  if(ni>=0)boundary=ni;               /* 次駅より前は全て通過済み */
  else{const si=idIdx(t.stationId);
   if(si>=0)boundary=si;}             /* 停車中の駅自体は通過済みにしない */
  if(boundary>0)for(let i=0;i<boundary;i++)flags[i]=true;}
 return flags;}
function sotetsuStopsHtml(t){
 if(!t.sotetsuStops)return `<p class="empty">停車駅情報を取得できませんでした</p>`;
 const passedFlags=sotetsuPassedFlags(t.sotetsuStops,t);
 const routeHint=sotetsuRouteHint(t.sotetsuStops);
 return t.sotetsuStops.map((x,xi)=>{
  const plan=x.supposed_arrival_time||null,est=x["estimated_arrival_time_ja"]||plan;
  const passed=passedFlags[xi];
  const sn=sotetsuStationNum(x.name_ja,x.station_id,t.destId,routeHint,{stops:t.sotetsuStops,passed,dest:t.dest});
  return stopRowHtml({name:x.name_ja,passing:!x.will_stop,passed,
   numCode:sn?sn.code:"",numColor:sn?sn.color:"#5a646c",
   lineColor:sn?sn.color:"#5a646c",
   timeLabel:x.will_stop?(passed?"通過済み":"到着予定"):"",
   timeHtml:x.will_stop?esc(est||plan||""):""});}).join("")
  +truncationNoticeHtml(t.sotetsuStops[t.sotetsuStops.length-1]?.name_ja,t.dest);}
function renderSotetsuLocation(keepScroll=true){
 stackGroups={};
 const pane=$("pane-location"),scroll=pane.scrollTop;keepPaneHeight(pane);
 const l=sotetsuLineDef();
 const branchFor=name=>throughPillsHtml("sotetsu",String(l.id),name);
 const rows=l.stations.map(([id,code,name],i)=>`
  <div class="st-row ${i%2?"alt":""} ${id===selS.station?"current":""}" data-sstation="${id}">
   <button class="st-label" data-spick="${id}">
    <span class="nm">${esc(name)}</span><br>${numBadgeHtml(code,l.color)}
   </button><span class="st-dot" style="border-color:${l.color}"></span>${branchFor(name)}</div>`).join("");
 const groups={};
 sotetsuTrainsOnLine(l).forEach(t=>{const k=t.idx+"_"+t.up;(groups[k]=groups[k]||[]).push(t);});
 const cards=Object.values(groups).map(g=>{
  const t=g[0],y=LOC_PAD+t.idx*ROW_H+ROW_H/2,style=sotetsuTypeStyle(t);
  const screenUp=(t.up?sotetsuUpSign(l):-sotetsuUpSign(l))<0;
  const band=bandHtml(`${t.typeFull||t.type}・${formalDest(t.dest)}`,t.cars?t.cars+"両":"",destNumSotetsu(t.dest,t),"",style);
  const delay=t.delay?`<span class="delay-bubble">+${t.delay}分</span>`:"";
  const layers=g.slice(1,3).map((x,i)=>
   `<span class="stack-wrap" style="transform:translate(${(i+1)*7}px,${(i+1)*8}px);z-index:${-1-i}"><span class="stack-layer"></span></span>`).join("");
  const count="";/* 同一区間複数本は重ね輪郭のみで本数表示なし（デザイン仕様） */
  let attr=`data-sotetsu-train="${esc(t.trainNo)}"`;
  if(g.length>1){const key="sotetsu_"+t.idx+"_"+t.up;
   stackGroups[key]=g.map(x=>{const xs=sotetsuTypeStyle(x);
    return{operator:"sotetsu",code:x.trainNo,cls:"",style:typeStyleCss(xs),typeHtml:typeNameHtml(x.typeFull||x.typeAbbr,xs),
     type:x.typeFull||x.typeAbbr,dest:formalDest(x.dest),numHtml:destNumSotetsu(x.dest,x),
     sub:`${x.cars?x.cars+"両 ":""}${x.trainNo}`,delay:x.delay||0};});
   attr=`data-stack="${key}"`;}
  return `<button class="train-card ${screenUp?"up":"down"}" ${attr}
   style="${typeStyleCss(style)};top:${y}px;z-index:3">
   ${layers}${delay}${count}${trainCardBodyHtml(screenUp,band,`<div class="sub">${trainIconSvg()}${cardPeopleHtml(0)}${womenBadgeHtml({op:"sotetsu",lineName:l.name,type:t.typeFull||t.type,dest:t.dest,cars:t.cars})}</div>`)}
  </button>`;}).join("");
 pane.innerHTML=`<div class="loc-head">${operatorSwitchHtml()}${sotetsuBanner()}
  ${sotetsuUpdated?`<p class="updated">${sotetsuUpdated} 現在</p>`:""}
  </div><div class="dir-label top"><span>${esc(l.id===3?"目黒方面":sotetsuDirLabel("up"))}</span></div>
  <div class="loc-wrap" style="height:${l.stations.length*ROW_H+LOC_PAD*2}px">
   <div class="loc-line" style="background:${l.color}"></div>
   <div class="loc-rows">${rows}</div>${cards}</div>
  <div class="dir-label bottom"><span>${esc(l.id===3?"海老名方面":sotetsuDirLabel("down"))}</span></div>
  ${noteDetailsHtml("相鉄線アプリの列車位置データを表示しています。東急線・JR線内の列車は相鉄線内に入ってから表示されます。")}`;
 bindSotetsuCommon(pane);
 pane.querySelectorAll("[data-spick]").forEach(b=>b.onclick=()=>selectSotetsu(+b.dataset.spick,selS.dir));
 bindThroughPills(pane);
 pane.querySelectorAll("[data-sotetsu-train]").forEach(b=>b.onclick=async()=>{
  const t=sotetsuTrainsOnLine(l).find(x=>x.trainNo===b.dataset.sotetsuTrain);
  if(t){await withBusy("停車駅情報を読み込んでいます…",()=>sotetsuStopsFor(t));showSotetsuSheet(t);}});
 pane.querySelectorAll("[data-stack]").forEach(b=>b.onclick=()=>showStackSheet(b.dataset.stack));
 if(keepScroll)restoreScroll(pane,scroll);}
function centerSotetsuStation(smooth){
 const pane=$("pane-location");cancelPaneScrollRestore(pane);
 const row=pane.querySelector(`[data-sstation="${selS.station}"]`);
 if(!row)return;
 pane.scrollTo({top:Math.max(0,row.offsetTop+LOC_PAD-(pane.clientHeight+locHeadH(pane))/2+ROW_H/2),behavior:smooth&&!reducedMotion()?"smooth":"auto"});}
async function selectSotetsu(id,dir){
 selS={...selS,station:id,dir};store.set("sotetsuSel",selS);
 expanded.clear();stopsCache.clear();updateAppBar();renderAll(false);
 if(view==="stations")setView(returnView||"depart");
 requestAnimationFrame(()=>centerSotetsuStation(true));}
function renderSotetsuStations(keepScroll=true){
 const pane=$("pane-stations");
 const _scroll=paneScrollCapture(pane,keepScroll);
 const q=searchQuery.trim();
 const myItems=myStationsS.map(m=>{
  const l=SOTETSU_LINES.find(x=>x.id===m.line);if(!l)return null;
  const st=l.stations.find(x=>x[0]===m.station);if(!st)return null;
  return{label:st[2],sub:l.name+"・"+(m.dir==="up"?"上方向":"下方向"),
   numHtml:numBadgeHtml(st[1],l.color),star:true,starOn:true,
   go:[m.line,m.station,m.dir]};}).filter(Boolean);
 const goSotetsu=(line,id,dir)=>{
  selS={line:+line,station:+id,dir};store.set("sotetsuSel",selS);selectSotetsu(+id,dir);};
 pane.innerHTML=`${operatorSwitchHtml()}
  ${!q?nearbyHtml():""}
  ${muiHtml("search",{value:searchQuery,placeholder:"駅名で検索"},
    v=>{searchQuery=v;renderSotetsuStations(false);})}
  ${!q&&myItems.length?`<p class="section-title">My駅</p>`+muiHtml("list",{items:myItems},
    (kind,i)=>{if(kind==="pick")goSotetsu(...myItems[i].go);}):""}
  ${[sotetsuLineDef()].map(l=>{
    const items=l.stations.filter(([id,c,n])=>!q||n.includes(q));
    if(!items.length)return"";
    const list=items.map(([id,code,name])=>({
     label:name,numHtml:numBadgeHtml(code,l.color),
     star:true,starOn:myStationsS.some(m=>m.line===l.id&&m.station===id),
     choices:[
      {label:"上方向",kind:"pick",dir:"up"},{label:"下方向",kind:"pick",dir:"down"},
      {label:"My駅（上方向）",star:true,kind:"my",dir:"up",
       pressed:myStationsS.some(m=>m.line===l.id&&m.station===id&&m.dir==="up")},
      {label:"My駅（下方向）",star:true,kind:"my",dir:"down",
       pressed:myStationsS.some(m=>m.line===l.id&&m.station===id&&m.dir==="down")}]}));
    return sectionTitleHtml("SO",l.name,l.color)+muiHtml("list",
     {items:list,openIndex:items.findIndex(([id])=>pickerOpen==="s"+l.id+"_"+id)},
     (kind,i,j)=>{
      const[id]=items[i];
      if(kind==="pick"||kind==="star"){
       pickerOpen=pickerOpen==="s"+l.id+"_"+id?null:"s"+l.id+"_"+id;renderSotetsuStations();}
      else if(kind==="choice"){const c=list[i].choices[j];
       if(c.kind==="pick")goSotetsu(l.id,id,c.dir);
       else{
        const item={line:l.id,station:id,dir:c.dir};
        if(myStationsS.some(m=>m.line===item.line&&m.station===item.station&&m.dir===c.dir))
         myStationsS=myStationsS.filter(m=>!(m.line===item.line&&m.station===item.station&&m.dir===c.dir));
        else myStationsS=[...myStationsS,item];
        myStationStore.save("sotetsu",myStationsS);renderSotetsuStations();}}});}).join("")}
  <div style="height:24px"></div>`;
 bindOperatorSwitch(pane);bindNearby(pane);
 paneScrollRestore(pane,_scroll);}
function showSotetsuSheet(t){
 const style=sotetsuTypeStyle(t);
 /* 詳細の路線名は実際の系統で出す（新横浜線画面の東急列車は東急新横浜線） */
 const systemLabel=t.tokyu?"東急新横浜線"
  :sotetsuLineDef().id===1?"相鉄本線"
  :sotetsuLineDef().id===2?"相鉄いずみ野線":"相鉄新横浜線";
 let nextMarked=false;
 const routeHint=sotetsuRouteHint(t.sotetsuStops);
 const passedFlags=sotetsuPassedFlags(t.sotetsuStops||[],t);
 const rows=(t.sotetsuStops||[]).map((x,xi)=>{
  const plan=x.supposed_arrival_time||null,est=x["estimated_arrival_time_ja"]||plan;
  const passed=passedFlags[xi];
  const isNext=x.will_stop&&!passed&&!nextMarked;if(isNext)nextMarked=true;
  const late=plan&&est&&jrTimeMin(est)>jrTimeMin(plan);
  const timeHtml=!x.will_stop?`<span class="pass-tag">通過</span>`:late?`<s>${esc(plan)}</s><span class="est">${esc(est)}</span>`:esc(est||plan||"");
  const sn=sotetsuStationNum(x.name_ja,x.station_id,t.destId,routeHint,{stops:t.sotetsuStops,passed,dest:t.dest});
  return `<div class="tl-row ${x.will_stop?"stop":"passing"} ${passed?"passed":""} ${isNext?"next":""}" ${isNext?'id="tl-next"':""} style="--line-color:${sn?sn.color:"#009ad6"}">
   <span class="tm">${timeHtml}</span>${tlNumHtml(sn?sn.code:"",sn?sn.color:"#009ad6",{passing:!x.will_stop,passed})}
   <span class="nm">${esc(x.name_ja)}</span>
   <span>${isNext?`<span class="tag next-tag">次駅</span>`:passed&&x.will_stop?`<span class="tag">通過済み</span>`:""}</span></div>`;}).join("");
 openSheet(`<div class="sheet-handle"></div>
  ${trainSheetHead({line:systemLabel,lineColor:"#009ad6",
   typeHtml:typeChipHtml(style,t.typeFull),
   no:genNoDisp(t.tokyu?"tokyu":"sotetsu",t.trainNo),cars:t.cars||"",destNumHtml:destNumSotetsu(t.dest,t),dest:t.dest,delay:t.delay||0,
   womenHtml:womenLinkHtml({op:t.tokyu?"tokyu":"sotetsu",lineName:systemLabel,
    type:t.typeFull,dest:t.dest,cars:t.cars}),
   metaHtml:""})}
  <div class="dialog-body" id="sheetBody" style="padding:0">
   ${timelineBox((rows||"<p class='empty'>停車駅情報がありません</p>")
    +truncationNoticeHtml((t.sotetsuStops||[]).at(-1)?.name_ja,t.dest),"#009ad6",
   `<p class="notice tl-notice">時刻は到着定刻／見込です。</p>`)}
  </div>
  <div class="dialog-actions"><button class="btn-text" onclick="closeSheet()">閉じる</button></div>`);
 scrollSheetToNext();}
/* ===== 新規事業者（西武・京成・京急・TX・横浜市営・東京メトロ）共通基盤 =====
   路線・駅マスタは newOperatorsData.js。列車は共通形に正規化する:
   {key,no,type,dest,delay,cars,up,platform,fromName,note,raw,
    pos:{lineId,idx} | fromId/toId/fromName/toName/destName で位置解決,
    stopsLoader: async()=>[{name,num,time,plan,passing,passed,platform}]|null}
   方向は全社共通で up=路線リスト先頭方面（idx減少）、down=末尾方面（idx増加）。
   深夜調査で実レコード未確認のフィールドは、取れた場合だけ表示し推測で補わない。 */
const GEN_OPS=["seibu","keisei","keikyu","tx","yokohama","metro","tokyu","tobu",
 "jrwest","keihan","kintetsu","meitetsu","jrhokkaido","osakametro",
 "nishitetsu","jrcentral","jrshikoku","jrdoko","hankyu","hanshin","nankai","enoden","sakura","igr","aoimori","irishikawa","ainokaze","tokimeki","utsunomiya","hakodate","toyama","manyo","toyohashi","aikan"];
/* 乗換チップ・行先記号の地域分離（同名駅の他地域誤用防止） */
const OP_REGION={jrwest:"kansai",keihan:"kansai",kintetsu:"kansai",osakametro:"kansai",
 hankyu:"kansai",hanshin:"kansai",nankai:"kansai",
 meitetsu:"chubu",jrhokkaido:"hokkaido",jrcentral:"chubu",jrshikoku:"shikoku",
 nishitetsu:"kyushu",jrdoko:"tohoku",igr:"tohoku",aoimori:"tohoku",
 irishikawa:"chubu",ainokaze:"chubu",hapiline:"chubu",tokimeki:"chubu",
 hakodate:"hokkaido",toyama:"chubu",manyo:"chubu",toyohashi:"chubu",
 aikan:"chubu"};
function opRegion(op){return OP_REGION[op]||"kanto";}
function regionCompatible(a,b){
 const ra=opRegion(a),rb=opRegion(b);
 if(ra===rb)return true;
 /* 隣接地域の直通境界（関西⇔中部: 米原・亀山・新宮等、
    関東⇔中部: 熱海・国府津・甲府・塩尻等）だけ互換にする。
    関東⇔関西（JR大宮⇔阪急大宮等）は互換にしない。 */
 const pair=[ra,rb].sort().join("-");
 return pair==="chubu-kansai"||pair==="chubu-kanto"||pair==="kanto-tohoku"||pair==="chubu-tohoku";}
const GEN_META={
 seibu:{name:"西武鉄道",short:"西武",color:"#ff6600",desc:"池袋線・新宿線・秩父線ほか全12路線",
  def:{line:"L001",station:"S0105NE",dir:"down"},
  links:[["運行情報（西武公式）","https://www.seiburailway.jp/railway/unkou/"],["時刻表（西武公式）","https://www.seiburailway.jp/railway/timetable/"],["西武鉄道公式サイト","https://www.seiburailway.jp/"]]},
 keisei:{name:"京成電鉄",short:"京成",color:"#0060b0",desc:"本線・成田スカイアクセス線・松戸線ほか",
  def:{line:"main",station:"10",dir:"down"},
  links:[["列車走行位置（京成公式）","https://zaisen.tid-keisei.jp/html/select.html"],["運行情報（京成公式）","https://www.keisei.co.jp/keisei/tetudou/unkou/"],["京成電鉄公式サイト","https://www.keisei.co.jp/"]]},
 keikyu:{name:"京浜急行電鉄（京急）",short:"京急",color:"#33c2e4",desc:"本線・空港線・逗子線・久里浜線・大師線",
  def:{line:"main",station:"KK11",dir:"down"},
  links:[["運行情報（京急公式）","https://unkou.keikyu.co.jp/"],["時刻表（京急公式）","https://www.keikyu.co.jp/ride/timetable/"],["京急公式サイト","https://www.keikyu.co.jp/"]]},
 tx:{name:"つくばエクスプレス",short:"TX",color:"#003399",desc:"秋葉原〜つくば",
  def:{line:"tx",station:"15",dir:"down"},
  links:[["運行情報（TX公式）","https://www.mir.co.jp/service/"],["時刻表（TX公式）","https://www.mir.co.jp/timetable/"],["TX公式サイト","https://www.mir.co.jp/"]]},
 yokohama:{name:"横浜市営地下鉄",short:"横浜市営",color:"#0a6dcb",desc:"ブルーライン・グリーンライン",
  def:{line:"blue",station:"B20",dir:"down"},
  links:[["運行情報（横浜市交通局公式）","https://www.city.yokohama.lg.jp/kotsu/"],["横浜市交通局公式サイト","https://www.city.yokohama.lg.jp/kotsu/"]]},
 metro:{name:"東京メトロ",short:"メトロ",color:"#009bbf",desc:"銀座線・丸ノ内線・日比谷線ほか9路線",
  def:{line:"ginza",station:"ginza",dir:"down"},
  links:[["運行情報（東京メトロ公式）","https://www.tokyometro.jp/unkou/"],["時刻表（東京メトロ公式）","https://www.tokyometro.jp/station/timetable/"],["東京メトロ公式サイト","https://www.tokyometro.jp/"]]},
 tokyu:{name:"東急電鉄",short:"東急",color:"#d1355d",desc:"東横線・目黒線・田園都市線・大井町線ほか",
  def:{line:"ty",station:"ty-yokohama",dir:"up"},
  links:[["運行情報（東急公式）","https://www.tokyu.co.jp/unkou/"],["時刻表（東急公式）","https://www.tokyu.co.jp/railway/timetable/"],["東急公式サイト","https://www.tokyu.co.jp/"]]},
 tobu:{name:"東武鉄道",short:"東武",color:"#00418e",desc:"スカイツリーライン・東上線・アーバンパークラインほか",
  def:{line:"skytree",station:"TS09",dir:"down"},
  links:[["列車在線位置（東武公式）","https://static.tobuspapp.jp/html/operation_tobupo/1.html"],["運行情報（東武公式）","https://www.tobu.co.jp/service/"],["東武鉄道公式サイト","https://www.tobu.co.jp/"]]},
 jrwest:{name:"JR西日本",short:"JR西",color:"#0072bc",desc:"近畿・北陸・岡山・広島・山陰の各線区（45線区）",
  def:{line:"kyoto",station:"0402",dir:"down"},
  links:[["列車走行位置「どこトレ」（JR西日本公式）","https://www.train-guide.westjr.co.jp/"],["運行情報（JR西日本公式）","https://trafficinfo.westjr.co.jp/"],["JR西日本公式サイト","https://www.westjr.co.jp/"]]},
 keihan:{name:"京阪電気鉄道（京阪）",short:"京阪",color:"#005bac",desc:"本線・鴨東線・中之島線・交野線・宇治線",
  def:{line:"main",station:"KH01",dir:"up"},
  links:[["列車走行位置（京阪公式）","https://www.keihan.co.jp/traffic/traininfo/"],["運行情報（京阪公式）","https://www.keihan.co.jp/traffic/traininfo/"],["京阪電車公式サイト","https://www.keihan.co.jp/"]]},
 kintetsu:{name:"近畿日本鉄道（近鉄）",short:"近鉄",color:"#e60012",desc:"奈良線・大阪線・名古屋線・南大阪線ほか全20路線",
  def:{line:"01",station:"A01",dir:"down"},
  links:[["列車走行位置（近鉄公式）","https://tid.kintetsu.co.jp/LocationWeb/trainlocationinfoweb01.html"],["運行情報（近鉄公式）","https://www.kintetsu.co.jp/unkou/"],["近鉄公式サイト","https://www.kintetsu.co.jp/"]]},
 meitetsu:{name:"名古屋鉄道（名鉄）",short:"名鉄",color:"#d12027",desc:"名古屋本線・犬山線・常滑線・河和線ほか全20ページ",
  def:{line:"NH",station:"1201",dir:"down"},
  links:[["列車走行位置（名鉄公式）","https://top.meitetsu.co.jp/trainlocation/"],["運行情報（名鉄公式）","https://top.meitetsu.co.jp/em/"],["名鉄公式サイト","https://www.meitetsu.co.jp/"]]},
 jrhokkaido:{name:"JR北海道",short:"JR北",color:"#00a650",desc:"函館線・千歳線・学園都市線・北海道新幹線ほか15線区",
  def:{line:"01",station:"091",dir:"down"},
  links:[["列車走行位置（JR北海道公式）","https://www3.jrhokkaido.co.jp/trainlocation/"],["運行情報（JR北海道公式）","https://www.jrhokkaido.co.jp/unkou/index.html"],["JR北海道公式サイト","https://www.jrhokkaido.co.jp/"]]},
 osakametro:{name:"Osaka Metro",short:"Osaka Metro",color:"#00418e",desc:"御堂筋線・北大阪急行線・谷町線・四つ橋線・中央線・千日前線・堺筋線・長堀鶴見緑地線・今里筋線・ニュートラム",
  def:{line:"midosuji",station:"M16",dir:"down"},
  links:[["列車走行位置（Osaka Metro公式）","https://subway.osakametro.co.jp/ressyaichi.php"],["運行情報（Osaka Metro公式）","https://subway.osakametro.co.jp/"],["Osaka Metro公式サイト","https://www.osakametro.co.jp/"]]},
 hankyu:{name:"阪急電鉄",short:"阪急",color:"#a31039",desc:"神戸本線・宝塚本線・京都本線・千里線・嵐山線・今津線・伊丹線・甲陽線・箕面線",
  def:{line:"kobe",station:"1",dir:"down"},
  links:[["路線・駅情報（阪急公式）","https://www.hankyu.co.jp/station/index.html"],["ダイヤ検索（阪急公式）","https://www.hankyu.co.jp/station/search/index.php"],["阪急電鉄公式サイト","https://www.hankyu.co.jp/"]]},
 hanshin:{name:"阪神電気鉄道",short:"阪神",color:"#0068b7",desc:"本線・神戸高速線・阪神なんば線・武庫川線",
  def:{line:"hon",station:"1",dir:"down"},
  links:[["運行情報（阪神公式トップ）","https://www.hanshin.co.jp/"],["時刻表検索（阪神公式）","https://www.hanshin.co.jp/system/search/time/"],["阪神電気鉄道公式サイト","https://www.hanshin.co.jp/"]]},
 nankai:{name:"南海電気鉄道",short:"南海",color:"#009944",desc:"南海線・空港線・高野線・泉北線・汐見橋線・支線",
  def:{line:"nankai",station:"1",dir:"down"},
  links:[["運行情報（南海公式）","https://www.traffic.nankai.co.jp/railinfo/01.html"],["時刻表（南海公式）","https://www.nankai.co.jp/traffic/jikoku.html"],["南海電気鉄道公式サイト","https://www.nankai.co.jp/"]]},
 nishitetsu:{name:"西日本鉄道（西鉄）",short:"西鉄",color:"#e60012",desc:"天神大牟田線・太宰府線・甘木線",
  def:{line:"tenjin-omuta",station:"T01",dir:"down"},
  links:[["列車在線位置案内（西鉄公式）","https://busnavi-railway.nnr.co.jp/tenjin_omuta/"],["運行情報（西鉄公式）","https://www.nishitetsu.jp/train/"],["西鉄公式サイト","https://www.nishitetsu.jp/"]]},
 jrcentral:{name:"JR東海",short:"JR東海",color:"#ff7e1c",desc:"東海道線・中央線・関西線・紀勢線・高山線ほか（伊勢鉄道含む）",
  def:{line:"050020",station:"310",dir:"down"},
  links:[["在来線運行情報（JR東海公式）","https://traininfo.jr-central.co.jp/zairaisen/"],["JR東海公式サイト","https://jr-central.co.jp/"]]},
 jrshikoku:{name:"JR四国",short:"JR四国",color:"#f8b500",desc:"予讃線・土讃線・高徳線・徳島線・鳴門線・瀬戸大橋線",
  def:{line:"yosan",station:"高松",dir:"down"},
  links:[["列車走行位置情報（JR四国公式）","https://train.jr-shikoku.co.jp/"],["運行情報（JR四国公式）","https://www.jr-shikoku.co.jp/unkou/"],["JR四国公式サイト","https://www.jr-shikoku.co.jp/"]]},
 jrdoko:{name:"JR東日本",short:"JR東日本",color:"#009e60",desc:"鶴見線・南武支線・水郡線・磐越線・只見線・東北地方線区・しなの鉄道ほか",
  def:{line:"1591",station:"2241601110",dir:"down"},
  links:[["列車走行位置「どこトレ」（JR東日本公式）","https://doko-train.jp/"],["運行情報（JR東日本公式）","https://traininfo.jreast.co.jp/train_info/"],["JR東日本公式サイト","https://www.jreast.co.jp/"]]},
 enoden:{name:"江ノ島電鉄（江ノ電）",short:"江ノ電",color:"#009944",desc:"藤沢〜鎌倉",
  def:{line:"enoden",station:"EN06",dir:"down"},
  links:[["列車運行情報（江ノ電公式）","https://www.enoden-location.jp/"],["江ノ島電鉄公式サイト","https://www.enoden.co.jp/"]]},
 sakura:{name:"東京さくらトラム",short:"さくらトラム",color:"#e6007e",desc:"三ノ輪橋〜早稲田（都電荒川線）",
  def:{line:"arakawa",station:"Kumanomae",dir:"down"},
  links:[["運行情報（東京都交通局公式）","https://www.kotsu.metro.tokyo.jp/"],["東京都交通局公式サイト","https://www.kotsu.metro.tokyo.jp/"]]},
 igr:{name:"IGRいわて銀河鉄道",short:"IGR",color:"#e60012",desc:"盛岡〜目時",
  def:{line:"igr",station:"igr0",dir:"down"},
  links:[["リアルタイム運行情報（IGR公式）","https://igr.jorudan.biz/ja/"],["IGRいわて銀河鉄道公式サイト","https://igr.jp/"]]},
 aoimori:{name:"青い森鉄道",short:"青い森",color:"#0068b7",desc:"青森〜目時",
  def:{line:"aoimori",station:"aoi0",dir:"down"},
  links:[["列車位置表示（青い森鉄道公式）","http://aoimoriunkou.xsrv.jp/"],["青い森鉄道公式サイト","https://aoimorirailway.com/"]]},
 irishikawa:{name:"IRいしかわ鉄道",short:"IRいしかわ",color:"#e60012",desc:"大聖寺〜倶利伽羅",
  def:{line:"irishikawa",station:"irishikawa14",dir:"down"},
  links:[["列車走行位置（IRいしかわ公式）","https://www.ishikawa-railway.jp/ishi-train/"],["IRいしかわ鉄道公式サイト","https://www.ishikawa-railway.jp/"]]},
 ainokaze:{name:"あいの風とやま鉄道",short:"あいの風",color:"#009944",desc:"石動〜越中宮崎",
  def:{line:"ainokaze",station:"ainokaze8",dir:"down"},
  links:[["あいトレ（あいの風公式）","https://trafficinfo.ainokaze.co.jp/"],["あいの風とやま鉄道公式サイト","https://ainokaze.co.jp/"]]},
 hapiline:{name:"ハピラインふくい",short:"ハピライン",color:"#00a0e9",desc:"敦賀〜大聖寺",
  def:{line:"hapiline",station:"hapiline12",dir:"down"},
  links:[["ハピラインNAVI（公式）","https://trainlocation.hapi-line.co.jp/"],["ハピラインふくい公式サイト","https://www.hapi-line.co.jp/"]]},
 tokimeki:{name:"えちごトキめき鉄道",short:"トキめき",color:"#009944",desc:"日本海ひすいライン・妙高はねうまライン",
  def:{line:"hisui",station:"hisui3",dir:"down"},
  links:[["運行状況（えちごトキめき公式）","https://www.echigo-tokimeki.co.jp/traininfo/"],["えちごトキめき鉄道公式サイト","https://www.echigo-tokimeki.co.jp/"]]},
 utsunomiya:{name:"宇都宮ライトレール",short:"宇都宮LRT",color:"#f39800",desc:"宇都宮駅東口〜芳賀・高根沢工業団地",
  def:{line:"utsunomiya",station:"utsunomiya0",dir:"down"},
  links:[["Lロケ（宇都宮ライトレール公式）","https://miyarail.busyohou.jp/"],["宇都宮ライトレール公式サイト","https://www.miyarail.co.jp/"]]},
 hakodate:{name:"函館市電",short:"函館市電",color:"#e60012",desc:"2系統・5系統",
  def:{line:"hakodate2",station:"hakodate216",dir:"down"},
  links:[["イカすロケ（函館市電公式）","https://www.city.hakodate.hokkaido.jp/"],["函館市交通部公式サイト","https://www.city.hakodate.hokkaido.jp/"]]},
 toyama:{name:"富山地方鉄道（市内電車）",short:"富山地鉄",color:"#e60012",desc:"市内軌道線・富山港線・環状線",
  def:{line:"toyama-city",station:"toyama-city14",dir:"down"},
  links:[["富山地方鉄道公式サイト","https://www.chitetsu.co.jp/"]]},
 manyo:{name:"万葉線",short:"万葉線",color:"#0080ff",desc:"高岡駅〜越ノ潟",
  def:{line:"manyo",station:"manyo0",dir:"down"},
  links:[["万葉線公式サイト","https://www.manyosen.co.jp/"]]},
 toyohashi:{name:"豊橋鉄道",short:"豊橋鉄道",color:"#e60012",desc:"市内線・渥美線",
  def:{line:"azumada",station:"azumada0",dir:"down"},
  links:[["のってみりん＋（豊橋鉄道公式）","https://bus-viewer.jp/toyotetsu/"],["豊橋鉄道公式サイト","https://www.toyotetsu.com/"]]},
 aikan:{name:"愛知環状鉄道",short:"愛環",color:"#f39800",desc:"岡崎〜高蔵寺",
  def:{line:"aikan",station:"aikan0",dir:"down"},
  links:[["運行情報（愛知環状鉄道公式）","https://www.aikanrailway.co.jp/"],["愛知環状鉄道公式サイト","https://www.aikanrailway.co.jp/"]]},
};
/* ===== 東京メトロ直通系統（京王新線方式） =====
   2026-12-21朝、初電後もFirestore未認証200・在線列車取得を確認したため、
   直通先の位置データがある系統は1画面に繋げて表示する。
   - 千代田線: 小田急（本厚木〜代々木上原）＋メトロ＋JR常磐線各駅停車（綾瀬〜取手）。
     北綾瀬支線は分岐のため別系統画面。
   - 東西線: JR中央・総武線各駅停車（三鷹〜中野／西船橋〜津田沼）を両端に接続。
     東葉高速線内は位置データが無いため西船橋以東は表示しない。
   - 有楽町線・副都心線: 小竹向原で西武／和光市（東武）に分岐するため系統を分ける。
     東武線内は位置データが無いため和光市以北は表示しない。
   - 南北線: 白金高輪で都営三田線／赤羽岩淵方面に分岐するため系統を分ける。
     埼玉高速区間（川口元郷〜浦和美園）は駅・発車案内・詳細まで接続するが、
     区間内の列車位置データが無いため列車カードは表示しない。
   - 日比谷線・半蔵門線: 東武・東急の位置データが無いためメトロ区間のみ。
   駅タプルは [id, ナンバリング, 駅名, 区間色, 区間名]。 */
const METRO_ODAKYU_SEGMENT=[
 ["odakyu-isehara","OH36","伊勢原"],["odakyu-aikoishida","OH35","愛甲石田"],
 ["odakyu-honatsugi","OH34","本厚木"],["odakyu-atsugi","OH33","厚木"],
 ["odakyu-ebina","OH32","海老名"],["odakyu-zama","OH31","座間"],
 ["odakyu-sobudaimae","OH30","相武台前"],["odakyu-odakyusagamihara","OH29","小田急相模原"],
 ["odakyu-sagamiono","OH28","相模大野"],["odakyu-machida","OH27","町田"],
 ["odakyu-tamagawagakuenmae","OH26","玉川学園前"],["odakyu-tsurukawa","OH25","鶴川"],
 ["odakyu-kakio","OH24","柿生"],["odakyu-shinyurigaoka","OH23","新百合ヶ丘"],
 ["odakyu-yurigaoka","OH22","百合ヶ丘"],["odakyu-yomiurilandmae","OH21","読売ランド前"],
 ["odakyu-ikuta","OH20","生田"],["odakyu-mukaogaokayuen","OH19","向ヶ丘遊園"],
 ["odakyu-noborito","OH18","登戸"],["odakyu-izumitamagawa","OH17","和泉多摩川"],
 ["odakyu-komae","OH16","狛江"],["odakyu-kitami","OH15","喜多見"],
 ["odakyu-seijogakuenmae","OH14","成城学園前"],["odakyu-soshigayaokura","OH13","祖師ヶ谷大蔵"],
 ["odakyu-chitosefunabashi","OH12","千歳船橋"],["odakyu-kyodo","OH11","経堂"],
 ["odakyu-gotokuji","OH10","豪徳寺"],["odakyu-umegaoka","OH09","梅ヶ丘"],
 ["odakyu-setagayadaita","OH08","世田谷代田"],["odakyu-shimokitazawa","OH07","下北沢"],
 ["odakyu-higashikitazawa","OH06","東北沢"]];
/* 埼玉高速鉄道線（赤羽岩淵SR19はメトロ側で持つため川口元郷SR20〜浦和美園SR26）。
   列車位置はメトロFirestoreにも埼玉高速公式にも公開経路が無い
   （2026-12-22実測: Firestore南北線文書は赤羽岩淵以南の列車のみ）。
   駅・発車案内（公式時刻表補完）・列車詳細（メトロ詳細に停車駅含む）で対応し、
   埼玉高速区間内の列車カードは推測表示しない。 */
const SAITAMA_SEGMENT=[
 ["saitama-kawaguchimotogo","SR20","川口元郷"],["saitama-minamihatogaya","SR21","南鳩ヶ谷"],
 ["saitama-hatogaya","SR22","鳩ヶ谷"],["saitama-araishuku","SR23","新井宿"],
 ["saitama-tozukaangyo","SR24","戸塚安行"],["saitama-higashikawaguchi","SR25","東川口"],
 ["saitama-urawamisono","SR26","浦和美園"]];
function saitamaSeg(){return SAITAMA_SEGMENT.map(s=>[s[0],s[1],s[2],"#00ada9","埼玉高速鉄道線"]);}
function metroSeg(stations,color,label){
 return stations.map(s=>[s[0],s[1],s[2],color,label,s[5]||""]);}
function metroBase(id){return GEN_DATA.metro.find(l=>l.id===id);}
function metroJrSeg(screen,fromName,toName,color,label){
 const scr=JR_SCREENS[screen];if(!scr)return[];
 const a=scr.stations.findIndex(s=>s[1]===fromName);
 const b=scr.stations.findIndex(s=>s[1]===toName);
 if(a<0||b<0)return[];
 const slice=scr.stations.slice(Math.min(a,b),Math.max(a,b)+1);
 const ordered=a<=b?slice:[...slice].reverse();
 return ordered.map(s=>["jr"+screen+"-"+s[2],
  jrComplementedNum(s,scr).code,s[1],color,label]);}
function metroSeibuSeg(){
 const yurakucho=GEN_DATA.seibu.find(l=>l.id==="L005");
 const ikebukuro=GEN_DATA.seibu.find(l=>l.id==="L001");
 /* 飯能〜練馬（池袋線を逆順）＋新桜台（有楽町線）。小竹向原はメトロ側で持つ */
 const nerimaIdx=ikebukuro.stations.findIndex(s=>s[2]==="練馬");
 const hannoIdx=ikebukuro.stations.findIndex(s=>s[2]==="飯能");
 const main=[...ikebukuro.stations.slice(nerimaIdx,hannoIdx+1)].reverse();
 const shinSakuradai=yurakucho.stations.filter(s=>s[2]==="新桜台");
 return metroSeg([...main,...shinSakuradai],"#ff6600","西武池袋線・有楽町線");}

/* ===== 直通系統1画面接続の共通部品 =====
   区間セグメントを繋いで直通系統ビューを作り、相手会社の列車は
   駅名でビュー内indexへ写像して取り込む（京王新線方式）。 */
function segStations(op,lineId,fromName,toName,label,color){
 const line=partnerLineDef(op,lineId)||(GEN_DATA[op]||[]).find(l=>l.id===lineId);
 if(!line)return[];
 const a=line.stations.findIndex(s=>genNormName(s[2])===genNormName(fromName));
 const b=line.stations.findIndex(s=>genNormName(s[2])===genNormName(toName));
 if(a<0||b<0)return[];
 const slice=line.stations.slice(Math.min(a,b),Math.max(a,b)+1);
 const ordered=a<=b?slice:[...slice].reverse();
 return ordered.map(s=>[op+"-"+lineId+"-"+s[0],s[1],s[2],color||line.color,label||line.name,s[5]||line.numScope||""]);}
function ownSeg(line,label){
 return line.stations.map(s=>[s[0],s[1],s[2],s[3]||line.color,s[4]||label||line.name,s[5]||""]);}
function dropFirst(arr){return arr.slice(1);}
function dropLast(arr){return arr.slice(0,-1);}
/* 相手会社の列車位置（相手路線index）をビュー内indexへ写像 */
function mapPartnerIdx(view,partnerLine,idx){
 if(idx==null||!partnerLine)return null;
 const n=partnerLine.stations.length;
 const lo=Math.max(0,Math.min(n-1,Math.floor(idx)));
 const hi=Math.max(0,Math.min(n-1,Math.ceil(idx)));
 const vlo=genStationIdxByName(view,partnerLine.stations[lo][2]);
 const vhi=genStationIdxByName(view,partnerLine.stations[hi][2]);
 if(vlo==null||vhi==null)return null;
 if(lo===hi)return vlo;
 return vlo+(vhi-vlo)*(idx-lo);}
const partnerFetchedAt={};
const partnerTrainCache={};
const partnerInFlight={};
/* 一時的な取得失敗（メトロFirestoreの403等）で直通区間が丸ごと
   消えないよう、相手取得は1回だけ間を置いて再試行する */
async function retryOnce(fn){
 try{return await fn();}
 catch(e){
  await new Promise(r=>setTimeout(r,800));
  return fn();}}
/* 相手路線定義。共通事業者以外（都営・相鉄・JR・京王・小田急）も
   駅名写像できる形 [id,記号,駅名] に揃える。 */
function partnerLineDef(op,lid){
 const g=(GEN_DATA[op]||[]).find(l=>l.id===lid);
 if(g)return g;
 if(op==="toei"){const l=TOEI_LINES.find(x=>String(x.id)===String(lid));
  return l?{id:String(l.id),name:"都営"+l.name,color:l.color,
   stations:l.stations.map(x=>[x[0],x[0],x[1]])}:null;}
 if(op==="sotetsu"){const l=SOTETSU_LINES.find(x=>String(x.id)===String(lid));
  return l?{id:String(l.id),name:l.name,color:l.color,stations:l.stations}:null;}
 if(op==="jr"){const scr=JR_SCREENS[lid];
  return scr?{id:String(lid),name:scr.name,color:"#"+(scr.color||"009e60"),
   /* 複数記号駅はその画面の路線記号の方（三鷹JB01・錦糸町JO22等） */
   stations:scr.stations.map(x=>["jr"+lid+"-"+x[2],jrComplementedNum(x,scr).code,x[1]])}:null;}
 if(op==="keio"){const l=KEIO_LINES.find(x=>x.id===lid);
  return l?{id:l.id,name:l.name,color:l.color||"#e6007e",
   stations:l.stations.map(c=>[c,keioNumberingCode(c),keioStation(c)?.name||c])}:null;}
 if(op==="odakyu"&&lid==="odawara")
  return{id:"odawara",name:"小田急小田原線",color:"#1484c9",
   stations:[...METRO_ODAKYU_SEGMENT,["odakyu-yoyogiuehara","OH05","代々木上原"]]};
 return null;}
/* 直通相手列車の停車駅ローダー群。相手画面で取れる停車駅・時刻を
   直通画面でも落とさない（千代田線画面で小田急区間が拾えなくなった回帰対策）。 */
function odakyuPartnerStopsLoader(r,trainRef){
 return async()=>{
  const upDown=r.up_down==="01"?"01":"10";
  const direction=upDown==="01"?1:2;
  const data=await api(`/trains/schedules/stopsv2?train_code=${encodeURIComponent(r.train_code)}&up_down=${upDown}&direction=${direction}&time=0`);
  const out=[];
  for(const part of (Array.isArray(data)?data:[]))
   for(const a of (part.schedules||[])){
    const plan=a.arrive_time!=null?fmtTime(a.arrive_time):"";
    const est=a.estimate_arrival_time!=null?fmtTime(a.estimate_arrival_time):"";
    const st=(stations||[]).find(x=>x.station_name===a.station_name);
    out.push({name:a.station_name,num:st?.station_numbering||"",
     time:est&&est!==plan?est:plan,plan:est&&est!==plan?plan:"",
     passing:!!a.invalid_stopping,platform:a.home_no||"",
     people:a.estimate_passenger_level||0});}
  const nx=out.find(x=>!x.passing&&x.people);
  if(nx){r.crowdLevel=nx.people;r.crowdNote="次駅到着時・予測";
   if(trainRef){trainRef.crowdLevel=nx.people;
    trainRef.crowdNote="次駅到着時・予測";}}
  return out.length?out:null;};}
function toeiPartnerStopsLoader(lid,r,stationId){
 return async()=>{
  const q=new URLSearchParams({train_no:r.no,position_id:r.id,
   position_direction:r.direction,station_id:stationId||""});
  const resp=await fetch(API_BASE+`/toei/stops/${lid}?`+q);
  if(!resp.ok)return null;
  const d=await resp.json();
  const fmt=v=>{if(!v)return"";const dt=new Date(v);
   return isNaN(dt)?"":dt.toLocaleTimeString("ja-JP",{hour:"2-digit",minute:"2-digit",hour12:false,timeZone:"Asia/Tokyo"});};
  const delay=parseInt(r.delay_minutes||"0",10)||0;
  return (d.stops||[]).map(x=>{
   const base=x.arrive_time||x.departure_time;
   const plan=fmt(base);
   let est="";
   if(delay&&base){const dt=new Date(new Date(base).getTime()+delay*60000);
    est=dt.toLocaleTimeString("ja-JP",{hour:"2-digit",minute:"2-digit",hour12:false,timeZone:"Asia/Tokyo"});}
   return{name:x.name,num:x.numbers?x.numbers.symbol+x.numbers.number:"",
    time:est&&est!==plan?est:plan,plan:est&&est!==plan?plan:"",passing:false};})
   .filter(x=>x.name);};}
function sotetsuPartnerStopsLoader(t){
 return async()=>{
  const stops=await sotetsuStopsFor(t);
  if(!stops)return null;
  return stops.map(x=>({name:x.name_ja||"",
   time:(x["estimated_arrival_time_ja"]||x.supposed_arrival_time||"").slice(0,5),
   plan:(x.supposed_arrival_time||"").slice(0,5),
   passing:!x.will_stop})).filter(x=>x.name);};}
function keioPartnerStopsLoader(t){
 return async()=>{
  const dia=await fetchDia(t);
  if(!dia||!dia.length)return null;
  return dia.map(e=>{
   const sched=e.tt||e.ht||"";
   const v=timeToMin(sched);
   const est=v!=null&&t.delay?fmtTime((v+t.delay)*60):"";
   const kc=keioCodeByName(e.sn);
   return{name:String(e.sn||"").replace("笹塚","笹塚"),
    num:kc?keioNumberingCode(kc):"",
    time:est&&est!==sched?est:sched,plan:est&&est!==sched?sched:"",
    passing:e.pa!=="1"};}).filter(x=>x.name);};}
function metroPartnerStopsLoader(api,r,pastName){
 const base=metroBase(api);
 const pastIdx=base?base.stations.findIndex(x=>genNormName(x[2])===genNormName(pastName)):-1;
 const numOf=st=>st&&/^[A-Za-z]{1,3}\d+$/.test(st[1]||"")?st[1]:"";
 let numbering=pastIdx>=0?numOf(base.stations[pastIdx]):"";
 if(!numbering&&base){
  let bestD=Infinity;
  base.stations.forEach((st,i)=>{const n=numOf(st);if(!n)return;
   const d=pastIdx>=0?Math.abs(i-pastIdx):i;
   if(d<bestD){bestD=d;numbering=n;}});}
 if(!numbering||!r.trainNumber)return null;
 return async()=>{
  const d=await genFetchJson(`${API_BASE}/metro/detail?numbering=${numbering}&train_no=${encodeURIComponent(r.trainNumber)}`);
  const delaySec=+r.delayTime||0;
  return (d.stops||[]).map(x=>{
   const t=x.departure_time||x.arrival_time||"";
   const hm=t.slice(11,16);
   let est="";
   if(delaySec>=60&&t){const dt=new Date(new Date(t).getTime()+delaySec*1000);
    est=String(dt.getHours()).padStart(2,"0")+":"+String(dt.getMinutes()).padStart(2,"0");}
   return{name:x.name,num:(x.numberings||[])[0]?.symbol||"",
    time:est&&est!==hm?est:hm,plan:est&&est!==hm?hm:"",
    passed:!!x.is_departed,passing:false};});};}
function seibuPartnerStopsLoader(r){
 if(!Array.isArray(r.timetable)||!r.timetable.length)return null;
 return async()=>r.timetable.map(x=>({name:x.stationName||"",num:x.stationNo||"",
  time:(x.estimatedTime||x.scheduledTime||"").slice(0,5),
  plan:(x.scheduledTime||"").slice(0,5),
  passed:!!x.isPast,passing:false})).filter(x=>x.name);}
async function ensurePartnerTrains(op,lines){
 const flightKey=op+"|"+(lines||[]).join(",");
 if(partnerInFlight[flightKey])return partnerInFlight[flightKey];
 const job=ensurePartnerTrainsInner(op,lines)
  .finally(()=>{delete partnerInFlight[flightKey];});
 partnerInFlight[flightKey]=job;
 return job;}
async function ensurePartnerTrainsInner(op,lines){
 if(op==="metro")return null; /* メトロは路線別取得のため専用関数を使う */
 const now=Date.now();
 const cacheKey=op+"|"+(lines||[]).join(",");
 if(partnerFetchedAt[cacheKey]&&now-partnerFetchedAt[cacheKey]<15000)
  return partnerTrainCache[cacheKey]||[];
 let trains=null;
 if(op==="toei"){
  trains=[];
  for(const lid of lines||[]){
   const d=await genFetchJson(API_BASE+"/toei/train/"+lid);
   const posStation={};for(const pp of d.positions||[])if(pp.station)posStation[pp.id]=pp.station.id;
   trains.push(...(d.trains||[]).map(r=>({originOp:"toei",key:"toei"+lid+"_"+r.no,
    no:String(r.no||""),type:normalizeTypeName(r.type)||"各駅停車",operatorLabel:"都営",
    dest:r.destination||"",delay:parseInt(r.delay_minutes||"0",10)||0,
    cars:r.car_composition||null,up:r.direction==="left",
    posByLine:{[String(lid)]:(parseInt(r.id,10)-1)/2},
    fromName:r.departure||"",note:"都営線内",raw:r,
    stopsLoader:toeiPartnerStopsLoader(lid,r,posStation[r.id]||posStation[String(parseInt(r.id,10)+1)]||posStation[String(parseInt(r.id,10)-1)]||"")}))
    .filter(t=>!isNaN(t.posByLine[String(lid)])));}
 }else if(op==="sotetsu"){
  await refreshSotetsu();
  trains=[];
  for(const lid of lines||[]){
   const l=SOTETSU_LINES.find(x=>String(x.id)===String(lid));if(!l)continue;
   for(const t of sotetsuTrainsOnLine(l))
    trains.push({originOp:"sotetsu",key:"sotetsu"+lid+"_"+t.trainNo,
     no:String(t.trainNo||""),type:t.typeFull,operatorLabel:"相鉄",dest:t.dest,destId:t.destId,
     delay:t.delay||0,cars:t.cars,up:t.up,posByLine:{[String(lid)]:t.idx},
     note:"相鉄線内",raw:t,stopsLoader:sotetsuPartnerStopsLoader(t)});}
 }else if(op==="jr"){
  trains=[];
  for(const lid of lines||[]){
   const d=await genFetchJson(API_BASE+"/jr/train/"+encodeURIComponent(lid));
   for(const r of jrNormalize(d,String(lid)))
    trains.push({originOp:"jr",key:"jr"+lid+"_"+String(r.trainNo).trim(),
     no:String(r.trainNo||"").trim(),type:r.typeFull||"",operatorLabel:"JR",
     dest:r.dest,delay:r.delay||0,cars:r.cars,up:r.up,
     congClass:r.congClass,congRate:r.congRate,carsInfo:r.carsInfo,hasGreenCars:r.hasGreenCars,greenCongClass:r.greenCongClass,greenCongRate:r.greenCongRate,
     posByLine:{[String(lid)]:r.idx},note:"JR線内",raw:r,
     stopsLoader:async()=>(r.timetable||[]).map(e=>({name:e.stationName?.ja||"",
      time:e.prospectArrival||e.planArrival||"",plan:e.planArrival||"",
      passing:e.pass!==0})).filter(x=>x.name)});}
 }else if(op==="keio"){
  await refreshKeio();
  trains=[];
  for(const lid of lines||[]){
   const l=KEIO_LINES.find(x=>x.id===lid);if(!l)continue;
   for(const t of keioTrains){
    const idx=keioTrainIndex(t,l);if(idx==null)continue;
    trains.push({originOp:"keio",key:"keio_"+t.code,no:String(t.code||""),
     type:KEIO_TYPES[t.sy]||"",operatorLabel:"京王",dest:keioDest(t),
     delay:t.delay||0,cars:t.cars?+t.cars:null,up:t.up,
     posByLine:{[lid]:idx},note:"京王線内",raw:t,stopsLoader:keioPartnerStopsLoader(t)});}}
 }else if(op==="odakyu"){
  const d=await genFetchJson(API_BASE+"/trains");
  trains=(d.trains||[]).filter(r=>r.position_id!=null&&r.position_id>12&&r.position_id<=105)
   .map(r=>({originOp:"odakyu",key:"odakyu_"+r.train_code,
    no:String(r.train_code||""),type:TYPES[r.train_type]?.name||"",
    operatorLabel:"小田急",dest:formalDest(r.destination_name||""),
    delay:r.delay_min||0,cars:null,up:r.up_down==="10",
    posByLine:{odawara:35-r.position_id/3},note:"小田急線内",raw:r,
    stopsLoader:odakyuPartnerStopsLoader(r)}));
 }else if(op==="jrwest"){
  /* JR西は線区別取得のため、相手路線を明示して取る
     （東海道線東京〜神戸1画面の琵琶湖・京都・神戸線区間） */
  trains=[];
  for(const lid of lines||[]){
   const l=(GEN_DATA.jrwest||[]).find(x=>x.id===lid);if(!l)continue;
   const d=await genFetchJson(API_BASE+"/jrwest/line/"+encodeURIComponent(lid));
   trains.push(...jrWestTrainsForLine(l,d));}
 }else{
  const fn={seibu:genFetchSeibu,keisei:genFetchKeisei,keikyu:genFetchKeikyu,
   tx:genFetchTx,yokohama:genFetchYokohama,tokyu:genFetchTokyu,tobu:genFetchTobu,
   jrwest:genFetchJrWest,jrhokkaido:genFetchJrHokkaido,keihan:genFetchKeihan,
   meitetsu:genFetchMeitetsu,kintetsu:genFetchKintetsu,osakametro:genFetchOsakaMetro,
   nishitetsu:genFetchNishitetsu,jrcentral:genFetchJrCentral,jrshikoku:genFetchJrShikoku,jrdoko:genFetchJrDoko,
   hankyu:genFetchHankyu,hanshin:genFetchHanshin,nankai:genFetchNankai}[op];
  if(!fn)return null;
  if(partnerFetchedAt[op]&&now-partnerFetchedAt[op]<15000)
   trains=genEnsure(op).trains;
  else{await fn(op);trains=genEnsure(op).trains;
   if(trains.length||!/取得できませんでした/.test(genEnsure(op).status||""))
    partnerFetchedAt[op]=Date.now();}}
 /* 取得失敗で空になった結果を15秒キャッシュすると、直通区間が
    その間ずっと空になる。失敗時はキャッシュせず次回取り直す。 */
 const opFailed=GEN_OPS.includes(op)&&genEnsure(op).status
  &&/取得できませんでした/.test(genEnsure(op).status);
 if(trains&&trains.length||!opFailed){
  partnerFetchedAt[cacheKey]=Date.now();
  partnerTrainCache[cacheKey]=trains;}
 return trains;}
/* メトロFirestoreを路線指定で取得し共通形にする（直通相手として使う用） */
async function fetchMetroApiTrains(api){
 const d=await genFetchJson(
  `https://firestore.googleapis.com/v1/projects/mapp-91687/databases/(default)/documents/tokyometro/${api}`);
 let raw=d.fields&&d.fields.trainList;
 raw=raw&&(raw.stringValue!=null?raw.stringValue:raw.arrayValue?raw.arrayValue.values:null);
 if(typeof raw==="string")raw=raw?JSON.parse(raw):[];
 if(!Array.isArray(raw))return[];
 const base=metroBase(api);
 return raw.map((r,i)=>{
  const past=metroStationName(r.pastStation),next=metroStationName(r.nextStation);
  const pi=base?genStationIdxByName(base,past):null;
  const ni=next&&base?genStationIdxByName(base,next):null;
  let idx=null;
  if(pi!=null&&ni!=null)idx=pi===ni?pi:(pi+ni)/2;
  else if(pi!=null)idx=pi;else if(ni!=null)idx=ni;
  if(idx==null)return null;
  let up=null;
  if(METRO_DIR_UP[api]&&(String(r.direction)==="1"||String(r.direction)==="2"))
   up=String(r.direction)===METRO_DIR_UP[api];
  else if(ni!=null&&pi!=null&&ni!==pi)up=ni<pi;
  return{originOp:"metro",key:"metro_"+api+"_"+(r.trainNumber||i),no:String(r.trainNumber||""),
   type:metroTypeName(r,api),fliner:String(r.trainFliner)==="1",
   operatorLabel:"メトロ",originOp:"metro",originLine:api,segmentColor:base?base.color:"#009bbf",segmentLabel:base?"東京メトロ"+base.name:"東京メトロ",
   dest:metroStationName(r.endStationS||r.endStation),
   delay:Math.round((+r.delayTime||0)/60),cars:null,up:up==null?false:up,
   posByLine:{[api]:idx},fromName:metroStationName(r.startStationS||r.startStation),
   note:"東京メトロ線内",raw:r,stopsLoader:metroPartnerStopsLoader(api,r,past)};}).filter(Boolean);}
/* ビューのpartners定義 [{op,lines:[相手路線ID],min,max}] に従い相手列車を取り込む。
   min/maxはビュー内indexの受入範囲（自社区間との重複を避ける）。 */
async function fetchViewPartnerTrains(view){
 if(!view.partners||!view.partners.length)return{trains:[],failed:false,failedOps:[]};
 const out=[];let failed=false;const failedOps=[];
 const jobs=view.partners.map(async(part)=>{
  let trains;
  try{
   trains=await retryOnce(async()=>{
    if(part.op==="metro"){
     const list=[];
     for(const api of part.lines)list.push(...await fetchMetroApiTrains(api));
     return list;
    }
    return ensurePartnerTrains(part.op,part.lines);});
  }catch(e){failed=true;failedOps.push(part.op);return;}
  /* 相手取得が失敗して空のまま返る形（東武の全路線失敗等）も失敗として扱う */
  if((!trains||!trains.length)&&GEN_OPS.includes(part.op)
   &&/取得できませんでした/.test(genEnsure(part.op).status||"")){
   failed=true;failedOps.push(part.op);return;}
  if(!trains)return;
  const seen=new Set();
  for(const t of trains){
   for(const lid of part.lines){
    const pIdx=t.posByLine?t.posByLine[lid]:null;
    if(pIdx==null)continue;
    const pLine=partnerLineDef(part.op,lid);
    const vIdx=mapPartnerIdx(view,pLine,pIdx);
    if(vIdx==null)continue;
    if(part.min!=null&&vIdx<part.min-0.01)continue;
    if(part.max!=null&&vIdx>part.max+0.01)continue;
    if(seen.has(t.key))continue;
    seen.add(t.key);
    /* 方向: 行先がビュー内にあればそれで判定する。行先がビュー外
       （例: 四ツ木から品川・羽田空港行き）でも、相手路線の進行端側で
       ビュー内に写る最も遠い駅との位置関係で判定し、方面混入を防ぐ。 */
    let up=t.up;
    const di=genStationIdxByName(view,t.dest);
    if(di!=null&&Math.abs(di-vIdx)>0.01)up=di<vIdx;
    else if(pLine){
     const pDest=genStationIdxByName(pLine,t.dest);
     if(pDest!=null&&Math.abs(pDest-pIdx)>0.01){
      /* 相手路線内での行先方向を、ビュー内indexの増減へ写す */
      const probe=mapPartnerIdx(view,pLine,pIdx+(pDest>pIdx?0.5:-0.5));
      if(probe!=null&&Math.abs(probe-vIdx)>0.01)up=probe<vIdx;
     }else{
      const headSide=t.up?0:pLine.stations.length-1;
      const step=t.up?1:-1;
      let hi2=null;
      for(let i=headSide;i>=0&&i<pLine.stations.length;i+=step){
       hi2=mapPartnerIdx(view,pLine,i);
       if(hi2!=null)break;}
      if(hi2!=null&&Math.abs(hi2-vIdx)>0.01)up=hi2<vIdx;
      else if(hi2==null)up=(part.max!=null&&vIdx>=part.max-0.51)?false:true;}}
    const segSt=view.stations[Math.max(0,Math.min(view.stations.length-1,Math.round(vIdx)))];
    /* 行先がビュー外の列車は、ビュー端まで来るとは限らない
       （例: 黒磯〜神戸画面で近江塩津行は米原で、近江舞子行は
       湖西線へ分岐する）。相手路線を進行方向へ歩き、ビューに
       写る最後の駅を系統離脱駅（routeEndIdx）にする。行先が
       相手路線にも無い場合は分岐先が特定できないため、相手区間の
       境界駅で打ち切る。これをしないと熱海・黒磯方面の発車案内に
       関西の分岐列車が「92駅先」等と混入する。 */
    let routeEndIdx=di;
    if(routeEndIdx==null){
     if(pLine){
      const pDest=genStationIdxByName(pLine,t.dest);
      const step=pDest!=null?(Math.sign(pDest-pIdx)||(t.up?-1:1))
       :(t.up?-1:1);
      let last=vIdx;
      for(let i=Math.round(pIdx);i>=0&&i<pLine.stations.length;i+=step){
       const m=mapPartnerIdx(view,pLine,i);
       if(m==null)break;
       last=m;
       if(pDest!=null&&i===pDest)break;}
      routeEndIdx=last;
      if(pDest==null){
       const bound=up?part.min:part.max;
       if(bound!=null)
        routeEndIdx=up?Math.max(routeEndIdx,bound)
         :Math.min(routeEndIdx,bound);
       /* 行先が別路線の駅なら、その路線とビューの交点が分岐駅になる
          （例: 近江舞子行は山科で湖西線へ分岐し、大津には来ない）。
          進行方向前方で区間境界より手前にある交点のうち最も遠いものを
          系統離脱駅にする。交点が特定できない場合は境界駅のまま。 */
       const candLines=part.op==="jr"
        ?Object.entries(JR_SCREENS).map(([id,scr])=>({id,
          stations:(scr.stations||[]).map(s=>[s[0],s[2],s[1]])}))
        :(GEN_DATA[part.op]||[]);
       let junction=null,behind=null;
       const hereNames=[Math.floor(vIdx),Math.ceil(vIdx)]
        .map(i=>view.stations[Math.max(0,Math.min(
         view.stations.length-1,i))]?.[2]).filter(Boolean);
       /* 候補路線は現在駅を通り、ビュー区間と最も多く重なるものを選ぶ
          （千葉行各停に対する成田エクスプレス画面のような別経路を除く） */
       const scored=[];
       for(const cl of candLines){
        if(String(cl.id)===String(lid))continue;
        if(!cl.stations.some(s=>genNormName(s[2])===genNormName(t.dest)))
         continue;
        if(!hereNames.some(n=>cl.stations.some(
         s=>genNormName(s[2])===genNormName(n))))continue;
        const hits=cl.stations
         .filter(s=>genNormName(s[2])!==genNormName(t.dest))
         .map(s=>genStationIdxByName(view,s[2]))
         .filter(vi=>vi!=null
          &&(part.min==null||vi>=part.min-0.51)
          &&(part.max==null||vi<=part.max+0.51));
        if(hits.length)scored.push({hits,score:new Set(hits).size});}
       const bestScore=scored.length
        ?Math.max(...scored.map(x=>x.score)):0;
       for(const {hits,score} of scored){
        if(score!==bestScore)continue;
        for(const vi of hits){
         if(up?(vi<vIdx-0.51&&vi>=routeEndIdx-0.51)
           :(vi>vIdx+0.51&&vi<=routeEndIdx+0.51)){
          if(junction==null||(up?vi<junction:vi>junction))junction=vi;}
         else if(up?vi>vIdx+0.51:vi<vIdx-0.51){
          /* 交点が後方にしか無い場合は既に分岐済み（例: 中央線画面の
             千葉行各停は御茶ノ水で総武線へ分岐済みで東京には来ない） */
          if(behind==null||(up?vi<behind:vi>behind))behind=vi;}}}
       if(junction!=null)routeEndIdx=junction;
       else if(behind!=null)routeEndIdx=behind;}
     }else routeEndIdx=up?0:view.stations.length-1;}
    /* 重なる相手画面（中央線57/58・58/77等）の境界駅では同じ列車が
       両画面に居るため、列車番号＋行先＋位置が一致するものは1本にする */
    if(t.no&&out.some(x=>x.originOp===part.op&&x.no===t.no
      &&genNormName(x.dest)===genNormName(t.dest)
      &&Math.abs((x.posByLine[view.id]??-99)-vIdx)<0.6))break;
    out.push({...t,key:part.op+"_"+t.key,up,originOp:part.op,originLine:lid,
     segmentColor:(segSt&&segSt[3])||t.segmentColor||(pLine?pLine.color:view.color),
     segmentLabel:(segSt&&segSt[4])||t.segmentLabel||"",
     posByLine:{[view.id]:vIdx},posIsView:true,
     destIdx:di,routeEndIdx,
     note:t.note||((GEN_META[part.op]?.short||part.op)+"線内")});
    break;}}});
 const results=await Promise.allSettled(jobs);
 if(results.some(r=>r.status==="rejected"))failed=true;
 return{trains:out,failed,failedOps};}
/* 直通相手の取得に失敗した会社は、前回表示していた列車を残す。
   一時的な失敗で半蔵門線・東武線等の区間が丸ごと消えるのを防ぐ。
   失敗していない会社の列車は新しい取得結果で置き換える。 */
function retainFailedPartnerTrains(prevTrains,freshTrains,failedOps,lineId){
 if(!failedOps||!failedOps.length)return freshTrains;
 const kept=(prevTrains||[]).filter(t=>t.posIsView
  &&failedOps.includes(t.originOp)
  &&(!lineId||(t.posByLine&&t.posByLine[lineId]!=null)));
 return [...freshTrains,...kept];}
let metroLinesCache=null;
function metroLines(){
 if(metroLinesCache)return metroLinesCache;
 const base=id=>metroBase(id);
 const plain=id=>{const l=base(id);return{...l,api:l.api||l.id,
  stations:metroSeg(l.stations,l.color,"東京メトロ"+l.name)};};
 const chiyoda=base("chiyoda"),tozai=base("tozai"),
  yurakucho=base("yurakucho"),fukutoshin=base("fukutoshin"),namboku=base("namboku");
 const kotakIdx=y=>y.stations.findIndex(s=>s[2]==="小竹向原");
 const shirokaneIdx=namboku.stations.findIndex(s=>s[2]==="白金高輪");
 const mita=TOEI_LINES.find(l=>l.id===2);
 const hibiya=base("hibiya"),hanzomon=base("hanzomon");
 const lines=[
  plain("ginza"),plain("marunouchi"),plain("marunouchi-branch"),
  {...hibiya,api:"hibiya",name:"日比谷線（東武線直通）",stations:[
   ...metroSeg(hibiya.stations,hibiya.color,"東京メトロ日比谷線"),
   ...dropFirst(segStations("tobu","skytree","北千住","東武動物公園","東武スカイツリーライン","#00418e"))],
   partners:[{op:"tobu",lines:["skytree"],min:hibiya.stations.length-1}]},
  {...tozai,api:"tozai",name:"東西線（JR直通）",stations:[
   ...metroJrSeg("56","三鷹","高円寺","#d3bd2c","JR中央・総武線各駅停車"),
   ...metroSeg(tozai.stations,tozai.color,"東京メトロ東西線"),
   ...metroJrSeg("56","船橋","津田沼","#d3bd2c","JR中央・総武線各駅停車")]},
  {...chiyoda,api:"chiyoda",name:"常磐線各駅停車・千代田線・小田急線",stations:[
   ...metroSeg(METRO_ODAKYU_SEGMENT,"#1484c9","小田急小田原線"),
   ...metroSeg(chiyoda.stations.filter(s=>s[2]!=="北綾瀬"),chiyoda.color,"東京メトロ千代田線"),
   ...metroJrSeg("49","亀有","取手","#8a9399","JR常磐線各駅停車")]},
  {id:"chiyoda-branch",api:"chiyoda",name:"千代田線（北綾瀬支線）",symbol:"C",
   color:chiyoda.color,stations:metroSeg(
    chiyoda.stations.filter(s=>["綾瀬","北綾瀬"].includes(s[2])),
    chiyoda.color,"東京メトロ千代田線（北綾瀬支線）")},
  {...yurakucho,id:"yurakucho-seibu",api:"yurakucho",name:"有楽町線（西武線直通）",stations:[
   ...metroSeibuSeg(),
   ...metroSeg(yurakucho.stations.slice(kotakIdx(yurakucho)),yurakucho.color,"東京メトロ有楽町線")]},
  {...yurakucho,api:"yurakucho",name:"有楽町線（東武東上線直通）",stations:[
   ...dropLast(segStations("tobu","tojo","森林公園","和光市","東武東上線","#00418e")),
   ...metroSeg(yurakucho.stations,yurakucho.color,"東京メトロ有楽町線")],
   partners:[{op:"tobu",lines:["tojo"],max:segStations("tobu","tojo","森林公園","和光市").length-1}]},
  {...hanzomon,api:"hanzomon",name:"半蔵門線（東急・東武線直通）",stations:[
   ...dropLast(segStations("tokyu","dt","中央林間","渋谷","東急田園都市線","#20a288")),
   ...metroSeg(hanzomon.stations,hanzomon.color,"東京メトロ半蔵門線"),
   ...dropFirst(segStations("tobu","skytree","押上","東武動物公園","東武スカイツリーライン","#00418e"))],
   partners:[
    {op:"tokyu",lines:["dt"],max:segStations("tokyu","dt","中央林間","渋谷").length-1},
    {op:"tobu",lines:["skytree"],min:segStations("tokyu","dt","中央林間","渋谷").length-1+hanzomon.stations.length-1}]},
  {...namboku,api:"namboku",name:"南北線（埼玉高速・東急目黒線直通）",stations:[
   ...dropLast(segStations("tokyu","mg","日吉","目黒","東急目黒線","#009ad6")),
   ...metroSeg(namboku.stations,namboku.color,"東京メトロ南北線"),
   ...saitamaSeg()],
   partners:[{op:"tokyu",lines:["mg","sh"],max:segStations("tokyu","mg","日吉","目黒").length-1}]},
  /* 南北線（都営三田線直通）1画面は削除。
     白金高輪の分岐ピルで都営三田線画面へつなぐ。 */
  {...fukutoshin,id:"fukutoshin-seibu",api:"fukutoshin",name:"副都心線（西武線・東急線直通）",stations:[
   ...metroSeibuSeg(),
   ...metroSeg(fukutoshin.stations.slice(kotakIdx(fukutoshin)),fukutoshin.color,"東京メトロ副都心線"),
   ...dropFirst(segStations("tokyu","ty","渋谷","元町・中華街","東急東横線・みなとみらい線","#d1355d"))],
   partners:[{op:"tokyu",lines:["ty"],
    min:metroSeibuSeg().length+fukutoshin.stations.length-kotakIdx(fukutoshin)-1}]},
  {...fukutoshin,api:"fukutoshin",name:"副都心線（東武・東急線直通）",stations:[
   ...dropLast(segStations("tobu","tojo","森林公園","和光市","東武東上線","#00418e")),
   ...metroSeg(fukutoshin.stations,fukutoshin.color,"東京メトロ副都心線"),
   ...dropFirst(segStations("tokyu","ty","渋谷","元町・中華街","東急東横線・みなとみらい線","#d1355d"))],
   partners:[
    {op:"tobu",lines:["tojo"],max:segStations("tobu","tojo","森林公園","和光市").length-1},
    {op:"tokyu",lines:["ty"],min:segStations("tobu","tojo","森林公園","和光市").length-1+fukutoshin.stations.length-1}]},
 ];
 metroLinesCache=lines;
 return lines;}

let tokyuLinesCache=null;
function tokyuLines(){
 if(tokyuLinesCache)return tokyuLinesCache;
 const base=id=>GEN_DATA.tokyu.find(l=>l.id===id);
 const lines=GEN_DATA.tokyu.map(l=>{
  if(l.id==="dt"){
   const pre=[...dropLast(segStations("tobu","skytree","東武動物公園","押上","東武スカイツリーライン","#00418e")),
    ...dropLast(segStations("metro","hanzomon","押上","渋谷","東京メトロ半蔵門線","#8f76d6"))];
   return{...l,name:"田園都市線（半蔵門線・東武線直通）",ownOffset:pre.length,
    stations:[...pre,...ownSeg(l)],
    partners:[{op:"tobu",lines:["skytree"],max:segStations("tobu","skytree","東武動物公園","押上").length-1},
     {op:"metro",lines:["hanzomon"],min:segStations("tobu","skytree","東武動物公園","押上").length-1,max:pre.length}]};}
  if(l.id==="ty"||l.id==="tymm"){
   const pre=[...dropLast(segStations("tobu","tojo","森林公園","和光市","東武東上線","#00418e")),
    ...dropLast(segStations("metro","fukutoshin","和光市","渋谷","東京メトロ副都心線","#9c5e31"))];
   return{...l,name:l.name+"（副都心線・東武線直通）",ownOffset:pre.length,
    stations:[...pre,...ownSeg(l)],
    partners:[{op:"tobu",lines:["tojo"],max:segStations("tobu","tojo","森林公園","和光市").length-1},
     {op:"metro",lines:["fukutoshin"],min:segStations("tobu","tojo","森林公園","和光市").length-1,max:pre.length}]};}
  if(l.id==="mg"){
   const pre=[...[...saitamaSeg()].reverse(),
    ...dropLast(segStations("metro","namboku","赤羽岩淵","目黒","東京メトロ南北線","#00ada9"))];
   return{...l,name:"目黒線（南北線・埼玉高速直通）",ownOffset:pre.length,
    stations:[...pre,...ownSeg(l)],
    partners:[{op:"metro",lines:["namboku"],max:pre.length}]};}
  if(l.id==="sh"){
   const ebina=segStations("sotetsu","1","二俣川","海老名","相鉄本線","#009ad6");
   const shonandai=[...segStations("sotetsu","2","二俣川","湘南台","相鉄いずみ野線","#009ad6")];
   /* 2系統を配列で返す。オブジェクトをカンマで並べると後者だけが
      返り、海老名方面画面（sh）が路線一覧から消えて東横線の日吉
      リンク先が解決できなくなる（2027-01-01実機指摘） */
   return[{...l,name:"東急新横浜線（相鉄線直通・海老名方面）",stations:[
     ...ownSeg(l),...dropFirst(ebina)],
    partners:[{op:"sotetsu",lines:["1"],min:l.stations.length-1},
     {op:"metro",lines:["namboku"],max:0}]},
   {...l,id:"sh-shonandai",name:"東急新横浜線（相鉄線直通・湘南台方面）",stations:[
     ...ownSeg(l),...dropFirst(shonandai)],
    partners:[{op:"sotetsu",lines:["2"],min:l.stations.length-1}]}];}
  return{...l,stations:ownSeg(l)};});
 /* shは2系統に分けるため配列を平坦化する */
 tokyuLinesCache=lines.flat();return tokyuLinesCache;}
let tobuLinesCache=null;
function tobuLines(){
 if(tobuLinesCache)return tobuLinesCache;
 const base=id=>GEN_DATA.tobu.find(l=>l.id===id);
 const lines=[...GEN_DATA.tobu.map(l=>({...l,stations:ownSeg(l)}))];
 const sky=base("skytree"),tojo=base("tojo");
 /* 半蔵門線・田園都市線直通系統（押上で分岐） */
 const preH=[...dropLast(segStations("tokyu","dt","中央林間","渋谷","東急田園都市線","#20a288")),
  ...dropLast(segStations("metro","hanzomon","渋谷","押上","東京メトロ半蔵門線","#8f76d6"))];
 lines.push({id:"skytree-hanzomon",name:"スカイツリーライン（半蔵門線直通）",symbol:"TS",color:sky.color,
  ownId:"skytree",ownOffset:preH.length-sky.stations.findIndex(x=>x[2]==="押上"),
  stations:[...preH,...ownSeg(sky).slice(sky.stations.findIndex(x=>x[2]==="押上"))],
  partners:[{op:"tokyu",lines:["dt"],max:segStations("tokyu","dt","中央林間","渋谷").length-1},
   {op:"metro",lines:["hanzomon"],min:segStations("tokyu","dt","中央林間","渋谷").length-1,max:preH.length}]});
 /* 日比谷線直通系統（北千住で分岐） */
 const preHb=dropLast(segStations("metro","hibiya","中目黒","北千住","東京メトロ日比谷線","#b5b5ac"));
 lines.push({id:"skytree-hibiya",name:"スカイツリーライン（日比谷線直通）",symbol:"TS",color:sky.color,
  ownId:"skytree",ownOffset:preHb.length-sky.stations.findIndex(x=>x[2]==="北千住"),
  stations:[...preHb,...ownSeg(sky).slice(sky.stations.findIndex(x=>x[2]==="北千住"))],
  partners:[{op:"metro",lines:["hibiya"],max:preHb.length}]});
 /* 有楽町線直通系統（和光市で分岐） */
 const tojoSeg=segStations("tobu","tojo","森林公園","和光市","東武東上線","#00418e");
 lines.push({id:"tojo-yurakucho",name:"東上線（有楽町線直通）",symbol:"TJ",color:tojo.color,
  ownId:"tojo",ownOffset:0,
  stations:[...dropLast(tojoSeg),
   ...segStations("metro","yurakucho","和光市","新木場","東京メトロ有楽町線","#c1a470")],
  partners:[{op:"metro",lines:["yurakucho"],min:tojoSeg.length-1}]});
 /* 副都心線・東横線直通系統 */
 lines.push({id:"tojo-fukutoshin",name:"東上線（副都心線・東横線直通）",symbol:"TJ",color:tojo.color,
  ownId:"tojo",ownOffset:0,
  stations:[...dropLast(tojoSeg),
   ...dropLast(segStations("metro","fukutoshin","和光市","渋谷","東京メトロ副都心線","#9c5e31")),
   ...segStations("tokyu","ty","渋谷","元町・中華街","東急東横線・みなとみらい線","#d1355d")],
  partners:[{op:"metro",lines:["fukutoshin"],min:tojoSeg.length-1,
    max:tojoSeg.length-1+segStations("metro","fukutoshin","和光市","渋谷").length-1},
   {op:"tokyu",lines:["ty"],min:tojoSeg.length-1+segStations("metro","fukutoshin","和光市","渋谷").length-1}]});
 tobuLinesCache=lines;return lines;}
let keikyuLinesCache=null;
function keikyuLines(){
 if(keikyuLinesCache)return keikyuLinesCache;
 const lines=GEN_DATA.keikyu.map(l=>{
  if(l.id==="main"){
   const pre=dropLast(segStations("keisei","oshiage","青砥","泉岳寺","京成押上線・都営浅草線","#e14131"));
   return{...l,name:"本線（都営浅草線・京成線直通）",ownOffset:pre.length,
    stations:[...pre,...ownSeg(l)],
    partners:[{op:"keisei",lines:["oshiage"],max:pre.length},
     {op:"toei",lines:["4"],max:pre.length}]};}
  if(l.id==="airport"){
   const pre=[...dropLast(segStations("keisei","oshiage","青砥","泉岳寺","京成押上線・都営浅草線","#e14131")),
    ...dropLast(segStations("keikyu","main","泉岳寺","京急蒲田","京急本線","#33c2e4"))];
   return{...l,name:"空港線（都営浅草線・京成線直通）",ownOffset:pre.length,
    stations:[...pre,...ownSeg(l)],
    partners:[{op:"keisei",lines:["oshiage"],max:segStations("keisei","oshiage","青砥","泉岳寺").length-1},
     {op:"toei",lines:["4"],max:segStations("keisei","oshiage","青砥","泉岳寺").length-1}]};}
  return{...l,stations:ownSeg(l)};});
 keikyuLinesCache=lines;return lines;}
let keiseiLinesCache=null;
function keiseiLines(){
 if(keiseiLinesCache)return keiseiLinesCache;
 const lines=GEN_DATA.keisei.map(l=>{
  if(l.id==="oshiage")
   return{...l,name:"押上線（都営浅草線・京急線直通）",stations:[
    ...ownSeg(l),
    ...dropFirst(segStations("keikyu","main","泉岳寺","羽田空港第１・第２ターミナル","京急本線・空港線","#33c2e4"))],
    partners:[{op:"toei",lines:["4"],max:18},
     {op:"keikyu",lines:["main","airport"],min:l.stations.length-1}]};
  if(l.id==="main"||l.id==="access"){
   const pre=dropLast(segStations("keisei","oshiage","西馬込","青砥","都営浅草線・京成押上線","#e14131"));
   const own=l.id==="main"
    ?ownSeg(l).slice(l.stations.findIndex(x=>x[2]==="青砥"))
    :[...segStations("keisei","main","青砥","京成高砂","京成本線","#0060b0"),
      ...dropFirst(ownSeg(l))];
   return{...l,name:l.name+"（都営浅草線・京急線直通）",
    ownOffset:pre.length-(l.id==="main"?l.stations.findIndex(x=>x[2]==="青砥"):0),
    stations:[...pre,...own],
    partners:[{op:"toei",lines:["4"],max:18},
     {op:"keikyu",lines:["main","airport"],max:pre.length}]};}
  return{...l,stations:ownSeg(l)};});
 keiseiLinesCache=lines;return lines;}
let jrcentralLinesCache=null;
/* JR東海⇔JR東日本の直通系統1画面接続。
   実際に直通列車が走る東海道線（熱海境界）と中央線（塩尻境界・特急しなの）は
   JR東日本区間を繋いで1画面にし、相手列車を駅名で写像して取り込む。
   御殿場線（国府津）・身延線（甲府）・飯田線（辰野）は境界で列車が
   完結する（直通運転なし）ため1画面化せず、throughLinks.js の
   分岐ピルで接続する。JR東日本側の画面はマスタ定義のまま変えず、
   境界駅のピルからこの直通画面へ遷移できるようにする。
   区間ラベル: JR東日本区間は「JR東日本…」（sectionOpFromLabel が jr と判定）、
   JR東海区間は「…（JR東海）」（JRで始まらない＝自社区間として扱う）。
   ナンバリング: JR東日本区間は東日本の記号（JT/CO/SN/SE）を
   スコープ jr-east で引き、JR東海の記号（CA/CF）と混同しない。
   境界駅はJR東海側の駅タプル（熱海CA00、塩尻は東海側に記号なし）を残す。 */
function jrEastSeg(screen,fromName,toName,label){
 return segStations("jr",screen,fromName,toName,label)
  .map(s=>[s[0],s[1],s[2],s[3],s[4],"jr-east"]);}
function jrcentralLines(){
 if(jrcentralLinesCache)return jrcentralLinesCache;
 const lines=GEN_DATA.jrcentral.map(l=>{
  if(l.id==="050010"){
   /* 東海道線: JR東日本 東京〜熱海 ＋ JR東海 熱海〜豊橋 */
   const pre=dropLast(jrEastSeg("60","東京","熱海","JR東日本東海道線"));
   return{...l,name:"東海道線（JR東日本直通・東京～豊橋）",ownOffset:pre.length,
    stations:[...pre,...ownSeg(l,"東海道線（JR東海）")],
    partners:[{op:"jr",lines:["60"],max:pre.length}]};}
  if(l.id==="050030"){
   /* 中央線: JR東海 名古屋〜塩尻 ＋ JR東日本 塩尻〜松本〜長野（篠ノ井線）。
      特急しなの（長野〜名古屋）が境界を越えて連続表示される。
      相手は画面77のみ（画面58と重なる松本〜塩尻で二重表示しないため。
      あずさ等が画面77の在線に含まれるかは未確認で、含まれない場合は
      松本〜塩尻のあずさはこの画面に出ない。JR東日本側画面58/903からは
      塩尻ピルでこの画面へ遷移できる）。 */
   const post=dropFirst(jrEastSeg("77","塩尻","長野","JR東日本篠ノ井線"));
   return{...l,name:"中央線（JR東日本直通・名古屋～長野）",ownOffset:0,
    stations:[...ownSeg(l,"中央線（JR東海）"),...post],
    partners:[{op:"jr",lines:["77"],min:l.stations.length-1}]};}
  return{...l,stations:ownSeg(l)};});
 /* 中央線 東京〜長野（中央線快速＋中央本線＋篠ノ井線）の1画面。
    JR東日本画面57（東京〜大月）・58（大月〜松本）・77（松本〜長野）を
    大月・松本で区切って取り込む。重なる区間（立川〜大月は57/58、
    塩尻〜松本は58/77）は境界駅で区切り、境界駅停車中の同じ列車は
    fetchViewPartnerTrains の列車番号＋行先の重複排除で1本にする。
    ナンバリングは区間ごとの公式記号（JC/CO/SN/SE）を jr-east
    スコープの画像で表示し、種別色はJR東日本の種別表で引く。 */
 const chuoSeg57=jrEastSeg("57","東京","大月","JR東日本中央線快速");
 const chuoSeg58=dropFirst(jrEastSeg("58","大月","松本","JR東日本中央本線"));
 const chuoSeg77=dropFirst(jrEastSeg("77","松本","長野","JR東日本篠ノ井線"));
 const chuoOtsuki=chuoSeg57.length-1;
 const chuoMatsumoto=chuoSeg57.length+chuoSeg58.length-1;
 const chuoTokyoNagano={id:"chuo-tokyo-nagano",
  name:"中央線（東京～長野）",symbol:"JC",color:"#FF5611",
  range:"東京～長野",numScope:"",
  stations:[...chuoSeg57,...chuoSeg58,...chuoSeg77],
  partners:[{op:"jr",lines:["57"],max:chuoOtsuki},
   {op:"jr",lines:["58"],min:chuoOtsuki,max:chuoMatsumoto},
   {op:"jr",lines:["77"],min:chuoMatsumoto}]};
 const chuoAt=lines.findIndex(l=>l.id==="050030");
 lines.splice(chuoAt+1,0,chuoTokyoNagano);
 /* 東海道線・上野東京ライン・宇都宮線 黒磯〜神戸の1画面。
    JR東日本34（黒磯〜宇都宮）＋102-12（宇都宮〜上野 JU）＋
    60（東京〜熱海 JT）＋JR東海050010/050020（熱海〜米原 CA）＋
    JR西日本 琵琶湖線・JR京都線・JR神戸線（米原〜神戸 A）を
    境界駅で区切って繋ぎ、各社の列車を partners で取り込む。
    ナンバリングは区間ごとの公式記号を維持する（上野JU02・
    東京JT01・熱海CA00。大宮以北は公式番号なしで空）。 */
 const tkNorth=dropLast(jrEastSeg("34","黒磯","宇都宮","JR東日本宇都宮線"));
 const tkUeno=jrEastSeg("102-12","宇都宮","上野","JR東日本上野東京ライン・宇都宮線");
 const tkEast=dropLast(jrEastSeg("60","東京","熱海","JR東日本東海道線"));
 const tkCentral1=ownSeg(GEN_DATA.jrcentral.find(l=>l.id==="050010"),"東海道線（JR東海）")
  .map(s=>[s[0],s[1],s[2],s[3],s[4],"jrcentral-ca"]);
 const tkCentral2=dropFirst(ownSeg(GEN_DATA.jrcentral.find(l=>l.id==="050020"),"東海道線（JR東海）"))
  .map(s=>[s[0],s[1],s[2],s[3],s[4],"jrcentral-ca"]);
 const tkWest1=dropFirst(segStations("jrwest","hokurikubiwako","米原","西大路","JR西日本琵琶湖線・JR京都線"));
 const tkWest2=dropFirst(segStations("jrwest","kyoto","西大路","塚本","JR西日本JR京都線"));
 const tkWest3=dropFirst(segStations("jrwest","kobesanyo","塚本","神戸","JR西日本JR神戸線"));
 const tkStations=[...tkNorth,...tkUeno,...tkEast,...tkCentral1,...tkCentral2,...tkWest1,...tkWest2,...tkWest3];
 const tkIdx=name=>tkStations.findIndex(s=>s[2]===name);
 const tokaidoTokyoKobe={id:"tokaido-tokyo-kobe",
  name:"東海道線・上野東京ライン・宇都宮線（黒磯～神戸）",symbol:"JT",color:"#FF871C",
  range:"黒磯～神戸",numScope:"",
  stations:tkStations,
  partners:[{op:"jr",lines:["34"],max:tkIdx("宇都宮")},
   {op:"jr",lines:["102-12"],min:tkIdx("宇都宮"),max:tkIdx("東京")},
   {op:"jr",lines:["60"],min:tkIdx("東京"),max:tkIdx("熱海")},
   {op:"jrcentral",lines:["050010"],min:tkIdx("熱海"),max:tkIdx("豊橋")},
   {op:"jrcentral",lines:["050020"],min:tkIdx("豊橋"),max:tkIdx("米原")},
   {op:"jrwest",lines:["hokurikubiwako"],min:tkIdx("米原"),max:tkIdx("西大路")},
   {op:"jrwest",lines:["kyoto"],min:tkIdx("西大路"),max:tkIdx("塚本")},
   {op:"jrwest",lines:["kobesanyo"],min:tkIdx("塚本")}]};
 const tkAt=lines.findIndex(l=>l.id==="050020");
 lines.splice(tkAt+1,0,tokaidoTokyoKobe);
 /* 伊東線・伊豆急行線 熱海〜伊豆急下田の1画面。
    JR東日本画面32（熱海〜伊東 JT21〜JT26）の列車を取り込み、
    伊東から先は伊豆急行線（IZ02〜IZ16）を繋ぐ。伊豆急行線内の
    列車位置データは公式提供が無いため、直通列車は伊東まで表示され、
    伊東以南は駅・ナンバリング表示のみ（推測表示はしない）。 */
 const itoSeg=jrEastSeg("32","熱海","伊東","JR東日本伊東線");
 const izukyuStations=[["IZ02","南伊東"],["IZ03","川奈"],["IZ04","富戸"],
  ["IZ05","城ヶ崎海岸"],["IZ06","伊豆高原"],["IZ07","伊豆大川"],
  ["IZ08","伊豆北川"],["IZ09","伊豆熱川"],["IZ10","片瀬白田"],
  ["IZ11","伊豆稲取"],["IZ12","今井浜海岸"],["IZ13","河津"],
  ["IZ14","稲梓"],["IZ15","蓮台寺"],["IZ16","伊豆急下田"]]
  .map(([code,name])=>["izukyu-"+code,code,name,"#00a0c8","伊豆急行線","izukyu"]);
 lines.push({id:"ito-izukyu",name:"伊東線・伊豆急行線（熱海～伊豆急下田）",
  symbol:"JT",color:"#FF871C",range:"熱海～伊豆急下田",numScope:"",
  stations:[...itoSeg,...izukyuStations],
  partners:[{op:"jr",lines:["32"],max:itoSeg.length-1}]});
 /* 東海道・山陽新幹線 東京〜博多の1画面（JR東海公式JSON、Worker中継）。
    駅コードは公式station番号、idは sk<番号> で在来線と衝突させない。 */
 lines.unshift({id:"shinkansen",name:"東海道・山陽新幹線（東京～博多）",
  symbol:"",color:"#0072bc",range:"東京～博多",numScope:"",
  stations:SHINKANSEN_STATIONS.map(([code,name])=>
   ["sk"+code,"",name,"#0072bc",
    SHINKANSEN_STATIONS.findIndex(x=>x[0]===code)<=14?"東海道新幹線":"山陽新幹線"])});
 jrcentralLinesCache=lines;return lines;}
function genLines(op){
 if(op==="metro")return metroLines();
 if(op==="tokyu")return tokyuLines();
 if(op==="tobu")return tobuLines();
 if(op==="keikyu")return keikyuLines();
 if(op==="keisei")return keiseiLines();
 if(op==="jrcentral")return jrcentralLines();
 return GEN_DATA[op];}
const genStates={};
function genEnsure(op){
 if(!genStates[op]){
  const meta=GEN_META[op];
  let sel=store.get(op+"Sel",null);
  /* 千代田線の北綾瀬は支線系統へ移行 */
  if(op==="metro"&&sel&&sel.line==="chiyoda"&&sel.station==="kitaayase")
   sel={...sel,line:"chiyoda-branch"};
  if(!sel||!genLines(op).some(l=>l.id===sel.line))sel={...meta.def};
  const line=genLines(op).find(l=>l.id===sel.line)||genLines(op)[0];
  if(!line.stations.some(s=>s[0]===sel.station))sel.station=line.stations[0][0];
  if(sel.dir!=="up"&&sel.dir!=="down")sel.dir="down";
  genStates[op]={sel,trains:[],updated:null,error:"",status:"",my:myStationStore.load(op),
   stopsCache:new Map(),depCache:new Map(),enrichToken:0};
 }
 return genStates[op];}
function genLine(op){const st=genEnsure(op);return genLines(op).find(l=>l.id===st.sel.line)||genLines(op)[0];}
function genStation(op,line){const st=genEnsure(op);line=line||genLine(op);
 return line.stations.find(s=>s[0]===st.sel.station)||line.stations[0];}
function genDirLabel(op,dir,line){line=line||genLine(op);
 return displayDest(dir==="up"?line.stations[0][2]:line.stations[line.stations.length-1][2])+"方面";}
function genNumHtml(st,line,cls=""){
 if(isShinkansenContext(null,line))return "";
 return st&&st[1]?numBadgeHtml(st[1],st[3]||(line?line.color:"#888"),cls,
  st[5]||(line?line.numScope||"":"")):"";}
function genNormName(s){return normStationName(s);}
function genStationIdxByName(line,name){
 const n=genNormName(name);if(!n)return null;
 let i=line.stations.findIndex(s=>genNormName(s[2])===n);
 if(i>=0)return i;
 /* 表記ゆれ（会社名接頭辞・括弧・駅サフィックス）だけを吸収する。
    単純な前方一致は船橋日大前→船橋JB31、新宿三丁目→新宿等の
    別駅誤マッチになるため使わない。 */
 const bare=x=>genNormName(x).replace(/^(京王|小田急|西武|京成|京急|東武|東急|近鉄|名鉄|阪急|阪神|南海|京阪)/,"")
  .replace(/[〈〉《》［］\[\]（）()].*$/,"").replace(/駅$/,"");
 const bn=bare(name);
 i=line.stations.findIndex(s=>bare(s[2])===bn);
 if(i>=0)return i;
 /* 羽田空港→羽田空港第１・第２ターミナル、押上→押上等、
    残りがターミナル・括弧注記の場合だけ前方一致を許可する */
 i=line.stations.findIndex(s=>{const sn=genNormName(s[2]);
  return (sn.startsWith(n)&&/^(第|〈|\[|\(|（)/.test(sn.slice(n.length)))
   ||(n.startsWith(sn)&&/^(第|〈|\[|\(|（)/.test(n.slice(sn.length)));});
 return i>=0?i:null;}
function genStationIdxById(line,id){
 if(id==null||id==="")return null;
 const i=line.stations.findIndex(s=>String(s[0])===String(id));
 return i>=0?i:null;}
function genTrainIdx(t,line){
 if(t.pos&&t.pos.lineId===line.id&&t.pos.idx!=null)return t.pos.idx;
 /* 直通ビューの自社区間はownOffset分ずれる。相手列車はposIsViewで
    ビュー内indexを直接持つため、自社列車と区別する（京急四ツ木等で
    自社列車が浅草線区間に混入していた不具合の修正）。 */
 if(t.posIsView&&t.posByLine&&t.posByLine[line.id]!=null)return t.posByLine[line.id];
 if(line.ownOffset!=null&&t.posByLine&&t.posByLine[line.ownId||line.id]!=null)
  return t.posByLine[line.ownId||line.id]+line.ownOffset;
 if(t.posByLine&&t.posByLine[line.id]!=null)return t.posByLine[line.id];
 /* 位置が別路線用に確定している列車はこの画面に置かない。
    新幹線列車（posByLine:shinkansen、fromName=始発駅）が始発駅名の
    一致で東海道線東京駅付近に37本重なって混入していた（2026-12-30）。
    fromNameは始発駅であって現在位置ではないため、位置解決には
    posFromName/posToName（現在区間）だけを使う。 */
 if(t.posByLine&&Object.keys(t.posByLine).length)return null;
 const fromI=genStationIdxById(line,t.fromId)??genStationIdxByName(line,t.posFromName);
 const toI=genStationIdxById(line,t.toId)??genStationIdxByName(line,t.posToName);
 if(fromI!=null&&toI!=null)return fromI===toI?fromI:(fromI+toI)/2;
 if(toI!=null)return toI+(t.up?0.5:-0.5);
 if(fromI!=null)return fromI+(t.up?-0.5:0.5);
 return null;}
function genTypeColor(type,line,op,t){
 const origin=trainOriginOp(t,op||"");
 const seg=t?segmentColorForTrain(t,line,line?line.color:""):(line?line.color:"#5a646c");
 return typeStyleFor(origin,type,seg).bg;}
let globalDestNumCache=null;
 /* 直通ビューの区間ラベル→区間所属会社 */
function sectionOpFromLabel(label){
 const l=String(label||"");
 if(!l)return "";
 if(l.startsWith("JR西"))return "jrwest";
 if(l.startsWith("JR東海"))return "jrcentral";
 if(l.startsWith("JR"))return "jr";
 if(l.startsWith("埼玉高速"))return "saitama";
 if(l.startsWith("東京メトロ"))return "metro";
 if(l.startsWith("都営"))return "toei";
 if(l.startsWith("東急"))return "tokyu";
 if(l.startsWith("東武"))return "tobu";
 if(l.startsWith("西武"))return "seibu";
 if(l.startsWith("相鉄"))return "sotetsu";
 if(l.startsWith("小田急"))return "odakyu";
 if(l.startsWith("京王"))return "keio";
 if(l.startsWith("京成"))return "keisei";
 if(l.startsWith("京急"))return "keikyu";
 if(/^(みなとみらい|東横線|目黒線|田園都市線|大井町線|池上線|東急多摩川線|世田谷線|こどもの国線)/.test(l))return "tokyu";
 if(/^(スカイツリーライン|東上線|伊勢崎線|日光線|野田線|アーバンパーク)/.test(l))return "tobu";
 if(l.startsWith("阪急")||/^(神戸本線|宝塚本線|京都本線|千里線|嵐山線|今津線|伊丹線|甲陽線|箕面線)/.test(l))return "hankyu";
 if(l.startsWith("阪神")||l.startsWith("神戸高速")||l.startsWith("武庫川線"))return "hanshin";
 if(l.startsWith("南海")||/^(高野線|泉北線|汐見橋線|高師浜線|多奈川線|加太線)/.test(l))return "nankai";
 if(l.startsWith("堺筋線"))return "osakametro";
 return "";}
/* ===== 停車駅タイムラインのナンバリング（経路ベース解決） =====
   停車駅列全体と各路線の駅列を突き合わせ、実際に列車が走る路線の
   記号で統一する。駅名だけの全体引きは使わない（東海道線画面で
   勝田行詳細の上野G16・日暮里KS02・松戸KS88等の他社記号混入防止）。
   候補路線は JR全画面＋拡張画面、GEN各社の直通ビュー含む全路線、
   小田急・京王・都営・相鉄。停車駅列との一致数・隣接連続・
   列車所属会社/路線・現在画面で採点し、駅ごとに隣接駅も同じ
   路線に居る候補を優先する（境界駅は所属会社側の記号になる）。
   公式番号が無い駅は空を返し、他社記号で補わない。 */
let routeSeqCache=null,routeSeqCacheKey="";
function routeSequences(){
 const key=String((stations||[]).length);
 if(routeSeqCache&&routeSeqCacheKey===key)return routeSeqCache;
 const seqs=[];
 const pushSeq=(op,lineId,name,color,list)=>{
  if(!list||!list.length)return;
  const index=new Map();
  list.forEach((s,i)=>{
   for(const k of[genNormName(s.name),transferKey(s.name)])
    if(k&&!index.has(k))index.set(k,i);});
  seqs.push({op,lineId:String(lineId),name:name||"",color:color||"#888",
   stations:list,index});};
 for(const[code,scr]of Object.entries(JR_SCREENS))
  pushSeq("jr",code,scr.name,"#"+(scr.color||"009e60"),
   scr.stations.map(x=>{const c=jrComplementedNum(x,scr);
    return{name:x[1],code:c.code,color:c.color,scope:"jr-east"};}));
 const chuoExt=jrChuoExtendedScreen();
 if(chuoExt)pushSeq("jr","57",chuoExt.name,"#"+(chuoExt.color||"009e60"),
  chuoExt.stations.map(x=>{const c=jrComplementedNum(x,chuoExt);
   return{name:x[1],code:c.code,color:c.color,scope:"jr-east"};}));
 const utsuExt=jrUtsunomiyaExtendedScreen();
 if(utsuExt)pushSeq("jr","102-12",utsuExt.name,"#"+(utsuExt.color||"A9267C"),
  utsuExt.stations.map(x=>{const c=jrComplementedNum(x,utsuExt);
   return{name:x[1],code:c.code,color:c.color,scope:"jr-east"};}));
 for(const op of GEN_OPS)for(const l of genLines(op))
  pushSeq(op,l.id,l.name,l.color,
   l.stations.map(s=>({name:s[2],code:s[1]||"",color:s[3]||l.color,
    scope:s[5]||l.numScope||""})));
 /* 直通ビューに含まれない自社区間（京成本線の京成上野〜青砥等）も
    経路候補に入れる。入れないと京成列車の上野・日暮里がJR常磐線・
    京浜東北線の記号に解決されてしまう。ビューと同一駅列は除く。 */
 const seqSigs=new Set(seqs.map(x=>x.op+"|"+x.lineId+"|"
  +x.stations.map(st=>st.name+":"+st.code).join(",")));
 for(const op of GEN_OPS)for(const l of GEN_DATA[op]||[]){
  const list=(l.stations||[]).map(s=>({name:s[2],code:s[1]||"",
   color:s[3]||l.color,scope:s[5]||l.numScope||""}));
  const sig=op+"|"+l.id+"|"+list.map(st=>st.name+":"+st.code).join(",");
  if(seqSigs.has(sig))continue;
  seqSigs.add(sig);
  pushSeq(op,l.id,l.name,l.color,list);}
 const grouped=new Map();
 for(const e of cachedTransferEntries()){
  if(e.op==="jr"||GEN_OPS.includes(e.op))continue;
  const k=e.op+"|"+e.lineId;
  if(!grouped.has(k))grouped.set(k,{op:e.op,lineId:e.lineId,name:e.lineName,
   color:e.color,list:[]});
  grouped.get(k).list.push({name:e.name,code:e.num||"",color:e.color,
   scope:e.numScope||""});}
 for(const g of grouped.values())pushSeq(g.op,g.lineId,g.name,g.color,g.list);
 routeSeqCache=seqs;routeSeqCacheKey=key;
 return seqs;}
function routeNumberingForStops(stops,ctx={}){
 const names=(stops||[]).map(s=>typeof s==="string"?s:(s&&s.name)||"");
 /* 新幹線の停車駅には在来線記号を付けない。空コードのオブジェクトを
    返し、呼び出し側の全体引きフォールバックにも落とさない。 */
 if(isShinkansenContext(ctx.train,ctx.line)
   ||JR_SHINKANSEN_SCREEN_IDS.has(String(ctx.lineId||""))
   ||JR_SHINKANSEN_SCREEN_IDS.has(String(ctx.originLine||""))
   ||String(ctx.lineId||"")==="shinkansen"
   ||String(ctx.originLine||"")==="shinkansen")
  return names.map(()=>({code:"",color:(ctx.line&&ctx.line.color)||"#0072bc",
   scope:"",img:"",seqOp:ctx.op||"",seqLineId:String(ctx.lineId||""),
   seqName:"",matched:0,score:0}));
 const keys=names.map(n=>[genNormName(n),transferKey(n)]);
 const train=ctx.train||null;
 const origin=ctx.originOp||trainOriginOp(train,ctx.op||"");
 const originLine=ctx.originLine||(train&&(train.originLine||train.lineId))||"";
 const curOp=ctx.op||"",curLineId=String(ctx.lineId||(ctx.line&&ctx.line.id)||"");
 const partnerOps=new Set(((ctx.line&&ctx.line.partners)||[]).map(p=>p.op));
 const typeName=String((train&&(train.type||train.typeFull))||ctx.type||"");
 const lineColor=String((train&&train.lineColor)||ctx.lineColor||"").toLowerCase();
 const scored=[];
 for(const seq of routeSequences()){
  const idxs=keys.map(([a,b])=>{
   const v=seq.index.get(a);return v!=null?v:(seq.index.get(b)??null);});
  let matched=0,consistent=0,flips=0,lastSign=0;
  idxs.forEach(v=>{if(v!=null)matched++;});
  if(!matched)continue;
  for(let i=1;i<idxs.length;i++){
   if(idxs[i]==null||idxs[i-1]==null||idxs[i]===idxs[i-1])continue;
   const sign=idxs[i]>idxs[i-1]?1:-1;
   if(lastSign&&sign!==lastSign)flips++;else consistent++;
   lastSign=sign;}
  let score=matched*10+consistent*18-flips*25;
  if(seq.op===origin)score+=40;
  if(originLine&&seq.op===origin&&seq.lineId===String(originLine))score+=50;
  if(curOp&&seq.op===curOp&&curLineId&&seq.lineId===curLineId)score+=30;
  else if(curOp&&seq.op===curOp)score+=8;
  if(partnerOps.has(seq.op))score+=5;
  if(lineColor&&String(seq.color||"").toLowerCase()===lineColor)score+=15;
  /* 列車の走行系統名に一致する路線を最優先する。中央線快速画面で見る
     中央・総武線各駅停車はJCではなくJBで統一する（現在画面の記号に
     引っ張られない）。 */
  const normSeqName=n=>String(n||"").replace(/[\s　・]/g,"")
   .replace(/（[^）]*）/g,"").replace(/(各駅停車|快速電車|直通)$/,"").replace(/線$/,"");
  const trainLineName=normSeqName(train&&train.lineName);
  if(trainLineName&&normSeqName(seq.name)===trainLineName)score+=300;
  if(/各駅停車|各停/.test(typeName)&&/各駅停車/.test(seq.name))score+=12;
  if(/快速|特急/.test(typeName)&&/快速/.test(seq.name))score+=12;
  scored.push({seq,idxs,matched,score});}
 const rinkaiRoute=names.some(n=>RINKAI_ONLY.has(formalDest(String(n||"").trim())));
 return names.map((name,i)=>{
  if(formalDest(String(name||"").trim())==="日吉"){
   const stObj=(stops||[])[i]||{};
   let passed=stObj.passed;
   if(passed==null){
    const v=genTimeMin(stObj.time||stObj.plan);
    passed=v!=null&&v<jrNowMin()-1;}
   /* 列車実位置が日吉を過ぎていれば発車済みとして扱う */
   if(ctx.line&&train){
    const tIdx=genTrainIdx(train,ctx.line);
    const hIdx=ctx.line.stations.findIndex(s=>s[2]==="日吉");
    if(tIdx!=null&&hIdx>=0){
     const increasing=names.length<2
      ||genStationIdxByName(ctx.line,names[names.length-1])>=genStationIdxByName(ctx.line,names[0]);
     if(increasing?tIdx>hIdx+0.01:tIdx<hIdx-0.01)passed=true;}}
   const code=hiyoshiNumCode(names,i,!!passed,train?.dest||names[names.length-1]);
   if(code)return{code,color:code==="MG13"?"#009cc8":"#8007b3",scope:"",
    img:extraNumberingImg(code),seqOp:"tokyu",
    seqLineId:code==="MG13"?"mg":"sh",
    seqName:code==="MG13"?"目黒線":"東急新横浜線",matched:2,score:0};}
  /* 常磐線各駅停車・千代田線直通列車の北千住はC18で統一する
     （JL05/JJ05にしない。報告事例 2026-12-23） */
  if(formalDest(String(name||"").trim())==="北千住"
   &&(curLineId==="49"||(curOp==="metro"&&curLineId==="chiyoda")
    ||(names.includes("綾瀬")&&names.some(n=>["町屋","西日暮里","根津","湯島",
     "新御茶ノ水","大手町","二重橋前","日比谷","霞ケ関","国会議事堂前","赤坂",
     "乃木坂","表参道","明治神宮前〈原宿〉","明治神宮前","代々木公園",
     "代々木上原"].includes(formalDest(String(n||"").trim()))))))
   return{code:"C18",color:"#009944",scope:"",
    img:extraNumberingImg("C18"),seqOp:"metro",seqLineId:"chiyoda",
    seqName:"千代田線",matched:2,score:0};
  if(rinkaiRoute){
   const rc=RINKAI_NUM[formalDest(String(name||"").trim())];
   if(rc)return{code:rc,color:"#00418e",scope:"",
    img:extraNumberingImg(rc),seqOp:"rinkai",seqLineId:"rinkai",
    seqName:"りんかい線",matched:2,score:0};}
  let best=null;
  for(const cand of scored){
   const idx=cand.idxs[i];if(idx==null)continue;
   let local=cand.score;
   if(i>0&&cand.idxs[i-1]!=null&&cand.idxs[i-1]!==idx)local+=26;
   if(i<names.length-1&&cand.idxs[i+1]!=null&&cand.idxs[i+1]!==idx)local+=26;
   /* 境界駅（熱海JT21/CA00・上野JU02/JJ01・大阪難波A01/HS41等）は
      列車の所属路線側の記号にする */
   const normSeqName2=n=>String(n||"").replace(/[\s　・]/g,"")
     .replace(/（[^）]*）/g,"").replace(/(各駅停車|快速電車|直通)$/,"").replace(/線$/,"");
   const isTrainLine=!!(train&&train.lineName)
     &&normSeqName2(cand.seq.name)===normSeqName2(train.lineName);
   if(isTrainLine&&cand.matched>=2
     &&((i>0&&cand.idxs[i-1]!=null)||(i<names.length-1&&cand.idxs[i+1]!=null)))
    local+=2000;
   else if(originLine&&cand.seq.op===origin&&cand.seq.lineId===String(originLine)
     &&cand.matched>=2
     &&((i>0&&cand.idxs[i-1]!=null)||(i<names.length-1&&cand.idxs[i+1]!=null)))
    local+=1000;
   else if(origin&&cand.seq.op===origin)local+=20;
   if(!best||local>best.local)best={...cand,idx,local};}
  if(!best)return null;
  const isCurrent=best.seq.op===curOp&&best.seq.lineId===curLineId;
  const isOriginLine=best.seq.op===origin&&originLine
   &&best.seq.lineId===String(originLine);
  /* 停車駅1駅だけの一致は現在路線・所属路線の場合だけ信じる。
     それ以外は同名駅の偶然一致として未確定（呼び出し側で空にする） */
  if(best.matched<2&&!isCurrent&&!isOriginLine)return null;
  const st=best.seq.stations[best.idx];
  return{code:st.code||"",color:st.color||best.seq.color,scope:st.scope||"",
   img:st.code?jrNumberingImg(st.code):"",
   seqOp:best.seq.op,seqLineId:best.seq.lineId,seqName:best.seq.name,
   matched:best.matched,score:best.local};});}
function genDestNum(op,line,dest,t){
 if(isShinkansenContext(t,line))return "";
 const air=airportDestNumHtml(dest,[trainOriginOp(t,op),op]);
 if(air)return air;
 /* 行先不明で方面表示（羽田空港方面等）に落ちる列車も、表示行先と
    同じく両駅分のナンバリングを出す */
 if(!dest&&line&&line.stations&&line.stations.length&&t){
  const end=t.up?line.stations[0]:line.stations[line.stations.length-1];
  const airEnd=airportDestNumHtml(end[2],[trainOriginOp(t,op),op]);
  if(airEnd)return airEnd;}
 const formal=formalDest(dest);
 const n=genNormName(formal);if(!n)return"";
 /* 日吉止まりはMG13（東横線経由TY13を除く）。新横浜・相鉄直通列車の
    行先記号は行先駅側の記号のままで、日吉の記号切替は停車駅列で行う */
 if(formal==="日吉"){
  const lid=String((t&&(t.originLine||t.lineId))||(line&&line.id)||"");
  if(!["ty","tymm"].includes(lid)&&!/^fukutoshin/.test(lid)
   &&(lid==="mg"||lid==="sh"||op==="tokyu"||op==="metro"||op==="sotetsu"
    ||trainOriginOp(t,op)==="tokyu"))
   return numBadgeHtml("MG13","#009cc8");}
 /* 略称展開（世田谷→世田谷代田、千歳→千歳船橋、玉川→玉川学園前等）より
    現在路線の同名駅を優先する。展開先の別会社記号を付けない。 */
 if(formal!==String(dest||"").trim()&&line&&line.stations){
  const own=line.stations.find(x=>genNormName(x[2])===genNormName(dest)&&x[1]);
  if(own)return genNumHtml(own,line);}
 /* 御殿場線「ふじさん」の小田急線内行先はOH記号（新宿OH01等。
    丸ノ内線M08等の同名駅記号を使わない）。ただし御殿場線内の駅
    （足柄CB09等、同名の小田急駅OH46がある）は自線の記号を優先する。 */
 if(line&&line.id==="050100"&&ODAKYU_DEST_NUM[formal]
   &&!line.stations.some(x=>genNormName(x[2])===n))
  return numBadgeHtml(ODAKYU_DEST_NUM[formal],"#1484c9");
 if(THROUGH_DEST_NUM[formal]&&THROUGH_DEST_NUM[formal][2]==="izukyu")
  return throughDestNumHtml(formal);
 /* 行先駅コード・ナンバリングが分かっている列車は名前一致より優先する
    （京都・橋本・住吉等の同名駅で他地域・他路線の記号を誤用しない） */
 if(t&&t.destId&&GEN_OPS.includes(trainOriginOp(t,op)||op)){
  /* 駅コードは線区ごとに再利用される（JR西等）ため、行先線区を優先し
     駅名一致を必須にする。別駅の番号を引く誤画像を防ぐ */
  const olines=[...genLines(trainOriginOp(t,op)||op)].sort((a,b)=>
   ((b.id===t.destLineId)?1:0)-((a.id===t.destLineId)?1:0));
  for(const l of olines){
   const st=l.stations.find(x=>String(x[0])===String(t.destId)
    &&genNormName(x[2])===n);
   if(st&&st[1])return genNumHtml(st,l);}}
 if(t&&t.destNum&&(t.destNumScope||(line&&line.numScope)))
  return numBadgeHtml(t.destNum,line?line.color:"#888","",
   t.destNumScope||line.numScope);
 const origin=trainOriginOp(t,op);
 /* 副都心線・東横線・東上線・西武線系統の湘南台・海老名・大和等は
    相鉄線直通の行先であり、小田急江ノ島線の同名駅（OE09/OE05等）ではない。
    経路（現在画面・所属会社）で相鉄記号に解決する。小田急所属列車は除く。 */
 if(origin!=="odakyu"&&SOTETSU_THROUGH_DESTS.has(formal)
  &&(SOTETSU_THROUGH_LINE_IDS.has(line?line.id:"")
   ||["metro","tokyu","tobu","seibu"].includes(op)
   ||["metro","tokyu","tobu","seibu"].includes(origin))
  &&!(op==="metro"&&line&&!/^fukutoshin/.test(line.id)
       &&!["tokyu","tobu","seibu"].includes(origin)))
  return destNumSotetsu(formal,null);
 /* 中央林間は半蔵門線・田園都市線系統では東急DT27（小田急OE02ではない） */
 if(formal==="中央林間"&&origin!=="odakyu"
  &&(line&&["hanzomon","dt","skytree-hanzomon"].includes(line.id)))
  return sectionNumHtml(formal,["tokyu"],["dt"]);
 /* 列車の所属会社に同名駅があり記号が一意（または所属路線一致）なら
    所属会社の記号を使う。直通区間内の同名駅記号より優先する。
    例: 東横線画面の東武列車・池袋行き=TJ01（副都心線F09ではない）、
    西武列車・池袋行き=SI01、相鉄列車・新横浜行き=SO52。
    記号が複数ある場合（東急渋谷TY01/DT01等）は所属路線が分かる時だけ。 */
 if(origin&&origin!==op&&GEN_OPS.includes(origin)){
  const hits=[];
  for(const l of genLines(origin)){
   const st=l.stations.find(x=>genNormName(x[2])===n&&x[1]);
   if(st)hits.push({l,st});}
  const codes=new Set(hits.map(h=>h.st[1]));
  const ownLine=hits.find(h=>t&&(h.l.id===t.originLine||h.l.id===t.lineId));
  if(ownLine)return genNumHtml(ownLine.st,ownLine.l);
  if(codes.size===1)return genNumHtml(hits[0].st,hits[0].l);}
 /* JR所属列車の行先は直通ビューの区間記号より先にJRで解決する。
    川越線・川越（JRは番号なし）が東上線区間のTJ21になる誤用防止。
    番号が無い行先は空のままにし、他社記号で補わない。 */
 if(origin==="jr"&&op!=="jr")return destNumJr(formal,null,t?.lineColor||"",t);
 /* 行先が現在ビューの直通区間内にある場合は、その区間の駅タプルの記号を使う
    （区間所属会社の記号。例: 副都心線ビューの東急区間・武蔵小杉はTY11、
    目黒線ビューの武蔵小杉はMG11。区間会社と列車所属が違う境界駅では
    所属会社側で解決する） */
 if(line&&line.stations){
  const candIdx=line.stations.map((x,i)=>[x,i])
   .filter(([x])=>genNormName(x[2])===n&&x[1]);
  /* 同名駅が複数区間にある場合（渋谷F16/TY01等）は所属会社→画面会社の順 */
  candIdx.sort((a,b)=>{
   const rank=([x])=>{const s=sectionOpFromLabel(x[4]);
    return s===origin?0:s===op?1:2;};
   return rank(a)-rank(b);});
  const [st,si]=candIdx[0]||[];
  if(st){
   const segOp=sectionOpFromLabel(st[4]);
   /* 境界駅（隣接区間が列車所属会社）だけ所属会社側で解決し、
      それ以外の直通区間内行先は区間会社の記号を使う
      （例: 千代田線ビューの小田急列車・北千住行き=C18、
      代々木上原行き=OH05） */
   const neighborOps=[line.stations[si-1],line.stations[si+1]]
    .filter(Boolean).map(x=>sectionOpFromLabel(x[4]));
   const isBoundary=segOp&&segOp!==origin&&neighborOps.includes(origin)
    &&candIdx.length===1;
   if(!isBoundary&&(segOp||origin===op))return genNumHtml(st,line);}}
 /* 所属会社が現在画面と違う場合は、所属会社の単独表示で解決する。
    例: 千代田線画面の小田急新宿行きは OH01（丸ノ内線 M08 ではない）。 */
 if(origin&&origin!==op){
  if(origin==="odakyu")return destNumOdakyu(formal);
  if(origin==="keio")return destNumKeio(formal);
  /* JR行先が一意に決まらない場合に全体引きで別路線記号を付けない
     （大宮→京浜東北線JK47、川越→東武TJ21等の誤用防止） */
  if(origin==="jr")return destNumJr(formal,null,t?.lineColor||"",t);
  if(origin==="sotetsu")return destNumSotetsu(formal,t);
  if(origin==="toei")return globalDestNum(formal,["toei",op]);
  /* 列車の所属路線が分かればその路線の記号を優先する
     （東急目黒線列車の武蔵小杉=MG11、東横線列車=TY11） */
  const olines=[...genLines(origin)].sort((a,b)=>
   ((b.id===t.originLine||b.id===t.lineId)?1:0)-((a.id===t.originLine||a.id===t.lineId)?1:0));
  for(const l of olines){const st=l.stations.find(x=>genNormName(x[2])===n);
   if(st&&st[1])return genNumHtml(st,l);}
  return globalDestNum(formal,[origin,op]);}
 const lines=op==="metro"?[line]:[line,...genLines(op).filter(l=>l!==line)];
 for(const l of lines){const st=l.stations.find(x=>genNormName(x[2])===n);
  if(st&&st[1])return genNumHtml(st,l);}
 /* 直通ビュー外の自社駅（京成列車・上野行き=京成上野KS01等）は
    生マスタで解決し、全体引きのJR記号等に落とさない */
 for(const o2 of[...new Set([origin,op])]){
  if(!GEN_OPS.includes(o2))continue;
  for(const l of GEN_DATA[o2]||[]){
   const st=(l.stations||[]).find(x=>x[1]
    &&(genNormName(x[2])===n||transferKey(x[2])===transferKey(formal)));
   if(st)return genNumHtml(st,l);}}
 /* 自社マスタに居るが公式番号なしの行先（JR西・亀山等）に他社記号を付けない */
 if(genLines(op).some(l=>l.stations.some(x=>genNormName(x[2])===n&&!x[1]))
    &&!genLines(op).some(l=>l.stations.some(x=>genNormName(x[2])===n&&x[1])))
  return "";
 if(!globalDestNumCache){
  globalDestNumCache=new Map();
  for(const e of transferEntries()){
   if(!e.num)continue;
   const k=genNormName(e.name);
   if(!globalDestNumCache.has(k))globalDestNumCache.set(k,[]);
   globalDestNumCache.get(k).push(e);}}
 let cands=(globalDestNumCache.get(n)||[]).filter(e=>regionCompatible(e.op,op));
 /* 同名別駅は現在画面のクラスタ内だけ（大宮にHK84等を付けない） */
 const group=transferKey(formal);
 if(HOMONYM_SPLITS[group]&&cands.length){
  const ctxCluster=homonymClusterOf(group,op,line?line.id:"",line?line.name:"");
  if(!ctxCluster.includes("#x:"))cands=cands.filter(e=>e.cluster===ctxCluster);
  else{
   const possible=new Set(cands.filter(e=>homonymClusterHasOp(group,e.cluster,op))
    .map(e=>e.cluster));
   if(possible.size===1)cands=cands.filter(e=>possible.has(e.cluster));
   else if(possible.size>1)return "";}}
 if(!cands.length)return globalDestNum(formal,[op],[],{op,lineId:line?line.id:"",lineName:line?line.name:""});
 const partnerOps=new Set((line.partners||[]).map(x=>x.op));
 const score=e=>{
  if(e.op===op)return 0;
  if(partnerOps.has(e.op))return 1;
  if(e.op==="metro"||e.op==="toei")return 2;
  if(e.op!=="jr")return 3;
  return 4;};
 const hit=[...cands].sort((a,b)=>score(a)-score(b))[0];
 return numBadgeHtml(hit.num,hit.color,"",hit.numScope||"");}
window.__genFetchJson=(url)=>genFetchJson(url);
async function genFetchJson(url){
 const ctl=new AbortController();
 const timer=setTimeout(()=>ctl.abort(),10000);
 try{
  const r=await fetch(url,{signal:ctl.signal});
  if(!r.ok)throw new Error("API "+r.status);
  return await r.json();
 }catch(e){
  if(e.name==="AbortError")throw new Error("タイムアウト");
  throw e;
 }finally{clearTimeout(timer);}}
function genClock(){
 const n=new Date();
 return [n.getHours(),n.getMinutes(),n.getSeconds()].map(x=>String(x).padStart(2,"0")).join(":");}
function genTimeMin(s){
 if(!s)return null;
 const m=String(s).match(/(\d{1,2}):(\d{2})/);if(!m)return null;
 let v=+m[1]*60+ +m[2];if(v<240)v+=1440;return v;}
/* のりば表記: 公式データに「２番線」のように「番線」まで含まれる場合があり、
   そのまま付けると「2番線番線」になる。全角数字を半角化し、末尾の
   「番線」を落としてから付ける。 */
function platformLabel(v){
 const t=String(v??"").trim()
  .replace(/[０-９]/g,c=>String.fromCharCode(c.charCodeAt(0)-0xfee0))
  .replace(/番線$/,"");
 return t?t+"番線":"";}
function genFmtMin(v){
 if(v==null)return"";
 let h=Math.floor(v/60);if(h>23)h-=24;
 return String(h).padStart(2,"0")+":"+String(v%60).padStart(2,"0");}
function genStopsFromList(list,line,op){
 // list: {name,num,time,plan,passing,passed,platform}
 let rows=(list||[]).filter(x=>x&&x.name&&!/信号場$/.test(x.name)); /* 信号場は駅番号なし（京阪KH99等） */
 /* 言語混在ガード: 公式ページの英語版ポップアップ等が混入した場合、
    日本語駅名の行があるのにASCIIのみの駅名行が並ぶ。日本語行を正とし
    英語行を落とす（表示言語が英語でも描画後翻訳で英語化される）。
    同一記号・同一時刻の重複行も除く。 */
 const hasJa=rows.some(x=>/[\u3040-\u30ff\u4e00-\u9fff]/.test(x.name));
 if(hasJa)rows=rows.filter(x=>!/[A-Za-z]/.test(x.name)
  ||/[\u3040-\u30ff\u4e00-\u9fff]/.test(x.name));
 const seen=new Set();
 rows=rows.filter(x=>{
  const k=(x.num||"")+"|"+(x.time||x.plan||x.dep||x.arr||"")+"|"+x.name;
  if(seen.has(k))return false;seen.add(k);return true;});
 return rows.map(x=>{
  x={...x,name:stripPrefecture(x.name)};
  let num=x.num||"";
  if(!num&&line){const i=genStationIdxByName(line,x.name);if(i!=null)num=line.stations[i][1];}
  return{...x,num};});}
/* ===== 停車駅パターン（列車別停車駅が無い／取得失敗した列車用） =====
   種別×曜日区分の保持パターン（stopPatternsData.js、公式停車駅案内が根拠）で
   停車／通過だけを表示する。時刻は付けない。特急・ライナー等パターンが無い
   種別は推測表示せず null（未整備）。
   - 画面の駅列を進行方向に歩き、パターン停車駅集合に無い駅を「通過」とする。
     直通系統では所属会社と画面会社の両方のパターンを候補にし、画面内に
     停車駅が2駅以上あるパターンだけを合流させる（直通先区間はパターンが
     ある範囲のみ。範囲外へは駅列を伸ばさない）。
   - 行先・始発が範囲内ならそこで打ち切る。行先・始発駅自体は必ず停車扱い。
   - 時間帯で停車駅が変わる種別は現在時刻（平日朝ラッシュ 6:30-9:30）で
     表示パターンを選ぶ。ただし発車案内フィルタは「どちらかのパターンで
     停車する駅は消さない」和集合で判定し、境界が列車別な駅を誤って
     消さない（西鉄平日朝急行の追加停車は一部列車のみのため表示は通常
     パターン＋注記、フィルタだけ和集合）。 */
const PATTERN_OPS=new Set(["tobu","jrwest","hanshin","nishitetsu","kintetsu","osakametro","seibu",
 "tokyu","metro","keikyu","keisei","tx","yokohama","sotetsu","toei","hankyu","keihan",
 "nankai","jrhokkaido","jrshikoku","hakodate","utsunomiya","irishikawa","aoimori"]);
const patternStopsCache=new Map();
function patternTypeKey(type){
 let t=String(type||"").replace(/[\s　]+/g,"").trim();
 if(t==="各駅停車"||t==="各停")t="普通";
 return t;}
function patternTypesOf(p){
 const out=[];
 if(p.type.includes("関空・紀州路快速"))out.push("関空・紀州路快速");
 for(const part of p.type.split("・")){
  const m=part.match(/^(.+?)（(.+?)）$/);
  if(m){out.push(m[1]);
   const inner=m[2].replace(/含む$/,"");
   if(inner!=="種別なし"&&inner!=="大阪発着")out.push(inner);}
  else if(part)out.push(part);}
 return [...new Set(out.map(patternTypeKey))];}
function patternDayState(p,t,now){
 const day=p.day,up=!!(t&&t.up);
 const rush=now.weekday&&now.min>=390&&now.min<570;
 const morningUp=now.weekday&&rush&&up;
 if(day==="平日朝ラッシュ時")
  return{applicable:now.weekday&&rush,chosen:now.weekday&&rush,ambiguous:now.weekday&&rush};
 if(day==="平日（朝ラッシュ時上り）")
  return{applicable:morningUp,chosen:morningUp,ambiguous:morningUp};
 if(day==="平日朝")
  return{applicable:now.weekday&&rush,chosen:now.weekday&&rush,ambiguous:now.weekday&&rush};
 if(day==="平日朝ラッシュ時上り（一部）")
  return{applicable:morningUp,chosen:false,ambiguous:morningUp};
 if(day.includes("朝ラッシュ時を除く"))
  return{applicable:true,chosen:!(now.weekday&&rush),ambiguous:now.weekday&&rush};
 if(day.includes("平日朝ラッシュ時上りを除く"))
  return{applicable:true,chosen:true,ambiguous:morningUp};
 if(day==="平日（朝以外）・土休日終日")
  return{applicable:true,chosen:!morningUp,ambiguous:morningUp};
 if(day==="平日昼間以降・土休日")
  return{applicable:true,chosen:!(now.weekday&&rush),ambiguous:now.weekday&&rush};
 /* 平日のみ（朝ラッシュ時…）の区間特急・区間急行は、その種別の列車が
    走っていること自体が適用条件になるため時刻では落とさない */
 return{applicable:true,chosen:true,ambiguous:false};}
/* 東上線: 地下鉄直通列車（有楽町線・副都心線・東急・相鉄方面）と
   地上池袋発着列車は、和光市以北の停車駅は同じでも、池袋〜成増間を
   通るかどうかが違う。直通列車に池袋側のパターンをそのまま当てると
   成増・池袋に停まるように表示され、発車案内にも出てしまうため、
   行先・始発が地下鉄側の駅なら表示範囲を和光市以北に切り、
   池袋側の駅では発車案内からも外す（patternExcludeBelow）。
   下り直通列車は東武在線データに始発が無く行先だけでは判別できない
   ため、始発が分かる列車（補完等）でのみこの判定が効く。 */
const TOJO_THROUGH_STATIONS=new Set(["新木場","東雲","辰巳","豊洲","月島","新富町",
 "銀座一丁目","桜田門","永田町","麹町","市ケ谷","飯田橋","江戸川橋","護国寺","東池袋",
 "要町","千川","小竹向原","新宿三丁目","北参道","明治神宮前〈原宿〉","明治神宮前",
 "渋谷","中目黒","祐天寺","学芸大学","都立大学","自由が丘","田園調布","多摩川",
 "新丸子","武蔵小杉","元住吉","日吉","綱島","大倉山","菊名","妙蓮寺","白楽","東白楽",
 "反町","横浜","新高島","みなとみらい","馬車道","日本大通り","元町・中華街",
 "新横浜","羽沢横浜国大","西谷","鶴ケ峰","二俣川","希望ケ丘","三ツ境","瀬谷",
 "大和","桜ケ丘","高座渋谷","長後","湘南台","さがみ野","かしわ台","海老名"]);
/* 支線画面で本線列車を見た場合（例: 西武有楽町線画面の池袋行）に
   支線パターンが当たると、練馬→新桜台→小竹向原のように分岐先へ
   進む表示になる。行先が本線側で、始発・行先とも支線内駅でなく、
   地下鉄直通でもない列車は、本線画面のパターンで表示する。
   発車案内フィルタ用に支線内駅（分岐駅以外）は除外集合に入れる。 */
const BRANCH_DELEGATE={
 "seibu:L005":{main:"L001",junction:"練馬",branchOnly:["新桜台","小竹向原"]},
 "seibu:L003":{main:"L001",junction:"練馬",branchOnly:["豊島園"]},
 "seibu:L002":{main:"L001",junction:"西所沢",branchOnly:["下山口","西武球場前"]},
 "seibu:L010":{main:"L009",junction:"東村山",branchOnly:["西武園"]},
 "seibu:L008":{main:"L001",junction:"吾野",
  branchOnly:["西吾野","正丸","芦ヶ久保","横瀬","西武秩父"]},
 "seibu:L011":{main:"L009",junction:"小平",
  branchOnly:["萩山","小川","東大和市","玉川上水","武蔵砂川","西武立川","拝島"]},
 "tobu:ogose":{main:"tojo",junction:"坂戸",
  branchOnly:["一本松","西大家","川角","武州長瀬","東毛呂","武州唐沢","越生"]},
 "tobu:kameido":{main:"skytree",junction:"曳舟",
  branchOnly:["小村井","東あずま","亀戸水神","亀戸"]},
 "tobu:daishi":{main:"skytree",junction:"西新井",branchOnly:["大師前"]}};
/* 直通画面で地上終着列車を見た場合（例: 有楽町線画面の東上線急行
   池袋行）に直通画面の駅列へパターンを当てると、行先の池袋が
   地下鉄池袋（Y09/F09）に一致し、地下鉄赤塚・小竹向原・要町等を
   通過して池袋へ行く表示になってしまう。地上池袋行は成増・大山等を
   通るため、自社線画面のパターンで表示し、直通先区間の駅では
   発車案内からも外す。有楽町線池袋行（平日夜1本）はメトロ側の
   列車（originOp=metro）として来るため、東武・西武由来の列車だけを
   地上行と判定する。始発が直通先区間の駅なら判別できないので当てない。
   東武浅草行も同様（日比谷線・半蔵門線直通画面では浅草が画面外で、
   北千住・押上で打ち切られた表示になるため自社線で出す）。 */
const GROUND_TERMINUS_DELEGATE=[
 {origin:"tobu",dest:"池袋",main:"tojo",junction:"和光市",excludeSide:"after",
  segmentWord:"東武",
  screens:["yurakucho","fukutoshin","ty","tymm","tojo-yurakucho","tojo-fukutoshin"]},
 {origin:"seibu",dest:"池袋",main:"L001",junction:"練馬",excludeSide:"after",
  segmentWord:"西武",screens:["yurakucho-seibu","fukutoshin-seibu"]},
 {origin:"tobu",dest:"浅草",main:"skytree",excludeSide:"before",
  segmentWord:"東武",
  junctionByScreen:{hibiya:"北千住","skytree-hibiya":"北千住",
   hanzomon:"押上","skytree-hanzomon":"押上",dt:"押上"},
  screens:["hibiya","skytree-hibiya","hanzomon","skytree-hanzomon","dt"]}];
/* 各駅停車・普通は定義上、経路上の全駅に停まる。列車別停車駅が
   取得できない場合（公式詳細の失敗・補完列車・直通相手等）でも、
   画面の駅列から停車駅列を補える。行先・始発が画面内ならそこで切り、
   系統を離れる駅（routeEndIdx）が画面内ならそこまでにする。
   時刻は付けない。優等種別は保持パターンがある場合だけ補う。 */
function allStopPatternRows(op,t,line,typeKey){
 if(typeKey!=="普通")return null;
 const n=line.stations.length,dir=t.up?-1:1;
 let lo=0,hi=n-1,truncated=false;
 const destName=formalDest(String(t.dest||"").split(/[／\n]/)[0]);
 const destIdx=t.destIdx!=null?t.destIdx
  :(destName?genStationIdxByName(line,destName):null);
 const fromIdx=t.fromName?genStationIdxByName(line,formalDest(t.fromName)):null;
 if(destIdx!=null&&destIdx>=0&&destIdx<n){
  if(dir>0)hi=destIdx;else lo=destIdx;
 }else if(destName)truncated=true;
 if(fromIdx!=null&&fromIdx>=0&&fromIdx<n){
  if(dir>0)lo=Math.max(lo,fromIdx);else hi=Math.min(hi,fromIdx);
 }else if(t.fromName)truncated=true;
 if(t.routeEndIdx!=null&&t.routeEndIdx>0&&t.routeEndIdx<n-1
  &&destIdx==null){
  if(dir>0)hi=Math.min(hi,Math.round(t.routeEndIdx));
  else lo=Math.max(lo,Math.round(t.routeEndIdx));
  truncated=true;}
 if(hi-lo<1)return null;
 const note="停車駅パターン（時刻なし）で表示。列車により異なる場合があります。"
  +(truncated?"表示範囲外の停車駅は含まれません。":"");
 const rows=[];
 for(let i=dir>0?lo:hi;dir>0?i<=hi:i>=lo;i+=dir)
  rows.push({name:line.stations[i][2],num:line.stations[i][1]||"",
   time:"",plan:"",passing:false,pattern:true,patternNote:note});
 rows.patternRange=[lo,hi];
 rows.patternFilterIdx=new Set(rows.map(r=>
  line.stations.findIndex(st=>st[2]===r.name)));
 rows.patternNote=note;
 return rows;}
function patternStopsForTrain(op,t,line){
 if(!t||!line||!line.stations||!line.stations.length)return null;
 const origin=trainOriginOp(t,op);
 const groundDest=formalDest(String(t.dest||"").split(/[／\n]/)[0]);
 for(const g of GROUND_TERMINUS_DELEGATE){
  if(origin!==g.origin||groundDest!==g.dest||!g.screens.includes(line.id))continue;
  const junction=g.junctionByScreen?g.junctionByScreen[line.id]:g.junction;
  const junctionIdx=genStationIdxByName(line,junction);
  if(junctionIdx==null)continue;
  const fromName=formalDest(t.fromName||"");
  const fromSt=fromName?line.stations.find(
   s=>genNormName(s[2])===genNormName(fromName)):null;
  if(fromSt&&fromSt[4]&&!fromSt[4].includes(g.segmentWord)
   &&fromName!==junction)continue;
  if(TOJO_THROUGH_STATIONS.has(fromName))continue;
  const mainLine=genLines(origin).find(l=>l.id===g.main);
  if(!mainLine)continue;
  const mainDestIdx=genStationIdxByName(mainLine,g.dest);
  /* 直通画面での up は画面座標の向きなので、自社線の向きに直す。
     destIdx も画面座標のため捨てて行先名から引き直す */
  const rows0=patternStopsForTrain(op,
   {...t,up:mainDestIdx===0,destIdx:null},mainLine);
  if(!rows0)continue;
  const rows=[...rows0];
  const stopNames=new Set(rows0.filter(r=>!r.passing)
   .map(r=>genNormName(r.name)));
  const filterIdx=new Set();
  line.stations.forEach((s,i)=>{
   const originSide=g.excludeSide==="after"?i<=junctionIdx:i>=junctionIdx;
   if(originSide&&stopNames.has(genNormName(s[2])))filterIdx.add(i);});
  rows.patternFilterIdx=filterIdx;
  rows.patternRange=filterIdx.size
   ?[Math.min(...filterIdx),Math.max(...filterIdx)]:[junctionIdx,junctionIdx];
  rows.patternExcludeIdx=new Set(line.stations.map((s,i)=>i)
   .filter(i=>g.excludeSide==="after"?i>junctionIdx:i<junctionIdx));
  rows.patternNote=rows0.patternNote;
  return rows;}
 const delegate=BRANCH_DELEGATE[origin+":"+line.id];
 if(delegate){
  const destName=formalDest(String(t.dest||"").split(/[／\n]/)[0]);
  const fromName=formalDest(t.fromName||"");
  const mainLine=genLines(origin).find(l=>l.id===delegate.main);
  /* 行先が分岐駅そのものの列車は支線列車（亀戸線曳舟行・大師線西新井行等）。
     本線へ委譲すると支線列車に本線パターンが当たるため委譲しない */
  if(mainLine&&destName&&destName!==delegate.junction
   &&mainLine.stations.some(s=>genNormName(s[2])===genNormName(destName))
   &&!delegate.branchOnly.includes(destName)
   &&!delegate.branchOnly.includes(fromName)
   &&!TOJO_THROUGH_STATIONS.has(fromName)){
   const rows0=patternStopsForTrain(op,t,mainLine);
   if(!rows0)return rows0;
   const rows=[...rows0];
   rows.patternRange=rows0.patternRange;
   rows.patternFilterIdx=rows0.patternFilterIdx;
   rows.patternNote=rows0.patternNote;
   const junctionIdx=genStationIdxByName(line,delegate.junction);
   rows.patternExcludeIdx=new Set(line.stations.map((s,i)=>i)
    .filter(i=>i!==junctionIdx));
   return rows;}}
 /* 直通画面では中間区間の会社のパターンも合流候補に入れる。
    入れないと田園都市線画面の東武急行が半蔵門線区間で途切れ、
    停車駅表が渋谷〜中央林間だけになって次駅も現在位置と無関係になる
    （2026-12-26実機指摘）。合流自体は境界駅で接する場合だけに限る
    既存規則で守る。 */
 const candOps=[...new Set([origin,op,
  ...(line.partners||[]).map(x=>x.op)])].filter(o=>PATTERN_OPS.has(o));
 let typeKey=patternTypeKey(t.type);
 if(origin==="seibu"){
  const nick=String(t.nickname||"");
  if(/^ちちぶ/.test(nick))typeKey="ちちぶ";
  else if(/^むさし/.test(nick))typeKey="むさし";
  else if(/^小江戸/.test(nick))typeKey="小江戸";
  else if(typeKey==="快速急行"&&["元町・中華街","横浜","渋谷","新木場"].includes(formalDest(t.dest||"")))typeKey="Fライナー";
  else if(typeKey==="急行"&&formalDest(t.dest||"")==="拝島")typeKey="拝島急行";}
 if(!typeKey&&candOps.includes("osakametro"))typeKey="普通";
 if(!typeKey||/^(回送|試運転|団体|貸切|臨時)$/.test(typeKey))return null;
 if(!candOps.length)return allStopPatternRows(op,t,line,typeKey);
 /* 東武スカイツリーライン普通の日比谷線直通列車: 行先が日比谷線内なら
    北千住で振り分け、押上・浅草方面へは進まない表示にする。
    日比谷線直通画面では日比谷線内も含め全駅停車で補う。
    （北千住〜北越谷間の普通は日比谷線直通が基本。浅草行・北春日部行等は
    行先で判別できるため従来パターンのまま） */
 if(origin==="tobu"&&typeKey==="普通"){
  const HIBIYA_DESTS=new Set(["南千住","三ノ輪","入谷","上野","仲御徒町",
   "秋葉原","小伝馬町","人形町","茅場町","八丁堀","築地","東銀座","銀座",
   "日比谷","霞ケ関","虎ノ門ヒルズ","神谷町","六本木","広尾","恵比寿","中目黒"]);
  const destName=formalDest(String(t.dest||"").split(/[／\n]/)[0]);
  if(HIBIYA_DESTS.has(destName)){
   if(line.id==="skytree-hibiya"||line.id==="hibiya")
    return allStopPatternRows(op,t,line,typeKey);
   const junction=genStationIdxByName(line,"北千住");
   if(junction!=null){
    const rows=allStopPatternRows(op,{...t,dest:"北千住",destIdx:junction},
     line,typeKey);
    if(rows){rows.patternNote="停車駅パターン（時刻なし）で表示。"
      +"北千住から日比谷線へ直通します。表示範囲外の停車駅は含まれません。";
     rows.forEach(r=>r.patternNote=rows.patternNote);}
    return rows;}}}
 const jst=new Date(Date.now()+9*3600*1000);
 const now={weekday:![0,6].includes(jst.getUTCDay()),
  min:jst.getUTCHours()*60+jst.getUTCMinutes()};
 const rush=now.weekday&&now.min>=390&&now.min<570;
 const cacheKey=[op,origin,line.id,typeKey,t.dest||"",t.fromName||"",
  t.up?"up":"down",now.weekday?"wd":"hol",rush?"rush":""].join("|");
 if(patternStopsCache.has(cacheKey))return patternStopsCache.get(cacheKey);
 const result=(()=>{
  const nameToIdx=new Map();
  line.stations.forEach((s,i)=>{
   const k=genNormName(s[2]);
   if(k&&!nameToIdx.has(k))nameToIdx.set(k,i);});
  /* 候補パターンの合流規則: 現在画面に対応するパターンを核にし、
     別線区のパターンは境界駅1駅で接して範囲が外へ伸びる場合だけ繋ぐ。
     駅名の重なりだけで合流させると、別線区の同種別（おおさか東線普通が
     JR京都線に2駅だけ重なる等）や、停車駅が未整備な区間を挟んだ先の
     パターン（姫路以西各駅区間を挟んだ赤穂線等）を誤って取り込み、
     停車駅を通過と表示してしまうため。 */
  const candidates=[];
  for(const p of STOP_PATTERNS){
   if(!candOps.includes(p.op))continue;
   if(!patternTypesOf(p).includes(typeKey))continue;
   const ds=patternDayState(p,t,now);
   if(!ds.applicable)continue;
   /* 東武・西武パターンの「池袋」は地上終点で、地下鉄池袋（Y09/F09）と
      同名一致させると直通列車の停車駅列が和光市〜池袋を全駅通過で
      伸びてしまう（2027-01-01実機指摘）。画面の池袋がメトロ区間なら
      パターン側の池袋は画面内に無いものとして扱う。地下鉄池袋に停まる
      種別はメトロ側パターンが池袋を持つ。 */
   const present=[...new Set(p.stops.filter(name=>
     !(name==="池袋"&&(p.op==="tobu"||p.op==="seibu")
      &&(()=>{const i=nameToIdx.get(genNormName(name));
       return i!=null&&sectionOpFromLabel(line.stations[i][4])==="metro";})()))
    .map(name=>nameToIdx.get(genNormName(name))).filter(i=>i!=null))];
   if(present.length<2)continue;
   candidates.push({p,ds,present,
    range:[Math.min(...present),Math.max(...present)],
    screenMatch:p.screen.split("/").includes(line.id)
     ||(line.ownId&&p.screen.split("/").includes(line.ownId))});}
  if(!candidates.length)return null;
  const primary=candidates.filter(c=>c.screenMatch);
  let seeds=primary;
  if(!seeds.length){
   /* 直通ビュー等で画面一致が無い場合は、画面内に最も多く停車駅が
      あるパターンを核にする（2駅だけの重なりは別線区とみなす） */
   const maxPresent=Math.max(...candidates.map(c=>c.present.length));
   if(maxPresent<3)return null;
   seeds=candidates.filter(c=>c.present.length===maxPresent);}
  const chosenIdx=new Set(),filterIdx=new Set();
  let ambiguous=false;
  const merged=new Set();
  const merge=c=>{
   merged.add(c);
   if(c.ds.ambiguous)ambiguous=true;
   for(const i of c.present){
    filterIdx.add(i);
    if(c.ds.chosen)chosenIdx.add(i);}};
  seeds.forEach(merge);
  let grew=true;
  while(grew){
   grew=false;
   if(!filterIdx.size)break;
   const mLo=Math.min(...filterIdx),mHi=Math.max(...filterIdx);
   for(const c of candidates){
    if(merged.has(c)||!c.ds.chosen)continue;
    const[lo,hi]=c.range;
    const touches=lo<=mHi+1&&hi>=mLo-1;
    const commonIdx=c.present.filter(i=>filterIdx.has(i));
    const common=commonIdx.length;
    const inside=lo>=mLo&&hi<=mHi;
    /* 共通駅が核の範囲の内側にある候補は分岐先パターン（京急本線特急に
       空港線特急を繋ぐ等）なので合流させない。境界駅で接する場合だけ伸ばす。
       ただし候補パターンの始終端駅が核の内側にある場合（東上線急行の
       池袋＝地上終点が副都心線区間の内側に現れる等）は分岐ではなく
       直通系統の端なので、その共通駅は合流を妨げない。 */
    const termIdx=[c.p.stops[0],c.p.stops[c.p.stops.length-1]]
     .map(n=>nameToIdx.get(genNormName(n))).filter(i=>i!=null);
    const atBoundary=common===0||commonIdx.every(
     i=>i===mLo||i===mHi||termIdx.includes(i));
    if(touches&&common<=2&&!inside&&atBoundary){merge(c);grew=true;}}}
  if(chosenIdx.size<2)return null;
  let lo=Math.min(...chosenIdx),hi=Math.max(...chosenIdx);
  const destName=formalDest(String(t.dest||"").split(/[／\n]/)[0]);
  const destIdx=t.destIdx!=null?t.destIdx
   :(destName?genStationIdxByName(line,destName):null);
  const fromIdx=t.fromName?genStationIdxByName(line,formalDest(t.fromName)):null;
  const dir=t.up?-1:1;
  /* 行先がパターン範囲より手前で終わる列車にはこのパターンは当たらない */
  if(destIdx!=null&&((dir>0&&destIdx<lo)||(dir<0&&destIdx>hi)))return null;
  let truncated=false;
  if(destIdx!=null&&destIdx>=lo&&destIdx<=hi){
   if(dir>0)hi=destIdx;else lo=destIdx;
   chosenIdx.add(destIdx);filterIdx.add(destIdx);
  }else if(destName&&genNormName(destName)!==genNormName(line.stations[dir>0?hi:lo][2]))
   truncated=true;
  if(fromIdx!=null&&fromIdx>=lo&&fromIdx<=hi){
   if(dir>0)lo=fromIdx;else hi=fromIdx;
   chosenIdx.add(fromIdx);filterIdx.add(fromIdx);
  }else if(t.fromName)truncated=true;
  /* 分岐先行先（京急本線画面の羽田空港行等）は分岐駅で打ち切る。
     そのまま出すと本線側の終点（浦賀等）まで進む表示になる */
  const BRANCH_DEST_CUT=[{op:"keikyu",screen:"main",re:/羽田空港/,cut:"京急蒲田"}];
  for(const b of BRANCH_DEST_CUT){
   if(origin!==b.op||line.id!==b.screen)continue;
   const cutIdx=genStationIdxByName(line,b.cut);
   if(cutIdx==null||cutIdx<lo||cutIdx>hi)continue;
   if(destIdx==null&&b.re.test(destName)){
    if(dir>0)hi=cutIdx;else lo=cutIdx;
    chosenIdx.add(cutIdx);filterIdx.add(cutIdx);truncated=true;}
   if(fromIdx==null&&b.re.test(formalDest(t.fromName||""))){
    if(dir>0)lo=cutIdx;else hi=cutIdx;
    chosenIdx.add(cutIdx);filterIdx.add(cutIdx);truncated=true;}}
  /* 東上線の地下鉄直通列車は池袋〜成増間を通らない（上記コメント参照） */
  let excludeBelow=null;
  if(line.id==="tojo"&&(TOJO_THROUGH_STATIONS.has(destName)
   ||TOJO_THROUGH_STATIONS.has(formalDest(t.fromName||"")))){
   const wakoshi=genStationIdxByName(line,"和光市");
   if(wakoshi!=null&&wakoshi>lo){
    lo=wakoshi;excludeBelow=wakoshi;truncated=true;
    for(const i of[...chosenIdx])if(i<wakoshi)chosenIdx.delete(i);
    for(const i of[...filterIdx])if(i<wakoshi)filterIdx.delete(i);
    chosenIdx.add(wakoshi);filterIdx.add(wakoshi);}}
  if(hi-lo<1)return null;
  const note="停車駅パターン（時刻なし）で表示。列車により異なる場合があります。"
   +(ambiguous?"朝ラッシュ時は停車駅が異なる場合があります。":"")
   +(truncated?"表示範囲外の停車駅は含まれません。":"");
  const rows=[];
  for(let i=dir>0?lo:hi;dir>0?i<=hi:i>=lo;i+=dir){
   rows.push({name:line.stations[i][2],num:line.stations[i][1]||"",
    time:"",plan:"",passing:!chosenIdx.has(i),pattern:true,patternNote:note});}
  if(!rows.some(r=>!r.passing))return null;
  rows.patternRange=[lo,hi];
  rows.patternFilterIdx=filterIdx;
  if(excludeBelow!=null)rows.patternExcludeBelow=excludeBelow;
  rows.patternNote=note;
  return rows;})();
 const finalResult=result||allStopPatternRows(op,t,line,typeKey);
 if(patternStopsCache.size>600)patternStopsCache.clear();
 patternStopsCache.set(cacheKey,finalResult);
 return finalResult;}
/* 選択駅をこの列車が通過するか（パターン範囲内でのみ判定する。
   範囲外の直通区間では判定せず、発車案内から消さない） */
function patternPassesStation(op,t,line,stIdx){
 const pat=patternStopsForTrain(op,t,line);
 if(!pat||!pat.patternRange)return false;
 /* 系統上その駅を通らない列車（東上線直通列車の池袋側等）は除く */
 if(pat.patternExcludeBelow!=null&&stIdx<pat.patternExcludeBelow)return true;
 if(pat.patternExcludeIdx&&pat.patternExcludeIdx.has(stIdx))return true;
 const[lo,hi]=pat.patternRange;
 if(stIdx<lo||stIdx>hi)return false;
 return !pat.patternFilterIdx.has(stIdx);}
/* 公式詳細が停車駅だけを返す事業者（東急planning・メトロ詳細等）では
   通過駅が停車駅リストに出ない（2027-01-01実機指摘: 副都心線画面の
   東急特急789-141で中目黒・自由が丘・武蔵小杉…だけ表示）。
   連続する停車駅がどちらも現在画面の駅列にあり、その間の駅が
   両端どちらかの区間会社に属する場合だけ、間の駅を通過として補う。
   時刻は付けない（推測表示しない）。通過行を既に含む取得元
   （西武・京王・相鉄・JR等）の欠落は経路分岐の可能性があるため補わない。 */
function insertPassingStops(stops,line){
 if(!stops||stops.length<2||!line||!line.stations)return stops;
 if(stops.some(x=>x.passing))return stops;
 const idxOf=stops.map(x=>{
  const i=line.stations.findIndex(s=>genNormName(s[2])===genNormName(x.name));
  return i>=0?i:null;});
 /* 進行方向は画面内停車駅の並びの多数決で決める（環状線の折り返し等で
    逆向きに補わない） */
 let pos=0,neg=0;
 for(let i=1;i<idxOf.length;i++){
  if(idxOf[i]==null||idxOf[i-1]==null)continue;
  if(idxOf[i]>idxOf[i-1])pos++;else if(idxOf[i]<idxOf[i-1])neg++;}
 if(!pos&&!neg)return stops;
 const dir=pos>=neg?1:-1;
 const secOp=i=>sectionOpFromLabel(line.stations[i][4]);
 const out=[];
 for(let i=0;i<stops.length;i++){
  out.push(stops[i]);
  if(i+1>=stops.length)break;
  const a=idxOf[i],b=idxOf[i+1];
  if(a==null||b==null)continue;
  const gap=(b-a)*dir-1;
  if(gap<1||gap>30)continue;
  const ends=new Set([secOp(a),secOp(b)].filter(Boolean));
  let ok=true;
  for(let j=a+dir;j!==b;j+=dir){
   const so=secOp(j);
   if(so&&ends.size&&!ends.has(so)){ok=false;break;}}
  if(!ok)continue;
  for(let j=a+dir;j!==b;j+=dir){
   const s=line.stations[j];
   out.push({name:s[2],num:s[1]||"",time:"",plan:"",passing:true});}}
 return out;}
async function genLoadStops(op,t,line){
 const st=genEnsure(op);
 const cacheKey=t.key+"|"+(line?line.id:"");
 if(st.stopsCache.has(cacheKey))return st.stopsCache.get(cacheKey);
 let stops=null;
 if(t.stopsLoader){
  try{stops=await t.stopsLoader(line);}catch(e){stops=null;}
  if(!stops||!stops.length){
   /* 詳細取得の一時失敗で停車駅が空のままにならないよう1回だけ再試行 */
   await new Promise(r=>setTimeout(r,600));
   try{stops=await t.stopsLoader(line);}catch(e){stops=null;}}}
 if((!stops||!stops.length)&&op==="tokimeki"&&t.no){
  /* 在線に停車駅が無いため当日表を列車番号で照合する。
     遅延分を加えた時刻は推定として表示する。 */
  try{
   const trips=await fetchTokimekiTrips();
   const tr=trips.find(x=>normTrainNo(op,x.no)===normTrainNo(op,t.no));
   if(tr){stops=tokimekiTripStops(tr,t.delay||0);
    if(tr.type&&t.type==="普通"&&tr.type!=="普通")t.type=tr.type;
    if(tr.nickname)t.nickname=tr.nickname;}}
  catch(e){/* 照合できなければパターン表示へ */}}
 if((!stops||!stops.length)&&["toyama","manyo","hakodate","utsunomiya","sakura"].includes(op)&&t.tripId){
  /* trip_id/SujiId/trainNumberで時刻表と照合し停車駅・時刻・行先を確定する */
  try{
   const trips=await fetchGenericTrips(op);
   const tr=trips.find(x=>x.tripId===t.tripId);
   if(tr){stops=genericTripStops(tr,t.delay||0);
    if(tr.dest&&!t.dest)t.dest=tr.dest;}}
  catch(e){/* 照合できなければパターン表示へ */}}
 if((!stops||!stops.length)&&op==="toyohashi"){
  /* 照合キーが無いため通過停留所・通過時刻・行先で推定照合。
     候補が一意な場合だけ採用し、時刻は推定として表示する */
  try{
   const trips=await fetchGenericTrips(op);
   const hit=toyohashiMatchTrip(trips,t);
   if(hit){const delay=Math.max(0,hit.diff);
    stops=genericTripStops(hit.tr,delay).map(x=>({...x,estimated:true}));
    t.destEstimated=true;}}
  catch(e){/* 照合できなければパターン表示へ */}}
 if(stops)stops=insertPassingStops(genStopsFromList(stops,line,op),line);
 if(!stops||!stops.length){
  /* 列車別停車駅が無い／取得失敗した列車は種別パターンで停車・通過を出す */
  const pat=patternStopsForTrain(op,t,line);
  if(pat){
   stops=genStopsFromList(pat,line,op);
   stops.patternRange=pat.patternRange;
   stops.patternFilterIdx=pat.patternFilterIdx;
   stops.patternNote=pat.patternNote;}}
 /* 空の結果はキャッシュしない（次に開いたときに取り直せるように） */
 if(stops&&stops.length)st.stopsCache.set(cacheKey,stops);
 return stops;}
function genStopsHtml(stops,line,fromName,destName,ctx){
 if(!stops||!stops.length)return`<p class="empty">停車駅情報がありません</p>`;
 let start=0;
 if(fromName){const i=stops.findIndex(x=>genNormName(x.name)===genNormName(fromName));if(i>=0)start=i;}
 const now=jrNowMin();let nextMarked=false;
 /* ナンバリングは停車駅列全体から経路を特定して解決する。
    現在画面の区間記号や駅名だけの全体引きでは決めない
    （勝田行の上野G16・松戸KS88等の他社記号混入防止）。 */
 let op=(ctx&&ctx.op)||"";
 if(!op&&line)for(const o of GEN_OPS)
  if(genLines(o).some(l=>l===line||(l.id===line.id&&l.name===line.name))){op=o;break;}
 const routeNums=routeNumberingForStops(stops,
  {op,line,train:ctx&&ctx.train,originOp:ctx&&ctx.originOp,
   originLine:ctx&&ctx.originLine});
 /* 通過駅は時刻が無いことがある。後ろの駅が通過済みなら前の駅も
    通過済みとして伝播させる（しないと「現在走行中」の帯が
    実際の区間より手前に出る。サンライズで確認） */
 const passedArr=stops.slice(start).map(x=>{
  const v=genTimeMin(x.time||x.plan);
  return x.passed!=null?x.passed:(v!=null&&v<now-1);});
 for(let i=passedArr.length-2;i>=0;i--)
  if(passedArr[i+1])passedArr[i]=true;
 /* 詳細シートでは列車の実位置でも通過済みを決める。時刻の無い通過駅が
    続く特急では、時刻だけだと帯が実際の区間より手前に出るため */
 if(ctx&&ctx.detail&&ctx.train&&line&&line.stations){
  const tIdx=genTrainIdx(ctx.train,line);
  if(tIdx!=null){
   const lis=stops.slice(start).map(x=>{
    const i=line.stations.findIndex(st=>genNormName(st[2])===genNormName(x.name));
    return i>=0?i:null;});
   const matched=lis.filter(v=>v!=null);
   if(matched.length>=2){
    const increasing=matched[matched.length-1]>matched[0];
    lis.forEach((li,i)=>{
     if(li==null)return;
     if(increasing?li<tIdx-0.01:li>tIdx+0.01)passedArr[i]=true;});
    for(let i=passedArr.length-2;i>=0;i--)
     if(passedArr[i+1])passedArr[i]=true;}}}
 return stops.slice(start).map((x,i)=>{
  const passed=passedArr[i];
  const isNext=!x.passing&&!passed&&!nextMarked;if(isNext)nextMarked=true;
  const late=x.plan&&x.time&&genTimeMin(x.time)>genTimeMin(x.plan);
  const timeHtml=(x.passing?"":late?`<s>${esc(x.plan)}</s><span class="est">${esc(x.time)}</span>`
   :esc(x.time||x.plan||""))
   +(!x.passing&&x.estimated&&(x.time||x.plan)?'<span class="dest-est">(推定)</span>':"");
  const segSt=line?line.stations.find(s=>genNormName(s[2])===genNormName(x.name)):null;
  const rn=routeNums[start+i];
  let numCode="",numScope="",numImg="",numSvg="";
  let segColor=x.lineColor||(line?line.color:"#888");
  if(rn){
   /* 経路が特定できた駅はその路線の記号（番号なし駅は空のまま） */
   numCode=rn.code;numScope=rn.scope;segColor=rn.color||segColor;
   numImg=rn.img||(numCode?otherNumberingImg(numScope,numCode):"");
  }else if(x.num){
   /* 経路未特定でも、取得元が付けた番号は記号が現在画面・所属会社の
      地域と矛盾しない場合だけ使う */
   numCode=x.num;numScope=x.numScope||(line?line.numScope||"":"");
   numImg=otherNumberingImg(numScope,numCode);
  }else{
   /* 単独駅など経路が決まらない場合だけ、現在会社を文脈にした
      地域・同名分離付き全体引き（浦和美園SR26等） */
   const g=globalDestNum(x.name,[op||"metro","jr","metro","toei"],
    line?[":"+line.id]:[],{op,lineId:line?line.id:"",lineName:line?line.name:""});
   const m=String(g).match(/alt="([A-Za-z]+[0-9]+(?:-[0-9]+)?)"/)
    ||String(g).match(/title="([A-Za-z]+[0-9]+(?:-[0-9]+)?)"/)
    ||String(g).match(/<small>([A-Za-z]+)<\/small><b>([0-9]+(?:-[0-9]+)?)<\/b>/)
    ||String(g).match(/>([A-Za-z]+[0-9]+(?:-[0-9]+)?)</);
   if(m)numCode=m[2]?m[1]+m[2]:m[1];
   const src=String(g).match(/src="([^"]+)"/);
   if(src)numImg=src[1];
   const svg=String(g).match(/<svg[\s\S]*<\/svg>/);
   if(svg)numSvg=svg[0];}
  if(segSt&&segSt[3]&&!rn)segColor=segSt[3];
  return stopRowHtml({name:x.name,passing:x.passing,passed,current:isNext,anchor:!!(ctx&&ctx.detail),
   numCode,numColor:segColor,lineColor:segColor,numScope,
   numImg:numImg||undefined,numSvg:numSvg||undefined,
   timeLabel:(isNext&&!(ctx&&ctx.detail))?"次駅":passed?"通過済み":"",
   timeHtml:timeHtml+(x.platform?` <span class="tm-home">${esc(platformLabel(x.platform))}</span>`:"")});}).join("")
  /* パターン表示では「この先は到着後に表示」の約束をせず、パターン注記を出す */
  +(stops[0]&&stops[0].pattern
   ?`<p class="notice pattern-note">${esc(stops.patternNote||stops[0].patternNote||"停車駅パターン（時刻なし）で表示。")}</p>`
   :truncationNoticeHtml(stops[stops.length-1].name,destName));}
/* ---- 各社取得・正規化 ---- */
/* trainTypeコード→種別（2026-12-21朝、実データの停車パターン・行先・案内文で確認。99は未確定のため非表示） */
const SEIBU_TYPES={"2":"快速急行","4":"急行","5":"快速","6":"通勤急行","7":"通勤準急","8":"準急","9":"特急","10":"快速急行","15":"各駅停車","17":"S-TRAIN","19":"拝島ライナー","56":"準急","67":"快速急行","71":"S-TRAIN","99":"回送"};
async function genFetchSeibu(op){
 const st=genEnsure(op);
 const ids=GEN_DATA.seibu.map(l=>l.id).join("+");
 const [data,status]=await Promise.all([
  genFetchJson(`https://train.seibuapp.jp/trainfo-api/ti/v1.0/trains?lineId=${encodeURIComponent(ids)}`),
  genFetchJson("https://train.seibuapp.jp/trainfo-api/ti/v1.0/lines/all/status").catch(()=>null)]);
 st.status=genExtractStatus(status);
 st.trains=(data.train||[]).filter(Boolean).map((r,i)=>{
  const type=SEIBU_TYPES[String(r.trainType)]||((r.trainName&&!/列車$/.test(r.trainName))?r.trainName:"");
  const nickname=(r.trainName&&!/列車$/.test(r.trainName)&&r.trainName!==type)?r.trainName:"";
  const t={originOp:"seibu",key:"seibu_"+(r.trainId||r.trainNo||i),no:String(r.trainId||r.trainNo||""),
   type,nickname,dest:r.endStationName||"",delay:+r.delay||0,
   cars:r.numberOfCars||null,platform:r.platform||"",fromName:r.startStationName||"",
   lineId:r.lineId||"",fromId:r.fromStationId,toId:r.toStationId,
   fromStationName:r.fromStationName,toStationName:r.toStationName,
   note:r.carNickname||"",raw:r};
  t.fromName=t.fromName||"";
  // 位置解決用に from/to 駅名を保持（始発駅名とは別）
  t.posFromName=r.fromStationName;t.posToName=r.toStationName;
  const dir=String(r.direction||"");
  if(/down|下り/i.test(dir))t.up=false;
  else if(/up|上り/i.test(dir))t.up=true;
  /* 列車別停車駅・時刻: 一覧の timetable は空だが、公式アプリが
     列車タップ時に叩く detail=1 指定で timetable が入る
     （2026-12-22実測。detail=true では入らない）。
     scheduledTime が null の駅は通過。時刻は HHMM 形式。 */
  t.stopsLoader=async()=>{
   const fmt=v=>hhmmFmt(v);
   const mapTt=tt=>(tt||[]).map(x=>({name:x.stationName||"",num:x.stationNo||"",
    time:fmt(x.estimatedTime||x.scheduledTime),
    plan:fmt(x.scheduledTime),
    passed:!!x.isPast,passing:!x.scheduledTime})).filter(x=>x.name);
   if(Array.isArray(r.timetable)&&r.timetable.length)return mapTt(r.timetable);
   if(!r.trainNo||!r.lineId)return null;
   const d=await genFetchJson("https://train.seibuapp.jp/trainfo-api/ti/v1.0/trains"
    +`?lineId=${encodeURIComponent(r.lineId)}&detail=1&trainNo=${encodeURIComponent(r.trainNo)}`);
   const hit=(d.train||[])[0];
   const stops=mapTt(hit&&hit.timetable);
   return stops.length?stops:null;};
  return t;});
 // direction未確定の列車は from/to・行先・timetable順から判定
 for(const t of st.trains){
  if(t.up!=null)continue;
  const line=GEN_DATA.seibu.find(l=>l.id===t.lineId)||genLine(op);
  const fi=genStationIdxById(line,t.fromId)??genStationIdxByName(line,t.posFromName);
  const ti=genStationIdxById(line,t.toId)??genStationIdxByName(line,t.posToName);
  if(fi!=null&&ti!=null&&fi!==ti)t.up=ti<fi;
  else{
   const idx=genTrainIdx({...t,fromName:t.posFromName,toName:t.posToName},line);
   const di=genStationIdxByName(line,t.dest);
   t.up=idx!=null&&di!=null?di<idx:false;}}
 for(const t of st.trains){t.fromName=t.fromName||"";t._posFrom=t.posFromName;t._posTo=t.posToName;}
 st.updated=genClock();}
function genExtractStatus(d){
 if(!d)return"";
 const texts=[];
 const walk=(x,depth)=>{
  if(!x||depth>4||texts.length>3)return;
  if(typeof x==="string"){
   if(x.length>=6&&/遅れ|見合わせ|運休|平常|運転/.test(x))texts.push(x);
   return;}
  if(Array.isArray(x)){x.slice(0,20).forEach(y=>walk(y,depth+1));return;}
  if(typeof x==="object")for(const k of["message","statusName","title","text","emergNotice","notice","status"])
   if(k in x)walk(x[k],depth+1);};
 walk(d,0);
 const abnormal=texts.find(x=>!/平常/.test(x));
 return abnormal||"";}
const KEISEI_TYPES={0:"スカイライナー",1:"モーニングライナー",2:"イブニングライナー",3:"通勤特急",
 4:"特急",5:"急行",6:"普通",10:"快速",11:"快速",13:"快速特急",14:"快速特急",15:"快速特急",
 16:"シティライナー",17:"アクセス特急",18:"アクセス特急",99:""};
function keiseiPosIdx(posId,line){
 const m=String(posId||"").match(/^([A-Z])(\d+)$/);if(!m)return null;
 const code=m[2].replace(/^0+(?=\d)/,"");
 const i=line.stations.findIndex(s=>s[0]===code);
 if(i<0)return null;
 if(m[1]==="E")return i;
 if(m[1]==="U")return i+0.5;
 if(m[1]==="D")return i-0.5;
 return i; /* K/S等の特殊位置は駅付近として扱う（日中要確認） */}
async function genFetchKeisei(op){
 const st=genEnsure(op);
 const ts=Date.now();
 const [traffic,matsudo]=await Promise.all([
  genFetchJson(`https://zaisen.tid-keisei.jp/data/traffic_info.json?ts=${ts}`),
  genFetchJson(`https://zaisen.tid-keisei.jp/data/matsudo_train_info.json?ts=${ts}`).catch(()=>null)]);
 const trains=[];
 const addGroup=(group,atStation)=>{
  for(const g of group||[]){
   for(const r of g.tr||[]){
    const posByLine={};
    for(const line of GEN_DATA.keisei){
     const idx=keiseiPosIdx(g.id,line);
     if(idx!=null)posByLine[line.id]=idx;}
    if(!Object.keys(posByLine).length)continue;
    const t={originOp:"keisei",key:"keisei_"+(r.no||g.id),no:String(r.no||""),
     type:KEISEI_TYPES[r.sy]??"",dest:GEN_DATA.keiseiStopNames[String(r.ik)]||"",
     delay:+r.dl||0,cars:r.sr&&/^\d+$/.test(String(r.sr))?+r.sr:null,
     platform:r.bs&&String(r.bs)!=="0"?String(r.bs):"",
     up:String(r.hk)==="0",posByLine,atStation,raw:r};
    t.stopsLoader=async()=>{
     const ymd=new Date(Date.now()+9*3600*1000).toISOString().slice(0,10).replace(/-/g,"");
     const d=await genFetchJson(`https://zaisen.tid-keisei.jp/data/diainf/${encodeURIComponent(t.no)}.json?ts=${ymd}`);
     const stops=(d.dy||[]).map(x=>({name:GEN_DATA.keiseiStopNames[String(x.st)]||"",
      time:(x.ht&&x.ht!=="-"?x.ht:x.tt&&x.tt!=="-"?x.tt:""),
      plan:(x.ht&&x.ht!=="-"?x.ht:x.tt&&x.tt!=="-"?x.tt:""),
      passing:String(x.pa)==="1"})).filter(x=>x.name);
     if(!t.dest&&stops.length)t.dest=stops[stops.length-1].name;
     return stops;};
    trains.push(t);}}};
 addGroup(traffic.TS,true);
 addGroup(traffic.EK,false);
 const matList=Array.isArray(matsudo)?matsudo:(matsudo&&matsudo.train)||[];
 for(const r of matList){
  const pk=r.trainPositionInfoPK||{};
  const sec=GEN_DATA.keiseiMatsudoSections[String(pk.sectionid)];
  if(!sec)continue;
  const line=GEN_DATA.keisei.find(l=>l.id==="matsudo");
  const idx=keiseiPosIdx(sec[0],line);
  if(idx==null)continue;
  const t={originOp:"keisei",key:"keisei_m_"+(r.trainno||pk.sectionid),no:String(r.trainno||""),
   type:"普通",dest:r.destination||"",delay:+r.delayminute||0,cars:null,
   platform:sec[2]&&sec[2]!=="0"?sec[2]:"",up:String(sec[1])==="0",
   posByLine:{matsudo:idx},note:r.laststop?`最終停車 ${r.laststop}`:"",raw:r};
  t.stopsLoader=async()=>{
   const ymd=new Date(Date.now()+9*3600*1000).toISOString().slice(0,10).replace(/-/g,"");
   const d=await genFetchJson(`https://zaisen.tid-keisei.jp/data/diainf_SK/${encodeURIComponent(t.no)}.json?ts=${ymd}`);
   const stops=(d.dy||[]).map(x=>({name:GEN_DATA.keiseiStopNames[String(x.st)]||"",
    time:(x.ht&&x.ht!=="-"?x.ht:x.tt&&x.tt!=="-"?x.tt:""),
    plan:(x.ht&&x.ht!=="-"?x.ht:x.tt&&x.tt!=="-"?x.tt:""),
    passing:String(x.pa)==="1"})).filter(x=>x.name);
   if(!t.dest&&stops.length)t.dest=stops[stops.length-1].name;
   return stops;};
  trains.push(t);}
 st.trains=trains;
 const dt=traffic.UP&&traffic.UP[0]&&traffic.UP[0].dt&&traffic.UP[0].dt[0];
 st.updated=dt?`${dt.hh}:${dt.mm}:${dt.ss}`:genClock();
 st.status="";}
/* kind3は旧エアポート急行。2025年12月改正で急行に改称（データは旧名のまま） */
const KEIKYU_TYPES={1:"快特",2:"特急",3:"急行",4:"普通",6:"エアポート快特",11:"ウィング号"};
async function genFetchKeikyu(op){
 const st=genEnsure(op);
 const [data,status]=await Promise.all([
  genFetchJson(API_BASE+"/keikyu/train"),
  genFetchJson(API_BASE+"/keikyu/status").catch(()=>null)]);
 const list=Array.isArray(data)?data:(data.trains||data.train||[]);
 const prev=new Map(st.trains.map(t=>[t.key,t]));
 st.trains=list.filter(r=>String(r.direction)==="1"||String(r.direction)==="2")
  .filter(r=>String(r.train_no)!=="0").map(r=>{
   const pos=GEN_DATA.keikyuPositions[r.position];
   const posByLine={};
   if(pos){
    const lineCode=pos[0];
    const line=GEN_DATA.keikyu.find(l=>l.id==={1:"main",2:"airport",3:"kurihama",4:"zushi",5:"daishi"}[lineCode]);
    if(line){
     let idx=null;
     if(pos[1])idx=genStationIdxByName(line,pos[1]);
     else{
      const a=genStationIdxByName(line,pos[2]),b=genStationIdxByName(line,pos[3]);
      if(a!=null&&b!=null)idx=(a+b)/2;}
     if(idx!=null)posByLine[line.id]=idx;
     // 京急蒲田・金沢八景・堀ノ内・京急川崎等の接続駅は他路線画面にも出す
     if(pos[1])for(const l2 of GEN_DATA.keikyu){
      if(l2===line)continue;
      const j=genStationIdxByName(l2,pos[1]);
      if(j!=null)posByLine[l2.id]=j;}}}
   const t={originOp:"keikyu",key:"keikyu_"+r.train_no+"_"+r.direction,no:String(r.train_no||""),
    type:KEIKYU_TYPES[r.train_kind]||"",dest:"",delay:+r.late_minutes||0,cars:null,
    platform:r.platform&&String(r.platform)!=="0"?String(r.platform):"",
    up:String(r.direction)==="2",posByLine,raw:r,alert:!!+r.is_alert,
    ekitan:pos?["9999","8201","8401","8301","8601","8501"][pos[0]]:""};
   t.stopsLoader=async(line)=>{
    const ekitan=t.ekitan||(line&&line.ekitan)||"8201";
    const dir0=t.up?1:0;
    const d=await genFetchJson(`${API_BASE}/keikyu/timetable/${ekitan}-${dir0}-${encodeURIComponent(t.no)}`);
    if(d.info){t.dest=d.info.to||t.dest;t.fromName=d.info.from||t.fromName;}
    const sts=d.stations||[];
    const car=sts.find(x=>x.numberOfCars);
    if(car){const m=String(car.numberOfCars).match(/\d+/);t.cars=m?+m[0]:null;}
    return sts.map(x=>({name:x.stationName||"",time:(x.arrival||"").slice(0,5),
     plan:(x.arrival||"").slice(0,5),platform:x.platform||"",passing:false})).filter(x=>x.name);};
   const old=prev.get(t.key);
   if(old){t.dest=old.dest||"";t.cars=old.cars;t.fromName=old.fromName||"";}
   return t;}).filter(t=>Object.keys(t.posByLine).length);
 st.status=genExtractStatus(status);
 st.updated=genClock();
 genEnrichKeikyu(op);}
async function genEnrichKeikyu(op){
 const st=genEnsure(op),token=++st.enrichToken;
 const line=genLine(op);
 /* 行先補完は全列車対象（Worker側300秒キャッシュ）。現在路線の列車を優先し、
    16本ずつ取得して逐次再描画する。 */
 const targets=st.trains.filter(t=>!t.dest)
  .sort((a,b)=>(b.posByLine[line.id]!=null)-(a.posByLine[line.id]!=null));
 if(!targets.length)return;
 for(let i=0;i<targets.length;i+=16){
  await Promise.all(targets.slice(i,i+16).map(t=>genLoadStops(op,t,line).catch(()=>null)));
  if(operator!==op||st.enrichToken!==token)return;
  renderAll(true);}}
const TX_TYPES={1:"普通",2:"区間快速",3:"区間快速",4:"快速",5:"快速",6:"新快速",7:"特別快速",
 8:"特別快速",9:"団体",13:"通勤快速",14:"通勤快速",15:"通勤快速"};
async function genFetchTx(op){
 const st=genEnsure(op);
 const [data,status]=await Promise.all([
  genFetchJson(API_BASE+"/tx/trains"),
  genFetchJson(API_BASE+"/tx/status").catch(()=>null)]);
 const line=GEN_DATA.tx[0];
 st.trains=(data.trains||[]).filter(r=>![10,11,12].includes(+r.train_kind_id)).map(r=>{
  const atI=genStationIdxById(line,r.station_id);
  const nextI=genStationIdxById(line,r.next_station_id);
  let idx=null;
  if(r.next_station_id==null)idx=atI;
  else if(atI!=null&&nextI!=null)idx=(atI+nextI)/2;
  else if(nextI!=null)idx=nextI+(r.direction==="up"?0.5:-0.5);
  const destSt=line.stations.find(s=>String(s[0])===String(r.destination_station_id));
  const t={originOp:"tx",key:"tx_"+r.train_number,no:String(r.train_number||""),
   type:TX_TYPES[r.train_kind_id]||"",dest:destSt?destSt[2]:"",
   delay:Math.round((+r.delay||0)/60),cars:r.train_length_id||null,
   up:r.direction==="up",posByLine:idx!=null?{tx:idx}:{},raw:r};
  t.stopsLoader=async()=>{
   const jst=new Date(Date.now()+9*3600*1000);
   if(jst.getUTCHours()<4)jst.setUTCDate(jst.getUTCDate()-1);
   const date=jst.toISOString().slice(0,10);
   const d=await genFetchJson(`${API_BASE}/tx/stops/${date}/${encodeURIComponent(t.no)}`);
   const list=Array.isArray(d)?d:(d.stop_stations||d.stations||[]);
   return list.map(x=>({name:x.name||"",time:(x.departure||x.arrival||"").slice(0,5),
    plan:(x.departure||x.arrival||"").slice(0,5),passing:false})).filter(x=>x.name);};
  return t;}).filter(t=>Object.keys(t.posByLine).length);
 st.status=status&&status.message&&!/平常/.test(status.message)?status.message:"";
 st.updated=genClock();}
async function genFetchYokohama(op){
 const st=genEnsure(op);
 const base="https://yokohama.train-location.transfer.navitime.biz";
 const results=await Promise.all(GEN_DATA.yokohama.map(async line=>{
  const slug=line.id==="blue"?"blue-line":"green-line";
  const d=await genFetchJson(`${base}/${slug}/locations?lang=ja&format=json`);
  return{line,slug,d};}));
 st.trains=[];
 let maintenance=false;
 for(const{line,slug,d}of results){
  if(d.is_maintenance)maintenance=true;
  for(const r of d.trains||[]){
   const idx=(+r.position_id-1)/2;
   if(isNaN(idx)||idx<0||idx>line.stations.length-1)continue;
   const t={key:"yoko_"+(r.train_id||line.id+"_"+r.position_id),no:"",
    type:r.train_type||"各駅停車",dest:String(r.destination||"").replace(/行(き)?$/,""),delay:+r.delay_minutes||0,
    cars:r.car_composition||null,
    // API up = position_id増加方向 = 路線リスト末尾方面 = 共通形 down
    up:r.direction!=="up",posByLine:{[line.id]:idx},raw:r,lineId:line.id};
   t.stopsLoader=async()=>{
    const q=new URLSearchParams({lang:"ja",datetime:d.update||"",format:"json"});
    const dd=await genFetchJson(`${base}/${slug}/stop-times/${encodeURIComponent(r.train_id||"")}?${q}`);
    if(dd.car_composition)t.cars=dd.car_composition;
    return (dd.stop_times||[]).map(x=>({name:x.station||"",
     time:String(x.time||"").slice(0,5),plan:String(x.time||"").slice(0,5),
     passing:false})).filter(x=>x.name);};
   st.trains.push(t);}}
 st.status=maintenance&&!st.trains.length?"現在、列車位置情報は提供されていません（深夜帯等）":"";
 st.updated=genClock();}
function metroStationName(v){
 if(!v)return"";
 const s=String(v).replace(/^tokyometro\./,"");
 return GEN_DATA.metroApiNames[s]||String(v);}
/* Firestore direction のフォールバック（past/next・行先で判定できない場合のみ）。
   2026-12-21朝の実データで行先と突き合わせて確認した対応。 */
const METRO_DIR_UP={ginza:"1",marunouchi:"1",hibiya:"1",chiyoda:"1",
 tozai:"2",yurakucho:"2",hanzomon:"2",namboku:"2",fukutoshin:"2"};
/* 画面外の行先がこの系統を離れる駅。発車案内で「この駅に来ない列車」を除くため。 */
const METRO_EXIT=[
 [/^(新宿|南新宿|参宮橋)$/,"代々木上原"],
 [/^(北綾瀬)$/,"綾瀬"],
 [/^(東葉勝田台|八千代緑が丘|東海神|飯山満|北習志野|船橋日大前)$/,"西船橋"],
 [/^(千葉|西千葉|稲毛|新検見川|幕張|幕張本郷)$/,"津田沼"],
 [/^(高尾|青梅|武蔵小金井|立川|豊田|大月|甲府|松本|東京)$/,"中野"],
 [/^(和光市|川越市|森林公園|小川町|上福岡|新河岸|志木|朝霞|朝霞台|ふじみ野|鶴瀬|みずほ台|柳瀬川|東武東上.*)$/,"小竹向原"],
 [/^(池袋|豊島園|西武球場前|西武秩父|横瀬|吾野|東飯能|高麗)$/,"練馬"],
 [/^(飯能|小手指|石神井公園|保谷|清瀬|所沢|練馬|ひばりヶ丘|大泉学園|東久留米|秋津|西所沢|入間市|狭山ヶ丘|武蔵藤沢|稲荷山公園|仏子|元加治|新桜台)$/,"小竹向原"],
 [/^(西高島平|高島平|新高島平|西台|蓮根|志村三丁目|志村坂上|本蓮沼|板橋本町|板橋区役所前|新板橋|西巣鴨|巣鴨|千石|白山|春日|水道橋|神保町|大手町|日比谷|御成門|芝公園|三田)$/,"白金高輪"],
 [/^(赤羽岩淵|浦和美園|鳩ヶ谷|東川口|王子|王子神谷|志茂|西ケ原|駒込|本駒込|東大前|後楽園|飯田橋|市ケ谷|市ヶ谷|四ツ谷|永田町|溜池山王|六本木一丁目|麻布十番)$/,"白金高輪"],
 [/^(元町・中華街|横浜|菊名|妙蓮寺|白楽|東白楽|反町|日吉|元住吉|武蔵小杉|新丸子|多摩川|田園調布|自由が丘|都立大学|学芸大学|祐天寺|中目黒|代官山|新横浜|羽沢横浜国大|西谷|湘南台|海老名|大和|二俣川|鶴ヶ峰|星川|天王町|平沼橋|相模大野|中央林間|長津田|鷺沼|たまプラーザ|青葉台|市が尾|藤が丘|二子玉川|溝の口|高津|武蔵新城|武蔵中原|武蔵溝ノ口|津田山|久地|宿河原|登戸|和泉多摩川)$/,null],
 [/^(北越谷|竹ノ塚|草加|春日部|南栗橋|東武動物公園|北春日部|せんげん台|越谷|新越谷|蒲生|獨協大学前|新田|小菅|五反野|梅島|西新井|谷塚|久喜|加須|羽生|館林|太田|伊勢崎|栃木|新栃木|南栗橋)$/,null],
];
function metroRouteEnd(line,dest,up){
 const di=genStationIdxByName(line,dest);
 if(di!=null)return di;
 const n=genNormName(dest);
 for(const[re,exitName]of METRO_EXIT){
  if(!re.test(n))continue;
  if(!exitName)return up?0:line.stations.length-1;
  const ei=genStationIdxByName(line,exitName);
  if(ei!=null)return ei;}
 return up?0:line.stations.length-1;}
function metroTrainBase(line,t){
 t.destIdx=genStationIdxByName(line,t.dest);
 t.routeEndIdx=t._exitName?genStationIdxByName(line,t._exitName)
  :metroRouteEnd(line,t.dest,t.up);
 delete t._exitName;
 t.posByLine={[line.id]:t._idx};
 delete t._idx;
 return t;}
async function metroFetchPartnerTrains(line){
 /* 直通区間の列車を各社データから取り込む。取得失敗時はその区間だけ空にする。 */
 const out=[];
 const jobs=[];
 if(line.partners&&line.partners.length)
  jobs.push(fetchViewPartnerTrains(line).then(r=>{out.push(...r.trains);
   if(r.failed){const e=new Error("partner failed");e.failedOps=r.failedOps;throw e;}}));
 const idxOf=name=>genStationIdxByName(line,name);
 if(line.id==="chiyoda"){
  jobs.push((async()=>{
   const d=await genFetchJson(API_BASE+"/trains");
   for(const r of d.trains||[]){
    if(r.position_id==null||r.position_id<=12||r.position_id>105)continue;
    const dest=formalDest(r.destination_name||"");
    out.push(metroTrainBase(line,{key:"odakyu_"+r.train_code,no:String(r.train_code||""),
     type:TYPES[r.train_type]?.name||"",operatorLabel:"小田急",originOp:"odakyu",segmentColor:"#1484c9",segmentLabel:"小田急小田原線",dest,
     delay:r.delay_min||0,cars:null,up:r.up_down==="10",
     _idx:35-r.position_id/3,fromName:"",note:"小田急線内",raw:r,stopsLoader:odakyuPartnerStopsLoader(r)}));}
  })());
  jobs.push((async()=>{
   const d=await genFetchJson(API_BASE+"/jr/train/49");
   for(const r of jrNormalize(d,"49")){
    if(r.lane!=="lane1"||r.idx>=13)continue;
    out.push(metroTrainBase(line,{key:"jr49_"+r.trainNo.trim(),no:r.trainNo.trim(),
     type:r.typeFull||"",operatorLabel:"JR",originOp:"jr",segmentColor:"#8a9399",segmentLabel:"JR常磐線各駅停車",dest:r.dest,delay:r.delay||0,
     cars:r.cars,up:!r.up,congClass:r.congClass,congRate:r.congRate,carsInfo:r.carsInfo,hasGreenCars:r.hasGreenCars,greenCongClass:r.greenCongClass,greenCongRate:r.greenCongRate,
     _idx:idxOf("綾瀬")+(13-r.idx),fromName:"",
     note:"JR常磐線各駅停車内",raw:r,
     stopsLoader:async()=>(r.timetable||[]).map(e=>({name:e.stationName?.ja||"",
      time:e.prospectArrival||e.planArrival||"",plan:e.planArrival||"",
      passing:e.pass!==0})).filter(x=>x.name)}));}
  })());
 }
 if(line.id==="tozai"){
  jobs.push((async()=>{
   const d=await genFetchJson(API_BASE+"/jr/train/56");
   const nishiIdx=29; /* JR56画面の西船橋index */
   for(const r of jrNormalize(d,"56")){
    if(r.lane!=="lane1")continue;
    let idx=null;
    if(r.idx<6)idx=r.idx; /* 三鷹〜高円寺（中野はメトロ側） */
    else if(r.idx>nishiIdx&&r.idx<=32)idx=idxOf("西船橋")+(r.idx-nishiIdx);
    else continue;
    /* 総武線経由（千葉・津田沼行き等）は中野で東西線系統を離れる。
       東西線直通はJR側の路線名で判別できる。 */
    const exitName=r.idx<6&&!/東西線/.test(r.lineName||"")?"中野":null;
    out.push(metroTrainBase(line,{key:"jr56_"+r.trainNo.trim(),no:r.trainNo.trim(),
     type:r.typeFull||"",operatorLabel:"JR",originOp:"jr",segmentColor:"#d3bd2c",segmentLabel:"JR中央・総武線各駅停車",dest:r.dest,delay:r.delay||0,
     cars:r.cars,up:r.up,congClass:r.congClass,congRate:r.congRate,carsInfo:r.carsInfo,hasGreenCars:r.hasGreenCars,greenCongClass:r.greenCongClass,greenCongRate:r.greenCongRate,
     _idx:idx,_exitName:exitName,fromName:"",note:"JR中央・総武線各駅停車内",raw:r,
     stopsLoader:async()=>(r.timetable||[]).map(e=>({name:e.stationName?.ja||"",
      time:e.prospectArrival||e.planArrival||"",plan:e.planArrival||"",
      passing:e.pass!==0})).filter(x=>x.name)}));}
  })());
 }
 if(line.id==="yurakucho-seibu"||line.id==="fukutoshin-seibu"){
  jobs.push((async()=>{
   const d=await genFetchJson(
    "https://train.seibuapp.jp/trainfo-api/ti/v1.0/trains?lineId=L001%2BL005");
   for(const r of d.train||[]){
    if(!r)continue;
    const fromI=idxOf(r.fromStationName),toI=idxOf(r.toStationName);
    /* 小竹向原以東はメトロ側データで持つため、西武区間内だけ取り込む */
    const kotakI=idxOf("小竹向原");
    if(fromI==null||fromI>=kotakI)continue;
    if(toI!=null&&toI>kotakI)continue;
    const idx=toI==null||toI===fromI?fromI:(fromI+toI)/2;
    const type=SEIBU_TYPES[String(r.trainType)]||((r.trainName&&!/列車$/.test(r.trainName))?r.trainName:"");
    const nickname=(r.trainName&&!/列車$/.test(r.trainName)&&r.trainName!==type)?r.trainName:"";
    out.push(metroTrainBase(line,{key:"seibu_"+(r.trainNo||""),no:String(r.trainNo||""),
     type,nickname,operatorLabel:"西武",originOp:"seibu",segmentColor:"#ff6600",segmentLabel:"西武池袋線・有楽町線",dest:r.endStationName||"",delay:+r.delay||0,
     cars:r.numberOfCars?+r.numberOfCars:null,up:r.direction==="down",
     _exitName:/^(池袋|豊島園|西武球場前|西武秩父|横瀬|吾野|東飯能|高麗)$/.test(r.endStationName||"")?"練馬":null,
     _idx:idx,fromName:r.startStationName||"",note:"西武線内",raw:r,stopsLoader:seibuPartnerStopsLoader(r)}));}
  })());
 }
 if(line.id==="namboku-mita"){
  jobs.push((async()=>{
   const d=await genFetchJson(API_BASE+"/toei/train/2");
   const posStation={};for(const pp of d.positions||[])if(pp.station)posStation[pp.id]=pp.station.id;
   for(const r of d.trains||[]){
    const toeiIdx=(parseInt(r.id,10)-1)/2;
    if(isNaN(toeiIdx))continue;
    out.push(metroTrainBase(line,{key:"toei2_"+r.no,no:String(r.no||""),
     type:r.type||"",operatorLabel:"都営",originOp:"toei",segmentColor:"#006cb6",segmentLabel:"都営三田線",dest:r.destination||"",
     delay:parseInt(r.delay_minutes||"0",10)||0,
     cars:r.car_composition||null,up:r.direction==="right",
     _idx:26-toeiIdx,fromName:r.departure||"",note:"都営三田線内",raw:r,stopsLoader:toeiPartnerStopsLoader(2,r,posStation[r.id]||posStation[String(parseInt(r.id,10)+1)]||posStation[String(parseInt(r.id,10)-1)]||"")}));}
  })());
 }
 const results=await Promise.allSettled(jobs);
 const failedOps=results.flatMap(r=>r.status==="rejected"
  ?(r.reason&&r.reason.failedOps)||[]:[]);
 return{trains:out,failed:results.some(r=>r.status==="rejected"),failedOps};}
const METRO_TYPES={"03":"各駅停車","04":"急行","05":"快速","06":"準急","08":"急行","09":"通勤準急",
 "0A":"臨時","0B":"特急","0C":"快速急行","0D":"通勤急行","0E":"快速","0F":"通勤特急",
 "18":"快速","22":"通勤快速","2C":"東葉快速"};
function metroTypeName(r,api){
 if(String(r.trainFliner)==="1")return"Fライナー";
 const sc=String(r.speedClass||"").toUpperCase();
 if(sc==="07")return(api==="yurakucho"||api==="fukutoshin")?"S-TRAIN"
  :(api==="hanzomon"||api==="hibiya")?"THライナー":"特急";
 return METRO_TYPES[sc]||"";}
async function genFetchMetro(op){
 const st=genEnsure(op);
 const prevTrains=st.trains;
 const line=genLine(op);
 const api=line.api||line.id;
 const partnerPromise=metroFetchPartnerTrains(line)
  .catch(()=>({trains:[],failed:true}));
 try{
  const d=await genFetchJson(
   `https://firestore.googleapis.com/v1/projects/mapp-91687/databases/(default)/documents/tokyometro/${api}`);
  let list=d.fields&&d.fields.trainList;
  let raw=list&&(list.stringValue!=null?list.stringValue:list.arrayValue?list.arrayValue.values:null);
  if(typeof raw==="string")raw=raw?JSON.parse(raw):[];
  if(!Array.isArray(raw))raw=[];
  st.error="";st.status="";
  const nameSet=new Set(line.stations.map(s=>genNormName(s[2])));
  const metroTrains=raw.map((r,i)=>{
   const nextName=metroStationName(r.nextStation);
   const pastName=metroStationName(r.pastStation);
   const destName=metroStationName(r.endStationS||r.endStation);
   const fromName=metroStationName(r.startStationS||r.startStation);
   /* この系統の区間外（分岐先）へ出た列車は表示しない */
   if(!nameSet.has(genNormName(pastName)))return null;
   if(nextName&&!nameSet.has(genNormName(nextName)))return null;
   const ni=nextName?genStationIdxByName(line,nextName):null;
   const pi=genStationIdxByName(line,pastName);
   let idx=null;
   if(ni!=null&&pi!=null)idx=ni===pi?ni:(ni+pi)/2;
   else if(pi!=null)idx=pi;
   else if(ni!=null)idx=ni;
   if(idx==null)return null;
   /* directionを主判定にする（2026-12-21朝、全線実データで前駅/次駅と突き合わせ確認）。
      南北線・三田線直通画面はメトロ区間が逆順のため反転する。 */
   let up=null;
   if(METRO_DIR_UP[api]&&(String(r.direction)==="1"||String(r.direction)==="2")){
    up=String(r.direction)===METRO_DIR_UP[api];
    if(line.id==="namboku-mita")up=!up;}
   else if(ni!=null&&pi!=null&&ni!==pi)up=ni<pi;
   else{
    const di=genStationIdxByName(line,destName);
    if(di!=null&&di!==idx)up=di<idx;}
   /* 詳細APIはメトロ駅ナンバリングが鍵。前駅が直通区間駅等で番号が無い場合は
      次駅→画面内で最も近い番号付き駅の順にフォールバックする
      （鍵は列車特定用で、停車駅列自体は公式詳細が返す）。 */
   const numOf=st=>st&&/^[A-Za-z]{1,3}\d+$/.test(st[1]||"")?st[1]:"";
   let numbering=numOf(line.stations.find(s=>genNormName(s[2])===genNormName(pastName)))
    ||numOf(line.stations.find(s=>genNormName(s[2])===genNormName(nextName)));
   if(!numbering){
    let bestD=Infinity;
    line.stations.forEach((st,i)=>{const n=numOf(st);if(!n)return;
     const d=Math.abs(i-idx);if(d<bestD){bestD=d;numbering=n;}});}
   return metroTrainBase(line,{key:"metro_"+(r.trainNumber||i),
    no:String(r.trainNumber||""),type:metroTypeName(r,api),
    fliner:String(r.trainFliner)==="1",operatorLabel:"メトロ",originOp:"metro",originLine:api,segmentColor:line.color,segmentLabel:"東京メトロ"+line.name,dest:destName,
    delay:Math.round((+r.delayTime||0)/60),cars:null,
    up:up==null?false:up,_idx:idx,fromName,
    note:[pastName?`前駅 ${pastName}`:"",nextName?`次駅 ${nextName}`:""].filter(Boolean).join("・"),
    raw:r,stopsLoader:numbering&&r.trainNumber?async()=>{
     const d=await genFetchJson(`${API_BASE}/metro/detail?numbering=${numbering}&train_no=${encodeURIComponent(r.trainNumber)}`);
     const delaySec=+r.delayTime||0;
     return (d.stops||[]).map(x=>{
      const t=x.departure_time||x.arrival_time||"";
      const hm=t.slice(11,16);
      let est="";
      if(delaySec>=60&&t){const dt=new Date(new Date(t).getTime()+delaySec*1000);
       est=String(dt.getHours()).padStart(2,"0")+":"+String(dt.getMinutes()).padStart(2,"0");}
      return {name:x.name,num:(x.numberings||[])[0]?.symbol||"",
       time:est&&est!==hm?est:hm,plan:est&&est!==hm?hm:"",
       passed:!!x.is_departed,passing:false};});
    }:null});}).filter(Boolean);
  const partner=await partnerPromise;
  st.trains=[...retainFailedPartnerTrains(prevTrains,partner.trains,
   partner.failedOps,line.id),...metroTrains];
  if(partner.failed)
   st.status="直通先の列車位置の一部を取得できませんでした。取得できた区間を表示しています。";
 }catch(e){
  /* Firestore未認証アクセスは403化し得る。駅一覧・My駅は使えるままエラー表示に落とす。
     直通区間だけでも取れていればそちらは表示する。 */
  const partner=await partnerPromise;
  st.trains=retainFailedPartnerTrains(prevTrains,partner.trains,
   partner.failedOps,line.id);
  st.error=`東京メトロの列車位置を取得できませんでした（${e.message}）。時間をおいて再試行するか、公式の運行情報をご確認ください。`;
  st.status="";}
 st.updated=genClock();}
/* 東急停車駅詳細。駅間（SECTION）のposition_idは「ty-妙蓮寺_ty-白楽」形式で、
   Workerの検証正規表現が2つ目のハイフンを弾いて400になっていた
   （2026-12-22実測: 07230820 横浜〜反町間で詳細取得不可、駅停車中は取得可）。
   Worker側の正規表現も修正するが、未デプロイ期間でも表示できるよう、
   SECTIONで失敗したら進行方向側の駅をSTATIONとして再取得する。
   UPは路線index減少方向＝position_idの前側の駅へ向かう（全線実測）。
   planning自体は公式詳細そのもので、推測表示はしない。 */
async function tokyuTrackingDetail(params){
 const get=async p=>genFetchJson(API_BASE+"/tokyu/tracking_detail?"+new URLSearchParams(p));
 try{
  const dd=await get(params);
  if(dd.planning&&dd.planning.length)return dd;
  throw new Error("empty planning");
 }catch(e){
  const pid=String(params.position_id||"");
  if(params.position_type!=="SECTION"||!pid.includes("_"))throw e;
  const[a,b]=pid.split("_");
  return get({...params,position_id:params.direction==="UP"?a:b,position_type:"STATION"});}}
/* 大井町線各停の青／緑判定: trackings の kind は青各停も
   LOCAL_OIMACHI_GREEN で返る（2026-12-22実測: 高津・二子新地停車の
   101運用もGREEN）。駅時刻表の kind は青=LOCAL／緑=LOCAL_OIMACHI_GREEN
   と区別されるため、二子玉川の時刻表（上下）と運用番号＋推定発車時刻で
   照合して kindRaw を正す。時刻表は30分キャッシュ。 */
let oimachiTimetableCache={at:0,up:[],down:[]};
async function oimachiKindFix(trains){
 const targets=trains.filter(t=>t.posByLine&&t.posByLine.om!=null
  &&(t.kindRaw==="LOCAL_OIMACHI_GREEN"||t.kindRaw==="LOCAL"));
 if(!targets.length)return;
 if(Date.now()-oimachiTimetableCache.at>30*60*1000){
  try{
   const[up,down]=await Promise.all(["UP","DOWN"].map(dir=>
    genFetchJson(`${API_BASE}/tokyu/station_timetable/om-futakotamagawa?direction=${dir}`)));
   oimachiTimetableCache={at:Date.now(),
    up:up.timetable_trains||[],down:down.timetable_trains||[]};
  }catch(e){return;}}
 const jst=new Date(Date.now()+9*3600*1000);
 const nowMin=jst.getUTCHours()*60+jst.getUTCMinutes()+jst.getUTCSeconds()/60;
 for(const t of targets){
  const opNo=String(t.raw?.tid_operation_number??"");
  if(!opNo)continue;
  const entries=(t.up?oimachiTimetableCache.up:oimachiTimetableCache.down)
   .filter(e=>String(e.tid_operation_number)===opNo
    &&(e.kind==="LOCAL"||e.kind==="LOCAL_OIMACHI_GREEN"));
  if(!entries.length)continue;
  /* 二子玉川（om index14）の定刻発車を現在位置から推定する。
     1駅間約1.7分。遅延分を引いて定刻同士で比べる。 */
  const idx=t.posByLine.om;
  const depEst=nowMin+(t.up?1:-1)*(idx-14)*1.7-(t.delay||0);
  let best=null,bestDiff=Infinity;
  for(const e of entries){
   const[m,h,mi]=String(e.departure_time||"").match(/^(\d+):(\d+)$/)||[];
   if(!m)continue;
   let dep=+h*60+ +mi;
   if(dep<180&&depEst>720)dep+=1440;
   if(dep>720&&depEst<180)dep-=1440;
   const diff=Math.abs(dep-depEst);
   if(diff<bestDiff){bestDiff=diff;best=e;}}
  if(best&&bestDiff<=12)t.kindRaw=best.kind;}}
/* 東急田園都市線は在線データ（trackings）の number_of_cars が全列車 "0" で、
   両数は列車詳細（tracking_detail）でしか取れない（2026-12-26実測:
   dt 24本全て "0"、詳細は "10"。東横・目黒・新横浜・大井町は在線に両数あり、
   池上・多摩川・世田谷は詳細も空なのでダッシュのまま推測しない）。
   詳細で拾った両数は列車番号単位でキャッシュし、次回更新でも引き継ぐ。
   取得失敗した列車は5分間再試行しない（毎更新で詳細を叩き続けないため）。 */
const tokyuCarsCache=new Map(); // 日付|列車番号 -> {cars,at}
function carsCacheDay(){
 const jst=new Date(Date.now()+9*3600*1000);
 if(jst.getUTCHours()<4)jst.setUTCDate(jst.getUTCDate()-1);
 return jst.toISOString().slice(0,10);}
async function genEnrichTokyuCars(op){
 const st=genEnsure(op),token=++st.enrichToken;
 const line=genLine(op);
 const targets=st.trains.filter(t=>!t.cars&&String(t.raw?.number_of_cars)==="0"
  &&t.no&&!(tokyuCarsCache.get(carsCacheDay()+"|"+t.no)?.at>Date.now()-5*60*1000
   &&!tokyuCarsCache.get(carsCacheDay()+"|"+t.no)?.cars));
 if(!targets.length)return;
 for(let i=0;i<targets.length;i+=8){
  await Promise.all(targets.slice(i,i+8).map(async t=>{
   await genLoadStops(op,t,line).catch(()=>null);
   tokyuCarsCache.set(carsCacheDay()+"|"+t.no,{cars:t.cars||null,at:Date.now()});}));
  if(st.enrichToken!==token)return;
  if(operator===op||(GEN_OPS.includes(operator)
   &&(genLine(operator).partners||[]).some(x=>x.op===op)))renderAll(true);}}
async function genFetchTokyu(op){
 const st=genEnsure(op);
 const fetchIds=["ty","mg","sh","dt","om","ik","tm","sg"];
 const results=await Promise.allSettled(fetchIds.map(id=>
  genFetchJson(API_BASE+"/tokyu/trackings/"+id).then(d=>({id,d}))));
 const byKey=new Map();
 for(const r of results){
  if(r.status!=="fulfilled")continue;
  const{id,d}=r.value;
  const line=GEN_DATA.tokyu.find(l=>l.id===id);
  for(const slot of d.slots||[]){
   const idx=slot.index/2;
   for(const tr of slot.trains||[]){
    const key="tokyu_"+(tr.tid_train_number||tr.tid_operation_number)+"_"+tr.direction+"_"+(tr.destination||"");
    let t=byKey.get(key);
    if(!t){
     t={key,no:tr.tid_train_number?String(tr.tid_train_number):"",
      type:TOKYU_KINDS[tr.kind]||"",kindRaw:tr.kind||"",fliner:tr.kind==="F_LINER",
      dest:String(tr.destination||"").replace(/\[.*\]$/,""),
      delay:+tr.delay_time||0,
      cars:tr.number_of_cars&&+tr.number_of_cars>0?+tr.number_of_cars
       :(tokyuCarsCache.get(carsCacheDay()+"|"+String(tr.tid_train_number||""))?.cars||null),
      up:tr.direction==="UP",posByLine:{},raw:tr,operatorLabel:"東急"};
     t.stopsLoader=async()=>{
      const q={line_id:id,
       tid_operation_number:String(tr.tid_operation_number??""),
       tid_train_number:String(tr.tid_train_number||""),
       train_kind:tr.kind||"LOCAL",delay_time:String(tr.delay_time||0),
       direction:tr.direction||"DOWN",position_id:slot.position_id||"",
       position_type:slot.type||"STATION",
       tid_orchestration_number:String(tr.tid_orchestration_number||""),
       tid_affiliation:String(tr.tid_affiliation||""),
       number_of_cars:String(tr.number_of_cars||"")};
      const dd=await tokyuTrackingDetail(q);
      if(dd.train&&dd.train.number_of_cars&&+dd.train.number_of_cars>0)
       t.cars=+dd.train.number_of_cars;
      return (dd.planning||[]).map(x=>({name:x.station?.name||"",
       time:(x.expected_time||x.departure_time||"").slice(0,5),
       plan:(x.departure_time||"").slice(0,5),
       passing:!!x.nonstop})).filter(x=>x.name);};
     byKey.set(key,t);}
    t.posByLine[id]=idx;
    if(id==="ty")t.posByLine.tymm=idx;
    if(id==="sh"&&idx<13)t.posByLine.mg=idx;
   }}}
 st.trains=[...byKey.values()];
 await oimachiKindFix(st.trains).catch(()=>{});
 const failed=results.filter(r=>r.status==="rejected").length;
 st.status=failed?`東急の一部路線の列車位置を取得できませんでした（${failed}路線）`:"";
 st.updated=genClock();
 genEnrichTokyuCars(op);}
/* 東武: 公式在線位置ページをWorkerでJSON化して取得（認証不要・CORSなしのため中継）。
   種別略称（区急・区準・快急・川特等）は正式種別に展開する。 */
const TOBU_TYPES={"区急":"区間急行","区準":"区間準急","快急":"快速急行","川特":"川越特急",
 "特急":"特急","急行":"急行","準急":"準急","普通":"普通","快速":"快速"};
async function genFetchTobu(op){
 const st=genEnsure(op);
 const results=await Promise.allSettled(TOBU_LINES.map(l=>
  genFetchJson(API_BASE+"/tobu/line/"+l.code).then(d=>({line:l,d}))));
 const trains=[];
 for(const r of results){
  if(r.status!=="fulfilled")continue;
  const{line,d}=r.value;
  (d.trains||[]).forEach((tr,i)=>{
   trains.push({originOp:"tobu",key:"tobu_"+line.id+"_"+i+"_"+tr.idx+"_"+tr.dest,
    no:"",type:TOBU_TYPES[tr.type]||tr.type,dest:tr.dest,
    delay:+tr.delay||0,cars:null,up:!!tr.up,
    posByLine:{[line.id]:tr.idx},operatorLabel:"東武",raw:tr});});}
 st.trains=trains;
 const failed=results.filter(r=>r.status==="rejected").length;
 st.status=failed?`東武の一部路線の列車位置を取得できませんでした（${failed}路線）`:"";
 st.updated=genClock();}
/* ---- 他地域事業者（2026-12-21 公式Web経路を実測） ----
   JR西日本「どこトレ」/ JR北海道 / 京阪は公式JSON、名鉄・近鉄は公式
   走行位置ページHTMLをWorkerで解析したJSON。いずれもWorker中継が前提。
   停車駅時刻が無い事業者（JR西・近鉄）は接近順表示のみで、その旨を注記する。 */
function jrwestTypeName(displayType){
 let t=String(displayType||"").trim(),note="";
 const ure=t.match(/^う(.+)[○×]$/);
 if(ure){t=ure[1];note="うれしート";}
 const aseat=t.match(/^A(.+)[○×]$/);
 if(aseat){t=aseat[1];note="Aシート";}
 t={"関空紀州":"関空・紀州路快速","紀州路快":"紀州路快速","大快":"大和路快速",
  "新快":"新快速","区快":"区間快速","快":"快速","普":"普通"}[t]||t;
 return{type:t,note};}
function jrWestTrainsForLine(line,data){
 const idxByCode=new Map(line.stations.map((s,i)=>[String(s[0]),i]));
 const n=line.stations.length;
 return (data.trains||[]).map(r=>{
  const [a,b]=String(r.pos||"").split("_");
  const ia=idxByCode.get(a),ib=idxByCode.get(b);
  let idx=null;
  if(a==="####"&&ib!=null)idx=ib;
  else if(b==="####"&&ia!=null)idx=ia;
  else if(ia!=null&&ib!=null)idx=(ia+ib)/2;
  else if(ia!=null)idx=ia+(ia===0?-0.5:0.5);
  else if(ib!=null)idx=ib+(ib===0?-0.5:0.5);
  if(idx==null)return null;
  idx=Math.max(-0.5,Math.min(n-0.5,idx));
  const {type,note:seatNote}=jrwestTypeName(r.displayType||r.type);
  const typeChange=String(r.typeChange||"")
   .replace(/「うれしート」[^\n]*\n?/,"").replace(/\n/g,"・");
  const nick=(Array.isArray(r.nickname)?r.nickname.join("・"):String(r.nickname||"")).normalize("NFKC");
  const notes=[nick,r.via?r.via+"経由":"",typeChange,seatNote].filter(Boolean).join("・");
  return{originOp:"jrwest",key:"jrwest_"+line.id+"_"+(r.no||idx),no:String(r.no||""),
   /* 線区により dest は文字列（播但・草津・きのくに・奈良等）か
      {text,code,line}。文字列形式でも行先を落とさない */
   type,dest:String(typeof r.dest==="string"?r.dest:(r.dest?.text||"")).replace(/^ＪＲ/,"JR"),
   destId:(typeof r.dest==="object"&&r.dest?.code)||"",destLineId:(typeof r.dest==="object"&&r.dest?.line)||"",
   delay:+r.delayMinutes||0,cars:r.numberOfCars||null,
   up:String(r.direction)==="0",posByLine:{[line.id]:idx},
   nickname:nick,note:notes,raw:r,stopsLoader:null};}).filter(Boolean);}
async function genFetchJrWest(op){
 const st=genEnsure(op),line=genLine(op);
 const [data,traffic]=await Promise.all([
  genFetchJson(API_BASE+"/jrwest/line/"+encodeURIComponent(line.id)),
  genFetchJson(API_BASE+"/jrwest/traffic/"+encodeURIComponent(line.area||"kinki"))
   .catch(()=>null)]);
 st.trains=jrWestTrainsForLine(line,data);
 const info=traffic?.lines?.[line.id];
 st.status=info?`${line.name}は${info.status||"遅延"}しています${info.cause?"（"+info.cause+"）":""}`:"";
 st.updated=genClock();}
const JRH_TYPES={"1":"特急","5":"特別快速","0":"特別快速","2":"快速","9":"区間快速",
 "8":"快速","3":"普通","6":"ライナー","7":"臨時","4":"北海道新幹線"};
const jrhDaiyaCache=new Map(); // senku -> Promise<trains[]>
function jrhDaiya(senku){
 if(!jrhDaiyaCache.has(senku)){
  jrhDaiyaCache.set(senku,genFetchJson(API_BASE+"/jrhokkaido/daiya/"+senku)
   .then(d=>d.today||[]).catch(()=>[]));}
 return jrhDaiyaCache.get(senku);}
async function genFetchJrHokkaido(op){
 const st=genEnsure(op),line=genLine(op);
 const data=await genFetchJson(API_BASE+"/jrhokkaido/line/"+encodeURIComponent(line.id));
 st.trains=(data.trains||[]).map(r=>{
  const idx=line.posMap?line.posMap[r.pos]:null;
  if(idx==null)return null;
  const senku=String(r.senku||"").padStart(2,"0");
  const t={originOp:"jrhokkaido",key:"jrh_"+line.id+"_"+(r.cbango||r.pos),
   no:String(r.cbango||""),type:JRH_TYPES[String(r.type)]||"普通",
   dest:JRH_EKI_NAMES[r.shuEkiKey]||r.shuEkiSimple||"",destId:r.shuEkiKey||"",
   delay:+r.chien||0,cars:r.ryosu||null,up:String(r.pos||"").endsWith("U"),
   posByLine:{[line.id]:idx},note:r.rinji?"臨時列車":"",raw:r};
  t.stopsLoader=async()=>{
   const daiya=await jrhDaiya(senku);
   const hit=daiya.find(x=>String(x.cbango)===String(r.cbango));
   if(!hit)return null;
   if(hit.name&&!/^[0-9]/.test(hit.name)){t.nickname=hit.name;t.note=hit.name;}
   return (hit.stations||[]).map(x=>({name:JRH_EKI_NAMES[x.key]||"",
    time:String(x.time||"").slice(0,5),passing:false})).filter(x=>x.name);};
  return t;}).filter(Boolean);
 st.status="";
 st.updated=genClock();}
function keihanRowIdx(lineId,row,destNum){
 /* 公式グリッドの行番号→ビュー内index（2026-12-21 公式HTMLで確定） */
 if(lineId==="main"){
  if(row>131)return null;
  return Math.max(0,Math.min(41,(row-1)/3));}
 if(lineId==="nakanoshima"){
  if(row>=121&&row<=131)return 19+(row-121)/3;
  if(row>=64&&row<=120)return (row-64)/3;
  return null;}
 if(lineId==="katano"){
  if(row<154)return null;
  return Math.max(0,Math.min(7,7-(row-154)/3));}
 if(lineId==="uji"){
  if(row<132||row>153)return null;
  return Math.max(0,Math.min(7,7-(row-132)/3));}
 return null;}
async function genFetchKeihan(op){
 const st=genEnsure(op);
 const data=await genFetchJson(API_BASE+"/keihan/position");
 const trains=[];
 for(const loc of data.locationObjects||[]){
  for(const r of loc.trainInfoObjects||[]){
   const row=+loc.locationRow;
   /* 実データの destStationNumber は数字のみ（"42"）。KH記号を補う
      （補わないと行先バッジが数字テキスト表示になる） */
   const destNum=/^\d+$/.test(String(r.destStationNumber||""))
    ?"KH"+String(r.destStationNumber).padStart(2,"0"):(r.destStationNumber||"");
   const destNo=parseInt(String(destNum).replace(/\D/g,""),10);
   const posByLine={};
   /* 終端付近（row121-131）は中之島線行きか本線かを
      行先番号（KH51-54）で判定する */
   const branchDest=destNo>=51&&destNo<=54;
   for(const lid of["main","nakanoshima","katano","uji"]){
    if(row>=121&&row<=131){
     if(lid==="nakanoshima"&&!branchDest)continue;
     if(lid==="main"&&branchDest)continue;}
    const idx=keihanRowIdx(lid,row,destNum);
    if(idx!=null)posByLine[lid]=idx;}
   if(!Object.keys(posByLine).length)continue;
   const wdf=String(r.wdfBlockNo||"");
   const t={originOp:"keihan",key:"keihan_"+(r.trainNumber||wdf),
    no:String(r.trainNumber||""),type:r.trainTypeJp||"普通",
    dest:r.destStationNameJp||"",destId:destNum,destNum,
    delay:parseInt(r.delayMinutes||"0",10)||0,
    cars:parseInt(r.carsOfTrain||"",10)||null,
    up:String(loc.trainDirection)==="0",posByLine,note:"",raw:r};
   t.stopsLoader=async()=>{
    if(!wdf)return null;
    const d=await genFetchJson(API_BASE+"/keihan/stops?wdf="+encodeURIComponent(wdf));
    return (d.stops||[]).map(x=>({name:x.name,num:x.num,numScope:"keihan",
     time:/^\d{2}:\d{2}$/.test(x.time)?x.time:"",
     passing:x.time==="99:99"})).filter(x=>x.name);};
   trains.push(t);}}
 st.trains=trains;
 st.status="";
 st.updated=genClock();}
async function genFetchMeitetsu(op){
 const st=genEnsure(op),line=genLine(op);
 const data=await genFetchJson(API_BASE+"/meitetsu/line/"+encodeURIComponent(line.id));
 const idxById=new Map(line.stations.map((s,i)=>[String(s[0]),i]));
 st.trains=(data.trains||[]).map((r,i)=>{
  const ia=idxById.get(String(r.from)),ib=r.to?idxById.get(String(r.to)):null;
  let idx=null;
  if(ia!=null&&ib!=null)idx=(ia+ib)/2;
  else if(ia!=null)idx=ia;
  if(idx==null)return null;
  const type=String(r.type||"普通").normalize("NFKC");
  const t={originOp:"meitetsu",key:"meitetsu_"+line.id+"_"+i+"_"+r.from,
   no:"",type,dest:r.dest||"",destNum:r.destNum||"",
   delay:+r.delay||0,cars:null,up:r.dir===2,posByLine:{[line.id]:idx},
   note:r.route&&r.route!==line.name?r.route:"",raw:r};
  t.stopsLoader=async()=>(r.stops||[]).map(x=>({name:x.name,num:x.num,
   numScope:"meitetsu",time:x.dep||x.arr||"",plan:x.dep||x.arr||"",
   passing:false})).filter(x=>x.name);
  return t;}).filter(Boolean);
 st.status="";
 st.updated=data.time?data.time+":00":genClock();}
const KINTETSU_TYPES={"01":"普通","02":"区間準急","03":"準急","04":"区間急行",
 "05":"急行","06":"快速急行","08":"区間快速急行","09":"貸切"};
const KINTETSU_DEST={"奈良":"近鉄奈良","西大寺":"大和西大寺","難波":"大阪難波",
 "上本町":"大阪上本町","阿部野橋":"大阪阿部野橋","名古屋":"近鉄名古屋",
 "四日市":"近鉄四日市","御所":"近鉄御所","郡山":"近鉄郡山","丹波橋":"近鉄丹波橋",
 "八田":"近鉄八田","蟹江":"近鉄蟹江","弥富":"近鉄弥富","尼崎":"阪神尼崎","三宮":"阪神神戸三宮",
 "神戸三宮":"阪神神戸三宮","奈良線":"近鉄奈良"};
const KINTETSU_TYPE_EXPAND={"区急":"区間急行","区準":"区間準急","快急":"快速急行",
 "準急":"準急","急行":"急行","特急":"特急","普通":"普通","貸切":"貸切"};
const KINTETSU_THROUGH_STOP_NUM={"阪神尼崎":["HS09","hanshin"],
 "阪神神戸三宮":["HS32","hanshin"],"尼崎":["HS09","hanshin"],
 "神戸三宮":["HS32","hanshin"],"国際会館":["K01","kyoto-subway-k"],
 "松ヶ崎":["K02","kyoto-subway-k"],"北山":["K03","kyoto-subway-k"],"学研奈良登美ヶ丘":["C30","keihanna"],
 "白庭台":["C29","keihanna"],"菜畑":["C28","keihanna"],"生駒":["C27","keihanna"],
 "新石切":["C26","keihanna"],"吉田":["C25","keihanna"],"荒本":["C24","keihanna"]};
let kintetsuStopNumCache=null;
function kintetsuStopNum(name){
 /* GEN_DATA.kintetsu は冒頭で OTHER_DATA.kintetsu を割り当て済み。
    近鉄線内の駅は自社記号を優先する（生駒はけいはんな線C27ではなく
    奈良線A17。直通先記号は近鉄線内に無い駅だけに使う） */
 if(!kintetsuStopNumCache){
  kintetsuStopNumCache=new Map();
  for(const l of GEN_DATA.kintetsu||[])
   for(const st of l.stations)
    if(st[1]&&!kintetsuStopNumCache.has(st[2]))
     kintetsuStopNumCache.set(st[2],[st[1],st[5]||l.numScope||"kintetsu"]);}
 return kintetsuStopNumCache.get(name)
  ||KINTETSU_THROUGH_STOP_NUM[name]||null;}
async function genFetchKintetsu(op){
 const st=genEnsure(op),line=genLine(op);
 const data=await genFetchJson(API_BASE+"/kintetsu/line/"+encodeURIComponent(line.id));
 const n=line.stations.length;
 st.trains=(data.trains||[]).map((r,i)=>{
  /* 公式cellは駅リスト順（末尾が上り終点）。ビューは上り終点を先頭に配置 */
  const idx=(n-1)-(r.cell-1)/2;
  if(idx<-0.5||idx>n-0.5)return null;
  const img=String(r.typeImg||"");
  const type=r.type?(KINTETSU_TYPE_EXPAND[r.type]||r.type)
   :img.startsWith("ex_")?"特急"
   :(KINTETSU_TYPES[img.replace(/^tr_[rl]_/,"")]||"普通");
  const dest=KINTETSU_DEST[r.dest]||r.dest||"";
  const t={originOp:"kintetsu",key:"kintetsu_"+line.id+"_"+(r.no||i)+"_"+r.cell,
   no:String(r.no||""),type,dest,destNum:r.destNum||"",
   destNumScope:!r.destNum?"":/^HS/.test(r.destNum)?"hanshin"
    :/^C(2[4-9]|30)$/.test(r.destNum)?"keihanna"
    :/^K0[1-3]$/.test(r.destNum)?"kyoto-subway-k":"kintetsu",
   delay:Math.floor((+r.delaySec||0)/60),cars:r.cars||null,
   up:!!r.up,posByLine:{[line.id]:idx},
   nickname:r.nickname||"",note:r.nickname||"",raw:r,stopsLoader:null};
  if(r.stopParams){
   const params=r.stopParams;
   t.stopsLoader=async()=>{
    const q=new URLSearchParams(params);
    const d=await genFetchJson(API_BASE+"/kintetsu/stops?"+q);
    const sections=d.sections||[];
    const out=[];
    for(const sec of sections)
     for(const x of sec.stations||[]){
      const nm=stripPrefecture(x.name||"");
      const hit=kintetsuStopNum(nm);
      out.push({name:nm,num:hit?hit[0]:"",numScope:hit?hit[1]:"",
       time:x.estimated_arr_time||x.arr_time||"",
       plan:x.estimated_arr_time&&x.estimated_arr_time!==x.arr_time?(x.arr_time||""):"",
       passing:false});}
    return out.length?out:null;};}
  return t;})
  .filter(Boolean);
 st.status="";
 st.updated=data.time?String(data.time).slice(11)+":00":genClock();}

async function genFetchOsakaMetro(op){
 const st=genEnsure(op),line=genLine(op);
 const [data,info]=await Promise.all([
  genFetchJson(API_BASE+"/osakametro/line/"+encodeURIComponent(line.routeCode)),
  genFetchJson(API_BASE+"/osakametro/operation/"+encodeURIComponent(line.routeCode))
   .catch(()=>null)]);
 st.trains=osakaMetroTrains(line,data);
 /* 運行情報は直近3時間以内の最新メッセージだけをバナーに出す（古い履歴を出さない） */
 const latest=(info?.operationInfoList||[])[0];
 let status="";
 if(latest?.message&&/^\d{14}$/.test(String(latest.fileCreatedTime||""))){
  const t=String(latest.fileCreatedTime);
  const at=new Date(+t.slice(0,4),+t.slice(4,6)-1,+t.slice(6,8),
   +t.slice(8,10),+t.slice(10,12),+t.slice(12,14)).getTime();
  if(Date.now()-at<3*3600*1000)status=latest.message;}
 st.status=status;
 st.updated=genClock();}
async function genFetchNishitetsu(op){
 const st=genEnsure(op),line=genLine(op);
 const data=await genFetchJson(API_BASE+"/nishitetsu/position");
 st.trains=nishitetsuTrains(line,data,data.stopPatterns||{});
 st.status="";
 const t=String(data.time||"");
 st.updated=/^\d{14}$/.test(t)?t.slice(8,10)+":"+t.slice(10,12)+":"+t.slice(12,14):genClock();}
const SHINKANSEN_STATIONS=[["1","東京"],["2","品川"],["3","新横浜"],["4","小田原"],
 ["5","熱海"],["6","三島"],["32","新富士"],["7","静岡"],["33","掛川"],["8","浜松"],
 ["9","豊橋"],["34","三河安城"],["10","名古屋"],["11","岐阜羽島"],["12","米原"],
 ["13","京都"],["15","新大阪"],["16","新神戸"],["17","西明石"],["18","姫路"],
 ["19","相生"],["20","岡山"],["21","新倉敷"],["22","福山"],["35","新尾道"],["23","三原"],
 ["41","東広島"],["24","広島"],["25","新岩国"],["26","徳山"],["27","新山口"],
 ["42","厚狭"],["28","新下関"],["29","小倉"],["30","博多"]];
const SHINKANSEN_TRAIN_NAMES={"1":"ひかり","2":"こだま","6":"のぞみ",
 "10":"みずほ","11":"さくら","12":"つばめ"};
function shinkansenStationName(code){
 const hit=SHINKANSEN_STATIONS.find(x=>x[0]===String(code));return hit?hit[1]:"";}
function shinkansenMinToTime(m){
 return m==null?"":String(Math.floor(m/60)%24).padStart(2,"0")+":"+
  String(m%60).padStart(2,"0");}
async function shinkansenFile(file){
 return genFetchJson(API_BASE+"/shinkansen/file?file="+encodeURIComponent(file));}
/* カード・発車案内・詳細で行先を一致させるため、位置取得時点で
   train_info の terminalStation を行先に入れる（詳細と同じ出典）。
   列車ごとにキャッシュし、再取得では引かない。 */
const shinkansenDestCache=new Map();
async function shinkansenFillDest(trains){
 await Promise.all(trains.map(async t=>{
  const k=t.raw.train+"_"+Number(t.no);
  if(!shinkansenDestCache.has(k)){
   try{
    const d=await shinkansenFile("train_info_"+t.raw.train+"_"+Number(t.no));
    const tr=(d.trainInfo?.trains||[])[0];
    shinkansenDestCache.set(k,tr?{
     dest:shinkansenStationName(tr.terminalStation?.station),
     fromName:shinkansenStationName(tr.startingStation?.station)}:null);
   }catch(e){shinkansenDestCache.set(k,null);}}
  const hit=shinkansenDestCache.get(k);
  if(hit&&hit.dest){t.dest=hit.dest;t.fromName=hit.fromName||"";}}));}
function shinkansenStopsLoader(trainCode,trainNumber,trainObj){
 return async()=>{
  const d=await shinkansenFile("train_info_"+trainCode+"_"+Number(trainNumber));
  const tr=(d.trainInfo?.trains||[])[0];if(!tr)return [];
  if(trainObj){
   trainObj.dest=shinkansenStationName(tr.terminalStation?.station)||trainObj.dest;
   trainObj.fromName=shinkansenStationName(tr.startingStation?.station)||"";}
  return (tr.stations||[]).map(x=>({name:shinkansenStationName(x.station),
   passing:x.arrivalTime==null&&x.departureTime==null,
   time:shinkansenMinToTime(x.departureTime??x.arrivalTime),
   plan:shinkansenMinToTime(x.departureTime??x.arrivalTime)})).filter(x=>x.name);};}
async function genFetchShinkansen(st){
 const d=await shinkansenFile("train_location_info");
 const info=d.trainLocationInfo||{};
 const idxByCode={};SHINKANSEN_STATIONS.forEach((x,i)=>idxByCode[x[0]]=i);
 const trains=[];
 for(const[bound,up]of[["1",true],["2",false]]){
  for(const sec of["atStation","betweenStation"]){
   for(const entry of info[sec]?.bounds?.[bound]||[]){
    const base=idxByCode[entry.station];if(base==null)continue;
    for(const r of entry.trains||[]){
     const name=SHINKANSEN_TRAIN_NAMES[r.train];if(!name)continue;
     const idx=sec==="atStation"?base:base+(up?-0.5:0.5);
     const t={originOp:"jrcentral",key:"sk_"+r.train+"_"+r.trainNumber+"_"+bound,
      no:String(r.trainNumber),type:name,dest:"",delay:+r.delay||0,cars:null,
      up,posByLine:{shinkansen:idx},platform:r.track?String(r.track):"",
      nickname:name+r.trainNumber+"号",note:name+r.trainNumber+"号",raw:r};
     t.stopsLoader=shinkansenStopsLoader(r.train,r.trainNumber,t);
     trains.push(t);}}}}
 await shinkansenFillDest(trains).catch(()=>{});
 st.trains=[...st.trains,...trains];
 try{
  const sv=await shinkansenFile("service_status");
  const rows=sv.serviceStatusInfo?.data||[];
  const texts=rows.map(x=>x.text||x.message||x.title||"").filter(Boolean);
  if(texts.length)st.status=texts.join("\n");
 }catch(e){/* 運行情報取得失敗は位置表示を止めない */}}
async function genFetchJrCentral(op){
 const st=genEnsure(op);
 const data=await genFetchJson(API_BASE+"/jrcentral/position");
 st.trains=genLines(op).flatMap(line=>jrCentralTrains(line,data));
 st.status="";
 await genFetchShinkansen(st).catch(()=>{
  st.status="東海道・山陽新幹線の列車位置を取得できませんでした。";});
 const t=String(data.time||"");
 st.updated=/^\d{14}$/.test(t)?t.slice(8,10)+":"+t.slice(10,12)+":"+t.slice(12,14):genClock();}
async function genFetchJrShikoku(op){
 const st=genEnsure(op);
 const data=await genFetchJson(API_BASE+"/jrshikoku/position");
 st.trains=genLines(op).flatMap(line=>jrShikokuTrains(line,data));
 st.status="";
 st.updated=data.time?String(data.time).slice(11):genClock();}
/* どこトレ在線データに両数は無く、列車別時刻表（詳細）でだけ取れる
   （2026-12-26実測: 鶴見線3両・南武支線2両・日光線3両）。
   東急と同じく表示中線区の列車だけ非同期で補い、線区＋列車番号で
   キャッシュして次回更新でも引き継ぐ。失敗時は5分間再試行しない。 */
const dokoCarsCache=new Map(); // 日付|線区|列車番号 -> {cars,at}
async function genEnrichDokoCars(op){
 const st=genEnsure(op),token=++st.enrichToken;
 const line=genLine(op);
 const targets=st.trains.filter(t=>!t.cars&&t.no&&t.posByLine[line.id]!=null
  &&!(dokoCarsCache.get(carsCacheDay()+"|"+line.id+"|"+t.no)?.at>Date.now()-5*60*1000
   &&!dokoCarsCache.get(carsCacheDay()+"|"+line.id+"|"+t.no)?.cars));
 if(!targets.length)return;
 for(let i=0;i<targets.length;i+=8){
  await Promise.all(targets.slice(i,i+8).map(async t=>{
   await genLoadStops(op,t,line).catch(()=>null);
   dokoCarsCache.set(carsCacheDay()+"|"+line.id+"|"+t.no,
    {cars:t.cars||null,at:Date.now()});}));
  if(st.enrichToken!==token)return;
  if(operator===op)renderAll(true);}}
async function genFetchJrDoko(op){
 const st=genEnsure(op);
 const results=await Promise.all(genLines(op).map(async line=>{
  try{
   const trains=jrDokoTrains(line,await genFetchJson(API_BASE+"/jrdoko/trainstatus/"+line.id));
   for(const t of trains){
    if(!t.no)continue;
    t.cars=dokoCarsCache.get(carsCacheDay()+"|"+line.id+"|"+t.no)?.cars||null;
    /* どこトレ公式列車別時刻表で停車駅・時刻を引けるようにする */
    t.stopsLoader=async()=>{
     const d=await genFetchJson(
      `${API_BASE}/jrdoko/train/${line.id}/${encodeURIComponent(t.no)}`);
     if(d.type)t.type=jrDokoTypeName(d.trainType,d.expressCode);
     if(d.cars)t.cars=d.cars;
     if(d.dest&&!t.dest)t.dest=d.dest;
     if(d.from&&!t.fromName)t.fromName=d.from;
     return (d.stops||[]).map(x=>({name:x.name,time:x.time||"",
      plan:x.plan||"",passing:!!x.passing}));};}
   return trains;}
  catch(e){return[];}}));
 st.trains=results.flat();st.status="";st.updated=genClock();
 genEnrichDokoCars(op);}
async function genFetchHankyu(op){
 const st=genEnsure(op);
 const results=await Promise.all([1,2,3,4,5,6,7,8,9,10].map(async id=>{
  try{return[id,await genFetchJson(API_BASE+"/hankyu/positions/"+id)];}
  catch(e){return[id,null];}}));
 const byPos={};let ok=0;
 for(const[id,d]of results)if(d){byPos[id]=d;ok++;}
 if(!ok)throw new Error("阪急の列車位置を取得できませんでした");
 st.trains=hankyuTrains(byPos,async(posLine,operationNumber,destId)=>
  genFetchJson(API_BASE+"/hankyu/detail?line="+posLine+"&op="+
   encodeURIComponent(operationNumber)+"&dest="+encodeURIComponent(destId)));
 st.status=ok<10?"一部の路線の列車位置を取得できませんでした。":"";
 st.updated=genClock();}
async function genFetchHanshin(op){
 const st=genEnsure(op);
 const data=await genFetchJson(API_BASE+"/hanshin/traffic");
 st.trains=hanshinTrains(data);
 st.status="";
 st.updated=data.up?String(data.up).slice(-5):genClock();}
let nankaiSchedule={nankai:1,koya:1};
async function genFetchNankai(op){
 const st=genEnsure(op);
 const data=await genFetchJson(API_BASE+"/nankai/trains");
 nankaiSchedule={nankai:data.nankai_schedule_types||1,
  koya:data.koya_schedule_types||1};
 const baseTime={1:data.nankai_update_time,2:data.koya_update_time};
 st.trains=nankaiTrains(data,async(diaKind,trainNumber,delay)=>{
  const iface=diaKind===2?nankaiSchedule.koya:nankaiSchedule.nankai;
  let bt=baseTime[diaKind]||genClock();
  if(delay){const[h,m,sec]=String(bt).split(":").map(Number);
   const d=new Date();d.setHours(h||0,(m||0)-delay,sec||0);
   bt=[d.getHours(),d.getMinutes(),d.getSeconds()]
    .map(x=>String(x).padStart(2,"0")).join(":");}
  return genFetchJson(API_BASE+"/nankai/diagram/train?dia_kind="+diaKind+
   "&interface_no="+iface+"&base_time="+encodeURIComponent(bt)+
   "&train_number="+encodeURIComponent(trainNumber));});
 st.status="";
 st.updated=data.nankai_update_time||genClock();}
async function genFetchExtra(op){
 const st=genEnsure(op);
 if(op==="enoden"){
  const data=await genFetchJson(API_BASE+"/enoden/trains");
  st.trains=enodenTrains(data);st.status="";st.updated=genClock();}
 else if(op==="sakura"){
  const [data,info]=await Promise.all([
   genFetchJson("https://api-public.odpt.org/api/v4/odpt:Train?odpt:railway=odpt.Railway:Toei.Arakawa"),
   genFetchJson("https://api-public.odpt.org/api/v4/odpt:TrainInformation?odpt:operator=odpt.Operator:Toei").catch(()=>[])]);
  st.trains=sakuraTrains(data);
  const arakawa=(Array.isArray(info)?info:[]).find(x=>
   String(x["odpt:railway"]||"").includes("Arakawa"));
  const text=arakawa?.["odpt:trainInformationText"]?.ja||"";
  st.status=/遅延|運休|見合わせ|ダイヤ/.test(text)&&!/遅延はありません|平常/.test(text)?text:"";
  st.updated=genClock();}
 else if(op==="igr"){
  const data=await genFetchJson(API_BASE+"/igr/trains");
  st.trains=igrTrains(data);st.status="";
  st.updated=String(data.filedate||"").slice(-9,-3)||genClock();}
 else if(op==="aoimori"){
  const data=await genFetchJson(API_BASE+"/aoimori/trains");
  st.trains=aoimoriTrains(data);st.status="";st.updated=genClock();}
 else if(op==="irishikawa"){
  const data=await genFetchJson(API_BASE+"/irishikawa/trains");
  st.trains=irTrains(data);st.status="";st.updated=genClock();}
 else if(op==="ainokaze"){
  /* キャッシュバスター必須（付けないとCDNキャッシュで古くなる実測） */
  const data=await genFetchJson(
   "https://trafficinfo.ainokaze.co.jp/api/json/train.json?t="+Date.now());
  st.trains=ainokazeTrains(data);st.status="";st.updated=genClock();}
 else if(op==="hapiline"){
  const data=await genFetchJson(API_BASE+"/hapiline/trains");
  st.trains=hapilineTrains(data);st.status="";st.updated=genClock();}
 else if(op==="tokimeki"){
  const post=async type=>{
   const r=await fetch(
    "https://tokitetsu-timetable.azurewebsites.net/api/trains/CurrentTrainsFromSignal",
    {method:"POST",headers:{"Content-Type":"application/json"},
     body:JSON.stringify({type})});
   if(!r.ok)throw new Error("API "+r.status);return r.json();};
  const [hisui,haneuma]=await Promise.all([post("hisui"),post("haneuma")]);
  st.trains=[...tokimekiTrains("hisui",hisui),
   ...tokimekiTrains("haneuma",haneuma)];
  st.status="";st.updated=genClock();}
 else if(op==="utsunomiya"){
  const base="https://miyarail.busyohou.jp/api/v1/busstop/";
  const operating=await genFetchJson(base+"operating_bus/");
  const rids=[...new Set((operating||[]).map(x=>x.RouteId).filter(Boolean))];
  const [routes,buses]=await Promise.all([
   Promise.all(rids.map(rid=>genFetchJson(base+"route_maps/?rid="+rid)
    .catch(()=>null))),
   Promise.all(rids.map(rid=>genFetchJson(base+"bus_maps/?rid="+rid)
    .catch(()=>null)))]);
  st.trains=utsunomiyaTrains(routes,buses);st.status="";st.updated=genClock();}
 else if(op==="hakodate"){
  const base="https://api-public.odpt.org/api/v4/gtfs/realtime/odpt_HakodateCity_Alllines_";
  const [vp,tu]=await Promise.all([genFetchPb(base+"vehicle"),
   genFetchPb(base+"trip_update").catch(()=>null)]);
  st.trains=hakodateTrains(vp,tu);st.status="";st.updated=genClock();}
 else if(op==="toyama"||op==="manyo"){
  const vp=await genFetchPb(API_BASE+"/gtfsrt/"+op);
  st.trains=op==="toyama"?toyamaTrains(vp):manyoTrains(vp);
  st.status="";st.updated=genClock();}
 else if(op==="toyohashi"){
  const data=await genFetchJson(API_BASE+"/toyohashi/trains");
  st.trains=toyohashiTrains(data);st.status="";st.updated=genClock();}
 else if(op==="aikan"){
  const data=await genFetchJson(API_BASE+"/aikan/trains");
  st.trains=aikanTrains(data);st.status="";st.updated=genClock();}}
async function genFetchPb(url){
 const ctl=new AbortController();
 const timer=setTimeout(()=>ctl.abort(),10000);
 try{
  const r=await fetch(url,{signal:ctl.signal});
  if(!r.ok)throw new Error("API "+r.status);
  return decodeGtfsRt(await r.arrayBuffer());
 }finally{clearTimeout(timer);}}
async function refreshGen(op){
 const st=genEnsure(op);
 const prevTrains=st.trains;
 st.stopsCache.clear();st.depCache.clear();
 if(op==="seibu")await genFetchSeibu(op);
 else if(op==="keisei")await genFetchKeisei(op);
 else if(op==="keikyu")await genFetchKeikyu(op);
 else if(op==="tx")await genFetchTx(op);
 else if(op==="yokohama")await genFetchYokohama(op);
 else if(op==="metro")await genFetchMetro(op);
 else if(op==="tokyu")await genFetchTokyu(op);
 else if(op==="tobu")await genFetchTobu(op);
 else if(op==="jrwest")await genFetchJrWest(op);
 else if(op==="jrhokkaido")await genFetchJrHokkaido(op);
 else if(op==="keihan")await genFetchKeihan(op);
 else if(op==="meitetsu")await genFetchMeitetsu(op);
 else if(op==="kintetsu")await genFetchKintetsu(op);
 else if(op==="osakametro")await genFetchOsakaMetro(op);
 else if(op==="nishitetsu")await genFetchNishitetsu(op);
 else if(op==="jrcentral")await genFetchJrCentral(op);
 else if(op==="jrshikoku")await genFetchJrShikoku(op);
 else if(op==="jrdoko")await genFetchJrDoko(op);
 else if(op==="hankyu")await genFetchHankyu(op);
 else if(op==="hanshin")await genFetchHanshin(op);
 else if(op==="nankai")await genFetchNankai(op);
 else if(["enoden","sakura","igr","aoimori","irishikawa","ainokaze","tokimeki","utsunomiya","hakodate","toyama","manyo","toyohashi","aikan"].includes(op))await genFetchExtra(op);
 if(op!=="metro")st.error="";
 /* 直通ビュー表示中は相手会社の列車も取り込む */
 if(op!=="metro"){
  const line=genLine(op);
  if(line.partners&&line.partners.length){
   const r=await fetchViewPartnerTrains(line)
    .catch(()=>({trains:[],failed:true,
     failedOps:(line.partners||[]).map(x=>x.op)}));
   st.trains=[...st.trains,
    ...retainFailedPartnerTrains(prevTrains,r.trains,r.failedOps,line.id)];
   if(r.failed)st.status=(st.status?st.status+" ":"")+"直通先の列車位置の一部を取得できませんでした。";}}}
/* ---- 共通描画 ---- */
function genLineChips(op){
 if(genLines(op).length<2)return"";
 const line=genLine(op);
 return `<button class="operator-bar" data-gen-lines aria-label="路線を変更する"><span class="operator-bar-name">${esc(genLineDispName(op,line))}</span><span class="operator-bar-action">変更</span>${icon("chevron_right",16)}</button>`;}
function genBanner(op){
 const st=genEnsure(op);
 if(st.error)return`<button class="banner yellow" data-gen-banner>${esc(st.error)}</button>`;
 if(st.status)return`<button class="banner yellow" data-gen-banner>運行情報あり</button>`;
 return"";}
function bindGenCommon(op,pane){
 bindOperatorSwitch(pane);
 pane.querySelectorAll("[data-gen-lines]").forEach(b=>b.onclick=()=>showLines());
 const bb=pane.querySelector("[data-gen-banner]");
 if(bb)bb.onclick=()=>{
  const st=genEnsure(op),link=GEN_META[op].links[0];
  openDialog(`<div class="dialog-head"><h2>運行情報</h2></div>
   <div class="dialog-body" style="white-space:pre-wrap">${esc(st.error||st.status||"詳細情報はありません。")}</div>
   <div class="dialog-actions">${link?`<button class="btn-text" onclick="window.open('${link[1]}','_blank','noopener')">公式サイトで見る</button>`:""}<button class="btn-text" onclick="closeDialog()">閉じる</button></div>`);};}
function genApproaching(op,line,stIdx,dir){
 const st=genEnsure(op),wantUp=dir==="up";
 return st.trains.map(t=>({t,idx:genTrainIdx(t,line)}))
  .filter(x=>x.idx!=null&&x.t.up===wantUp)
  .filter(x=>wantUp?x.idx>=stIdx-0.01:x.idx<=stIdx+0.01)
  .filter(x=>x.t.destIdx!==stIdx&&formalDest(x.t.dest)!==line.stations[stIdx][2])
  /* 行先が選択方面と反対側にある列車は混入させない（方面監査） */
  .filter(x=>{
   const di=x.t.destIdx!=null?x.t.destIdx:genStationIdxByName(line,x.t.dest);
   if(di==null)return true;
   return wantUp?di<stIdx:di>stIdx;})
  /* 直通系統では分岐先へ行く列車（この駅に来ない列車）を除く */
  .filter(x=>{
   if(x.t.routeEndIdx==null)return true;
   if(wantUp?stIdx<x.t.routeEndIdx-0.51:stIdx>x.t.routeEndIdx+0.51)return false;
   /* 分岐駅で系統を離れる列車は、その駅の直通方面には出さない
      （行先がその駅自体の場合と、画面端の先へ行く場合は除く） */
   const atExit=Math.abs(stIdx-x.t.routeEndIdx)<0.51;
   const exitInterior=x.t.routeEndIdx>0.51&&x.t.routeEndIdx<line.stations.length-1.51;
   return !(atExit&&exitInterior&&x.t.destIdx!==stIdx);})
  /* 優等通過駅にその優等を出さない。列車別停車駅が取れる事業者
     （阪神・西鉄・Osaka Metro等）は従来の取得後判定に任せ、停車駅が
     無い／条件付きの東武・JR西・近鉄だけ保持パターンで同期フィルタする。
     パターンが無い種別（特急・ライナー等）はフィルタしない（未整備）。 */
  .filter(x=>{
   if(x.t.stopsLoader&&!["tobu","jrwest","kintetsu"].includes(trainOriginOp(x.t,op)))
    return true;
   return !patternPassesStation(op,x.t,line,stIdx);})
  .sort((a,b)=>wantUp?a.idx-b.idx:b.idx-a.idx)
  .slice(0,40);}
/* ===== 時刻表補完（始発・未出発列車） =====
   在線列車だけでは40本に届かない事業者で、駅時刻表から未出発列車を足す。
   Worker中継が必要なものは worker.js の時刻表ルートを使う（デプロイは親）。
   補完列車は depTime 付きで合流し、時刻順に並べ替える。 */
const timetableSupplementCache=new Map();
/* 補完キャッシュの同期参照。情報更新のたびに初回描画が在線列車のみに
   なり、補完列車が消えて再表示されるのを防ぐため、取得済み補完
   （当バケット／前バケット）を初回描画へ同期的に合流させる。
   過ぎた時刻の補完は落とす（古い補完で発車済み列車を出さない）。 */
function supplementCacheKey(op,line,station,dir,bucket){
 const stationName=station[2]||station[1]||"";
 return [op,line.id,stationName,dir,timetableTarget(),bucket].join("|");}
function freshSupplementEntries(entries){
 if(!entries||!entries.length)return entries||[];
 const now=jrNowMin();
 const out=entries.filter(e=>genTimeMin(e.time)!=null&&genTimeMin(e.time)>=now-2);
 out.past=entries.past;out.exhaustive=entries.exhaustive;return out;}
function peekTimetableSupplement(op,line,station,dir){
 const bucket=supplementBucket();
 for(const b of [bucket,bucket-1]){
  const hit=timetableSupplementCache.get(supplementCacheKey(op,line,station,dir,b));
  if(hit&&hit.length)return freshSupplementEntries(hit);}
 return [];}
function timetableTarget(){
 const d=new Date(Date.now()+9*3600*1000).getUTCDay();
 return (d===0||d===6)?"holiday":"weekday";}
function timetableDw(){
 const d=new Date(Date.now()+9*3600*1000).getUTCDay();
 return d===6?"1":d===0?"2":"0";}
function validClockTime(t){
 const m=String(t||"").match(/^(\d{1,2}):(\d{2})$/);
 return !!m&&+m[1]<=27&&+m[2]<=59;}
function futureTimetableEntries(entries,stationName){
 const now=jrNowMin();
 return (entries||[]).map(e=>({...e,dest:formalDest(e.dest||"")}))
  .filter(e=>validClockTime(e.time)&&genTimeMin(e.time)>=now-2)
  .filter(e=>!stationName||formalDest(e.dest)!==formalDest(stationName))
  .sort((a,b)=>genTimeMin(a.time)-genTimeMin(b.time));}
function parseNavitimeTimetable(json,padNo){
 const out=[];
 for(const tt of json?.timetables||[]){
  for(const hour of tt.operations||[]){
   for(const op of hour.minutes||[]){
    const destRaw=(op.destinations||[]).map(d=>d.name).join("／");
    const dest=destRaw.replace(/〔[^〕]*〕/g,"").replace("笹塚","笹塚");
    const change=destRaw.match(/〔([^〕]*)〕/)?.[1]||"";
    out.push({time:String(op.time||"").slice(11,16),type:normalizeTypeName(op.type),
     dest,no:padNo&&/^\d+$/.test(String(op.train_no||""))?String(op.train_no).padStart(4,"0"):String(op.train_no||""),platform:String(op.platform||"").replace(/[０-９]/g,c=>String.fromCharCode(c.charCodeAt(0)-0xfee0)),
     fromName:op.is_departure?"__START__":"",guide:change?`${change}。`:""});}}}
 return out;}
/* メトロ/都営駅時刻表の方向選択。方向名は画面終端駅名と一致しないことが多い
   （直通画面では終端が小田原・中央林間・東武動物公園等、方向名は代々木上原・
   渋谷等）。画面(line/stIdx/dir)を渡し、方向名の構成駅が進行方向前方にある
   アイテムを採用する。同方向に複数アイテム（綾瀬の北綾瀬/我孫子、都庁前の
   練馬・光が丘/飯田橋・両国等）はマージする。構成駅が画面外の場合は、
   その駅と選択駅を含む基礎路線の駅順と画面の向きの対応で判定し、
   対応が証明できないもの（中野坂上の方南町等）は採用しない。 */
function metroDirComponents(dirNames){
 return (dirNames||[]).flatMap(n=>String(n||"").split(/[・／/]/))
  .map(x=>x.replace(/[（(][^）)]*[）)]/g,"").replace(/方面$/,"").trim())
  .filter(Boolean);}
function oedoStationNum(name){
 const l=TOEI_LINES.find(x=>x.id===1);
 const hit=l.stations.find(x=>genNormName(x[1])===genNormName(name));
 return hit?parseInt(hit[0].slice(1),10):null;}
function metroBaseDirectionSign(comp,stationName,line,stIdx){
 /* 構成駅が画面外: 選択駅と構成駅を含む基礎路線を探し、基礎路線での
    向き（添字増減）が画面のどちらの向きに対応するか、共通駅の並びで決める。
    共通駅が選択駅だけの場合は対応を証明できないため null。 */
 const pools=[];
 for(const op of Object.keys(GEN_DATA||{})){
  if(!Array.isArray(GEN_DATA[op]))continue;
  for(const l of GEN_DATA[op])if(l&&Array.isArray(l.stations))
   pools.push(l.stations.map(x=>x[2]));}
 for(const l of TOEI_LINES)pools.push(l.stations.map(x=>x[1]));
 if(typeof JR_SCREENS!=="undefined")
  for(const scr of Object.values(JR_SCREENS))
   if(scr&&Array.isArray(scr.stations))pools.push(scr.stations.map(x=>x[1]));
 for(const names of pools){
  const ci=names.findIndex(n=>genNormName(n)===genNormName(comp));
  const si=names.findIndex(n=>genNormName(n)===genNormName(stationName));
  if(ci<0||si<0||ci===si)continue;
  const common=names.map((n,i)=>({n,i,screen:genStationIdxByName(line,n)}))
   .filter(x=>x.screen!=null);
  if(common.length<2)continue;
  const sorted=[...common].sort((a,b)=>a.i-b.i);
  const screenAsc=sorted.every((x,i)=>i===0||x.screen>sorted[i-1].screen);
  const screenDesc=sorted.every((x,i)=>i===0||x.screen<sorted[i-1].screen);
  if(!screenAsc&&!screenDesc)continue;
  const baseSign=ci>si?1:-1;
  return screenAsc?baseSign:-baseSign;}
 return null;}
function metroDirectionAdopt(dirNames,ctx){
 if(!ctx||!ctx.line||ctx.stIdx==null||ctx.stIdx<0)return true;
 const comps=metroDirComponents(dirNames);
 if(!comps.length)return false;
 const want=ctx.dir==="up"?-1:1;
 /* 大江戸線は環状部で画面添字と進行方向が一致しない区間があるため
    駅番号の循環順序で判定する（番号増加=画面down、減少=画面up。
    環状部E01-E28は循環、支線E29-E38は通常の大小）。 */
 if(/^E\d{2}$/.test(ctx.numbering||"")){
  const n=parseInt(ctx.numbering.slice(1),10);
  for(const c of comps){
   const m=oedoStationNum(c);
   if(m==null||m===n)continue;
   let diff=m-n;
   if(n<=28&&m<=28)diff=((diff+14)%28+28)%28-14;
   if(diff!==0)return Math.sign(diff)===want;}
  return false;}
 const signs=[];
 for(const c of comps){
  const idx=genStationIdxByName(ctx.line,c);
  if(idx!=null&&idx!==ctx.stIdx){signs.push(Math.sign(idx-ctx.stIdx));continue;}
  if(idx===ctx.stIdx)continue;
  const bs=metroBaseDirectionSign(c,ctx.stationName,ctx.line,ctx.stIdx);
  if(bs!=null)signs.push(bs);}
 if(!signs.length)return false;
 if(signs.includes(want)&&!signs.includes(-want))return true;
 if(signs.includes(-want)&&!signs.includes(want))return false;
 return signs[0]===want;}
function parseMetroTimetable(json,ctx){
 const out=[];
 for(const item of json?.timetable_items||[]){
  const dirNames=(item.line?.directions||[]).map(d=>d.name);
  if(ctx&&!metroDirectionAdopt(dirNames,ctx))continue;
  const active=(item.timetables||[]).find(t=>t.active)||(item.timetables||[])[0];
  for(const op of active?.operations||[]){
   const time=String(op.time||"").slice(11,16);
   if(!validClockTime(time))continue;
   out.push({time,type:normalizeTypeName(op.type),
    dest:(op.destinations||[]).join("／").replace(/（[^）]*）/g,""),
    no:String(op.train_no||""),platform:"",fromName:op.departure?"__START__":""});}}
 return out;}
/* 補完が終電まで網羅できているかの証明。
   fullSource（全日時刻表）: 取得成功かつ方向が合って raw>0 で、未来分が
   40本上限で切れていない場合のみ。未来分0本でも raw>0（全て過去＝終電後）
   なら証明になるが、方向不一致・取得失敗で raw=0 の場合は証明にならない。
   全日時刻表のはずなのに最終時刻が昼前で終わるものはパース破損として扱う。
   次発型（上限limit本）: rawが上限未満、または翌朝分（4時境界の向こう側）
   を含む場合のみ証明になる。 */
function supplementProof(o){
 const now=o.nowMin!=null?o.nowMin:jrNowMin();
 const rawTimes=(o.rawTimes||[]).filter(validClockTime);
 const hasNextDay=rawTimes.some(t=>{
  const h=+t.slice(0,2);return h>=4&&h<=9&&genTimeMin(t)<now-120;});
 if(o.nextTrainLimit){
  return !!(o.fetchOk&&o.rawCount>0
   &&(o.rawCount<o.nextTrainLimit||hasNextDay));}
 if(!o.fullSource||!o.fetchOk||!o.rawCount)return false;
 if(o.futureCount>40)return false;
 const latest=rawTimes.length?Math.max(...rawTimes.map(t=>genTimeMin(t))):null;
 if(latest!=null&&latest<12*60)return false;
 return true;}
function keiseiMainEkitanIdx(line,station){
 /* 京成本線 ekitan コード 254-N の N は本線マスタ内の添字。
    直通画面の添字（西馬込側の区間分ずれる）をそのまま使うと別駅を引く
    （青砥: 画面24→谷津、正しくは8）。ownOffset で換算する。 */
 const idx=line.stations.indexOf(station);
 return idx-(line.ownOffset||0);}
function parseTokyuTimetable(json){
 return (json?.timetable_trains||[]).map(x=>({
  time:String(x.departure_time||"").slice(0,5),
  type:TOKYU_KINDS[x.kind]||"",kindRaw:x.kind||"",dest:x.destination||"",
  no:String(x.tid_operation_number||""),platform:String(x.platform||""),
  fromName:x.is_departure?"__START__":""}));}
function parseHtmlTimetable(json,line,stationName){
 const names=new Set();
 if(line)for(const st of line.stations||[])names.add(st[2]);
 for(const e of transferEntries())names.add(e.name);
 const sorted=[...names].sort((a,b)=>b.length-a.length);
 return (json?.entries||[]).filter(e=>validClockTime(e.time)).map(e=>{
  const raw=String(e.raw||"");
  const typeRaw=(raw.match(/エアポート快特|アクセス特急|ア特|快速特急|通勤特急|通特|F快速急行|F急行|F特急|快速急行|通勤急行|区間急行|区間準急|川越特急|TJライナー|THライナー|区急|エアポート急行|スカイライナー|イブニングライナー|モーニングライナー|特急|急行|快速|準急|普通|各駅停車|各停|快特/)||[])[0]||"普通";
  const type={"ア特":"アクセス特急","通特":"通勤特急","区急":"区間急行"}[typeRaw]||typeRaw;
  let dest="";
  /* 「10:24 普通 新横浜 10:30 普通 白金高輪…」形式では直後の行先トークンを取る
     （raw全体から最長駅名を拾うと次列車の行先を誤って拾う） */
  const dm=raw.match(/^[0-9]{1,2}:[0-9]{2}\s+(?:エアポート快特|アクセス特急|快速特急|通勤特急|F快速急行|F急行|F特急|快速急行|通勤急行|区間急行|区間準急|川越特急|TJライナー|THライナー|エアポート急行|特急|急行|快速|準急|普通|各駅停車|各停)\s+(\S+)/);
  if(dm&&names.has(dm[1])&&dm[1]!==stationName)dest=dm[1];
  if(!dest)for(const n of sorted){if(raw.includes(n)&&n!==stationName){dest=n;break;}}
  if(!dest){
   const m=raw.match(/\[(?:普通|快速|急行|特急)\]\s*(\S)/);
   if(m){const hit=sorted.find(n=>n.startsWith(m[1])&&n!==stationName);if(hit)dest=hit;}}
  return{time:e.time,type:normalizeTypeName(type==="各停"?"各駅停車":type),dest,no:"",platform:"",fromName:""};})
  .filter(e=>e.dest);}
const TX_NAVITIME={"TX01":"3494","TX02":"9216","TX03":"9444","TX04":"9445","TX05":"8355",
 "TX06":"9443","TX07":"9452","TX08":"9448","TX09":"9442","TX10":"7177","TX11":"9451",
 "TX12":"9450","TX13":"9447","TX14":"9446","TX15":"3450","TX16":"9440","TX17":"9439",
 "TX18":"9449","TX19":"9441","TX20":"9438"};
const KEIO_NAVITIME={"新宿":["4254",1],"初台":["3605",2],"幡ヶ谷":["7501",2],"笹塚":["2919",1],
 "代田橋":["5510",1],"明大前":["8602",1],"下高井戸":["922",1],"桜上水":["2890",1],
 "上北沢":["4052",1],"八幡山":["7560",1],"芦花公園":["223",1],"千歳烏山":["5136",1],
 "仙川":["5124",1],"つつじヶ丘":["81",1],"柴崎":["3406",1],"国領":["2683",1],"布田":["7917",1],
 "調布":["6197",1],"西調布":["4875",1],"飛田給":["7696",1],"武蔵野台":["7974",1],
 "多磨霊園":["5466",1],"東府中":["6831",1],"府中競馬正門前":["7925",5],"府中":["7923",1],
 "分倍河原":["8051",1],"中河原":["6032",1],"聖蹟桜ヶ丘":["4691",1],"百草園":["7813",1],
 "高幡不動":["2624",1],"多摩動物公園":["5464",6],"南平":["7161",1],"平山城址公園":["8074",1],
 "長沼":["6230",1],"北野":["8408",1],"京王八王子":["1711",1],"渋谷":["3544",7],"神泉":["4450",7],
 "駒場東大前":["1942",7],"池ノ上":["5939",7],"下北沢":["997",7],"新代田":["4300",7],
 "東松原":["6725",7],"永福町":["667",7],"西永福":["4718",7],"浜田山":["7851",7],
 "高井戸":["2537",7],"富士見ヶ丘":["7883",7],"久我山":["1597",7],"三鷹台":["3041",7],
 "井の頭公園":["413",7],"吉祥寺":["1556",7],"京王多摩川":["1710",3],"京王稲田堤":["1707",3],
 "京王よみうりランド":["1706",3],"稲城":["481",3],"若葉台":["3440",3],"京王永山":["1708",3],
 "京王多摩センター":["1709",3],"京王堀之内":["1713",3],"南大沢":["7130",3],"多摩境":["5462",3],
 "橋本":["1774",3],"京王片倉":["1712",4],"山田":["3129",4],"めじろ台":["134",4],
 "狭間":["1776",4],"高尾":["2628",4],"高尾山口":["2629",4]};
/* 補完と在線の同一判定。列車番号は形式差（先頭0・境界での付け替え・
   東急の運用番号 vs 8桁列車番号）を吸収し、番号で決まらない場合は
   時刻の近さ・行先・種別で判定する。 */
function normTrainNo(op,no){
 let s=String(no||"").trim().toUpperCase().replace(/[\s-]/g,"");
 if(!s)return"";
 if(op==="tokyu"&&/^\d{8}$/.test(s))s=s.slice(1,4); /* 運用番号 */
 return s.replace(/^0+(?=\d)/,"");}
function typeEquivKey(type){
 let t=String(type||"").trim();
 if(!t)return"";
 if(/Fライナー/.test(t))return"Fライナー";
 const map={"各停":"各駅停車","普通":"各駅停車","各駅停車":"各駅停車",
  "エアポート急行":"急行","✈快特":"エアポート快特","ｱｸｾｽ特急":"アクセス特急",
  "快急":"快速急行","快特":"快速特急","区急":"区間急行","区準":"区間準急",
  "通急":"通勤急行","通準":"通勤準急","通快":"通勤快速","通特":"通勤特急",
  "特快":"特別快速","新快":"新快速","区快":"区間快速"};
 return map[t]||t.replace(/直通$/,"");}
function typesEquivalent(a,b){
 const ka=typeEquivKey(a),kb=typeEquivKey(b);
 if(!ka||!kb)return true;
 if(ka===kb)return true;
 if(ka==="Fライナー"||kb==="Fライナー")
  return ["快速急行","急行","特急","Fライナー"].includes(ka==="Fライナー"?kb:ka);

 const PAIRS=[["S-TRAIN","特急"],["S-TRAIN","急行"],["THライナー","特急"],["THライナー","急行"],
  ["スカイライナー","特急"],["モーニングライナー","特急"],["イブニングライナー","特急"],
  ["川越特急","特急"],["区間快速","快速"],["通勤快速","快速"],["快速急行","急行"],
  ["しもきた","快速"],["ふるさと大湊","快速"],["あいの風ライナー","快速"],
  ["能登かがり火","特急"],["花嫁のれん","特急"]];
 if(PAIRS.some(([x,y])=>(ka===x&&kb===y)||(ka===y&&kb===x)))return true;
 return false;}
function destsEquivalent(a,b){
 const parts=x=>String(x||"").split(/[／\n]/).map(v=>genNormName(formalDest(v))).filter(Boolean);
 const pa=parts(a),pb=parts(b);
 if(!pa.length||!pb.length)return false;
 return pa.some(x=>pb.includes(x));}
/* 補完列車が選択駅を通るか。行先が画面内なら方面側にあること、
   画面外なら系統を離れる駅が進行方向前方にあること、
   行先の所属会社がこの系統（自社＋直通相手）に含まれることを要求する。 */
function supplementEntryValid(op,line,station,stIdx,dir,e){
 const dest=formalDest(e.dest||"");
 if(!dest||dest===formalDest(station[2]))return false;
 const di=genStationIdxByName(line,dest);
 if(di!=null)return dir==="up"?di<stIdx:di>stIdx;
 const secOp=sectionOpFromLabel(station[4]);
 if(op==="metro"||secOp==="metro"){
  const routeEnd=metroRouteEnd(line,dest,dir==="up");
  if(routeEnd!=null&&(dir==="up"?routeEnd>stIdx:routeEnd<stIdx))return false;}
 const allowed=new Set([op,secOp,...(line.partners||[]).map(x=>x.op)].filter(Boolean));
 if(line.id==="namboku"){allowed.add("sotetsu");allowed.add("saitama");}
 /* 関西直通先（相手会社に画面が無いものも含む）は補完を落とさない */
 const THROUGH_ALLOWED={hankyu:["osakametro","hanshin"],hanshin:["kintetsu","hankyu"],
  nankai:[],kintetsu:["hanshin","osakametro"],keihan:[],osakametro:["hankyu","kintetsu"]};
 for(const o of THROUGH_ALLOWED[op]||[])allowed.add(o);
 if(op==="jrdoko")return true; /* どこトレ駅時刻表は当該線区の列車のみ。
  線区外行先（長岡・直江津・新井行等）を落とさない */
 const destOps=new Set(transferEntries()
  .filter(x=>genNormName(x.name)===genNormName(dest)).map(x=>x.op));
 if(destOps.size&&![...destOps].some(o=>allowed.has(o)))return false;
 return true;}
/* 発車順の並び替えキー。時刻が取れた列車はその時刻、取れない在線列車は
   現在位置からの推定（駅数×約2分）で同じ土俵に載せる。
   現在位置は遅延を反映した実位置なので、遅延分を足すと二重計上になり、
   1駅先の20分遅れ列車が20分後の列車より後ろに並んでしまう。
   表示時刻は捏造しない（駅先表示のまま）。 */
function departSortKey(x,stIdx){
 const v=genTimeMin(x.depTime);
 if(v!=null)return v;
 const dist=Math.abs((x.idx??stIdx)-stIdx);
 return jrNowMin()+dist*2;}
function sortDepartList(list,stIdx){
 return list.sort((a,b)=>departSortKey(a,stIdx)-departSortKey(b,stIdx)
  ||Math.abs(a.idx-stIdx)-Math.abs(b.idx-stIdx));}
/* えちごトキめき当日表（Worker /tokimeki/timetable）。
   列車番号で照合し、種別・行先・停車駅時刻を補う。 */
let tokimekiTripsCache=null;
async function fetchTokimekiTrips(){
 if(tokimekiTripsCache&&Date.now()-tokimekiTripsCache.at<3600*1000)
  return tokimekiTripsCache.trips;
 let trips=[];
 try{
  const d=await genFetchJson(API_BASE+"/tokimeki/timetable");
  trips=(d.trips||[]).map(tr=>{
   const nameM=String(tr.no||"").match(/^(特急しらゆき|ホリデーライナー|雪月花)\s*(\d+)号$/);
   const lastStop=[...tr.stops].reverse().find(x=>x.time&&x.time!=="→");
   const toM=String(tr.to||"").match(/^(.+?)\s*[0-9]{1,2}:[0-9]{2}着$/);
   return{...tr,
    type:nameM?(nameM[1]==="特急しらゆき"?"特急":"快速"):"普通",
    nickname:nameM?nameM[1]+nameM[2]+"号":"",
    dest:toM?toM[1]:(lastStop?lastStop.name:"")};});
 }catch(e){trips=[];}
 tokimekiTripsCache={at:Date.now(),trips};
 return trips;}
function tokimekiTripStops(tr,delay){
 return tr.stops.map(x=>{
  const passing=x.time==="→";
  const plan=passing?"":x.time.replace(/着$/,"");
  const planMin=genTimeMin(plan);
  return{name:x.name,passing,
   time:planMin!=null?genFmtMin(planMin+(delay||0)):"",
   plan:(delay&&plan)?plan:"",estimated:!!delay};});}
/* 静的GTFS・Lロケ・ODPT時刻表の便一覧（富山地鉄・万葉線・函館市電・
   豊橋鉄道・宇都宮ライトレール・東京さくらトラム）。
   trip_id/SujiId/trainNumberで在線と照合でき、停車駅・時刻・行先が確定する。
   豊橋だけ照合キーが無いため通過停留所・通過時刻・行先の推定照合。 */
const genericTripsCache=new Map();
function sakuraCalendar(){
 const now=new Date(Date.now()+9*3600*1000);
 if(now.getUTCHours()<4)now.setUTCDate(now.getUTCDate()-1);
 const md=(now.getUTCMonth()+1)*100+now.getUTCDate();
 if(md>=1229||md<=103)return"Holiday"; /* 年末年始は休日ダイヤ */
 const dow=now.getUTCDay();
 if(dow===6)return"Saturday";
 if(dow===0||isJapaneseHoliday(now))return"Holiday";
 return"Weekday";}
function isJapaneseHoliday(d){
 /* 国民の祝日（固定＋ハッピーマンデー＋春分秋分近似）。振替は月曜祝日の翌日 */
 const y=d.getUTCFullYear(),m=d.getUTCMonth()+1,day=d.getUTCDate(),dow=d.getUTCDay();
 const fixed=[[1,1],[2,11],[2,23],[4,29],[5,3],[5,4],[5,5],[8,11],[11,3],[11,23]];
 const nth=(mm,wd,n)=>{const first=new Date(Date.UTC(y,mm-1,1));
  return 1+((wd-first.getUTCDay()+7)%7)+(n-1)*7;};
 const happy=[[1,nth(1,1,2)],[7,nth(7,1,3)],[9,nth(9,1,3)],[10,nth(10,1,2)]];
 const equinox=(mm)=>Math.floor(20.8431+0.242194*(y-1980)-Math.floor((y-1980)/4))-(mm===3?0:0);
 const spring=Math.floor(20.8431+0.242194*(y-1980)-Math.floor((y-1980)/4));
 const autumn=Math.floor(23.2488+0.242194*(y-1980)-Math.floor((y-1980)/4));
 const isHol=(mm,dd)=>fixed.some(([a,b])=>a===mm&&b===dd)
  ||happy.some(([a,b])=>a===mm&&b===dd)
  ||(mm===3&&dd===spring)||(mm===9&&dd===autumn);
 if(isHol(m,day))return true;
 if(dow===1){const prev=new Date(d.getTime()-86400000);
  if(isHol(prev.getUTCMonth()+1,prev.getUTCDate()))return true;}
 return false;}
async function fetchGenericTrips(op){
 const cacheKey=op+"|"+supplementBucket();
 const cached=genericTripsCache.get(cacheKey);
 if(cached&&Date.now()-cached.at<3600*1000)return cached.trips;
 let trips=[];
 try{
  if(op==="utsunomiya"){
   const d=await genFetchJson(API_BASE+"/utsunomiya/timetable");
   trips=(d.trips||[]).map(tr=>({tripId:tr.sujiId,
    type:/快速/.test(tr.routeName||"")?"快速":"普通",
    dest:String(tr.routeName||"").split("→").pop()?.trim()||"",
    stops:(tr.stops||[]).map(x=>({name:x[1],time:x[2],plan:x[2],passing:false}))}));
  }else if(op==="sakura"){
   const d=await genFetchJson(API_BASE+"/sakura/timetable?calendar="+sakuraCalendar());
   const alias={arakawaitchumae:"荒川一中前",arakawakuyakushomae:"荒川区役所前",
    kishibojimmae:"鬼子母神前",sugamoshinden:"巣鴨新田",takinogawaitchome:"滝野川一丁目"};
   const nameOf=id=>{const key=String(id||"").split(".").pop();
    return alias[key.toLowerCase()]||(GEN_DATA.sakura?.[0]?.stations.find(x=>x[0].toLowerCase()===key.toLowerCase())||[])[2]||"";};
   trips=(Array.isArray(d)?d:[]).map(tr=>{
    const stops=(tr["odpt:trainTimetableObject"]||[]).map(x=>({
     name:nameOf(x["odpt:station"]),
     time:(x["odpt:departureTime"]||x["odpt:arrivalTime"]||"").slice(0,5),
     plan:(x["odpt:departureTime"]||x["odpt:arrivalTime"]||"").slice(0,5),
     passing:false})).filter(x=>x.name&&x.time);
    return{tripId:tr["odpt:trainNumber"]||"",type:"普通",
     dest:stops.length?stops[stops.length-1].name:"",stops};});
  }else{
   const d=await genFetchJson(API_BASE+"/gtfs-timetable/"+op);
   trips=(d.trips||[]).map(tr=>{
    const stops=(tr.stops||[]).map(x=>({
     name:String(d.stops?.[x[1]]||"").replace(/\(.*\)$/,""),
     time:x[3]||x[2]||"",plan:x[3]||x[2]||"",passing:false}))
     .filter(x=>x.name&&x.time);
    let dest=String(tr.headsign||"").replace(/（.*$/,"").replace(/\(.*\)$/,"");
    if(!dest&&stops.length)dest=stops[stops.length-1].name;
    let type="普通";
    if(op==="toyama"&&/環状線/.test(tr.headsign||""))type="環状線";
    if(op==="hakodate")type=String(tr.routeId||"").startsWith("⑤")?"5系統":"2系統";
    return{tripId:tr.tripId,type,dest,stops};});
  }
 }catch(e){trips=[];}
 trips=trips.filter(tr=>tr.stops&&tr.stops.length>=2);
 if(genericTripsCache.size>20)genericTripsCache.clear();
 genericTripsCache.set(cacheKey,{at:Date.now(),trips});
 return trips;}
function genericTripStops(tr,delay){
 return tr.stops.map(x=>{const planMin=genTimeMin(x.plan);
  return{name:x.name,passing:false,
   time:planMin!=null?genFmtMin(planMin+(delay||0)):x.time,
   plan:delay?x.plan:"",estimated:!!delay};});}
function toyohashiMatchTrip(trips,t){
 if(!t.passStop||!t.passTime)return null;
 const pass=genTimeMin(t.passTime);if(pass==null)return null;
 const cands=[];
 for(const tr of trips){
  if(t.dest&&!destsEquivalent(t.dest,tr.dest))continue;
  const hit=tr.stops.find(x=>genNormName(x.name)===genNormName(t.passStop));
  if(!hit)continue;
  const sched=genTimeMin(hit.plan);if(sched==null)continue;
  const diff=pass-sched;
  if(Math.abs(diff)<=6)cands.push({tr,diff});}
 if(cands.length!==1)return null; /* 一意でなければ推測しない */
 return cands[0];}
async function fetchTimetableSupplement(op,line,station,dir){
 const stationName=station[2]||station[1]||"";
 const bucket=supplementBucket();
 const cacheKey=supplementCacheKey(op,line,station,dir,bucket);
 if(timetableSupplementCache.has(cacheKey))return timetableSupplementCache.get(cacheKey);
 let entries=[];
 /* 駅時刻表まるごと（終電まで）が取れた場合だけ最終列車判定に使う。
    次発案内型（keihan/hanshin/jrcentral等）や取得失敗・対象外駅では
    exhaustive=false のままにし、推測で最終列車と出さない。 */
 let fullSource=false,fetchOk=false,nextTrainLimit=0,rawCountOverride=null;
 let stIdx=line.stations.indexOf(station);
 if(stIdx<0)stIdx=line.stations.findIndex(x=>x[0]===station[0]
  &&genNormName(x[2])===genNormName(stationName));
 if(stIdx<0)stIdx=genStationIdxByName(line,stationName)??-1;
 const metroCtx=numbering=>({line,stIdx,dir,stationName,numbering});
 const secOp=sectionOpFromLabel(station[4]);
 try{
  if(secOp&&secOp!==op&&(secOp==="metro"||secOp==="toei")){
   /* 直通区間の駅では区間会社の時刻表を使う（東武区間の曳舟に
      メトロ時刻表を引いて大井町行が混入するような取り違えを防ぐ） */
   const numbering=station[1]||station[0];
   const json=await genFetchJson(
    `${API_BASE}/metro/timetable?numbering=${encodeURIComponent(numbering)}`);
   fullSource=true;fetchOk=true;
   entries=parseMetroTimetable(json,metroCtx(numbering));
  }else if(secOp==="saitama"){
   /* 埼玉高速公式時刻表（s-rail.ekitan.com）。289-1=川口元郷…289-7=浦和美園、
      d1=赤羽岩淵方面（この画面のup）／d2=浦和美園方面（down） */
   const idx=parseInt(String(station[1]||"").replace(/\D/g,""),10)-19;
   if(idx>=1&&idx<=7){fullSource=true;fetchOk=true;
    entries=parseHtmlTimetable(await genFetchJson(
    `${API_BASE}/srail/timetable/289-${idx}/${dir==="up"?"d1":"d2"}?dw=${timetableDw()}`),line,stationName);}
  }else if(secOp&&secOp!==op&&secOp==="tokyu"){
   const m=String(station[0]).match(/^tokyu-[a-z]+-(.+)$/);
   const tokyuStationId=m?m[1]:station[0];
   let tokyuDir=dir;
   for(const l of GEN_DATA.tokyu){
    const si=l.stations.findIndex(x=>genNormName(x[2])===genNormName(station[2]));
    if(si<0)continue;
    const endName=dir==="up"?line.stations[0][2]:line.stations[line.stations.length-1][2];
    const ei=l.stations.findIndex(x=>genNormName(x[2])===genNormName(endName));
    if(ei>=0&&ei!==si)tokyuDir=ei<si?"up":"down";
    break;}
   fullSource=true;fetchOk=true;
   entries=parseTokyuTimetable(await genFetchJson(
    `${API_BASE}/tokyu/station_timetable/${encodeURIComponent(tokyuStationId)}?direction=${tokyuDir==="up"?"UP":"DOWN"}`));
  }else if(secOp&&secOp!==op){
   entries=[]; /* 区間会社の時刻表が無い区間では補完しない */
  }else
  if(op==="tx"){
   const sid=TX_NAVITIME[station[1]];
   if(sid){fullSource=true;fetchOk=true;
    entries=parseNavitimeTimetable(await genFetchJson(
    `${API_BASE}/navitime/timetable/tx/${sid}/1/${dir==="up"?0:1}?target=${timetableTarget()}`));}
  }else if(op==="metro"||op==="toei"){
   const numbering=station[1]||station[0];
   const json=await genFetchJson(
    `${API_BASE}/metro/timetable?numbering=${encodeURIComponent(numbering)}`);
   fullSource=true;fetchOk=true;
   entries=parseMetroTimetable(json,metroCtx(numbering));
  }else if(op==="tokyu"){
   const direction=dir==="up"?"UP":"DOWN";
   fullSource=true;fetchOk=true;
   entries=parseTokyuTimetable(await genFetchJson(
    `${API_BASE}/tokyu/station_timetable/${encodeURIComponent(station[0])}?direction=${direction}`));
  }else if(op==="keisei"){
   if(/^A[0-9]{2}$/.test(station[1]||"")){
    const json=await genFetchJson(
     `${API_BASE}/metro/timetable?numbering=${encodeURIComponent(station[1])}`);
    fullSource=true;fetchOk=true;
    entries=parseMetroTimetable(json,metroCtx(station[1]));
   }else if(line.id==="main"){
    const idx=keiseiMainEkitanIdx(line,station);
    if(idx>=0){fullSource=true;fetchOk=true;
    entries=parseHtmlTimetable(await genFetchJson(
     `${API_BASE}/keisei/timetable/254-${idx}/${dir==="up"?"d1":"d2"}?dw=${timetableDw()}`),line,stationName);}
   }else if(line.id==="access"){
    const known={"京成高砂":"682-0","新鎌ケ谷":"682-2","成田湯川":"682-5","空港第2ビル":"682-6","成田空港":"682-7"};
    const code=known[stationName];
    if(code){fullSource=true;fetchOk=true;
     entries=parseHtmlTimetable(await genFetchJson(
     `${API_BASE}/keisei/timetable/${code}/${dir==="up"?"d1":"d2"}?dw=${timetableDw()}`),line,stationName);}
   }
  }else if(op==="keikyu"&&line.id==="main"){
   const shinagawaIdx=line.stations.findIndex(s=>s[2]==="品川");
   const idx=line.stations.indexOf(station);
   if(idx>=shinagawaIdx){fullSource=true;fetchOk=true;
    entries=parseHtmlTimetable(await genFetchJson(
    `${API_BASE}/keikyu/timetable?slCode=250-${idx-shinagawaIdx+1}&d=${dir==="up"?1:2}&dw=${timetableDw()}`),line,stationName);}
  }else if(op==="yokohama"){
   const num=parseInt(String(station[1]||"").replace(/\D/g,""),10);
   const code=line.id==="blue"?"270-"+(32-num):"673-"+(10-num);
   const d=line.id==="blue"?(dir==="down"?"d1":"d2"):(dir==="up"?"d1":"d2");
   fullSource=true;fetchOk=true;
   entries=parseHtmlTimetable(await genFetchJson(
    `${API_BASE}/yokohama/timetable/${code}/${d}?dw=${timetableDw()}`),line,stationName);
  }else if(op==="enoden"){
   /* 保持時刻表（全日共通ダイヤ）から当駅・当方向の全列車を補完。
      終電まで網羅しているため最終列車判定にも使える */
   fullSource=true;fetchOk=true;
   entries=enodenTimetableEntries(stIdx,dir);
  }else if(op==="aikan"){
   /* 愛知環状: 公式駅時刻表は画像のみのため駅探（ekitan）を使う。
      駅コードは実測収集（岡崎408-1…高蔵寺408-21、愛環梅坪408-22、
      貝津408-23）。d1=岡崎方面（岡崎駅のみ高蔵寺方面がd1）。 */
   const AIKAN_EKITAN={"岡崎":1,"六名":2,"中岡崎":3,"北岡崎":4,"大門":5,
    "北野桝塚":6,"三河上郷":7,"永覚":8,"末野原":9,"三河豊田":10,
    "新上挙母":11,"新豊田":12,"愛環梅坪":22,"四郷":13,"貝津":23,
    "保見":14,"篠原":15,"八草":16,"山口":17,"瀬戸口":18,"瀬戸市":19,
    "中水野":20,"高蔵寺":21};
   const code=AIKAN_EKITAN[stationName];
   if(code&&!(stationName==="岡崎"&&dir==="up")){fullSource=true;fetchOk=true;
    const d=stationName==="岡崎"?"d1":(dir==="up"?"d1":"d2");
    entries=parseHtmlTimetable(await genFetchJson(
     `${API_BASE}/aikan/timetable/408-${code}/${d}?dw=${timetableDw()}`),line,stationName);}
  }else if(op==="tokimeki"){
   /* えちごトキめき: 公式「本日の運行状況」当日表（列車番号・各駅時刻）。
      当駅・当方向の列車を全て補完し、最終列車判定にも使える。 */
   const trips=await fetchTokimekiTrips();
   if(trips.length){fullSource=true;fetchOk=true;}
   for(const tr of trips){
    if(tr.line!==line.id)continue;
    const si=tr.stops.findIndex(x=>genNormName(x.name)===genNormName(stationName));
    if(si<0)continue;
    const cell=tr.stops[si];
    if(cell.time==="→"||/着$/.test(cell.time))continue;
    /* 方向は停車駅列の並びで判定（画面駅indexが増える向き=down） */
    const idxs=tr.stops.map(x=>genStationIdxByName(line,x.name)).filter(v=>v!=null);
    if(idxs.length<2)continue;
    const trUp=idxs[idxs.length-1]<idxs[0];
    if(trUp!==(dir==="up"))continue;
    entries.push({time:cell.time.replace(/着$/,""),type:tr.type||"普通",
     dest:tr.dest,no:tr.no,platform:"",fromName:si===0?"__START__":""});}
  }else if(op==="keihan"){
   /* 京阪 startTimeList は全日ダイヤ。99:99（通過・信号場時刻）と
      寝屋川信号場行は除く（Worker側でも除外するが二重に守る） */
   const d=await genFetchJson(
    `${API_BASE}/keihan/departures?station=${encodeURIComponent(station[1])}`);
   if(Array.isArray(d.departures)){fullSource=true;fetchOk=true;}
   entries=(d.departures||[]).filter(e=>e.up===(dir==="up"))
    .filter(e=>validClockTime(e.time)&&!/信号場$/.test(e.dest||""))
    .map(e=>({time:e.time,type:e.type||"",dest:e.dest,no:e.no||"",wdf:e.wdf||"",platform:"",
     destNum:e.destNum||"",destNumScope:e.destNum?"keihan":"",fromName:""}));
  }else if(op==="jrhokkaido"){
   /* JR北海道 全線区ダイヤ（当日分まるごと） */
   const d=await genFetchJson(
    `${API_BASE}/jrhokkaido/departures?station=${encodeURIComponent(station[0])}`);
   if(Array.isArray(d.departures)){fullSource=true;fetchOk=true;}
   for(const e of d.departures||[]){
    if(!validClockTime(e.time))continue;
    /* 方向は行先が画面外でも、その先の停車駅列（afterKeys）で最初に
       画面に現れる駅で判定する。証明できない列車は入れず、
       その場合は網羅証明を立てない */
    let dirIdx=null;
    for(const k of [...(e.afterKeys||[]),e.destKey]){
     const i=line.stations.findIndex(s2=>String(s2[0])===String(k));
     if(i>=0&&i!==stIdx){dirIdx=i;break;}}
    if(dirIdx==null){fullSource=false;continue;}
    if(dir==="up"?dirIdx>stIdx:dirIdx<stIdx)continue;
    entries.push({time:e.time,type:e.type||"",dest:JRH_EKI_NAMES[e.destKey]||"",
     nickname:e.nickname||"",
     no:e.no||"",senku:e.senku||"",cars:e.cars||null,platform:"",fromName:e.start?"__START__":""});}
  }else if(op==="jrcentral"&&line.id==="shinkansen"){
   const code=String(station[0]).replace(/^sk/,"");
   const d=await shinkansenFile(
    "departure_info_"+code+"_"+(dir==="up"?"1":"2")).catch(()=>null);
   for(const e of d?.departureInfo?.data||[]){
    const name=SHINKANSEN_TRAIN_NAMES[e.train];if(!name)continue;
    if(e.departureFlag)continue; /* 発車済みは在線側で出す */
    entries.push({time:shinkansenMinToTime(e.departureTime),type:name,
     dest:shinkansenStationName(e.terminalStation),no:String(e.trainNumber),
     trainCode:String(e.train),
     platform:e.track?String(e.track):"",
     fromName:e.startingStationFlag?"__START__":""});}
  }else if(op==="jrcentral"){
   /* 合成1画面（東海道東京〜神戸）はJR東海区間の駅だけ区間線区で補完する */
   const depLine=line.id==="tokaido-tokyo-kobe"
    ?(String(station[1]||"").startsWith("CA")
      ?(line.stations.indexOf(station)<=line.stations.findIndex(s2=>s2[2]==="豊橋")?"050010":"050020"):"")
    :line.id;
   const d=depLine?await genFetchJson(`${API_BASE}/jrcentral/departures?station=${encodeURIComponent(stationName)}&line=${encodeURIComponent(depLine)}&dir=${dir}`):{departures:[]};
   /* JR東海在来線ダイヤは全日分。区間線区が引けない駅では立てない */
   if(depLine&&Array.isArray(d.departures)){fullSource=true;fetchOk=true;}
   const seen=new Set();
   for(const e of d.departures||[]){
    const k=e.time+"|"+e.no+"|"+e.dest;
    if(seen.has(k))continue;seen.add(k);
    const dm=String(e.dest||"").match(/^(.+)・他$/);
    entries.push({time:e.time,type:e.type||"普通",
     dest:dm?jrCentralDest(dm[1],"他",e.nickname):e.dest,no:e.no||"",key:e.key||"",
     platform:"",fromName:e.fromName||""});}
  }else if(op==="jrshikoku"){
   /* JR四国 全列車ダイヤ。方向は次駅が画面外でも、その先の停車駅列
      （after）で最初に画面に現れる駅、無ければ行先の画面内位置で判定する。
      どちらでも証明できない列車は入れず、その場合は網羅証明を立てない */
   const d=await genFetchJson(`${API_BASE}/jrshikoku/departures?station=${encodeURIComponent(stationName)}`);
   if(Array.isArray(d.departures)){fullSource=true;fetchOk=true;}
   for(const e of d.departures||[]){
    if(!validClockTime(e.time))continue;
    let dirIdx=null;
    for(const nm of [e.next,...(e.after||[])]){
     const i=line.stations.findIndex(s2=>s2[2]===nm);
     if(i>=0&&i!==stIdx){dirIdx=i;break;}}
    if(dirIdx==null){
     const di=line.stations.findIndex(s2=>s2[2]===e.dest);
     if(di>=0&&di!==stIdx)dirIdx=di;}
    if(dirIdx==null){fullSource=false;continue;}
    if(dir==="up"?dirIdx>stIdx:dirIdx<stIdx)continue;
    entries.push({time:e.time,type:"",dest:e.dest,no:e.no||"",
     platform:"",fromName:e.fromName||""});}
  }else if(op==="hankyu"){
   /* 阪急 station timetable は次発案内型（全日分ではない）ため
      fullSource は立てない（誤って最終列車と出さない） */
   if(/^\d+$/.test(station[0])){
    const sd=await genFetchJson(`${API_BASE}/hankyu/station/${station[0]}`);
    const stIdx=line.stations.indexOf(station);
    for(const l of sd.station?.lines||[]){
     for(const d of l.line_directions||[]){
      if(!(line.posLines||[]).includes(d.train_position_line_id))continue;
      const head=String(d.name||"").replace(/方面$/,"").split("・")[0];
      const hi=line.stations.findIndex(s2=>s2[2]===head);
      if(hi<0||hi===stIdx||(dir==="up")!==(hi<stIdx))continue;
      fetchOk=true;
      const td=await genFetchJson(
       `${API_BASE}/hankyu/station/${station[0]}/timetable?dir=${d.id}`);
      for(const e of td.data||[]){const dn=HANKYU_DEST_NUM[e.destination];
       entries.push({time:e.time,
       type:HANKYU_KIND_NAMES[e.train_kind_key]||"",dest:e.destination,
       destNum:dn?dn[0]:"",destNumScope:dn?dn[1]:"",
       no:String(e.operation_number||""),platform:String(e.platform||""),
       fromName:""});}}}}
  }else if(op==="hanshin"){
   const code=String(station[0]).padStart(3,"0");
   const d=await genFetchJson(`${API_BASE}/hanshin/ikisaki/${code}`);
   nextTrainLimit=4;fetchOk=!!d.forinf;
   let fi=dir==="up"?0:1;
   if(line.id==="namba"&&(station[2]==="尼崎"||station[2]==="大物"))
    fi=dir==="up"?2:(station[2]==="尼崎"?1:3);
   if(line.id==="mukogawa"&&station[2]==="武庫川")fi=dir==="up"?2:3;
   rawCountOverride=(d.forinf?.[fi]?.trninf||[]).length;
   for(const e of d.forinf?.[fi]?.trninf||[]){
    if(!validClockTime(e.tim))continue;
    const hd=HANSHIN_DEST[String(e.bnd)]||["","",""];
    entries.push({time:e.tim,type:HANSHIN_KIND_NAMES[String(e.typ)]||"",
     dest:hd[0],destNum:hd[1]||"",destNumScope:hd[2]||"",no:"",
     platform:String(e.no||""),fromName:"",guide:e.inf||"",stopsText:e.stp||""});}
  }else if(op==="nankai"){
   const diaKind=line.diaKind||1;
   const iface=diaKind===2?nankaiSchedule.koya:nankaiSchedule.nankai;
   const now=new Date(Date.now()+9*3600*1000);
   const ct=[now.getUTCHours(),now.getUTCMinutes(),now.getUTCSeconds()]
    .map(x=>String(x).padStart(2,"0")).join(":");
   const d=await genFetchJson(`${API_BASE}/nankai/diagram/station?dia_kind=${diaKind}&interface_no=${iface}&station_id=${encodeURIComponent(station[0])}&current_time=${ct}`);
   nextTrainLimit=3;fetchOk=Array.isArray(d[dir]);
   rawCountOverride=(d[dir]||[]).length;
   for(const e of d[dir]||[]){
    if(e.stop_or_pass!=="停車"||!e.departure_time)continue;
    const ndest=String(e.arrival_station_name||"").replace(/ヶ/g,"ケ")
      .replace("住之江","住ノ江");
    entries.push({time:e.departure_time,
     type:nankaiKindName(diaKind,e.train_kind_code),
     dest:ndest,destNum:NANKAI_NUM_BY_NAME[ndest]||"",destNumScope:"nankai",
     no:"",platform:e.track_no?String(e.track_no):"",
     fromName:e.departure_station_name===station[2]?"__START__":""});}
  }else if(op==="jrdoko"){
   /* どこトレ公式駅時刻表（全日分）。運休（CANCEL_FLAG T/D・
      SSPNSN_FLAG=1）は除く。CANCEL_FLAG P/Fは通常運行（実測）。
      全日分が取れるため最終列車判定の材料になる。 */
   fullSource=true;fetchOk=true;
   const d=await genFetchJson(
    `${API_BASE}/jrdoko/station/${line.id}/${station[0]}_${dir}`);
   for(const e of d.ST_DIAGRAM||[]){
    if(e.CANCEL_FLAG==="T"||e.CANCEL_FLAG==="D"
     ||String(e.SSPNSN_FLAG)==="1")continue;
    if(!e.STD)continue;
    entries.push({time:e.STD,
     type:jrDokoTypeName(e.TRAIN_TYPE,e.EXPRESS_CODE),
     dest:e.END_STATION||"",no:e.TRAIN_ID||"",platform:"",
     cars:Number(e.UNIT_INFO)||null,
     fromName:""});}
  }else if(op==="tobu"){
   /* 東武公式時刻表（NAVITIME）。全収録駅のnodeId対応表で引く。
      押上は押上-曳舟区間（linkId 999）、上り発車は無い。
      終端駅の発車の無い方向は補完しない（網羅証明もしない）。 */
   const nodeId=TOBU_TT_NODE[stationName];
   let linkId=TOBU_TT_LINK[line.id];
   if(stationName==="押上")linkId="00000999";
   const noDep=(dir==="up"&&stIdx===0)||(dir==="down"&&stIdx===line.stations.length-1)
    ||(stationName==="押上"&&dir==="up");
   if(nodeId&&linkId&&!noDep){fullSource=true;fetchOk=true;
    entries=parseHtmlTimetable(await genFetchJson(
    `${API_BASE}/tobu/timetable?linkId=${linkId}&nodeId=${nodeId}&updown=${dir==="up"?0:1}&dw=${timetableDw()}`),line,stationName);}
  }else if(["toyama","manyo","hakodate","toyohashi","utsunomiya","sakura"].includes(op)){
   /* 静的GTFS・Lロケ・ODPT時刻表の全便から当駅・当方向を補完。
      全日分が取れるため最終列車判定にも使える。 */
   const trips=await fetchGenericTrips(op);
   if(trips.length){fullSource=true;fetchOk=true;}
   const seenTrip=new Set();
   for(const tr of trips){
    const idxs=tr.stops.map(x=>genStationIdxByName(line,x.name));
    const si=idxs.findIndex((v,i)=>v===stIdx
     &&genNormName(tr.stops[i].name)===genNormName(stationName));
    if(si<0||si>=tr.stops.length-1)continue;
    /* 方向は停車列の並びで判定。環状線など画面内indexが単調でない便は
       次停留場のindexで判定し、判定できない便は入れない */
    let trUp=null;
    for(let i=si+1;i<idxs.length;i++){
     if(idxs[i]==null||idxs[i]===stIdx)continue;
     trUp=idxs[i]<stIdx;break;}
    if(trUp==null||trUp!==(dir==="up"))continue;
    const cell=tr.stops[si];
    const key=tr.tripId+"|"+cell.time;
    if(seenTrip.has(key))continue;seenTrip.add(key);
    entries.push({time:cell.time,type:tr.type||"普通",dest:tr.dest,
     no:"",tripId:tr.tripId,platform:"",
     fromName:si===0?"__START__":""});}
  }else if(op==="aoimori"||op==="irishikawa"||op==="ainokaze"){
   /* 青い森・IRいしかわ・あいの風: 駅探（ekitan）の駅時刻表。
      IR・あいの風は列車番号、青い森は種別・行先・位置で照合する。
      駅コードは実測収集（index演算不可の箇所があるため辞書で持つ）。
      方向: 青い森だけ逆（up=青森方面=d2）。 */
   const EKITAN_MAP={
    aoimori:{line:535,codes:{"青森":25,"筒井":26,"東青森":24,"小柳":23,"矢田前":22,"野内":21,
     "浅虫温泉":20,"西平内":19,"小湊":18,"清水川":17,"狩場沢":16,"野辺地":15,"千曳":14,
     "乙供":13,"上北町":12,"小川原":11,"三沢":10,"向山":9,"陸奥市川":7,"下田":8,"八戸":6,
     "北高岩":5,"苫米地":4,"剣吉":3,"諏訪ノ平":2,"三戸":1,"目時":0}},
    irishikawa:{line:543,codes:{"大聖寺":5,"加賀温泉":6,"動橋":7,"粟津":8,"小松":9,"明峰":10,
     "能美根上":11,"小舞子":12,"美川":13,"加賀笠間":14,"西松任":15,"松任":16,"野々市":17,
     "西金沢":18,"金沢":0,"東金沢":1,"森本":2,"津幡":3,"倶利伽羅":4}},
    ainokaze:{line:544,codes:{"石動":1,"福岡":2,"西高岡":3,"高岡やぶなみ":21,"高岡":4,"越中大門":5,
     "小杉":6,"呉羽":7,"富山":8,"新富山口":22,"東富山":9,"水橋":10,"滑川":11,"東滑川":12,
     "魚津":13,"黒部":14,"生地":15,"西入善":16,"入善":17,"泊":18,"越中宮崎":19}}}[op];
   const code=EKITAN_MAP.codes[stationName];
   const d=(dir==="up")!==(op==="aoimori")?"d1":"d2";
   const terminal=(op==="aoimori"&&((stationName==="青森"&&dir==="up")||(stationName==="目時"&&dir==="down")))
    ||(op==="irishikawa"&&((stationName==="大聖寺"&&dir==="up")||(stationName==="倶利伽羅"&&dir==="down")));
   if(code!=null&&!terminal){fullSource=true;fetchOk=true;
    const json=await genFetchJson(
     `${API_BASE}/${op}/timetable/${EKITAN_MAP.line}-${code}/${d}?dw=${timetableDw()}`);
    entries=(json?.entries||[]).filter(e=>validClockTime(e.time)&&e.dest
     &&formalDest(e.dest)!==formalDest(stationName))
     .map(e=>({time:e.time,type:e.type||"普通",dest:e.dest,no:e.no||"",platform:"",
      fromName:e.start?"__START__":""}));}
  }
 }catch(e){entries=[];fetchOk=false;}
 const rawEntriesCount=entries.length;
 const rawEntryTimes=entries.map(e=>e.time);
 for(const e of entries)e.srcOp=secOp&&secOp!==op?secOp:op;
 const futureEntries=futureTimetableEntries(entries,stationName)
  .filter(e=>supplementEntryValid(op,line,station,stIdx,dir,e));
 /* 遅延で定刻を過ぎた在線列車の所定時刻を引くため、直近の過去分も保持する
    （補完列車としては出さない。merge側で在線列車への時刻付けだけに使う） */
 const pastEntries=(entries||[]).map(e=>({...e,dest:formalDest(e.dest||"")}))
  .filter(e=>e.time&&genTimeMin(e.time)!=null
   &&genTimeMin(e.time)<jrNowMin()-2&&genTimeMin(e.time)>=jrNowMin()-120)
  .filter(e=>formalDest(e.dest)!==formalDest(stationName))
  .filter(e=>supplementEntryValid(op,line,station,stIdx,dir,e));
 entries=futureEntries.slice(0,40);
 entries.past=pastEntries;
 /* 網羅証明: supplementProof 参照。方向不一致・取得失敗・パース破損で
    未来分0本の場合は exhaustive にしない（終電後0本と区別する） */
 entries.exhaustive=supplementProof({fullSource,fetchOk,nextTrainLimit,
  rawCount:rawCountOverride!=null?rawCountOverride:(rawEntriesCount),
  futureCount:futureEntries.length,
  rawTimes:rawEntryTimes});
 for(const k of timetableSupplementCache.keys())
  if(+k.split("|").pop()<bucket-1)timetableSupplementCache.delete(k);
 timetableSupplementCache.set(cacheKey,entries);
 return entries;}

/* 時刻表補完列車にも、列車番号等で公式詳細が引ける事業者は停車駅ローダーを付ける。
   同一路線内で「取得できる列車／できない列車」が混在する主因はこの補完列車と
   直通相手列車だったため、引けるものは全て引く。引けない事業者
   （東武・JR西等、公式在線に列車番号・停車駅が無い）は推測表示しない。 */
function supplementStopsLoader(op,e,station,line){
 const no=String(e.no||"").trim();
 op=e.srcOp||op; /* 直通区間は区間会社の経路で引く */
 if(op==="hanshin"&&e.stopsText){
  /* 行先案内 ikisaki の stp（停車駅テキスト、時刻なし）をそのまま展開 */
  const stp=String(e.stopsText).replace(/[\s　]+/g,"");
  return async()=>{
   if(stp==="各駅に停車します"){
    const names=line.stations.map(x=>x[2]);
    const si=names.indexOf(station[2]),di=names.indexOf(e.dest);
    if(si<0)return e.dest?[{name:e.dest,time:"",plan:"",passing:false}]:null;
    const step=di>=0&&di<si?-1:1,end=di>=0?di:(step<0?0:names.length-1);
    const out=[];
    for(let i=si;step<0?i>=end:i<=end;i+=step)out.push(names[i]);
    return out.map(name=>({name,time:"",plan:"",passing:false}));}
   const list=stp.split("、").map(t=>t.replace(/以遠各駅(?:に停車します)?$/,"")).filter(Boolean);
   if(e.dest&&list.length&&list[list.length-1]!==e.dest)list.push(e.dest);
   return list.length?list.map(name=>({name,time:"",plan:"",passing:false})):null;};}
 if(op==="keihan"&&e.wdf){
  return async()=>{
   const d=await genFetchJson(`${API_BASE}/keihan/stops?wdf=${encodeURIComponent(e.wdf)}`);
   return (d.stops||[]).map(x=>({name:x.name,num:x.num,numScope:"keihan",
    time:/^\d{2}:\d{2}$/.test(x.time)?x.time:"",plan:/^\d{2}:\d{2}$/.test(x.time)?x.time:"",
    passing:x.time==="99:99"})).filter(x=>x.name);};} 
 if(op==="jrcentral"&&e.trainCode){
  return shinkansenStopsLoader(e.trainCode,no,null);}
 if(op==="jrcentral"&&e.key){
  return async()=>{
   const d=await genFetchJson(`${API_BASE}/jrcentral/stops?key=${encodeURIComponent(e.key)}`);
   return (d.stops||[]).map(x=>({name:x.name,time:x.time||"",plan:x.plan||x.time||"",
    passing:!!x.passing})).filter(x=>x.name);};} 
 if(["toyama","manyo","hakodate","toyohashi","utsunomiya","sakura"].includes(op)&&e.tripId){
  return async()=>{
   const trips=await fetchGenericTrips(op);
   const tr=trips.find(x=>x.tripId===e.tripId);
   return tr?genericTripStops(tr,0):null;};}
 if(!no)return null;
 if(op==="enoden"){
  /* 保持時刻表（列車番号キー）から停車駅・時刻を引く */
  return async()=>enodenTripStops(no);}
 if(op==="tokimeki"){
  return async()=>{
   const trips=await fetchTokimekiTrips();
   const tr=trips.find(x=>normTrainNo(op,x.no)===normTrainNo(op,no));
   return tr?tokimekiTripStops(tr,0):null;};}
 if(op==="tokyu"){
  /* 駅時刻表の運用番号＋種別＋当駅で公式詳細が引ける（2026-12-27実測）。
     列車番号（8桁）は補完データに無いため表示は運用番号と明記する */
  const m=String(station[0]).match(/^tokyu-[a-z]+-(.+)$/);
  const stId=m?m[1]:station[0];
  const lineId=String(stId).split("-")[0];
  if(!/^[a-z]{2}-/.test(stId)||!e.kindRaw)return null;
  return async()=>{
   const dd=await tokyuTrackingDetail({line_id:lineId,
    tid_operation_number:no,tid_train_number:"",
    train_kind:e.kindRaw,delay_time:"0",
    direction:e.up?"UP":"DOWN",position_id:stId,position_type:"STATION",
    tid_orchestration_number:"",tid_affiliation:"",number_of_cars:""});
   return (dd.planning||[]).map(x=>({name:x.station?.name||"",
    time:(x.expected_time||x.departure_time||"").slice(0,5),
    plan:(x.departure_time||"").slice(0,5),
    passing:!!x.nonstop})).filter(x=>x.name);};}
 if(op==="jrshikoku"){
  return async()=>{
   const d=await genFetchJson(`${API_BASE}/jrshikoku/stops?no=${encodeURIComponent(no)}`);
   return (d.stops||[]).map(x=>({name:x.name,time:x.time||"",plan:x.time||"",
    passing:false})).filter(x=>x.name);};}
 if(op==="jrhokkaido"&&e.senku){
  return async()=>{
   const daiya=await jrhDaiya(e.senku);
   const hit=daiya.find(x=>String(x.cbango)===no);
   if(!hit)return null;
   return (hit.stations||[]).map(x=>({name:JRH_EKI_NAMES[x.key]||"",
    time:String(x.time||"").slice(0,5),plan:String(x.time||"").slice(0,5),
    passing:false})).filter(x=>x.name);};}
 if(op==="hankyu"){
  /* 詳細には行先IDが要る。駅時刻表に無いため在線位置から
     同じ運用番号／同じ行先の line_destination_id を引く */
  const posLines=line.posLines||[];
  if(!posLines.length)return null;
  return async()=>{
   for(const posLine of posLines){
    const d=await genFetchJson(`${API_BASE}/hankyu/positions/${posLine}`).catch(()=>null);
    const rows=d?.positions||[];
    const hit=rows.find(r=>String(r.operation_number)===no)
     ||rows.find(r=>r.destination===e.dest);
    if(!hit)continue;
    const dd=await genFetchJson(`${API_BASE}/hankyu/detail?line=${posLine}&op=${encodeURIComponent(no)}&dest=${encodeURIComponent(hit.line_destination_id)}`);
    const tt=dd?.train?.train_timetable||[];
    if(tt.length)return tt.map(x=>{const en=HANKYU_DEST_NUM[x.station_name];
     return{name:x.station_name,num:en?en[0]:"",numScope:en?en[1]:"",
      time:x.time_real||x.time||"",plan:x.time||"",passing:!x.time};})
     .filter(x=>x.name);}
   return null;};}
 if(op==="jrdoko"){
  return async()=>{
   const d=await genFetchJson(
    `${API_BASE}/jrdoko/train/${line.id}/${encodeURIComponent(no)}`);
   return (d.stops||[]).map(x=>({name:x.name,time:x.time||"",
    plan:x.plan||"",passing:!!x.passing}));};}
 if(op==="metro"){
  const numbering=/^[A-Za-z]{1,3}\d+$/.test(station[1]||"")?station[1]:"";
  if(!numbering)return null;
  return async()=>{
   const d=await genFetchJson(`${API_BASE}/metro/detail?numbering=${numbering}&train_no=${encodeURIComponent(no)}`);
   return (d.stops||[]).map(x=>{
    const t=x.departure_time||x.arrival_time||"";
    return{name:x.name,num:(x.numberings||[])[0]?.symbol||"",
     time:t.slice(11,16),plan:t.slice(11,16),
     passed:!!x.is_departed,passing:false};}).filter(x=>x.name);};}
 if(op==="keisei"){
  const matsudo=line&&line.id==="matsudo";
  return async()=>{
   const ymd=new Date(Date.now()+9*3600*1000).toISOString().slice(0,10).replace(/-/g,"");
   const d=await genFetchJson(`https://zaisen.tid-keisei.jp/data/${matsudo?"diainf_SK":"diainf"}/${encodeURIComponent(no)}.json?ts=${ymd}`);
   return (d.dy||[]).map(x=>({name:GEN_DATA.keiseiStopNames[String(x.st)]||"",
    time:(x.ht&&x.ht!=="-"?x.ht:x.tt&&x.tt!=="-"?x.tt:""),
    plan:(x.ht&&x.ht!=="-"?x.ht:x.tt&&x.tt!=="-"?x.tt:""),
    passing:String(x.pa)==="1"})).filter(x=>x.name);};}
 if(op==="tx"){
  return async()=>{
   const jst=new Date(Date.now()+9*3600*1000);
   if(jst.getUTCHours()<4)jst.setUTCDate(jst.getUTCDate()-1);
   const date=jst.toISOString().slice(0,10);
   const d=await genFetchJson(`${API_BASE}/tx/stops/${date}/${encodeURIComponent(no)}`);
   const list=Array.isArray(d)?d:(d.stop_stations||d.stations||[]);
   return list.map(x=>({name:x.name||"",time:(x.departure||x.arrival||"").slice(0,5),
    plan:(x.departure||x.arrival||"").slice(0,5),passing:false})).filter(x=>x.name);};}
 return null;}
function mergeTimetableSupplement(list,entries,op,station,stIdx,dir,lineArg){
 const line=lineArg||line;
 const live=list.filter(x=>!x.t._supplement);
 /* 遅延で時刻情報が欠落した在線列車（公式詳細が返らない等）は、
    駅時刻表の直近過去分から所定時刻を引いて、所定＋遅延分を
    見込み時刻として付ける。番号・行先・種別が一致した場合だけ。
    表示は「○○頃 発」とし、定刻そのものとは区別する。 */
 for(const x of live){
  if(x.depTime)continue;
  const xNo=normTrainNo(op,x.t.no);
  if(!xNo)continue;
  const cand=[...(entries.past||[]),...entries].filter(e=>
   normTrainNo(op,e.no)===xNo
   &&destsEquivalent(x.t.dest,e.dest)&&typesEquivalent(x.t.type,e.type));
  if(!cand.length)continue;
  const now=jrNowMin(),delay=x.t.delay||0;
  cand.sort((a,b)=>Math.abs(genTimeMin(a.time)+delay-now)
   -Math.abs(genTimeMin(b.time)+delay-now));
  const e=cand[0],sched=genTimeMin(e.time),est=sched+delay;
  if(sched>now+2)continue; /* 定刻が未来のものは補完側で扱う */
  if(est<now-15||est>now+60)continue;
  x.depTime=genFmtMin(est);x._estFromSched=true;
  if(e.platform&&!x.platform)x.platform=e.platform;}
 /* 在線情報に時刻が無い列車は、駅時刻表と種別・行先・現在位置
    （駅数）・遅延で照合し、候補が一意に絞れる場合だけ見込み時刻を
    「(推定)」付きで付ける（東武で導入し全事業者へ拡張）。
    行先が方面表示のみの列車（愛知環状等）は照合できた場合に
    行先も推定として補う。直通先の種別が時刻表側で異なる場合
    （F快速急行等）はその種別を推定として併記する。
    候補が複数近接する場合は推測表示しない。 */
 {
  const now=jrNowMin();
  const claimed=new Set();
  for(const x of live){
   if(x.depTime)continue;
   const dist=Math.abs(x.idx-stIdx);
   if(dist>12)continue;
   const aspectOnly=/方面$/.test(x.t.dest||"");
   const cand=[...(entries.past||[]),...entries]
    .filter(e=>(aspectOnly||destsEquivalent(x.t.dest,e.dest))
     &&typesEquivalent(x.t.type,e.type))
    .map(e=>({e,est:genTimeMin(e.time)+(x.t.delay||0)}))
    .filter(c=>c.est>=now-2&&c.est<=now+dist*3+5)
    .sort((a,b)=>Math.abs(a.est-(now+dist*1.8))-Math.abs(b.est-(now+dist*1.8)));
   if(!cand.length)continue;
   const best=cand[0];
   const second=cand.find(c=>c!==best&&Math.abs(c.est-best.est)>=1);
   if(second&&Math.abs(second.est-best.est)<5)continue;
   const key=best.e.time+"|"+best.e.dest+"|"+best.e.type;
   if(claimed.has(key))continue;
   claimed.add(key);
   x.depTime=genFmtMin(best.est);x._estFromSched=true;x._timeEstimated=true;
   if(aspectOnly&&best.e.dest){x.t.dest=best.e.dest;x.t.destEstimated=true;}
   if(best.e.type&&typeEquivKey(best.e.type)!==typeEquivKey(x.t.type))
    x._throughType=best.e.type;}}
 const used=new Set();
 const haveNo=new Set(live.map(x=>normTrainNo(op,x.t.no)).filter(Boolean));
 const seenSupplement=new Set();
 for(const e of entries){
  if(list.length>=40)break;
  if(!supplementEntryValid(op,line,station,stIdx,dir,e))continue;
  const eNo=normTrainNo(op,e.no);
  if(eNo&&haveNo.has(eNo)){
   /* 番号一致でも行先・種別が矛盾する場合は別列車（運用番号の再利用等）。
      一致した在線列車は消費済みにし、後続補完の誤吸収を防ぐ */
   const xi=live.findIndex(x=>normTrainNo(op,x.t.no)===eNo);
   if(op==="jrdoko"&&xi>=0){
    /* 在線側に無い種別・両数・線区外行先を駅時刻表で補う */
    if(e.type)live[xi].t.type=e.type;
    if(e.cars)live[xi].t.cars=e.cars;
    if(e.dest)live[xi].t.dest=e.dest;}
   if(xi>=0&&destsEquivalent(live[xi].t.dest,e.dest)
    &&typesEquivalent(live[xi].t.type,e.type)){used.add(xi);continue;}
   if(xi>=0&&!destsEquivalent(live[xi].t.dest,e.dest)){
    /* 行先が違う同番号は運用番号再利用の可能性。時刻が近ければ同一とみなす */
    const eMin2=genTimeMin(e.time);
    const xMin2=genTimeMin(live[xi].depTime)??departSortKey(live[xi],stIdx);
    if(Math.abs(xMin2-eMin2)<=10||Math.abs(xMin2-(live[xi].t.delay||0)-eMin2)<=10){
     used.add(xi);continue;}}
   else if(xi>=0){used.add(xi);continue;}}
  /* 補完同士の重複（複数ソース・同一エントリの二重取得）も除く */
  const sKey=[e.time,formalDest(e.dest||""),typeEquivKey(e.type),eNo].join("|");
  if(seenSupplement.has(sKey))continue;
  seenSupplement.add(sKey);
  /* 番号で決まらない場合は時刻の近さ（±3分）・行先・種別で同一判定。
     境界駅で列車番号が変わる・形式が違うケースもここで吸収する。
     在線側の発車時刻が未取得の場合は位置からの推定時刻で比べる。 */
  const eMin=genTimeMin(e.time);
  let best=-1,bestDiff=Infinity;
  live.forEach((x,xi)=>{
   if(used.has(xi))return;
   if(!destsEquivalent(x.t.dest,e.dest))return;
   if(!typesEquivalent(x.t.type,e.type))return;
   if(e.cars&&x.t.cars&&Number(e.cars)!==Number(x.t.cars))return;
   const xMin=genTimeMin(x.depTime)??departSortKey(x,stIdx);
   /* 補完時刻は定刻。在線側は遅延込みの見込み時刻のため、
      定刻同士（見込み-遅延）でも比べて遅延時の二重表示を防ぐ */
   const diff=Math.min(Math.abs(xMin-eMin),
    Math.abs((xMin-(x.t.delay||0))-eMin));
   if(diff<=3&&diff<bestDiff){best=xi;bestDiff=diff;}});
  if(best>=0){used.add(best);continue;}
  const suppLoader=supplementStopsLoader(op,e,station,line);
  /* 補完列車も優等通過駅には出さない（列車別停車駅が引けるものは除く） */
  if(!suppLoader&&patternPassesStation(op,
   {originOp:op,type:e.type||"",dest:e.dest,up:dir==="up",
    fromName:e.fromName==="__START__"?station[2]:""},line,stIdx))continue;
  e.up=dir==="up";
  list.push({t:{originOp:e.srcOp||op,key:op+"_tt_"+(e.no||e.time+"_"+e.dest),no:e.no||"",
    noLabel:(e.srcOp||op)==="tokyu"?"運用番号":"",
    type:e.type||"",kindRaw:e.kindRaw||"",dest:e.dest,destNum:e.destNum||"",
    destNumScope:e.destNumScope||"",delay:0,cars:e.cars||null,up:dir==="up",
    platform:e.platform||"",fromName:e.fromName==="__START__"?station[2]:"",
    note:"",
    stopsLoader:suppLoader,_supplement:true},
   idx:stIdx,depTime:e.time,platform:e.platform||"",guide:e.guide||""});
  if(eNo)haveNo.add(eNo);}
 return sortDepartList(list,stIdx).slice(0,40);}
async function renderGenDepart(op,keepScroll=true){
 const pane=$("pane-depart"),scroll=pane.scrollTop;keepPaneHeight(pane);
 const st=genEnsure(op),line=genLine(op),station=genStation(op,line);
 const stIdx=line.stations.indexOf(station);
 const token=[op,st.sel.line,st.sel.station,st.sel.dir,st.updated].join("|");
 let list=genApproaching(op,line,stIdx,st.sel.dir);
 let seibuExhaustive=false;
 /* 西武: 駅発車案内API（次発型・上限4本）で未出発列車を補完する。
    rawが4本未満、または翌朝分を含む場合だけ終電まで網羅とみなす */
 if(op==="seibu"&&list.length<40){
  try{
   const d=await genFetchJson(
    `https://train.seibuapp.jp/trainfo-api/ti/v1.0/stations/${encodeURIComponent(station[0])}/departures?lineId=${encodeURIComponent(line.id)}`);
   const wantDir=st.sel.dir;
   const rawSeibu=(d.departure||[]).filter(dep=>dep.direction===wantDir)
    .flatMap(dep=>dep.detail||[])
    .filter(x=>x.trainNo||x.departureTime);
   seibuExhaustive=supplementProof({fetchOk:true,nextTrainLimit:4,
    rawCount:rawSeibu.length,
    rawTimes:rawSeibu.map(x=>{
     const tm=String(x.departureTime||"").trim().padStart(4,"0");
     return tm.slice(0,2)+":"+tm.slice(2);})});
   const have=new Set(list.map(x=>normTrainNo(op,x.t.no)).filter(Boolean));
   const liveSeibu=list.filter(x=>!x.t._supplement);
   const usedSeibu=new Set();
   for(const dep of d.departure||[]){
    if(dep.direction!==wantDir)continue;
    for(const x of dep.detail||[]){
     if(x.pass!=="stop"||have.has(normTrainNo(op,x.trainNo)))continue;
     if(!supplementEntryValid(op,line,station,stIdx,wantDir,{dest:x.destination||""}))continue;
     const tm=String(x.departureTime||"").trim().padStart(4,"0");
     /* 列番形式が違う・境界で変わる場合は時刻・行先・種別で同一判定 */
     const eMin=genTimeMin(tm.slice(0,2)+":"+tm.slice(2));
     const dupIdx=liveSeibu.findIndex((y,yi)=>!usedSeibu.has(yi)&&eMin!=null
      &&destsEquivalent(y.t.dest,x.destination||"")
      &&typesEquivalent(y.t.type,SEIBU_TYPES[String(x.trainType)]||"")
      &&Math.min(Math.abs((genTimeMin(y.depTime)??departSortKey(y,stIdx))-eMin),
        Math.abs(((genTimeMin(y.depTime)??departSortKey(y,stIdx))-(y.t.delay||0))-eMin))<=3);
     if(dupIdx>=0){usedSeibu.add(dupIdx);continue;}
     list.push({t:{originOp:"seibu",key:"seibu_dep_"+x.trainNo,no:String(x.trainNo||""),
       type:SEIBU_TYPES[String(x.trainType)]||"",dest:x.destination||"",
       delay:x.delay||0,cars:null,up:wantDir==="up",platform:x.platform||"",
       fromName:x.isStarting?station[2]:"",note:"",
       stopsLoader:async()=>{
        const dd=await genFetchJson("https://train.seibuapp.jp/trainfo-api/ti/v1.0/trains"
         +`?lineId=${encodeURIComponent(line.id)}&detail=1&trainNo=${encodeURIComponent(x.trainNo)}`);
        const hit=(dd.train||[])[0];
        const stops=(hit?.timetable||[]).map(y=>({name:y.stationName||"",num:y.stationNo||"",
         time:hhmmFmt(y.estimatedTime||y.scheduledTime),plan:hhmmFmt(y.scheduledTime),
         passed:!!y.isPast,passing:!y.scheduledTime})).filter(y=>y.name);
        return stops.length?stops:null;},_supplement:true},
      idx:stIdx,depTime:tm.slice(0,2)+":"+tm.slice(2),platform:x.platform||""});
     have.add(normTrainNo(op,x.trainNo));}}
   list=sortDepartList(list,stIdx).slice(0,40);
  }catch(e){/* 補完失敗時は在線のみ */}}
 /* 時刻表補完は初回描画をブロックしない（JR北海道は全線区ダイヤ取得が
    重く、補完待ちで発車案内が空白になるため）。ただし取得済み補完は
    初回描画へ同期合流させる。そうしないと情報更新のたびに補完列車が
    消え、非同期取得後に再表示される。在線側の発車時刻も前回分を
    引き継いで重複判定・並び順の土台にする（新しい取得で差し替わる）。 */
 if(op!=="seibu"&&list.length<40){
  const depCache=st._depCache||(st._depCache=new Map());
  for(const x of list){
   const c=depCache.get(x.t.key);
   if(c&&genTimeMin(c.depTime)!=null&&genTimeMin(c.depTime)>=jrNowMin()-2){
    x.depTime=c.depTime;x.platform=c.platform;x.nextStop=c.nextStop;}}
  const cachedSupp=peekTimetableSupplement(op,line,station,st.sel.dir);
  if(cachedSupp.length)
   list=mergeTimetableSupplement(list,cachedSupp,op,station,stIdx,st.sel.dir,line);}
 let finalKeys=new Set(),listExhaustive=false;
 const draw=(enriched)=>{
  if(operator!==op)return;
  const scrollNow=pane.scrollTop;
  const cards=list.map(({t,idx,depTime,platform,nextStop,guide},i)=>{
   const dist=Math.abs(idx-stIdx);
   const style=genTrainTypeStyle(op,t,line);
   const depFmt=depTime?hhmmFmt(depTime):depTime;
   const timeHtml=depFmt?`${esc(depFmt)}<span class="suffix">${list[i]._estFromSched?"頃":""} 発</span>${list[i]._timeEstimated?'<span class="dest-est">(推定)</span>':""}`
    :dist<0.51?`停車中<span class="suffix"> 現在</span>`
    :`${Math.max(1,Math.round(dist))}<span class="suffix"> 駅先</span>`;
   return departRowHtml({key:"g_"+op+"_"+t.key,
    badgeStyle:typeStyleCss(style),
    typeName:isFLinerTrain(t)?"Fライナー"+genDisplayType(op,line,t):(genDisplayType(op,line,t)||"－"),
    typeHtml:isFLinerTrain(t)?flinerLogoHtml("in-badge")+esc(genDisplayType(op,line,t)):typeNameHtml(genDisplayType(op,line,t)||"－",style),
    dest:formalDest(t.dest||genDirLabel(op,t.up?"up":"down",line).replace(/方面$/,"")),
    destNumHtml:genDestNum(op,line,t.dest,t),destEstimated:!!t.destEstimated,
    destSuffix:!/方面$/.test(t.dest||""),
    order:`${i+1}番目の列車`,timeHtml,
    subHtml:(t.no?`<span class="train-no">${esc(t.noLabel||"列車番号")} ${esc(genNoDisp(trainOriginOp(t,op),t.no))}</span>`:"")
     +((platform||t.platform)?`<span>${esc(platformLabel(platform||t.platform))}</span>`:"")
     +(t.delay?`<span class="delay-pill">+${t.delay}分</span>`:""),
    metaHtml:`<span>${t.cars?t.cars+"両":""}</span>${t.vehicleLabel?`<span>${esc(t.vehicleLabel)}</span>`:""}${peopleHtml(crowdLevelOf(t))}${greenCarMetaHtml(t)}`,
    posHtml:t._supplement?"":posLineHtml(describePos(line.stations.map(s=>s[2]),idx,stIdx,t.up)),
    guideHtml:guideHtml([finalKeys.has(t.key)?"最終列車です。":"",
     nextStop?nextStopGuide(nextStop):"",guide||"",
     list[i]._throughType?`直通先では${list[i]._throughType}(推定)です。`:"",
     branchGuideText(op,line,stIdx,st.sel.dir,t,{noOnward:
      /* 最終列車なら乗り換え先へ行ける後続も無い。終電まで網羅できて
         いる場合も、渋谷より先へ行く後続が無ければ推奨しない */
      finalKeys.has(t.key)||(listExhaustive
       &&formalDest(String(t.dest||"")).split("／")[0]==="渋谷"
       &&!list.slice(i+1).some(x=>{
        const d=formalDest(String(x.t.dest||"")).split("／")[0].replace(/駅$/,"");
        if(!d||d==="渋谷")return false;
        const si=genStationIdxByName(line,"渋谷"),di=genStationIdxByName(line,d);
        if(si!=null&&di!=null)return st.sel.dir==="up"?di<si:di>si;
        return ["han","tobuSky","den","oimachi","tokyuTy","fuku","yura","seibu","tojo"]
         .some(k=>BRANCH_DESTS[k].has(d));}))}),
     t.fromName?`${t.fromName}発です。`:"",t.note||""]),
    womenHtml:womenLinkHtml({op:trainOriginOp(t,op),lineName:line.name,type:t.type,dest:t.dest,cars:t.cars}),
    /* 列車別停車駅が無い列車でも保持パターンがあれば展開を出す */
    hasStops:(!!t.stopsLoader&&!t._noStops)
     ||!!patternStopsForTrain(op,t,line),
    stopsHtml:enriched&&t._stopsHtml?t._stopsHtml:undefined});}).join("");
  const emptyText=st.error?"列車位置を取得できないため、発車案内を表示できません。"
   :"表示できる列車がありません。終電後、またはこの駅・方面に接近中の列車がない場合があります。";
  pane.innerHTML=`${operatorSwitchHtml()}${genBanner(op)}
   ${transferChipsHtml()}
   <button class="card station-head" id="genStationHead" style="border-left-color:${line.color}">
    ${genNumHtml(station,line)}
    <span><span class="nm">${esc(station[2])}</span><br>
    <span class="dir">${esc(genLineDispName(op,line))}・${esc(genDirLabel(op,st.sel.dir,line))}</span></span>
    <span class="swap">${icon("swap_vert",24)}</span></button>
   ${muiHtml("chips",{value:st.sel.dir,extra:"駅を変更",
     options:[{value:"up",label:genDirLabel(op,"up",line)},{value:"down",label:genDirLabel(op,"down",line)},
      ...branchDirChips(op,line.id,station[2])
       .filter(c=>![genDirLabel(op,"up",line),genDirLabel(op,"down",line)].includes(c.label))]},
     v=>{if(v==="__extra")return setView("stations");
      if(String(v).startsWith("branch|")){
       const[,lineId,dir]=String(v).split("|");
       const nl=genLines(op).find(x=>String(x.id)===lineId);
       const nst=nl?.stations.find(x=>normStationName(x[2])===normStationName(station[2]));
       if(nl&&nst)return selectGen(op,nst[0],dir,nl.id);}
      selectGen(op,st.sel.station,v);})}
   ${st.updated?`<p class="updated">${st.updated} 更新</p>`:""}
   <div class="depart-list">${cards||`<p class="empty">${esc(emptyText)}${st.error?`<br><button class="chip" data-retry aria-pressed="true">再試行</button>`:""}</p>`}
    ${noteDetailsHtml(genNote(op))}</div>`;
  bindGenCommon(op,pane);
  bindDepartToggles(pane,key=>toggleDepart(key,async()=>{
   /* 時刻表補完列車は st.trains に居ないため現在の発車リストからも引く */
   const t=st.trains.find(x=>"g_"+op+"_"+x.key===key)
    ||(list.find(x=>"g_"+op+"_"+x.t.key===key)||{}).t;
   if(!t)return`<p class="empty">列車情報がありません</p>`;
   const stops=await genLoadStops(op,t,line);
   return stops&&stops.length?genStopsHtml(stops,line,station[2],t.dest,{op,train:t}):"";}));
  const head=$("genStationHead");
  if(head)head.onclick=()=>selectGen(op,st.sel.station,st.sel.dir==="up"?"down":"up");
  if(keepScroll)restoreScroll(pane,enriched?scrollNow:scroll);};
 draw(false);
 /* 補完取得と在線列車の時刻補完を並行し、合流前に在線側の発車時刻を
    揃えてから重複排除する（半蔵門線押上・東急大井町行の二重表示対策） */
 const supplementPromise=(op!=="seibu"&&list.length<40)
  ?fetchTimetableSupplement(op,line,station,st.sel.dir).catch(()=>[])
  :Promise.resolve([]);
 const targets=list.filter(x=>!x.t._supplement).slice(0,24);
 let changed=false;
 await Promise.all(targets.map(async x=>{
  const stops=await genLoadStops(op,x.t,line);
  if(!stops||!stops.length){
   if(x.t.stopsLoader){x.t._noStops=true;changed=true;}
   return;}
  x.t._stopsHtml=genStopsHtml(stops,line,station[2],x.t.dest,{op,train:x.t});
  const si=stops.findIndex(s=>genNormName(s.name)===genNormName(station[2])&&!s.passing);
  const isPattern=!!(stops[0]&&stops[0].pattern);
  /* パターン表示の最終停車駅が表示範囲の端で、行先が範囲外なら
     列車はその先へ続くため「発車済み」として消さない */
  if(si>=0&&!stops.slice(si+1).some(s2=>!s2.passing)
   &&!(isPattern&&genNormName(stops[si].name)!==genNormName(formalDest(x.t.dest||"")))){
   x._gone=true;changed=true;return;}
  if(si>=0){
   const s=stops[si];
   const v=genTimeMin(s.time||s.plan);
   if(v!=null&&v<jrNowMin()-2){x._gone=true;changed=true;return;}
   if(!isPattern){x.depTime=s.time||s.plan||"";x.platform=s.platform||"";}
   const nx=stops[si+1]&&stops[si+1].passing
    ?stops.slice(si+1).find(s2=>!s2.passing):null;
   if(nx)x.nextStop=nx.name;
   changed=true;}
  else if(stops.length){
   /* パターンの場合、選択駅が表示範囲外（直通区間）なら消さない。
      範囲内で停車駅に無い＝通過駅なので消す */
   if(!isPattern){x._gone=true;changed=true;}
   else if(stops.patternRange&&stIdx>=stops.patternRange[0]&&stIdx<=stops.patternRange[1]){
    x._gone=true;changed=true;}}}));
 if(op==="seibu")changed=await genSeibuDepartures(op,line,station,list)||changed;
 const fetchedEntries=await supplementPromise;
 const nowToken=[op,st.sel.line,st.sel.station,st.sel.dir,st.updated].join("|");
 if(operator!==op||token!==nowToken)return;
 /* 在線側の発車時刻を次回更新の初回描画用に保持する */
 const depCache2=st._depCache||(st._depCache=new Map());
 for(const x of list)if(x.depTime&&!x.t._supplement)
  depCache2.set(x.t.key,{depTime:x.depTime,platform:x.platform,nextStop:x.nextStop});
 /* 取得失敗・空応答では初回描画に入れた取得済み補完を維持する。
    新しい補完が取れた場合は初回分の補完を外してから合流し直す
    （二重表示防止。描画は合流後だけなので消えて見えない）。 */
 const entries=fetchedEntries.length?fetchedEntries
  :peekTimetableSupplement(op,line,station,st.sel.dir);
 list=list.filter(x=>!x._gone&&(op==="seibu"||!x.t._supplement));
 if(entries.length)list=mergeTimetableSupplement(list,entries,op,station,stIdx,st.sel.dir,line);
 list=sortDepartList(list,stIdx).slice(0,40);
 /* 行き先別最終列車: 駅時刻表で終電まで網羅でき、表示が40本で
    切れていない場合だけ判定する（それ以外は推測表示しない）。
    停車・通過は保持パターンと取得済み停車駅で確定できる場合のみ使う。 */
 listExhaustive=!!fetchedEntries.exhaustive||seibuExhaustive;
 if(listExhaustive&&list.length&&list.length<40){
  await Promise.all(list.map(x=>genLoadStops(op,x.t,line).catch(()=>null)));
  if(operator!==op||token!==[op,st.sel.line,st.sel.station,st.sel.dir,st.updated].join("|"))return;
  const flags=finalTrainFlags(list.map(x=>({dest:x.t.dest,
    depMin:departSortKey(x,stIdx),
    destIdx:x.t.destIdx!=null?x.t.destIdx:null,
    routeEndIdx:x.t.routeEndIdx!=null?x.t.routeEndIdx:null,
    passes:(destName,di)=>{
     const pat=patternStopsForTrain(op,x.t,line);
     if(pat&&pat.patternRange&&di>=pat.patternRange[0]&&di<=pat.patternRange[1])
      return !pat.patternFilterIdx.has(di);
     const stops=st.stopsCache.get(x.t.key+"|"+line.id);
     const hit=stops&&stops.find(x=>genNormName(x.name)===genNormName(destName));
     return hit?!!hit.passing:null;}})),
   line.stations.map(x=>x[2]),stIdx,st.sel.dir==="up"?-1:1);
  finalKeys=new Set(list.filter((x,i)=>flags[i]).map(x=>x.t.key));}
 /* 非同期補完後の再描画もスクロール中は保留する */
 if(userScrolling()&&!dialogOpen)deferRenderIfScrolling(()=>draw(true));
 else draw(true);}
async function genSeibuDepartures(op,line,station,list){
 const st=genEnsure(op);
 if(!/^S\d/.test(station[0]))return false; // 多摩川線は駅ID未確認
 const cacheKey=station[0]+"|"+st.sel.dir+"|"+st.updated;
 let details=st.depCache.get(cacheKey);
 if(!details){
  try{
   const d=await genFetchJson(
    `https://train.seibuapp.jp/trainfo-api/ti/v1.0/stations/${encodeURIComponent(station[0])}/departures`);
   details=[];
   for(const g of d.departure||[]){
    if(g.direction&&g.direction!==st.sel.dir)continue;
    for(const x of g.detail||[]){
     if(!x.trainNo&&!x.departureTime)continue; // 「調整中」プレースホルダ除外
     details.push(x);}}
  }catch(e){details=[];}
  st.depCache.set(cacheKey,details);}
 let changed=false;
 for(const x of list){
  const d=details.find(y=>String(y.trainNo)===String(x.t.no));
  if(!d)continue;
  if(d.departureTime){x.depTime=hhmmFmt(d.departureTime);changed=true;}
  if(d.platform){x.platform=String(d.platform);changed=true;}
  if(d.destination&&!x.t.dest){x.t.dest=d.destination;changed=true;}
  if(d.trainType&&!/^\d+$/.test(String(d.trainType))&&!x.t.type){x.t.type=String(d.trainType);changed=true;}}
 return changed;}
/* 東急の列車番号表示: 最初と最後の0を落として
   3桁ごとにハイフンで区切る。例 07230820→723-082、00551310→055-131。
   他社画面（メトロ・相鉄等）で見た東急列車にも同じ整形を適用するため、
   呼び出し側は画面の事業者ではなく列車の所属（originOp）を渡すこと。 */
function genNoDisp(op,no){
 const s=String(no||"");
 if(op!=="tokyu"||!/^\d+$/.test(s))return s;
 let body=s;
 if(body.startsWith("0"))body=body.slice(1);
 if(body.endsWith("0"))body=body.slice(0,-1);
 return body.replace(/(\d{3})(?=\d)/g,"$1-")||s;}
function genNote(op){
 return{
  seibu:"西武線アプリの列車位置・発車案内データです。未発車の列車は表示されません。",
  keisei:"京成公式の列車走行位置データです。発車時刻は各列車の停車駅時刻から構成しています。",
  keikyu:"京急アプリの列車位置データです。行先・両数は停車駅時刻の取得後に表示されます。",
  tx:"TXアプリの列車位置データです。回送・試運転は表示しません。",
  yokohama:"横浜市営地下鉄の列車位置データです。",
  tokyu:"東急線アプリの列車位置データです。こどもの国線は位置情報が無いため表示しません。",
  tobu:"東武アプリの在線データです。列車番号・両数・時刻は含まれません。停車駅は種別パターンで表示し、時刻は公式時刻表と照合できた場合のみ推定表示します。",
  jrwest:"JR西日本「どこトレ」のデータです。時刻は含まれません。停車駅は種別パターン（時刻なし）で表示し、発車案内は接近中の列車のみです。",
  jrhokkaido:"JR北海道公式の列車走行位置・ダイヤデータです。発車案内はダイヤで未出発列車を補完します。",
  keihan:"京阪公式の列車位置データです。駅間では位置が粗く表示される場合があります。",
  meitetsu:"名鉄公式の列車位置データです。停車駅時刻は定刻で、遅れは反映されません。",
  kintetsu:"近鉄公式アプリの列車位置データです。発車案内は接近中の列車のみです。",
  osakametro:"Osaka Metro（e METRO）のデータです。種別・遅延・列車番号・停車駅時刻は含まれません。中央線の長田以東・堺筋線の天神橋筋六丁目以北は含まれません。",
  hankyu:"阪急沿線アプリのデータです。神戸高速線・堺筋線・能勢電鉄内の位置は含まれません。停車駅時刻は次駅以降のみです。",
  hanshin:"阪神アプリのデータです。山陽線・近鉄線内の位置と列車番号・停車駅時刻は含まれません。",
  nankai:"南海アプリのデータです。鋼索線は含まれません。停車駅時刻は次駅以降のみです。",
  nishitetsu:"西鉄公式の在線データです。貝塚線は対象外。列車番号・停車駅時刻は含まれません。",
  jrcentral:"JR東海公式の列車位置データです。在来線は両数が含まれません。東海道・山陽新幹線（東京～博多）はJR東海公式の列車走行位置・発車順序・個別列車時刻を表示します。",
  jrshikoku:"JR四国公式の列車位置データです。両数は含まれません。牟岐線・予土線は対象外です。",
  metro:"メトロ区間は東京メトロ公式、直通区間は各社の列車位置データです。埼玉高速区間は駅・発車案内のみで列車位置は表示しません。東葉高速線内は表示しません。",
 }[op]||"";}
function renderGenLocation(op,keepScroll=true){
 stackGroups={};
 const pane=$("pane-location"),scroll=pane.scrollTop;keepPaneHeight(pane);
 const st=genEnsure(op),line=genLine(op),station=genStation(op,line);
 const rows=line.stations.map((s,i)=>`
  <div class="st-row ${i%2?"alt":""} ${s[0]===st.sel.station?"current":""}" data-gstation="${esc(s[0])}">
   <button class="st-label" data-gpick="${esc(s[0])}">
    <span class="nm">${esc(s[2])}</span><br>${genNumHtml(s,line)}${typeDotsHtml(op,line.id,s[2],line.color)}
    ${s[4]&&(i===0||line.stations[i-1][4]!==s[4])
     ?`<span class="seg-label" style="--seg:${s[3]||line.color}">${esc(s[4])}</span>`:""}
   </button><span class="st-dot" style="border-color:${s[3]||line.color}"></span>${throughPillsHtml(op,line.id,s[2])}</div>`).join("");
 /* 区間色の縦線（直通区間を各社カラーで描く） */
 const segLines=[];
 line.stations.forEach((s,i)=>{
  const c=s[3]||line.color;
  const last=segLines[segLines.length-1];
  if(last&&last.color===c)last.end=i;
  else segLines.push({color:c,start:i,end:i});});
 /* 区間境界は隣接駅との中点まで伸ばし、接続部（渋谷等）で
    線が途切れたり基底色が露出したりしないようにする */
 const segHtml=segLines.map(g=>{
  const top=LOC_PAD+g.start*ROW_H+ROW_H/2-(g.start>0?ROW_H/2:0);
  const height=(g.end-g.start)*ROW_H+(g.start>0?ROW_H/2:0)
   +(g.end<line.stations.length-1?ROW_H/2:0);
  return `<div class="loc-seg" style="background:${g.color};top:${top}px;height:${height}px"></div>`;}).join("");
 const placed=st.trains.map(t=>({t,idx:genTrainIdx(t,line)}))
  .filter(x=>x.idx!=null&&x.idx>=-0.51&&x.idx<=line.stations.length-0.49);
 const groups={};
 placed.forEach(x=>{const k=x.idx+"_"+x.t.up;(groups[k]=groups[k]||[]).push(x);});
 const laneLast={true:[],false:[]};
 Object.values(groups).map(g=>g[0]).slice().sort((a,b)=>a.idx-b.idx).forEach(x=>{
  const y=LOC_PAD+x.idx*ROW_H+ROW_H/2;
  const lanes=laneLast[x.t.up];
  let lane=lanes.findIndex(lastY=>y-lastY>=96);
  if(lane<0){lane=lanes.length;lanes.push(y);}else lanes[lane]=y;
  x.lane=lane;});
 const cards=Object.values(groups).map(g=>{
  const{t,idx,lane}=g[0],y=LOC_PAD+idx*ROW_H+ROW_H/2;
  const style=genTrainTypeStyle(op,t,line);
  const dest=t.dest||genDirLabel(op,t.up?"up":"down",line).replace(/方面$/,"");
  const dispType=genDisplayType(op,line,t);
  /* カード帯のFライナー種別略称はFを付けて3文字（F快急／F急行／F特急） */
  const bandType=isFLinerTrain(t)&&dispType?"F"+dispType:dispType;
  const band=bandHtml(`${bandType}・${dest}`,t.cars?t.cars+"両":"",
   genDestNum(op,line,dest,t),isFLinerTrain(t)?flinerLogoHtml("in-band"):"",style);
  const delay=t.delay?`<span class="delay-bubble">+${t.delay}分</span>`:"";
  const layers=g.slice(1,3).map((x,i)=>
   `<span class="stack-wrap" style="transform:translate(${(i+1)*7}px,${(i+1)*8}px);z-index:${-1-i}"><span class="stack-layer"></span></span>`).join("");
  const count="";/* 同一区間複数本は重ね輪郭のみで本数表示なし（デザイン仕様） */
  let attr=`data-gen-train="${esc(t.key)}"`;
  if(g.length>1){
   const key="gen_"+op+"_"+idx+"_"+t.up;
   stackGroups[key]=g.map(x=>{const c=genTrainTypeStyle(op,x.t,line);
    return{operator:"gen",genOp:op,code:x.t.key,cls:"",
     style:typeStyleCss(c),numHtml:genDestNum(op,line,x.t.dest,x.t),
     type:genDisplayType(op,line,x.t)||"－",
     typeHtml:isFLinerTrain(x.t)?flinerLogoHtml("in-chip")+esc(genDisplayType(op,line,x.t)):typeNameHtml(genDisplayType(op,line,x.t)||"－",c),
     dest:formalDest(x.t.dest||""),destEstimated:!!x.t.destEstimated,
     sub:`${x.t.cars?x.t.cars+"両 ":""}${x.t.vehicleLabel?x.t.vehicleLabel+" ":""}${genNoDisp(trainOriginOp(x.t,op),x.t.no)}`,delay:x.t.delay||0};});
   attr=`data-stack="${key}"`;}
  return `<button class="train-card ${t.up?"up":"down"}" ${attr}
   style="${typeStyleCss(style)};top:${y}px;z-index:3">
   ${layers}${delay}${count}${trainCardBodyHtml(t.up,band,`<div class="sub">${trainIconSvg()}${cardPeopleHtml(crowdLevelOf(t))}${womenBadgeHtml({op:trainOriginOp(t,op),lineName:line.name,type:t.type,dest:t.dest,cars:t.cars})}</div>`)}
  </button>`;}).join("");
 pane.innerHTML=`<div class="loc-head">${operatorSwitchHtml()}${genBanner(op)}
  ${st.updated?`<p class="updated">${st.updated} 現在</p>`:""}
  </div><div class="dir-label top"><span>${esc(genDirLabel(op,"up",line))}</span></div>
  <div class="loc-wrap" style="height:${line.stations.length*ROW_H+LOC_PAD*2}px">
   <div class="loc-line" style="background:${line.color}"></div>${segHtml}
   <div class="loc-rows">${rows}</div>${cards}</div>
  <div class="dir-label bottom"><span>${esc(genDirLabel(op,"down",line))}</span></div>
  ${st.error||!placed.length?`<p class="empty">${esc(st.error||"現在この路線に表示できる列車がありません。")}${st.error?`<br><button class="chip" data-retry aria-pressed="true">再試行</button>`:""}</p>`:""}
  ${noteDetailsHtml(genNote(op))}`;
 bindGenCommon(op,pane);
 pane.querySelectorAll("[data-gpick]").forEach(b=>b.onclick=()=>selectGen(op,b.dataset.gpick,st.sel.dir));
 bindThroughPills(pane);
 pane.querySelectorAll("[data-gen-train]").forEach(b=>b.onclick=()=>{
  const t=st.trains.find(x=>x.key===b.dataset.genTrain);
  if(t)showGenTrainSheet(op,t);});
 pane.querySelectorAll("[data-stack]").forEach(b=>b.onclick=()=>showStackSheet(b.dataset.stack));
 if(keepScroll)restoreScroll(pane,scroll);}
function centerGenStation(smooth){
 const op=operator;if(!GEN_OPS.includes(op))return;
 const st=genEnsure(op),pane=$("pane-location");cancelPaneScrollRestore(pane);
 const row=pane.querySelector(`[data-gstation="${CSS.escape(st.sel.station)}"]`);
 if(!row)return;
 pane.scrollTo({top:Math.max(0,row.offsetTop+LOC_PAD-(pane.clientHeight+locHeadH(pane))/2+ROW_H/2),
  behavior:smooth&&!reducedMotion()?"smooth":"auto"});}
async function selectGen(op,stationId,dir,lineId){return withBusy("発車案内を読み込んでいます…",()=>selectGenInner(op,stationId,dir,lineId));}
async function selectGenInner(op,stationId,dir,lineId){
 const st=genEnsure(op);
 if(lineId&&lineId!==st.sel.line){
  st.sel={line:lineId,station:stationId,dir};
  store.set(op+"Sel",st.sel);expanded.clear();stopsCache.clear();updateAppBar();
  /* 路線切替時は直通相手区間も含めて取り直す（selectLineと同理由） */
  await refresh(true);
 }else{
  st.sel={...st.sel,station:stationId,dir};
  store.set(op+"Sel",st.sel);expanded.clear();stopsCache.clear();updateAppBar();renderAll(false);}
 if(view==="stations")setView(returnView||"depart");
 requestAnimationFrame(()=>centerGenStation(true));}
function renderGenStations(op,keepScroll=true){
 const pane=$("pane-stations");
 const _scroll=paneScrollCapture(pane,keepScroll);
 const st=genEnsure(op),q=searchQuery.trim();
 const myItems=st.my.map(m=>{
  const l=genLines(op).find(x=>x.id===m.line);if(!l)return null;
  const s=l.stations.find(x=>x[0]===m.station);if(!s)return null;
  return{label:s[2],sub:genLineDispName(op,l)+"・"+genDirLabel(op,m.dir,l),
   numHtml:genNumHtml(s,l),star:true,starOn:true,go:[m.line,m.station,m.dir]};}).filter(Boolean);
 pane.innerHTML=`${operatorSwitchHtml()}
  ${!q?nearbyHtml():""}
  ${muiHtml("search",{value:searchQuery,placeholder:"駅名で検索"},
    v=>{searchQuery=v;renderGenStations(op,false);})}
  ${!q&&myItems.length?sectionTitleHtml("","My駅","")+muiHtml("list",{items:myItems},
    (kind,i)=>{if(kind==="pick")selectGen(op,myItems[i].go[1],myItems[i].go[2],myItems[i].go[0]);}):""}
  ${[genLine(op)].map(line=>{
    /* 駅選択は自社駅のみ（直通先会社の駅は出さない）。
       区間ラベルが他社を指す駅を除く。自社駅が無い系統
       （南北線・三田線直通ビュー等）は全駅を出す。 */
    const ownStations=line.stations.filter(s=>{
     const sec=sectionOpFromLabel(s[4]);
     /* 南北線画面では埼玉高速区間の駅も選択できるようにする */
     return !sec||sec===op||(line.id==="namboku"&&sec==="saitama");});
    /* 常磐線各駅停車・千代田線・小田急線直通画面は伊勢原〜取手の
       全駅を駅選択に出す */
    const baseStations=(op==="metro"&&line.id==="chiyoda")?line.stations
     :ownStations.length?ownStations:line.stations;
    const items=baseStations.filter(s=>!q||s[2].includes(q));
    if(!items.length)return"";
    const list=items.map(s=>({
     label:s[2],numHtml:genNumHtml(s,line),
     dotsHtml:typeDotsHtml(op,line.id,s[2],line.color),
     star:true,starOn:st.my.some(m=>m.line===line.id&&m.station===s[0]),
     choices:[
      {label:genDirLabel(op,"up",line),kind:"pick",dir:"up"},
      {label:genDirLabel(op,"down",line),kind:"pick",dir:"down"},
      {label:"My駅（"+genDirLabel(op,"up",line)+"）",star:true,kind:"my",dir:"up",
       pressed:st.my.some(m=>m.line===line.id&&m.station===s[0]&&m.dir==="up")},
      {label:"My駅（"+genDirLabel(op,"down",line)+"）",star:true,kind:"my",dir:"down",
       pressed:st.my.some(m=>m.line===line.id&&m.station===s[0]&&m.dir==="down")}]}));
    return sectionTitleHtml(line.symbol,genLineDispName(op,line),line.color,line.numScope||"")+muiHtml("list",
     {items:list,openIndex:items.findIndex(s=>pickerOpen==="g"+op+line.id+"_"+s[0])},
     (kind,i,j)=>{
      const s=items[i];
      if(kind==="pick"||kind==="star"){
       pickerOpen=pickerOpen==="g"+op+line.id+"_"+s[0]?null:"g"+op+line.id+"_"+s[0];
       renderGenStations(op);}
      else if(kind==="choice"){const c=list[i].choices[j];
       if(c.kind==="pick")selectGen(op,s[0],c.dir,line.id);
       else{
        const item={line:line.id,station:s[0],dir:c.dir};
        if(st.my.some(m=>m.line===item.line&&m.station===item.station&&m.dir===c.dir))
         st.my=st.my.filter(m=>!(m.line===item.line&&m.station===item.station&&m.dir===c.dir));
        else st.my=[...st.my,item];
        myStationStore.save(op,st.my);renderGenStations(op);}}});}).join("")}
  <div style="height:24px"></div>`;
 bindOperatorSwitch(pane);bindNearby(pane);
 paneScrollRestore(pane,_scroll);}
/* 東武は列車別時刻表が無く、直通／地上発の路線判定も在線データだけでは
   難しいため、列車詳細ではJR東のように過ぎた駅を表示しない
   （次駅から行先まで）。停車中の駅も次駅ではないため、次がある場合は
   出さない。位置が画面路線で特定できない場合はそのまま出す。 */
function trimPassedStopsForDetail(op,t,line,stops){
 if(!stops||!stops.length||trainOriginOp(t,op)!=="tobu")return stops;
 const idx=genTrainIdx(t,line);
 if(idx==null||!line||!line.stations)return stops;
 const lis=stops.map(x=>{
  const i=line.stations.findIndex(st=>genNormName(st[2])===genNormName(x.name));
  return i>=0?i:null;});
 const matched=lis.filter(v=>v!=null);
 if(matched.length<2)return stops;
 const increasing=matched[matched.length-1]>matched[0];
 let start=stops.findIndex((x,i)=>{
  if(lis[i]==null)return false;
  return increasing?lis[i]>idx+0.01:lis[i]<idx-0.01;});
 if(start<0)start=stops.length-1; /* 終着駅停車中は終着だけ残す */
 if(start===0)return stops;
 const out=stops.slice(start);
 out.patternRange=stops.patternRange;
 out.patternFilterIdx=stops.patternFilterIdx;
 out.patternNote=stops.patternNote;
 out.trimmedPassed=true;
 return out;}
/* 東武詳細シートの推定時刻: 列車別時刻表が無いため、次停車駅の
   公式駅時刻表を種別・行先・現在位置・遅延で照合し、候補が一意に
   絞れる場合だけその時刻を付け、後続停車駅は各駅時刻表で
   前駅時刻より後・所要範囲内・次候補と5分以上離れた候補だけを
   連鎖させる。絞れない駅以降は時刻なしのまま（推測表示しない）。 */
const tobuTtCache=new Map();
async function tobuStationTimetable(line,rawLine,stationName,up){
 const nodeId=TOBU_TT_NODE[stationName];
 let linkId=TOBU_TT_LINK[rawLine.id];
 if(stationName==="押上")linkId="00000999";
 if(!nodeId||!linkId)return[];
 const key=[linkId,nodeId,up?0:1,timetableDw(),supplementBucket()].join("|");
 if(tobuTtCache.has(key))return tobuTtCache.get(key);
 let entries=[];
 try{entries=parseHtmlTimetable(await genFetchJson(
  `${API_BASE}/tobu/timetable?linkId=${linkId}&nodeId=${nodeId}&updown=${up?0:1}&dw=${timetableDw()}`),
  line,stationName);}catch(e){entries=[];}
 /* 直通境界駅は東武時刻表に地下鉄直通列車が載らない（北千住上りは
    浅草方面のみ、押上上りは発車なし、和光市は池袋方面のみ。
    2027-01-02実測）。メトロ公式時刻表を併せて引く。方向は
    種別・行先・時刻窓の照合で絞るため全方向分を候補にする */
 const metroNum={"北千住":"H22","押上":"Z14","和光市":"Y01"}[stationName];
 if(metroNum){
  try{entries=[...entries,...parseMetroTimetable(await genFetchJson(
   `${API_BASE}/metro/timetable?numbering=${metroNum}`),null)];}
  catch(e){/* メトロ分が取れなければ東武分だけで照合する */}}
 if(tobuTtCache.size>80)tobuTtCache.clear();
 tobuTtCache.set(key,entries);
 return entries;}
function tobuPickEntry(entries,t,accept){
 const cand=(entries||[])
  .filter(e=>destsEquivalent(t.dest,e.dest)&&typesEquivalent(t.type,e.type))
  .map(e=>({e,sched:genTimeMin(e.time)}))
  .filter(c=>c.sched!=null&&accept(c.sched))
  .sort((a,b)=>a.sched-b.sched);
 if(!cand.length)return null;
 const best=cand[0];
 const second=cand.find(c=>c.sched>best.sched);
 if(second&&second.sched-best.sched<5)return null;
 return best;}
async function enrichTobuDetailTimes(op,t,line,stops){
 if(!stops||!stops.length||trainOriginOp(t,op)!=="tobu")return stops;
 if(stops.some(x=>x.time||x.plan))return stops;
 const anchorPos=stops.findIndex(x=>!x.passing&&TOBU_TT_NODE[x.name]);
 if(anchorPos<0)return stops;
 const anchor=stops[anchorPos];
 const nextStop=stops.slice(anchorPos+1).find(x=>!x.passing);
 /* 次停車駅も含む東武自社線を特定し、進行方向をその線の座標で決める */
 let rawLine=null,anchorIdx=-1,up=null;
 for(const l of GEN_DATA.tobu){
  const ai=l.stations.findIndex(s=>genNormName(s[2])===genNormName(anchor.name));
  if(ai<0)continue;
  if(nextStop){
   const ni=l.stations.findIndex(s=>genNormName(s[2])===genNormName(nextStop.name));
   if(ni<0||ni===ai)continue;
   rawLine=l;anchorIdx=ai;up=ni<ai;break;}
  rawLine=l;anchorIdx=ai;up=!!t.up;break;}
 if(!rawLine||up==null)return stops;
 const now=jrNowMin(),delay=t.delay||0;
 const tIdx=genTrainIdx(t,line);
 const anchorScreenIdx=line?genStationIdxByName(line,anchor.name):null;
 const dist=(tIdx!=null&&anchorScreenIdx!=null)
  ?Math.abs(anchorScreenIdx-tIdx):1;
 const anchorEntries=await tobuStationTimetable(line,rawLine,anchor.name,up);
 /* 発車案内側の照合と同じ窓・一意条件。期待時刻に最も近い候補を採り、
    次候補が5分以内に近接する場合は絞れないものとして付けない */
 const cand=(anchorEntries||[])
  .filter(e=>destsEquivalent(t.dest,e.dest)&&typesEquivalent(t.type,e.type))
  .map(e=>({e,sched:genTimeMin(e.time),est:genTimeMin(e.time)+delay}))
  .filter(c=>c.sched!=null&&c.est>=now-2&&c.est<=now+dist*3+5)
  .sort((a,b)=>Math.abs(a.est-(now+dist*1.8))-Math.abs(b.est-(now+dist*1.8)));
 if(!cand.length)return stops;
 const best=cand[0];
 const second=cand.find(c=>Math.abs(c.est-best.est)>=1);
 if(second&&Math.abs(second.est-best.est)<5)return stops;
 const out=stops.map(x=>({...x}));
 out.patternRange=stops.patternRange;
 out.patternFilterIdx=stops.patternFilterIdx;
 out.trimmedPassed=stops.trimmedPassed;
 const setTime=(row,sched)=>{
  row.time=genFmtMin(sched+delay);
  row.plan=delay?genFmtMin(sched):"";
  row.estimated=true;};
 setTime(out[anchorPos],best.sched);
 let prevSched=best.sched,prevIdx=anchorIdx;
 for(let i=anchorPos+1;i<out.length;i++){
  const row=out[i];
  if(row.passing)continue;
  const si=rawLine.stations.findIndex(s=>genNormName(s[2])===genNormName(row.name));
  if(si<0)break; /* 東武区間を出たら連鎖を止める */
  if(up?si>=prevIdx:si<=prevIdx)break;
  const gap=Math.abs(si-prevIdx);
  const entries=await tobuStationTimetable(line,rawLine,row.name,up);
  const hit=tobuPickEntry(entries,t,
   sched=>sched>prevSched&&sched<=prevSched+gap*3+4);
  if(!hit)break;
  setTime(row,hit.sched);
  prevSched=hit.sched;prevIdx=si;}
 const note=(stops.patternNote||"")
  .replace("停車駅パターン（時刻なし）で表示。",
   "時刻は公式時刻表との照合による推定です。停車駅は種別パターンで表示。");
 out.patternNote=note||"時刻は公式時刻表との照合による推定です。停車駅は種別パターンで表示。";
 out.forEach(r=>{if(r.pattern)r.patternNote=out.patternNote;});
 return out;}
async function showGenTrainSheet(op,t){
 const line=genLine(op),style=genTrainTypeStyle(op,t,line),segColor=segmentColorForTrain(t,line,line.color);
 openSheet(`<div class="sheet-handle"></div><div class="dialog-body" style="padding:24px"><p class="loading">停車駅情報を読み込んでいます…</p></div>`);
 /* 列車別停車駅が無い列車は genLoadStops 内で保持パターンに落ちる */
 const stopsAll=await genLoadStops(op,t,line);
 const stops=await enrichTobuDetailTimes(op,t,line,
  trimPassedStopsForDetail(op,t,line,stopsAll));
 const idx=genTrainIdx(t,line);
 const posText=describePos(line.stations.map(s=>s[2]),idx,
  line.stations.indexOf(genStation(op,line)),t.up);
 let body;
 if(stops&&stops.length){
  body=timelineBox(genStopsHtml(stops,line,"",t.dest,{op,train:t,detail:true}),segColor,
   noteDetailsHtml(genNote(op)),{runningBeforeNext:!!stops.trimmedPassed});
 }else{
  /* 保持パターンも無い種別（特急・ライナー等）は駅列を推測表示しない。
     枠は時刻表がある場合と揃え、欠落であることだけを示す */
  body=timelineBox(`<p class="empty">停車駅・時刻情報は取得できません。</p>`,
   segColor,noteDetailsHtml(genNote(op)));}
 /* 特急名（愛称）は列車番号の上の行に出す（ロマンスカー号数と同じ位置）。
    時刻表がある列車は「○○〜○○間を走行中」を出さず、時刻表内の
    「現在走行中」の帯で示す。時刻表が無い列車だけ現在位置文を出す。 */
 const trainName=t.nickname||t.trainName||"";
 let noteText=t.note||"";
 if(trainName&&noteText===trainName)noteText="";
 else if(trainName&&noteText.startsWith(trainName+"・"))noteText=noteText.slice(trainName.length+1);
 const hasTimetable=!!(stops&&stops.length);
 /* パターン表示で現在位置が表示範囲外のときは走行中帯が出ないため位置文を残す */
 const isPattern=!!(stops&&stops[0]&&stops[0].pattern);
 const posInPattern=!isPattern||!stops.patternRange||idx==null
  ||(idx>=stops.patternRange[0]-0.51&&idx<=stops.patternRange[1]+0.51);
 openSheet(`<div class="sheet-handle"></div>
  ${trainSheetHead({line:genTrainSystemLabel(op,t,line),lineColor:segColor,
   typeHtml:typeChipHtml(style,genDisplayType(op,line,t),isFLinerTrain(t)?flinerLogoHtml("in-chip"):""),
   trainName,no:t.no?genNoDisp(trainOriginOp(t,op),t.no):"",noLabel:t.noLabel||"",from:t.fromName||"",cars:t.cars||"",
   destNumHtml:genDestNum(op,line,t.dest,t),
   dest:formalDest(t.dest||genDirLabel(op,t.up?"up":"down",line).replace(/方面$/,"")),
   destSuffix:!!(t.dest&&!/方面$/.test(t.dest)),destEstimated:!!t.destEstimated,
   delay:t.delay||0,
   womenHtml:womenLinkHtml({op:trainOriginOp(t,op),lineName:line.name,
    type:t.type,dest:t.dest,cars:t.cars}),
   metaHtml:`${t.platform?`<span>${esc(platformLabel(t.platform))}</span>`:""}
    ${t.vehicleDetail?`<span>${esc(t.vehicleDetail)}</span>`:""}
    ${(!hasTimetable||!posInPattern)&&posText?`<span>${esc(posText)}</span>`:""}${noteText?`<span>${esc(noteText)}</span>`:""}`})}
  ${crowdCardHtml(crowdLevelOf(t),crowdNoteOf(t),t)}
  <div class="dialog-body" id="sheetBody" style="padding:0">${body}</div>
  <div class="dialog-actions"><button class="btn-text" onclick="closeSheet()">閉じる</button></div>`);
 scrollSheetToNext();}
function genMyItemsAll(){
 const items=[];
 for(const op of GEN_OPS){
  const st=genEnsure(op);
  for(const m of st.my){
   const l=genLines(op).find(x=>x.id===m.line);if(!l)continue;
   const s=l.stations.find(x=>x[0]===m.station);if(!s)continue;
   items.push({op,label:s[2],sub:GEN_META[op].short+"・"+genLineDispName(op,l),color:l.color,numHtml:genNumHtml(s,l),go:[m.line,m.station,m.dir]});}}
 return items;}
/* ===== 更新・初期化 ===== */
function renderAll(keepScroll=true){
 if(keepScroll&&userScrolling()&&!dialogOpen){
  deferRenderIfScrolling(()=>renderAll(true));return;}
 renderDepart(keepScroll);renderLocation(keepScroll);
 /* 一覧系ペインは列車データに依存しないため、自動更新では再描画しない
    （再描画するとスクロールが先頭へ戻る）。未描画の場合のみ描く。 */
 const listPane=$("pane-"+view);
 const listEmpty=!listPane||!listPane.innerHTML.trim();
 if(view==="stations"&&(!keepScroll||listEmpty))renderStations(keepScroll);
 if(view==="more"&&(!keepScroll||listEmpty))renderMore(keepScroll);
 if(view==="home"&&(!keepScroll||listEmpty))renderHome(keepScroll);
 if(view==="lines"&&(!keepScroll||listEmpty))renderLines(keepScroll);
 renderNav();}
let refreshing=false,refreshQueued=false,refreshingOp=null;
function showRefreshError(e){
 const html=`<div class="card summary" style="flex-direction:column;align-items:flex-start;gap:10px">
  <span>データを取得できませんでした（${esc(e.message)}）</span>
  <button class="chip" data-retry aria-pressed="true">再試行</button></div>`;
 for(const id of["pane-depart","pane-location"]){
  const pane=$(id);
  if(pane&&(!pane.innerHTML.trim()||pane.querySelector(".loading")))pane.innerHTML=html;}}
document.addEventListener("click",e=>{
 if(e.target.closest("[data-retry]"))refresh(true);});
let refreshSeq=0;
async function refresh(manual){
 /* 前の取得が終わっていなくても、手動更新・事業者切替では新しい取得を
    並行して始める（古い取得の結果はopAtStart不一致で捨てられる）。
    従来はrefreshingの間キューに積むだけで、返らない取得があると
    切り替え先まで無限ローディングになっていた。 */
 /* 同一事業者の並行取得は、古い取得が後から列車一覧を上書きしたり
    直通相手列車を二重に足したりするため直列化する。事業者切替時は
    切り替え先を待たせないよう並行を許す。 */
 if(refreshing&&(!manual||refreshingOp===operator)){
  refreshQueued=true;
  if(manual){manualRefreshingUi=true;emitState();}
  return;}
 const myGen=++refreshSeq;
 refreshing=true;refreshingUi=true;if(manual)manualRefreshingUi=true;emitState();
 const opAtStart=operator;refreshingOp=opAtStart;
 /* ウォッチドッグ: 25秒経っても読み込み表示のままならエラー＋再試行を出す */
 setTimeout(()=>{
  if(myGen!==refreshSeq||operator!==opAtStart)return;
  const pane=$("pane-depart");
  if(pane&&pane.querySelector(".loading"))
   showRefreshError(new Error("タイムアウト（通信が混み合っています）"));
 },25000);
 try{
  if(GEN_OPS.includes(operator)){await refreshGen(operator);}
  else if(operator==="keio"){await refreshKeio();}
  else if(operator==="jr"){await refreshJr();}
  else if(operator==="toei"){await refreshToei();}
  else if(operator==="sotetsu"){await refreshSotetsu();}
  else{
   const[tr,st,sd,dep,romUp,romDown,romDep,...romAnchors]=await Promise.all([
    api("/trains"),api("/service/status/1"),api("/service/status_detail"),
    api(`/trains/schedules/depart?station_code=${sel.station}&up_down=${DIRECTIONS[sel.direction].upDown}&direction=${sel.direction}`)
     .catch(()=>({schedules:[]})),
    api("/romancecars?up_down=01").catch(()=>({trains:[]})),
    api("/romancecars?up_down=10").catch(()=>({trains:[]})),
    api(`/romancecars/schedules/depart?station_code=${sel.station}&up_down=${DIRECTIONS[sel.direction].upDown}&direction=${sel.direction}`)
     .catch(()=>({schedules:[]})),
    ...[["002","01",1],["001","10",2],["047","10",2],["047","01",1],["051","01",1],["066","01",6],["077","01",5],["028","01",1],["028","10",4]].map(([sc,ud,di])=>
     api(`/romancecars/schedules/depart?station_code=${sc}&up_down=${ud}&direction=${di}`)
      .catch(()=>({schedules:[]}))) ]);
   romanceMap=new Map();
   for(const r of[...(romUp.trains||[]),...(romDown.trains||[])])
    if(r.train_code)romanceMap.set(r.train_code,{type:r.romancecar_type||""});
   for(const r of[...romAnchors.flatMap(a=>a.schedules||[]),...(romDep.schedules||[])])
    if(r.train_code)romanceMap.set(r.train_code,
     {name:r.train_name||"",type:r.romancecar_type||romanceMap.get(r.train_code)?.type||""});
   trains=tr.trains||[];
   statusList=st.status||[];
   departureStatus=statusList.length?statusList[statusList.length-1].departure_status:null;
   statusDetail=sd.train_service_status_detail||null;
   blocks=sd.influence_block_state||[];
   schedules=dep.schedules||[];
   const n=new Date();
   updatedAt=`${String(n.getHours()).padStart(2,"0")}:${String(n.getMinutes()).padStart(2,"0")}:${String(n.getSeconds()).padStart(2,"0")}`;
  }
  if(operator!==opAtStart){refreshQueued=true;}
  else{updateAppBar();renderAll(true);}
 }catch(e){
  if(operator===opAtStart){
   snack("データ取得に失敗しました: "+e.message);
   showRefreshError(e);
  }else refreshQueued=true;
 }finally{
  if(myGen===refreshSeq){refreshing=false;refreshingOp=null;refreshingUi=false;manualRefreshingUi=false;emitState();}
  if(refreshQueued&&myGen===refreshSeq){refreshQueued=false;refresh(true);}}}
(async function init(){
 applyTheme();
 const _sw=$("autoSwitch");if(_sw)_sw.setAttribute("aria-checked",String(autoRefresh));
 setView(matchMedia("(min-width:1024px)").matches?"depart":"depart");
 try{
  const[master,stops,bus]=await Promise.all([
   api("/master/data?types=station"),api("/master/train_type_stoppings"),
   api("/bus/list").catch(()=>({bus:[]}))]);
  stations=master.stations||[];stoppings=Array.isArray(stops)?stops:(stops?.stoppings||stops?.data||[]);
  busList=bus.bus||bus.list||[];
 }catch(e){snack("駅マスタ取得失敗: "+e.message);}
 if(operator==="keio")await loadKeioMasters();
 /* 前回JR常磐線各駅停車（画面49）で終わっていた場合は直通1画面で開く */
 if(operator==="jr"&&selJ.screen==="49"){
  const line=genLines("metro").find(l=>l.id==="chiyoda");
  const st=line?.stations.find(s=>s[2]===jrStation()?.[1])
   ||line?.stations.find(s=>s[2]==="北千住");
  if(line&&st){const gst=genEnsure("metro");
   gst.sel={line:"chiyoda",station:st[0],dir:selJ.dir==="down"?"up":"down"};
   store.set("metroSel",gst.sel);operator="metro";store.set("operator","metro");}}
 updateAppBar();
 await refresh(true);
 if(!params.get("operator")&&store.get("operator",null)==null)showHome();
 restartTimer();
 requestAnimationFrame(()=>{
  if(GEN_OPS.includes(operator))centerGenStation(false);
  else if(operator==="keio")centerKeioStation(false);
  else if(operator==="jr")centerJrStation(false);
  else if(operator==="toei")centerToeiStation(false);
  else if(operator==="sotetsu")centerSotetsuStation(false);else centerStation(false);});
})();

/* ===== React/MUIシェル向けブリッジ ===== */
window.closeDialog=closeDialog;
window.closeSheet=closeSheet;
window.__trainApp={
 setView,showHome,showLines,setOperator,refresh,cycleTheme,setAuto,navigateThrough,setLang,
 audit:{transferEntries,transferKey,extraNumberingImg,numBadgeHtml,sectionTitleHtml,
  destNumOdakyu,destNumKeio,destNumJr,destNumToei,destNumSotetsu,genDestNum,isShinkansenContext,sectionNumHtml,sotetsuStationNum,sotetsuStationNumHtml,sotetsuRouteHint,globalDestNum,
  operatorLineGroups,genLineDispName,lineColorSquareHtml,currentStationName,metroLines,genLines,genNumHtml,otherNumberingImg,regionCompatible,transferChipsHtml,trainCardBodyHtml,bandHtml,trainIconSvg,isFLinerTrain,flinerSectionType,genDisplayType,displayTypeName,normalizeTypeName,flinerLogoHtml,metroRouteEnd,translateText,stationEn,genTrainIdx,genApproaching,genTrainSystemLabel,typeStyleFor,TYPE_STYLE_TABLE,typeNameHtml,typeChipHtml,jrTypeStyle,sotetsuTypeStyle,formalDest,displayDest,airportDestGroup,airportDestNumHtml,abbrDest,typeAbbrForBand,destAbbrForBand,textWidthUnits,truncationNoticeHtml,stripPrefecture,TOYO_DEST_NUM,globalDestNum,flinerSectionCompany,flinerSectionStyle,genTrainTypeStyle,jrNicknameLabel,jrAllowedLineNames,genNoDisp,normTrainNo,typesEquivalent,destsEquivalent,supplementEntryValid,mergeTimetableSupplement,sortDepartList,departSortKey,genStopsHtml,stopRowHtml,genStopsFromList,GEN_DATA,odakyuNumHtml,odakyuStopNumHtml,routeSymbolImg,jrComplementedNum,JR_SCREEN_SYMBOL,genStationIdxByName,
  routeNumberingForStops,hiyoshiNumCode,rinkaiNumHtml,RINKAI_NUM,tlNumHtml,sotetsuPassedFlags,routeSequences,HOMONYM_SPLITS,homonymClusterOf,
  womenOnlyInfo,womenBadgeHtml,womenLinkHtml,womenChipText,GEN_OPS,branchDir,branchDirChips,throughPillsHtml,THROUGH_LINKS,sotetsuDirLabel,
  patternStopsForTrain,patternPassesStation,trimPassedStopsForDetail,STOP_PATTERNS,finalTrainFlags,kintetsuStopNum,genLoadStops,insertPassingStops,genEnsure,branchGuideText,parseMetroTimetable,supplementProof,keiseiMainEkitanIdx,validClockTime,fetchTimetableSupplement,tobuPickEntry,enrichTobuDetailTimes,
  peekTimetableSupplement,supplementCacheKey,timetableSupplementCache,
  genStopsSummary:(op)=>{const st=genEnsure(op);const by={};
   for(const t of st.trains){const k=(t.originOp||op)+"/"+(t.stopsLoader?"stops":"nostops");
    by[k]=(by[k]||0)+1;}
   return{total:st.trains.length,by,
    nostops:st.trains.filter(t=>!t.stopsLoader).slice(0,8)
     .map(t=>({originOp:t.originOp,type:t.type,dest:t.dest,no:t.no,note:t.note||""}))};},
  odakyuSplitSections,odakyuMergeSections,odakyuAppendSupplementStops,odakyuPartHeading,
  jrUtsunomiyaExtendedScreen,jrChuoExtendedScreen,
  stationIndexByName,nearbyMatchStation,nearbyMatchStations,nearbyLineLabel,nearbySelectStations,busStopMatches,busQueryVariants},
 getState:()=>({view,operator,autoRefresh,themePref,lang,busy:busyVisible,busyLabel,refreshing:refreshingUi,manualRefreshing:manualRefreshingUi,
  dark:document.documentElement.dataset.theme==="dark",
  title:document.getElementById("appTitle")?.textContent||"",
  subtitle:document.getElementById("appSubtitle")?.textContent||""}),
};
emitState();
