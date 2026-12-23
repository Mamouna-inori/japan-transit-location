/* 西日本鉄道（西鉄）路線・駅マスタと在線正規化（2026-12-21 公式取得）。
   経路: にしてつバスナビ（jp.co.nnr.busnavi）内WebViewの列車在線位置案内
     busnavi-railway.nnr.co.jp/tenjin_omuta/tenjin-omuta.json（在線）と
     stopStation.json（停車駅パターン・駅名/ナンバリング）。認証不要。
   在線は天神大牟田線＋太宰府線＋甘木線の統合グリッド。locationRow は
     本線駅ユニット（天神=0）×3+1 が駅停車、+2/+3 が駅間。locationCol 1-4 は
     本線（1/2=上り・3/4=下り系）、5/6 は支線区間。trainDirection 1=上り/2=下り。
     種別・行先（ナンバリング付き）・両数・遅延（分）あり。列車番号は
     内部コードのため表示しない。停車駅時刻は含まれない（停車駅名のみ）。
   貝塚線は公式在線位置の対象外のため含まない。 */
export const NISHITETSU_LINES=[{"id":"tenjin-omuta","name":"天神大牟田線","symbol":"T","color":"#E60012","numScope":"nishitetsu-t","stations":[["T01","T01","西鉄福岡（天神）"],["T02","T02","薬院"],["T03","T03","西鉄平尾"],["T04","T04","高宮"],["T05","T05","大橋"],["T06","T06","井尻"],["T07","T07","雑餉隈"],["T08","T08","桜並木"],["T09","T09","春日原"],["T10","T10","白木原"],["T11","T11","下大利"],["T12","T12","都府楼前(令和の里)"],["T13","T13","西鉄二日市"],["T14","T14","紫"],["T15","T15","朝倉街道"],["T16","T16","桜台"],["T17","T17","筑紫"],["T18","T18","津古"],["T19","T19","三国が丘"],["T20","T20","三沢"],["T21","T21","大保"],["T22","T22","西鉄小郡"],["T23","T23","端間"],["T24","T24","味坂"],["T25","T25","宮の陣"],["T26","T26","櫛原"],["T27","T27","西鉄久留米"],["T28","T28","花畑"],["T29","T29","聖マリア病院前"],["T30","T30","津福"],["T31","T31","安武"],["T32","T32","大善寺"],["T33","T33","三潴"],["T34","T34","犬塚"],["T35","T35","大溝"],["T36","T36","八丁牟田"],["T37","T37","蒲池"],["T38","T38","矢加部"],["T39","T39","西鉄柳川"],["T40","T40","徳益"],["T41","T41","塩塚"],["T42","T42","西鉄中島"],["T43","T43","江の浦"],["T44","T44","開"],["T45","T45","西鉄渡瀬"],["T46","T46","倉永"],["T47","T47","東甘木"],["T48","T48","西鉄銀水"],["T49","T49","新栄町"],["T50","T50","大牟田"]]},{"id":"dazaifu","name":"太宰府線（天神〜太宰府）","symbol":"D","color":"#E60012","numScope":"nishitetsu-d","stations":[["T01","T01","西鉄福岡（天神）","","","nishitetsu-t"],["T02","T02","薬院","","","nishitetsu-t"],["T03","T03","西鉄平尾","","","nishitetsu-t"],["T04","T04","高宮","","","nishitetsu-t"],["T05","T05","大橋","","","nishitetsu-t"],["T06","T06","井尻","","","nishitetsu-t"],["T07","T07","雑餉隈","","","nishitetsu-t"],["T08","T08","桜並木","","","nishitetsu-t"],["T09","T09","春日原","","","nishitetsu-t"],["T10","T10","白木原","","","nishitetsu-t"],["T11","T11","下大利","","","nishitetsu-t"],["T12","T12","都府楼前(令和の里)","","","nishitetsu-t"],["T13","T13","西鉄二日市","","","nishitetsu-t"],["D01","D01","西鉄五条"],["D02","D02","太宰府"]]},{"id":"amagi","name":"甘木線（天神〜甘木）","symbol":"A","color":"#E60012","numScope":"nishitetsu-a","stations":[["T01","T01","西鉄福岡（天神）","","","nishitetsu-t"],["T02","T02","薬院","","","nishitetsu-t"],["T03","T03","西鉄平尾","","","nishitetsu-t"],["T04","T04","高宮","","","nishitetsu-t"],["T05","T05","大橋","","","nishitetsu-t"],["T06","T06","井尻","","","nishitetsu-t"],["T07","T07","雑餉隈","","","nishitetsu-t"],["T08","T08","桜並木","","","nishitetsu-t"],["T09","T09","春日原","","","nishitetsu-t"],["T10","T10","白木原","","","nishitetsu-t"],["T11","T11","下大利","","","nishitetsu-t"],["T12","T12","都府楼前(令和の里)","","","nishitetsu-t"],["T13","T13","西鉄二日市","","","nishitetsu-t"],["T14","T14","紫","","","nishitetsu-t"],["T15","T15","朝倉街道","","","nishitetsu-t"],["T16","T16","桜台","","","nishitetsu-t"],["T17","T17","筑紫","","","nishitetsu-t"],["T18","T18","津古","","","nishitetsu-t"],["T19","T19","三国が丘","","","nishitetsu-t"],["T20","T20","三沢","","","nishitetsu-t"],["T21","T21","大保","","","nishitetsu-t"],["T22","T22","西鉄小郡","","","nishitetsu-t"],["T23","T23","端間","","","nishitetsu-t"],["T24","T24","味坂","","","nishitetsu-t"],["T25","T25","宮の陣","","","nishitetsu-t"],["A11","A11","五郎丸"],["A10","A10","学校前"],["A09","A09","古賀茶屋"],["A08","A08","北野"],["A07","A07","大城"],["A06","A06","金島"],["A05","A05","大堰"],["A04","A04","本郷"],["A03","A03","上浦"],["A02","A02","馬田"],["A01","A01","甘木"]]}];
export const NISHITETSU_STATION_EN={"西鉄福岡（天神）":"Nishitetsu Fukuoka (Tenjin)","西鉄福岡(天神)":"Nishitetsu Fukuoka (Tenjin)","薬院":"Yakuin","西鉄平尾":"Nishitetsu Hirao","高宮":"Takamiya","大橋":"Ohashi","井尻":"Ijiri","雑餉隈":"Zasshonokuma","桜並木":"Sakuranamiki","春日原":"Kasugabaru","白木原":"Shirakibaru","下大利":"Shimo-Ori","都府楼前":"Tofuro-mae","西鉄二日市":"Nishitetsu Futsukaichi","紫":"Murasaki","朝倉街道":"Asakuragaido","桜台":"Sakuradai","筑紫":"Chikushi","津古":"Tsuko","三国が丘":"Mikunigaoka","三沢":"Misawa","大保":"Oho","西鉄小郡":"Nishitetsu Ogori","端間":"Hashihama","味坂":"Ajisaka","宮の陣":"Miyanajin","櫛原":"Kushiwara","西鉄久留米":"Nishitetsu Kurume","花畑":"Hanabatake","聖マリア病院前":"St. Mary's Hospital-mae","津福":"Tsubuku","安武":"Yasutake","大善寺":"Daizenji","三潴":"Mizuma","犬塚":"Inuzuka","大溝":"Omizo","八丁牟田":"Hatchomuda","蒲池":"Kamachi","矢加部":"Yakabe","西鉄柳川":"Nishitetsu Yanagawa","徳益":"Tokumasu","塩塚":"Shiozuka","西鉄中島":"Nishitetsu Nakashima","江の浦":"Enoura","開":"Hiraki","西鉄渡瀬":"Nishitetsu Watase","倉永":"Kuranaga","東甘木":"Higashi-Amagi","西鉄銀水":"Nishitetsu Ginsui","新栄町":"Shin-Sakaemachi","大牟田":"Omuta","西鉄五条":"Nishitetsu Gojo","太宰府":"Dazaifu","甘木":"Amagi","馬田":"Mada","上浦":"Kamiura","本郷":"Hongo","大堰":"Ozeki","金島":"Kanashima","大城":"Oshiro","北野":"Kitano","古賀茶屋":"Koga-Chaya","学校前":"Gakko-mae","五郎丸":"Goroumaru"};
const NNR_MAIN_UNIT={}; /* 本線駅番号 -> グリッドユニット */
NISHITETSU_LINES[0].stations.forEach((s,i)=>{NNR_MAIN_UNIT[s[0]]=i;});
/* 支線駅のグリッドユニット（公式ページ右側表示位置） */
const NNR_BRANCH_UNIT={"D02":10,"D01":11,"A01":13,"A02":14,"A03":15,"A04":16,"A05":17,
 "A06":18,"A07":19,"A08":20,"A09":21,"A10":22,"A11":23};
export function nishitetsuTrains(line,data,stopPatterns){
 const idxByNum=new Map(line.stations.map((s,i)=>[s[0],i]));
 const out=[];
 for(const o of data.locationObjects||[]){
  const r=o.trainInfoObjects&&o.trainInfoObjects[0];
  if(!r)continue;
  const row=+o.locationRow,col=+o.locationCol;
  const unit=(row-1)/3;
  const branch=col>=5;
  let idx=null;
  if(line.id==="tenjin-omuta"){
   if(branch)continue; /* 支線区間の列車は本線画面に出さない */
   idx=unit;
  }else if(line.id==="dazaifu"){
   if(branch){
    /* 太宰府線区間: ユニット10=D02・11=D01・12=T13。表示順は逆向き */
    if(unit<9.5||unit>12.5)continue;
    idx=24-unit;
   }else{
    if(unit>12)continue;
    idx=unit;
   }
  }else if(line.id==="amagi"){
   if(branch){
    /* 甘木線区間: ユニット13=A01..23=A11・24=T25。表示順は逆向き */
    if(unit<12.5||unit>24.5)continue;
    idx=48-unit;
   }else{
    if(unit>24)continue;
    idx=unit;
   }
  }
  if(idx==null||idx<-0.5||idx>line.stations.length-0.5)continue;
  const delayM=String(r.delayMinutes||"").match(/(\d+)分/);
  const t={originOp:"nishitetsu",
   key:"nnr_"+line.id+"_"+row+"_"+col+"_"+(r.destStationNumber||""),
   no:"",type:r.trainType||"普通",
   dest:String(r.destStationName||"").replace("(天神)","（天神）"),
   destNum:r.destStationNumber||"",
   delay:delayM?+delayM[1]:0,
   cars:r.carsOfTrain?+r.carsOfTrain:null,
   up:o.trainDirection==="1",posByLine:{[line.id]:idx},note:"",raw:r};
  const pat=stopPatterns&&stopPatterns[r.stopStationInfoType];
  if(line.id==="dazaifu"&&!(pat&&pat.some(x=>String(x.stationNumber).startsWith("D")))
     &&r.destStationName!=="西鉄二日市")continue;
  if(line.id==="amagi"&&!(pat&&pat.some(x=>String(x.stationNumber).startsWith("A")))
     &&r.destStationName!=="宮の陣")continue;
  if(pat)t.stopsLoader=async()=>pat.map(x=>({name:x.stationName,num:x.stationNumber,
   numScope:"nishitetsu-"+String(x.stationNumber||"").charAt(0).toLowerCase(),
   time:"",passing:false}));
  out.push(t);}
 return out;}
