/* 阪急電鉄 路線・駅マスタと在線正規化（2026-12-21 公式アプリ解析・実測）。
   マスタ: 阪急沿線アプリ API GET cdn.hankyu-app.com/v1/station/all/
   在線: GET /v1/train/positions/?train_position_line_id=1..10
     1神戸本線 2宝塚本線 3京都本線 4今津北線 5今津南線 6伊丹線 7甲陽線
     8箕面線 9千里線 10嵐山線（能勢電鉄は在線対象外）。
   認証: x-auth-token ヘッダ必須（アプリ同梱の共通値。値はコードに書かず
     Worker secret HANKYU_AUTH_TOKEN に置く）。CORSなしのためWorker中継。
   フィールド: operation_number（運用番号。路線間で重複あり）, destination,
     from_station/to_station（駅id。to=nullは駅停車中）, line_destination_id,
     delay, is_display_delay, train_kind_key/name, direction（1=下り/0=上り。
     今津線のみ西宮北口が上下境界）, track_number（番線）。両数は含まれない。
   列車詳細: GET /v1/train/detail/?operation_number=&train_position_line_id=
     &line_destination_id= → train.train_timetable[{time,time_real,station_name}]
     （time=nullは通過駅。次駅以降のみ）。
   駅発車案内: GET /v1/station/{id}/timetable/?station_line_direction_id=
     → 直近4本のみ（公式上限）。位置は阪急線内のみ（花隈・柴島まで）。 */
export const HANKYU_LINES=[{"id":"kobe","name":"神戸本線","symbol":"HK","color":"#1B68A0","posLines":[1],"numScope":"hankyu","stations":[["1","HK01","大阪梅田","#1B68A0","神戸本線"],["16","HK02","中津","#1B68A0","神戸本線"],["2","HK03","十三","#1B68A0","神戸本線"],["17","HK04","神崎川","#1B68A0","神戸本線"],["3","HK05","園田","#1B68A0","神戸本線"],["4","HK06","塚口","#1B68A0","神戸本線"],["18","HK07","武庫之荘","#1B68A0","神戸本線"],["5","HK08","西宮北口","#1B68A0","神戸本線"],["6","HK09","夙川","#1B68A0","神戸本線"],["19","HK10","芦屋川","#1B68A0","神戸本線"],["15","HK11","岡本","#1B68A0","神戸本線"],["7","HK12","御影","#1B68A0","神戸本線"],["8","HK13","六甲","#1B68A0","神戸本線"],["20","HK14","王子公園","#1B68A0","神戸本線"],["21","HK15","春日野道","#1B68A0","神戸本線"],["9","HK16","神戸三宮","#1B68A0","神戸本線"],["31","HK17","花隈","#1B68A0","神戸本線"],["HS35","HS35","高速神戸","#0068b7","神戸高速線","hanshin"],["HS36","HS36","新開地","#0068b7","神戸高速線","hanshin"]]},{"id":"takarazuka","name":"宝塚本線","symbol":"HK","color":"#C36E1A","posLines":[2],"numScope":"hankyu","stations":[["1","HK01","大阪梅田","#C36E1A","宝塚本線"],["16","HK02","中津","#C36E1A","宝塚本線"],["2","HK03","十三","#C36E1A","宝塚本線"],["40","HK41","三国","#C36E1A","宝塚本線"],["32","HK42","庄内","#C36E1A","宝塚本線"],["41","HK43","服部天神","#C36E1A","宝塚本線"],["33","HK44","曽根","#C36E1A","宝塚本線"],["42","HK45","岡町","#C36E1A","宝塚本線"],["34","HK46","豊中","#C36E1A","宝塚本線"],["43","HK47","蛍池","#C36E1A","宝塚本線"],["35","HK48","石橋阪大前","#C36E1A","宝塚本線"],["36","HK49","池田","#C36E1A","宝塚本線"],["37","HK50","川西能勢口","#C36E1A","宝塚本線"],["38","HK51","雲雀丘花屋敷","#C36E1A","宝塚本線"],["44","HK52","山本","#C36E1A","宝塚本線"],["45","HK53","中山観音","#C36E1A","宝塚本線"],["46","HK54","売布神社","#C36E1A","宝塚本線"],["47","HK55","清荒神","#C36E1A","宝塚本線"],["12","HK56","宝塚","#C36E1A","宝塚本線"]]},{"id":"kyoto","name":"京都本線","symbol":"HK","color":"#367750","posLines":[3],"numScope":"hankyu","stations":[["1","HK01","大阪梅田","#367750","京都本線"],["2","HK03","十三","#367750","京都本線"],["62","HK61","南方","#367750","京都本線"],["63","HK62","崇禅寺","#367750","京都本線"],["50","HK63","淡路","#367750","京都本線"],["64","HK64","上新庄","#367750","京都本線"],["51","HK65","相川","#367750","京都本線"],["52","HK66","正雀","#367750","京都本線"],["86","HK67","摂津市","#367750","京都本線"],["65","HK68","南茨木","#367750","京都本線"],["53","HK69","茨木市","#367750","京都本線"],["66","HK70","総持寺","#367750","京都本線"],["54","HK71","富田","#367750","京都本線"],["55","HK72","高槻市","#367750","京都本線"],["67","HK73","上牧","#367750","京都本線"],["68","HK74","水無瀬","#367750","京都本線"],["69","HK75","大山崎","#367750","京都本線"],["87","HK76","西山天王山","#367750","京都本線"],["56","HK77","長岡天神","#367750","京都本線"],["70","HK78","西向日","#367750","京都本線"],["71","HK79","東向日","#367750","京都本線"],["85","HK80","洛西口","#367750","京都本線"],["57","HK81","桂","#367750","京都本線"],["72","HK82","西京極","#367750","京都本線"],["73","HK83","西院","#367750","京都本線"],["74","HK84","大宮","#367750","京都本線"],["75","HK85","烏丸","#367750","京都本線"],["58","HK86","京都河原町","#367750","京都本線"]]},{"id":"senri","name":"千里線","symbol":"HK","color":"#367750","posLines":[9],"numScope":"hankyu","stations":[["K11","K11","天神橋筋六丁目","#B34422","堺筋線","osakametro-k"],["60","HK87","柴島","#367750","千里線"],["50","HK63","淡路","#367750","千里線"],["82","HK88","下新庄","#367750","千里線"],["81","HK89","吹田","#367750","千里線"],["80","HK90","豊津","#367750","千里線"],["79","HK91","関大前","#367750","千里線"],["78","HK92","千里山","#367750","千里線"],["77","HK93","南千里","#367750","千里線"],["76","HK94","山田","#367750","千里線"],["59","HK95","北千里","#367750","千里線"]]},{"id":"arashiyama","name":"嵐山線","symbol":"HK","color":"#367750","posLines":[10],"numScope":"hankyu","stations":[["57","HK81","桂","#367750","嵐山線"],["84","HK96","上桂","#367750","嵐山線"],["83","HK97","松尾大社","#367750","嵐山線"],["61","HK98","嵐山","#367750","嵐山線"]]},{"id":"imazu","name":"今津線","symbol":"HK","color":"#1B68A0","posLines":[4,5],"numScope":"hankyu","stations":[["10","HK21","今津","#1B68A0","今津線"],["22","HK22","阪神国道","#1B68A0","今津線"],["5","HK08","西宮北口","#1B68A0","今津線"],["23","HK23","門戸厄神","#1B68A0","今津線"],["24","HK24","甲東園","#1B68A0","今津線"],["11","HK25","仁川","#1B68A0","今津線"],["25","HK26","小林","#1B68A0","今津線"],["26","HK27","逆瀬川","#1B68A0","今津線"],["27","HK28","宝塚南口","#1B68A0","今津線"],["12","HK56","宝塚","#1B68A0","今津線"]]},{"id":"itami","name":"伊丹線","symbol":"HK","color":"#1B68A0","posLines":[6],"numScope":"hankyu","stations":[["4","HK06","塚口","#1B68A0","伊丹線"],["28","HK18","稲野","#1B68A0","伊丹線"],["29","HK19","新伊丹","#1B68A0","伊丹線"],["13","HK20","伊丹","#1B68A0","伊丹線"]]},{"id":"koyo","name":"甲陽線","symbol":"HK","color":"#1B68A0","posLines":[7],"numScope":"hankyu","stations":[["6","HK09","夙川","#1B68A0","甲陽線"],["30","HK29","苦楽園口","#1B68A0","甲陽線"],["14","HK30","甲陽園","#1B68A0","甲陽線"]]},{"id":"mino","name":"箕面線","symbol":"HK","color":"#C36E1A","posLines":[8],"numScope":"hankyu","stations":[["35","HK48","石橋阪大前","#C36E1A","箕面線"],["48","HK57","桜井","#C36E1A","箕面線"],["49","HK58","牧落","#C36E1A","箕面線"],["39","HK59","箕面","#C36E1A","箕面線"]]}];
export const HANKYU_DEST_NUM={"大阪梅田":["HK01","hankyu"],"中津":["HK02","hankyu"],"十三":["HK03","hankyu"],"神崎川":["HK04","hankyu"],"園田":["HK05","hankyu"],"塚口":["HK06","hankyu"],"武庫之荘":["HK07","hankyu"],"西宮北口":["HK08","hankyu"],"夙川":["HK09","hankyu"],"芦屋川":["HK10","hankyu"],"岡本":["HK11","hankyu"],"御影":["HK12","hankyu"],"六甲":["HK13","hankyu"],"王子公園":["HK14","hankyu"],"春日野道":["HK15","hankyu"],"神戸三宮":["HK16","hankyu"],"花隈":["HK17","hankyu"],"稲野":["HK18","hankyu"],"新伊丹":["HK19","hankyu"],"伊丹":["HK20","hankyu"],"今津":["HK21","hankyu"],"阪神国道":["HK22","hankyu"],"門戸厄神":["HK23","hankyu"],"甲東園":["HK24","hankyu"],"仁川":["HK25","hankyu"],"小林":["HK26","hankyu"],"逆瀬川":["HK27","hankyu"],"宝塚南口":["HK28","hankyu"],"宝塚":["HK56","hankyu"],"苦楽園口":["HK29","hankyu"],"甲陽園":["HK30","hankyu"],"三国":["HK41","hankyu"],"庄内":["HK42","hankyu"],"服部天神":["HK43","hankyu"],"曽根":["HK44","hankyu"],"岡町":["HK45","hankyu"],"豊中":["HK46","hankyu"],"蛍池":["HK47","hankyu"],"石橋阪大前":["HK48","hankyu"],"池田":["HK49","hankyu"],"川西能勢口":["NS01","hankyu"],"雲雀丘花屋敷":["HK51","hankyu"],"山本":["HK52","hankyu"],"中山観音":["HK53","hankyu"],"売布神社":["HK54","hankyu"],"清荒神":["HK55","hankyu"],"桜井":["HK57","hankyu"],"牧落":["HK58","hankyu"],"箕面":["HK59","hankyu"],"南方":["HK61","hankyu"],"崇禅寺":["HK62","hankyu"],"淡路":["HK63","hankyu"],"上新庄":["HK64","hankyu"],"相川":["HK65","hankyu"],"正雀":["HK66","hankyu"],"摂津市":["HK67","hankyu"],"南茨木":["HK68","hankyu"],"茨木市":["HK69","hankyu"],"総持寺":["HK70","hankyu"],"富田":["HK71","hankyu"],"高槻市":["HK72","hankyu"],"上牧":["HK73","hankyu"],"水無瀬":["HK74","hankyu"],"大山崎":["HK75","hankyu"],"西山天王山":["HK76","hankyu"],"長岡天神":["HK77","hankyu"],"西向日":["HK78","hankyu"],"東向日":["HK79","hankyu"],"洛西口":["HK80","hankyu"],"桂":["HK81","hankyu"],"西京極":["HK82","hankyu"],"西院":["HK83","hankyu"],"大宮":["HK84","hankyu"],"烏丸":["HK85","hankyu"],"京都河原町":["HK86","hankyu"],"柴島":["HK87","hankyu"],"下新庄":["HK88","hankyu"],"吹田":["HK89","hankyu"],"豊津":["HK90","hankyu"],"関大前":["HK91","hankyu"],"千里山":["HK92","hankyu"],"南千里":["HK93","hankyu"],"山田":["HK94","hankyu"],"北千里":["HK95","hankyu"],"上桂":["HK96","hankyu"],"松尾大社":["HK97","hankyu"],"嵐山":["HK98","hankyu"],"絹延橋":["NS02","hankyu"],"滝山":["NS03","hankyu"],"鶯の森":["NS04","hankyu"],"鼓滝":["NS05","hankyu"],"多田":["NS06","hankyu"],"平野":["NS07","hankyu"],"一の鳥居":["NS08","hankyu"],"畦野":["NS09","hankyu"],"山下":["NS10","hankyu"],"笹部":["NS11","hankyu"],"光風台":["NS12","hankyu"],"ときわ台":["NS13","hankyu"],"妙見口":["NS14","hankyu"],"日生中央":["NS21","hankyu"],"高速神戸":["HS35","hanshin"],"新開地":["HS36","hanshin"],"天神橋筋六丁目":["K11","osakametro-k"],"扇町":["K12","osakametro-k"],"南森町":["K13","osakametro-k"],"北浜":["K14","osakametro-k"],"堺筋本町":["K15","osakametro-k"],"長堀橋":["K16","osakametro-k"],"日本橋":["K17","osakametro-k"],"恵美須町":["K18","osakametro-k"],"動物園前":["K19","osakametro-k"],"天下茶屋":["K20","osakametro-k"]};
export const HANKYU_KIND_NAMES={local:"普通",semi_express:"準急",express:"急行",
 limited_express:"特急"};
const HANKYU_JUNCTION={senri:["淡路",["京都河原町","高槻市","大阪梅田"]],
 kyoto:["淡路",["北千里","天下茶屋"]]};
export function hankyuTrains(dataByPosLine,fetchDetail){
 const out=[];
 for(const line of HANKYU_LINES){
  const idxById=new Map(line.stations.map((s,i)=>[String(s[0]),i]));
  for(const posLine of line.posLines){
   const data=dataByPosLine[posLine];
   for(const r of (data&&data.positions)||[]){
    const fi=idxById.get(String(r.from_station));
    if(fi==null)continue;
    const ti=r.to_station!=null?idxById.get(String(r.to_station)):null;
    const idx=ti!=null?(fi+ti)/2:fi;
    /* up=画面先頭方面。今津線は西宮北口が上下境界のため位置路線で反転する */
    let up=posLine===4?r.direction===1:r.direction===0;
    if(ti!=null&&ti!==fi)up=ti<fi;
    const dest=r.destination||"";
    let routeEndIdx=null;
    const junc=HANKYU_JUNCTION[line.id];
    if(junc&&junc[1].includes(dest)){
     routeEndIdx=idxById.get(String(line.stations.find(s=>s[2]===junc[0])[0]));
     if(line.id==="senri")up=true;}
    const dn=HANKYU_DEST_NUM[dest];
    const t={originOp:"hankyu",
     key:"hankyu_"+posLine+"_"+r.operation_number+"_"+r.from_station,
     no:String(r.operation_number||""),type:r.train_kind_name||"",
     dest,destNum:dn?dn[0]:"",destNumScope:dn?dn[1]:"",
     delay:r.is_display_delay===false?0:(+r.delay||0),cars:null,up,
     platform:ti==null&&+r.track_number>0?String(r.track_number):"",
     posByLine:{[line.id]:idx},routeEndIdx,note:"",raw:r};
    t.stopsLoader=async()=>{
     const d=await fetchDetail(posLine,r.operation_number,r.line_destination_id);
     const tt=(d&&d.train&&d.train.train_timetable)||[];
     return tt.map(x=>{const e=HANKYU_DEST_NUM[x.station_name];
      return{name:x.station_name,num:e?e[0]:"",numScope:e?e[1]:"",
       time:x.time_real||x.time||"",plan:x.time||"",passing:!x.time};})
      .filter(x=>x.name);};
    out.push(t);}}}
 return out;}
