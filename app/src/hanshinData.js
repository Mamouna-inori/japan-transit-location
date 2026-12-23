/* 阪神電気鉄道 路線・駅マスタと在線正規化（2026-12-21 公式アプリ解析・実測）。
   マスタ: apl.hanshin.co.jp/7/json/{station,position,syasyu,line}.json（認証なし）
   在線: GET apl.hanshin.co.jp/data/traffic_info.json（認証なし、CORSなし→Worker中継）
     trninf[{code:位置コード,order,no,typ:種別コード,bnd:行先駅コード,car:両数,
       pos,stp:停車駅テキスト,dly:遅延分,dlyflg,dlysec}]。列車番号・時刻は含まれない。
     位置コード帯: 1-76本線上り系/201-276下り系（奇数=駅・偶数=駅間）、
       81-98なんば線上り系/281-298下り系、101-104阪急神戸三宮・花隈区間上り系/
       301-304下り系、106-111武庫川線上り系/305-311下り系。
       西代・大阪難波の駅スロットは無く、山陽線内・近鉄線内の位置は含まれない。
   駅発車案内: GET /data/ikisaki_{sta_code3桁}.json → forinf[方向][4本]（公式上限）。
     尼崎・大物は forinf[2]=なんば線方面/[3]=尼崎方面、武庫川は [3]=武庫川団地前方面。
   行先は他社駅（山陽SY・近鉄A・阪急HK・神戸電鉄KB）も含むため destNumScope で所属会社記号を出す。 */
export const HANSHIN_LINES=[{"id":"hon","name":"本線・神戸高速線","symbol":"HS","color":"#0068b7","numScope":"hanshin","stations":[["1","HS01","大阪梅田","#0068b7","本線"],["2","HS02","福島","#0068b7","本線"],["3","HS03","野田","#0068b7","本線"],["4","HS04","淀川","#0068b7","本線"],["5","HS05","姫島","#0068b7","本線"],["6","HS06","千船","#0068b7","本線"],["7","HS07","杭瀬","#0068b7","本線"],["8","HS08","大物","#0068b7","本線"],["9","HS09","尼崎","#0068b7","本線"],["10","HS10","出屋敷","#0068b7","本線"],["11","HS11","尼崎ｾﾝﾀｰﾌﾟｰﾙ前","#0068b7","本線"],["12","HS12","武庫川","#0068b7","本線"],["13","HS13","鳴尾・武庫川女子大前","#0068b7","本線"],["14","HS14","甲子園","#0068b7","本線"],["15","HS15","久寿川","#0068b7","本線"],["16","HS16","今津","#0068b7","本線"],["17","HS17","西宮","#0068b7","本線"],["18","HS18","香櫨園","#0068b7","本線"],["20","HS19","打出","#0068b7","本線"],["21","HS20","芦屋","#0068b7","本線"],["22","HS21","深江","#0068b7","本線"],["23","HS22","青木","#0068b7","本線"],["24","HS23","魚崎","#0068b7","本線"],["25","HS24","住吉","#0068b7","本線"],["26","HS25","御影","#0068b7","本線"],["27","HS26","石屋川","#0068b7","本線"],["28","HS27","新在家","#0068b7","本線"],["29","HS28","大石","#0068b7","本線"],["30","HS29","西灘","#0068b7","本線"],["31","HS30","岩屋","#0068b7","本線"],["32","HS31","春日野道","#0068b7","本線"],["33","HS32","神戸三宮","#0068b7","本線"],["34","HS33","元町","#0068b7","本線"],["35","HS34","西元町","#0068b7","神戸高速線"],["36","HS35","高速神戸","#0068b7","神戸高速線"],["37","HS36","新開地","#0068b7","神戸高速線"],["38","HS37","大開","#0068b7","神戸高速線"],["39","HS38","高速長田","#0068b7","神戸高速線"],["73","HS39","西代","#0068b7","神戸高速線"]]},{"id":"namba","name":"阪神なんば線","symbol":"HS","color":"#0068b7","numScope":"hanshin","stations":[["121","HS41","大阪難波","#0068b7","阪神なんば線"],["49","HS42","桜川","#0068b7","阪神なんば線"],["50","HS43","ドーム前","#0068b7","阪神なんば線"],["51","HS44","九条","#0068b7","阪神なんば線"],["52","HS45","西九条","#0068b7","阪神なんば線"],["53","HS46","千鳥橋","#0068b7","阪神なんば線"],["54","HS47","伝法","#0068b7","阪神なんば線"],["55","HS48","福","#0068b7","阪神なんば線"],["56","HS49","出来島","#0068b7","阪神なんば線"],["8","HS08","大物","#0068b7","阪神なんば線"],["9","HS09","尼崎","#0068b7","阪神なんば線"]]},{"id":"mukogawa","name":"武庫川線","symbol":"HS","color":"#0068b7","numScope":"hanshin","stations":[["12","HS12","武庫川","#0068b7","武庫川線"],["65","HS53","東鳴尾","#0068b7","武庫川線"],["66","HS52","洲先","#0068b7","武庫川線"],["67","HS51","武庫川団地前","#0068b7","武庫川線"]]}];
export const HANSHIN_DEST={"1":["大阪梅田","HS01","hanshin","1"],"2":["福島","HS02","hanshin","1"],"3":["野田","HS03","hanshin","1"],"4":["淀川","HS04","hanshin","1"],"5":["姫島","HS05","hanshin","1"],"6":["千船","HS06","hanshin","1"],"7":["杭瀬","HS07","hanshin","1"],"8":["大物","HS08","hanshin","1"],"9":["尼崎","HS09","hanshin","1"],"10":["出屋敷","HS10","hanshin","1"],"11":["尼崎ｾﾝﾀｰﾌﾟｰﾙ前","HS11","hanshin","1"],"12":["武庫川","HS12","hanshin","1"],"13":["鳴尾・武庫川女子大前","HS13","hanshin","1"],"14":["甲子園","HS14","hanshin","1"],"15":["久寿川","HS15","hanshin","1"],"16":["今津","HS16","hanshin","1"],"17":["西宮","HS17","hanshin","1"],"18":["香櫨園","HS18","hanshin","1"],"20":["打出","HS19","hanshin","1"],"21":["芦屋","HS20","hanshin","1"],"22":["深江","HS21","hanshin","1"],"23":["青木","HS22","hanshin","1"],"24":["魚崎","HS23","hanshin","1"],"25":["住吉","HS24","hanshin","1"],"26":["御影","HS25","hanshin","1"],"27":["石屋川","HS26","hanshin","1"],"28":["新在家","HS27","hanshin","1"],"29":["大石","HS28","hanshin","1"],"30":["西灘","HS29","hanshin","1"],"31":["岩屋","HS30","hanshin","1"],"32":["春日野道","HS31","hanshin","1"],"33":["神戸三宮","HS32","hanshin","1"],"34":["元町","HS33","hanshin","1"],"35":["西元町","HS34","hanshin","4"],"36":["高速神戸","HS35","hanshin","4"],"37":["新開地","HS36","hanshin","4"],"38":["大開","HS37","hanshin","4"],"39":["高速長田","HS38","hanshin","4"],"73":["西代","HS39","hanshin","4"],"121":["大阪難波","A01","kintetsu","6"],"49":["桜川","HS42","hanshin","2"],"50":["ドーム前","HS43","hanshin","2"],"51":["九条","HS44","hanshin","2"],"52":["西九条","HS45","hanshin","2"],"53":["千鳥橋","HS46","hanshin","2"],"54":["伝法","HS47","hanshin","2"],"55":["福","HS48","hanshin","2"],"56":["出来島","HS49","hanshin","2"],"65":["東鳴尾","HS53","hanshin","3"],"66":["洲先","HS52","hanshin","3"],"67":["武庫川団地前","HS51","hanshin","3"],"57":["大物","HS08","hanshin","2"],"74":["板宿","SY02","sanyo","5"],"75":["東須磨","SY03","sanyo","5"],"76":["月見山","SY04","sanyo","5"],"77":["須磨寺","SY05","sanyo","5"],"78":["山陽須磨","SY06","sanyo","5"],"79":["須磨浦公園","SY07","sanyo","5"],"80":["山陽塩屋","SY08","sanyo","5"],"81":["滝の茶屋","SY09","sanyo","5"],"82":["東垂水","SY10","sanyo","5"],"83":["山陽垂水","SY11","sanyo","5"],"84":["霞ヶ丘","SY12","sanyo","5"],"85":["舞子公園","SY13","sanyo","5"],"86":["西舞子","SY14","sanyo","5"],"87":["大蔵谷","SY15","sanyo","5"],"88":["人丸前","SY16","sanyo","5"],"89":["山陽明石","SY17","sanyo","5"],"90":["西新町","SY18","sanyo","5"],"91":["林崎松江海岸","SY19","sanyo","5"],"92":["藤江","SY20","sanyo","5"],"93":["中八木","SY21","sanyo","5"],"94":["江井ヶ島","SY22","sanyo","5"],"95":["西江井ヶ島","SY23","sanyo","5"],"96":["山陽魚住","SY24","sanyo","5"],"97":["東二見","SY25","sanyo","5"],"98":["西二見","SY26","sanyo","5"],"99":["播磨町","SY27","sanyo","5"],"100":["別府","SY28","sanyo","5"],"101":["浜の宮","SY29","sanyo","5"],"102":["尾上の松","SY30","sanyo","5"],"103":["高砂","SY31","sanyo","5"],"104":["荒井","SY32","sanyo","5"],"105":["伊保","SY33","sanyo","5"],"106":["山陽曽根","SY34","sanyo","5"],"107":["大塩","SY35","sanyo","5"],"108":["的形","SY36","sanyo","5"],"109":["八家","SY37","sanyo","5"],"110":["白浜の宮","SY38","sanyo","5"],"111":["妻鹿","SY39","sanyo","5"],"112":["飾磨","SY40","sanyo","5"],"113":["亀山","SY41","sanyo","5"],"114":["手柄","SY42","sanyo","5"],"115":["山陽姫路","SY43","sanyo","5"],"-1351":["西飾磨","SY51","sanyo","13"],"-1352":["夢前川","SY52","sanyo","13"],"-1353":["広畑","SY53","sanyo","13"],"-1354":["山陽天満","SY54","sanyo","13"],"-1355":["平松","SY55","sanyo","13"],"-1356":["山陽網干","SY56","sanyo","13"],"122":["近鉄日本橋","A02","kintetsu","6"],"123":["大阪上本町","A03","kintetsu","6"],"124":["鶴橋","A04","kintetsu","6"],"125":["今里","A05","kintetsu","6"],"126":["布施","A06","kintetsu","6"],"127":["河内永和","A07","kintetsu","6"],"128":["河内小阪","A08","kintetsu","6"],"129":["八戸ノ里","A09","kintetsu","6"],"130":["若江岩田","A10","kintetsu","6"],"131":["河内花園","A11","kintetsu","6"],"132":["東花園","A12","kintetsu","6"],"133":["瓢箪山","A13","kintetsu","6"],"134":["枚岡","A14","kintetsu","6"],"135":["額田","A15","kintetsu","6"],"136":["石切","A16","kintetsu","6"],"137":["生駒","A17","kintetsu","6"],"138":["東生駒","A18","kintetsu","6"],"139":["富雄","A19","kintetsu","6"],"140":["学園前","A20","kintetsu","6"],"141":["菖蒲池","A21","kintetsu","6"],"142":["大和西大寺","A26","kintetsu","6"],"143":["新大宮","A27","kintetsu","6"],"144":["近鉄奈良","A28","kintetsu","6"],"":["天理","H35","kintetsu","6"],"72":["花隈","HK17","hankyu","7"],"71":["神戸三宮","HK16","hankyu","7"],"158":["春日野道","HK15","hankyu","7"],"159":["王子公園","HK14","hankyu","7"],"160":["六甲","HK13","hankyu","7"],"161":["御影","HK12","hankyu","7"],"162":["岡本","HK11","hankyu","7"],"163":["芦屋川","HK10","hankyu","7"],"164":["夙川","HK09","hankyu","7"],"165":["西宮北口","HK08","hankyu","7"],"167":["武庫之荘","HK07","hankyu","7"],"168":["塚口","HK06","hankyu","7"],"169":["園田","HK05","hankyu","7"],"170":["神崎川","HK04","hankyu","7"],"171":["十三","HK03","hankyu","7"],"172":["中津","HK02","hankyu","7"],"173":["大阪梅田","HK01","hankyu","7"],"-718":["稲野","HK18","hankyu","7"],"-719":["新伊丹","HK19","hankyu","7"],"-720":["伊丹","HK20","hankyu","7"],"-721":["今津","HK21","hankyu","7"],"-722":["阪神国道","HK22","hankyu","7"],"-723":["門戸厄神","HK23","hankyu","7"],"-724":["甲東園","HK24","hankyu","7"],"-725":["仁川","HK25","hankyu","7"],"-726":["小林","HK26","hankyu","7"],"-727":["逆瀬川","HK27","hankyu","7"],"-728":["宝塚南口","HK28","hankyu","7"],"-756":["宝塚","HK56","hankyu","7"],"-729":["苦楽園口","HK29","hankyu","7"],"-730":["甲陽園","HK30","hankyu","7"],"-801":["大阪梅田","HK01","hankyu","8"],"-802":["中津","HK02","hankyu","8"],"-803":["十三","HK03","hankyu","8"],"-841":["三国","HK41","hankyu","8"],"-842":["庄内","HK42","hankyu","8"],"-843":["服部天神","HK43","hankyu","8"],"-844":["曽根","HK44","hankyu","8"],"-845":["岡町","HK45","hankyu","8"],"-846":["豊中","HK46","hankyu","8"],"-847":["蛍池","HK47","hankyu","8"],"-848":["石橋阪大前","HK48","hankyu","8"],"-849":["池田","HK49","hankyu","8"],"-850":["川西能勢口","HK50","hankyu","8"],"-851":["雲雀丘花屋敷","HK51","hankyu","8"],"-852":["山本","HK52","hankyu","8"],"-853":["中山観音","HK53","hankyu","8"],"-854":["売布神社","HK54","hankyu","8"],"-855":["清荒神","HK55","hankyu","8"],"-856":["宝塚","HK56","hankyu","8"],"-857":["桜井","HK57","hankyu","8"],"-858":["牧落","HK58","hankyu","8"],"-859":["箕面","HK59","hankyu","8"],"-901":["大阪梅田","HK01","hankyu","9"],"-903":["十三","HK03","hankyu","9"],"174":["南方","HK61","hankyu","9"],"175":["崇禅寺","HK62","hankyu","9"],"176":["淡路","HK63","hankyu","9"],"177":["上新庄","HK64","hankyu","9"],"178":["相川","HK65","hankyu","9"],"179":["正雀","HK66","hankyu","9"],"180":["摂津市","HK67","hankyu","9"],"181":["南茨木","HK68","hankyu","9"],"182":["茨木市","HK69","hankyu","9"],"183":["総持寺","HK70","hankyu","9"],"184":["富田","HK71","hankyu","9"],"185":["高槻市","HK72","hankyu","9"],"186":["上牧","HK73","hankyu","9"],"187":["水無瀬","HK74","hankyu","9"],"188":["大山崎","HK75","hankyu","9"],"189":["西山天王山","HK76","hankyu","9"],"190":["長岡天神","HK77","hankyu","9"],"191":["西向日","HK78","hankyu","9"],"192":["東向日","HK79","hankyu","9"],"193":["洛西口","HK80","hankyu","9"],"194":["桂","HK81","hankyu","9"],"195":["西京極","HK82","hankyu","9"],"196":["西院","HK83","hankyu","9"],"197":["大宮","HK84","hankyu","9"],"198":["烏丸","HK85","hankyu","9"],"199":["京都河原町","HK86","hankyu","9"],"-987":["柴島","HK87","hankyu","9"],"-988":["下新庄","HK88","hankyu","9"],"-989":["吹田","HK89","hankyu","9"],"-990":["豊津","HK90","hankyu","9"],"-991":["関大前","HK91","hankyu","9"],"-992":["千里山","HK92","hankyu","9"],"-993":["南千里","HK93","hankyu","9"],"-994":["山田","HK94","hankyu","9"],"-995":["北千里","HK95","hankyu","9"],"146":["上桂","HK96","hankyu","9"],"147":["松尾大社","HK97","hankyu","9"],"148":["嵐山","HK98","hankyu","9"],"-2101":["新開地","KB01","kobedentetsu","21"],"-2102":["湊川","KB02","kobedentetsu","21"],"-2103":["長田","KB03","kobedentetsu","21"],"-2104":["丸山","KB04","kobedentetsu","21"],"-2105":["鵯越","KB05","kobedentetsu","21"],"-2106":["鈴蘭台","KB06","kobedentetsu","21"],"-2107":["北鈴蘭台","KB07","kobedentetsu","21"],"-2108":["山の街","KB08","kobedentetsu","21"],"-2109":["箕谷","KB09","kobedentetsu","21"],"-2110":["谷上","KB10","kobedentetsu","21"],"-2111":["花山","KB11","kobedentetsu","21"],"-2112":["大池","KB12","kobedentetsu","21"],"-2113":["神鉄六甲","KB13","kobedentetsu","21"],"-2114":["唐櫃台","KB14","kobedentetsu","21"],"-2115":["有馬口","KB15","kobedentetsu","21"],"-2116":["有馬温泉","KB16","kobedentetsu","21"],"-2121":["五社","KB21","kobedentetsu","21"],"-2122":["岡場","KB22","kobedentetsu","21"],"-2123":["田尾寺","KB23","kobedentetsu","21"],"-2124":["二郎","KB24","kobedentetsu","21"],"-2125":["道場南口","KB25","kobedentetsu","21"],"-2126":["神鉄道場","KB26","kobedentetsu","21"],"-2127":["横山","KB27","kobedentetsu","21"],"-2128":["三田本町","KB28","kobedentetsu","21"],"-2129":["三田","KB29","kobedentetsu","21"],"-2231":["フラワータウン","KB31","kobedentetsu","22"],"-2232":["南ウッディタウン","KB32","kobedentetsu","22"],"-2233":["ウッディタウン中央","KB33","kobedentetsu","22"],"-2341":["鈴蘭台西口","KB41","kobedentetsu","23"],"-2342":["西鈴蘭台","KB42","kobedentetsu","23"],"-2343":["藍那","KB43","kobedentetsu","23"],"-2344":["木津","KB44","kobedentetsu","23"],"-2345":["木幡","KB45","kobedentetsu","23"],"-2346":["栄","KB46","kobedentetsu","23"],"-2347":["押部谷","KB47","kobedentetsu","23"],"-2348":["緑が丘","KB48","kobedentetsu","23"],"-2349":["広野ゴルフ場前","KB49","kobedentetsu","23"],"-2350":["志染","KB50","kobedentetsu","23"],"-2351":["恵比須","KB51","kobedentetsu","23"],"-2352":["三木上の丸","KB52","kobedentetsu","23"],"-2353":["三木","KB53","kobedentetsu","23"],"-2354":["大村","KB54","kobedentetsu","23"],"-2355":["樫山","KB55","kobedentetsu","23"],"-2356":["市場","KB56","kobedentetsu","23"],"-2357":["小野","KB57","kobedentetsu","23"],"-2358":["葉多","KB58","kobedentetsu","23"],"-2359":["粟生","KB59","kobedentetsu","23"]};
export const HANSHIN_KIND_NAMES={"16":"直通特急","17":"直通特急","1":"特急","10":"区間特急","18":"臨時特急","3":"急行","4":"区間急行","19":"臨時急行","2":"快速急行","5":"準急","11":"区間準急","6":"普通","9":"快速","20":"特急","22":"S特急","21":"普通","15":"準特急","25":"特急","27":"通勤特急","26":"直通特急","28":"臨時特急","30":"急行","24":"通勤急行","29":"快速急行","31":"普通","12":"貸切"};
function hanshinPos(code){
 /* 位置コード→[画面id, 駅index（駅間は中間値）, up=画面先頭方面] */
 if(code>=1&&code<=76)return["hon",(code-1)/2,true];
 if(code>=201&&code<=276)return["hon",(code-201)/2,false];
 if(code>=81&&code<=98)return["namba",(code-79)/2,true];
 if(code>=281&&code<=298)return["namba",(code-279)/2,false];
 if(code>=106&&code<=111)return["mukogawa",(code-105)/2,true];
 if(code>=305&&code<=311)return["mukogawa",(code-305)/2,false];
 /* 花隈・阪急神戸三宮区間は本線画面の神戸三宮（index31）付近へ寄せる */
 if(code>=101&&code<=104)return["hon",[31,31.25,31.5,31.75][code-101],true];
 if(code>=301&&code<=304)return["hon",[31,31.25,31.5,31.75][code-301],false];
 return null;}

/* 公式在線の stp は「この先の停車駅」テキスト（時刻なし）。
   「各駅に停車します」「X以遠各駅」は公式文言どおり画面駅列で展開する。
   時刻は含まれないため time は空（推測で時刻を付けない）。 */
function hanshinStops(stp,screen,idx,up,dest){
 const line=HANSHIN_LINES.find(l=>l.id===screen);
 if(!line)return null;
 const names=line.stations.map(x=>x[2]);
 const step=up?-1:1;
 const start=up?Math.floor(idx):Math.ceil(idx);
 const destIdx=names.indexOf(dest);
 const end=destIdx>=0?destIdx:(up?0:names.length-1);
 const expand=(from)=>{
  const out=[];
  for(let i=from;up?i>=end:i<=end;i+=step){
   if(i<0||i>=names.length)break;
   out.push(names[i]);}
  return out;};
 let list=[];
 const m=String(stp||"").match(/^次は、(.+?)終点です$/);
 if(m)list=[m[1]];
 else if(!stp)list=dest?[dest]:[];
 else if(stp==="各駅に停車します")list=expand(start);
 else{
  for(const tok of stp.split("、").filter(Boolean)){
   const mm=tok.match(/^(.+?)以遠各駅(?:に停車します)?$/);
   if(mm){
    const bi=names.indexOf(mm[1]);
    if(bi>=0)list.push(...expand(bi));
    else list.push(mm[1]);}
   else list.push(tok);}}
 /* 行先が画面外（山陽・近鉄・阪急・神鉄直通）で stp に無い場合は末尾に足す */
 if(dest&&list.length&&list[list.length-1]!==dest&&destIdx<0)list.push(dest);
 const seen=new Set();
 list=list.filter(n=>{if(seen.has(n))return false;seen.add(n);return true;});
 return list.length?list.map(name=>({name,time:"",plan:"",passing:false})):null;}
export function hanshinTrains(data){
 const out=[];
 for(const r of (data&&data.trninf)||[]){
  const code=+r.code,p=hanshinPos(code);
  if(!p)continue;
  const destInfo=HANSHIN_DEST[String(r.bnd)]||["","","",""];
  const dest=destInfo[0],destLine=destInfo[3];
  const stp=String(r.stp||"").replace(/[\s　]+/g,"");
  const note=stp&&!/^(各駅に停車します|次は、)/.test(stp)?"停車駅："+stp:stp;
  const base={originOp:"hanshin",no:"",type:HANSHIN_KIND_NAMES[String(r.typ)]||"",
   dest,destNum:destInfo[1],destNumScope:destInfo[2],
   delay:+r.dly||0,cars:+r.car||null,note,raw:r};
  const entries=[[p[0],p[1],p[2]]];
  /* 尼崎スロットは本線・なんば線両画面に出す */
  if(code===17&&(destLine==="2"||destLine==="6"))entries.push(["namba",10,true]);
  if(code===217&&["1","4","5","7"].includes(destLine))entries.push(["namba",10,false]);
  for(const[screen,idx,up]of entries){
   let routeEndIdx=null;
   if(screen==="hon"&&up&&(destLine==="2"||destLine==="6"))routeEndIdx=8;
   if(screen==="hon"&&up&&destLine==="7")routeEndIdx=31;
   out.push({...base,key:"hanshin_"+screen+"_"+code+"_"+r.order+"_"+r.no,
    up,posByLine:{[screen]:idx},routeEndIdx,
    stopsLoader:async()=>hanshinStops(stp,screen,idx,up,dest)});}}
 return out;}
