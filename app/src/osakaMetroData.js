/* Osaka Metro（＋北大阪急行線）路線・駅マスタと在線正規化（2026-12-21 公式取得）。
   マスタ: e METRO 静的配信 route.json / routeStation.json（公開JSON）。
   在線: GET api.mobility-operation-info.emetro-app.osakametro.co.jp/app/api/v1/
     trainlocation?route_code=1..9（X-Api-Key必須。Webバンドル同梱の公開クライアント
     キーのため値はコードに書かず Worker secret OSAKAMETRO_API_KEY に置く）。
   フィールド: directionId(A=リスト先頭方面/B=末尾方面), fromStationCode,
     toStationCode, progress(0=駅停車/1.0・2.0=駅間), terminalStationCode,
     vehicleNumber(車両番号。列車番号ではない), trainCarCongestionList(号車別混雑率%),
     trainCarTemperatureList。種別・遅延・停車駅時刻は含まれない。
   中央線は長田以東（近鉄けいはんな線）、堺筋線は天神橋筋六丁目以北（阪急線）の
   列車位置は含まれず、行先コードのみ C24〜C30 / HK63・HK72・HK95 等で返る。 */
export const OSAKAMETRO_LINES=[{"id":"midosuji","name":"御堂筋線・北大阪急行線","symbol":"M","color":"#DC2715","routeCode":"1","numScope":"osakametro-m","stations":[["M06","M06","箕面萱野","#DC2715","北大阪急行線"],["M07","M07","箕面船場阪大前","#DC2715","北大阪急行線"],["M08","M08","千里中央","#DC2715","北大阪急行線"],["M09","M09","桃山台","#DC2715","北大阪急行線"],["M10","M10","緑地公園","#DC2715","北大阪急行線"],["M11","M11","江坂","#DC2715","御堂筋線"],["M12","M12","東三国","#DC2715","御堂筋線"],["M13","M13","新大阪","#DC2715","御堂筋線"],["M14","M14","西中島南方","#DC2715","御堂筋線"],["M15","M15","中津","#DC2715","御堂筋線"],["M16","M16","梅田","#DC2715","御堂筋線"],["M17","M17","淀屋橋","#DC2715","御堂筋線"],["M18","M18","本町","#DC2715","御堂筋線"],["M19","M19","心斎橋","#DC2715","御堂筋線"],["M20","M20","なんば","#DC2715","御堂筋線"],["M21","M21","大国町","#DC2715","御堂筋線"],["M22","M22","動物園前","#DC2715","御堂筋線"],["M23","M23","天王寺","#DC2715","御堂筋線"],["M24","M24","昭和町","#DC2715","御堂筋線"],["M25","M25","西田辺","#DC2715","御堂筋線"],["M26","M26","長居","#DC2715","御堂筋線"],["M27","M27","あびこ","#DC2715","御堂筋線"],["M28","M28","北花田","#DC2715","御堂筋線"],["M29","M29","新金岡","#DC2715","御堂筋線"],["M30","M30","なかもず","#DC2715","御堂筋線"]]},{"id":"tanimachi","name":"谷町線","symbol":"T","color":"#AB1C87","routeCode":"2","numScope":"osakametro-t","stations":[["T11","T11","大日"],["T12","T12","守口"],["T13","T13","太子橋今市"],["T14","T14","千林大宮"],["T15","T15","関目高殿"],["T16","T16","野江内代"],["T17","T17","都島"],["T18","T18","天神橋筋六丁目"],["T19","T19","中崎町"],["T20","T20","東梅田"],["T21","T21","南森町"],["T22","T22","天満橋"],["T23","T23","谷町四丁目"],["T24","T24","谷町六丁目"],["T25","T25","谷町九丁目"],["T26","T26","四天王寺前夕陽ヶ丘"],["T27","T27","天王寺"],["T28","T28","阿倍野"],["T29","T29","文の里"],["T30","T30","田辺"],["T31","T31","駒川中野"],["T32","T32","平野"],["T33","T33","喜連瓜破"],["T34","T34","出戸"],["T35","T35","長原"],["T36","T36","八尾南"]]},{"id":"yotsubashi","name":"四つ橋線","symbol":"Y","color":"#0074BE","routeCode":"3","numScope":"osakametro-y","stations":[["Y11","Y11","西梅田"],["Y12","Y12","肥後橋"],["Y13","Y13","本町"],["Y14","Y14","四ツ橋"],["Y15","Y15","なんば"],["Y16","Y16","大国町"],["Y17","Y17","花園町"],["Y18","Y18","岸里"],["Y19","Y19","玉出"],["Y20","Y20","北加賀屋"],["Y21","Y21","住之江公園"]]},{"id":"chuo","name":"中央線","symbol":"C","color":"#00A63D","routeCode":"4","numScope":"osakametro-c","stations":[["C09","C09","夢洲"],["C10","C10","コスモスクエア"],["C11","C11","大阪港"],["C12","C12","朝潮橋"],["C13","C13","弁天町"],["C14","C14","九条"],["C15","C15","阿波座"],["C16","C16","本町"],["C17","C17","堺筋本町"],["C18","C18","谷町四丁目"],["C19","C19","森ノ宮"],["C20","C20","緑橋"],["C21","C21","深江橋"],["C22","C22","高井田"],["C23","C23","長田"]]},{"id":"sennichimae","name":"千日前線","symbol":"S","color":"#EC75A9","routeCode":"5","numScope":"osakametro-s","stations":[["S11","S11","野田阪神"],["S12","S12","玉川"],["S13","S13","阿波座"],["S14","S14","西長堀"],["S15","S15","桜川"],["S16","S16","なんば"],["S17","S17","日本橋"],["S18","S18","谷町九丁目"],["S19","S19","鶴橋"],["S20","S20","今里"],["S21","S21","新深江"],["S22","S22","小路"],["S23","S23","北巽"],["S24","S24","南巽"]]},{"id":"sakaisuji","name":"堺筋線","symbol":"K","color":"#B34422","routeCode":"6","numScope":"osakametro-k","stations":[["K11","K11","天神橋筋六丁目"],["K12","K12","扇町"],["K13","K13","南森町"],["K14","K14","北浜"],["K15","K15","堺筋本町"],["K16","K16","長堀橋"],["K17","K17","日本橋"],["K18","K18","恵美須町"],["K19","K19","動物園前"],["K20","K20","天下茶屋"]]},{"id":"nagahori","name":"長堀鶴見緑地線","symbol":"N","color":"#BCD400","routeCode":"7","numScope":"osakametro-n","stations":[["N11","N11","大正"],["N12","N12","ドーム前千代崎"],["N13","N13","西長堀"],["N14","N14","西大橋"],["N15","N15","心斎橋"],["N16","N16","長堀橋"],["N17","N17","松屋町"],["N18","N18","谷町六丁目"],["N19","N19","玉造"],["N20","N20","森ノ宮"],["N21","N21","大阪ビジネスパーク"],["N22","N22","京橋"],["N23","N23","蒲生四丁目"],["N24","N24","今福鶴見"],["N25","N25","横堤"],["N26","N26","鶴見緑地"],["N27","N27","門真南"]]},{"id":"imazatosuji","name":"今里筋線","symbol":"I","color":"#F5A000","routeCode":"8","numScope":"osakametro-i","stations":[["I11","I11","井高野"],["I12","I12","瑞光四丁目"],["I13","I13","だいどう豊里"],["I14","I14","太子橋今市"],["I15","I15","清水"],["I16","I16","新森古市"],["I17","I17","関目成育"],["I18","I18","蒲生四丁目"],["I19","I19","鴫野"],["I20","I20","緑橋"],["I21","I21","今里"]]},{"id":"newtram","name":"ニュートラム","symbol":"P","color":"#00A7E3","routeCode":"9","numScope":"osakametro-p","stations":[["P09","P09","コスモスクエア"],["P10","P10","トレードセンター前"],["P11","P11","中ふ頭"],["P12","P12","ポートタウン西"],["P13","P13","ポートタウン東"],["P14","P14","フェリーターミナル"],["P15","P15","南港東"],["P16","P16","南港口"],["P17","P17","平林"],["P18","P18","住之江公園"]]}];

/* 直通先の行先コード→駅名（公式マスタ範囲外。近鉄けいはんな線・阪急千里/京都線） */
export const OSAKAMETRO_EXTERNAL_TERMINALS={
 "C24":"荒本","C25":"吉田","C26":"新石切","C27":"生駒","C28":"菜畑","C29":"白庭台",
 "C30":"学研奈良登美ヶ丘","HK63":"淡路","HK72":"高槻市","HK95":"北千里"};

/* Osaka Metro・北急・けいはんな線直通は全列車各駅停車のため、
   現在位置から行先までの駅列が停車駅になる（時刻は公式在線に無いので空）。
   堺筋線の阪急直通先は種別（急行等）が在線に無く停車駅を決められないため、
   天神橋筋六丁目まで＋行先のみとし、阪急線内の停車駅は推測しない。 */
const KEIHANNA_STOPS=[["C24","荒本"],["C25","吉田"],["C26","新石切"],["C27","生駒"],
 ["C28","菜畑"],["C29","白庭台"],["C30","学研奈良登美ヶ丘"]];
function osakaMetroStops(line,idx,up,terminalCode,dest,destScope){
 const codes=line.stations.map(x=>x[0]);
 const step=up?-1:1;
 const start=up?Math.floor(idx):Math.ceil(idx);
 const destIdx=codes.indexOf(terminalCode);
 const end=destIdx>=0?destIdx:(up?0:line.stations.length-1);
 const out=[];
 for(let i=start;up?i>=end:i<=end;i+=step){
  if(i<0||i>=line.stations.length)break;
  const st=line.stations[i];
  out.push({name:st[2],num:st[1],numScope:line.numScope,time:"",plan:"",passing:false});}
 if(destIdx<0&&terminalCode){
  const ki=KEIHANNA_STOPS.findIndex(x=>x[0]===terminalCode);
  if(ki>=0&&!up){
   for(let i=0;i<=ki;i++)
    out.push({name:KEIHANNA_STOPS[i][1],num:KEIHANNA_STOPS[i][0],
     numScope:"keihanna",time:"",plan:"",passing:false});}
  else if(dest&&(!out.length||out[out.length-1].name!==dest))
   out.push({name:dest,num:terminalCode,numScope:destScope,time:"",plan:"",passing:false});}
 return out.length?out:null;}
export function osakaMetroTrains(line,data){
 const idxByCode=new Map(line.stations.map((s,i)=>[s[0],i]));
 const nameByCode=new Map(line.stations.map(s=>[s[0],s[2]]));
 return (data.trainLocationList||[]).map((r,i)=>{
  const fi=idxByCode.get(r.fromStationCode),ti=idxByCode.get(r.toStationCode);
  let idx=null;
  if(String(r.progress)==="0"&&fi!=null)idx=fi;
  else if(fi!=null&&ti!=null)idx=(fi+ti)/2;
  else if(fi!=null)idx=fi;
  if(idx==null)return null;
  const cong=String(r.trainCarCongestionList||"").split(",").filter(x=>x!=="").map(Number);
  const rate=cong.length?Math.round(cong.reduce((a,b)=>a+b,0)/cong.length):null;
  /* 公式 congestionConfig のレベル境界（0-30/31-80/81-100/101-130/131-） */
  const congClass=rate==null?null:rate<=30?0:rate<=80?1:rate<=100?2:rate<=130?3:4;
  const dest=nameByCode.get(r.terminalStationCode)
   ||OSAKAMETRO_EXTERNAL_TERMINALS[r.terminalStationCode]||"";
  return{originOp:"osakametro",
   key:"osakametro_"+line.id+"_"+(r.vehicleNumber||i)+"_"+r.fromStationCode,
   no:"",type:"各駅停車",dest,destId:r.terminalStationCode||"",
   destNum:r.terminalStationCode||"",
   destNumScope:/^HK/.test(r.terminalStationCode||"")?"hankyu"
    :/^C(2[4-9]|30)$/.test(r.terminalStationCode||"")?"keihanna":line.numScope,
   delay:0,
   cars:cong.length||null,congClass,congRate:rate,
   up:r.directionId==="A",posByLine:{[line.id]:idx},
   note:r.vehicleNumber?"車両 "+r.vehicleNumber:"",raw:r,
   stopsLoader:async()=>osakaMetroStops(line,idx,r.directionId==="A",
    r.terminalStationCode||"",dest,
    /^HK/.test(r.terminalStationCode||"")?"hankyu"
     :/^C(2[4-9]|30)$/.test(r.terminalStationCode||"")?"keihanna":line.numScope)};
 }).filter(Boolean);}
