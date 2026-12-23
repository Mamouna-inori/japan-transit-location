/* JR四国 路線・駅マスタと在線正規化（2026-12-21 公式取得）。
   在線: train.jr-shikoku.co.jp/g?arg1=train&arg2=train（Referer必須・Worker中継）。
     フィールドは TrainNum/Pos（"駅"・"駅～駅（上り/下り）"・"駅予告窓"）/
     Direction（0=上り/1=下り）/Type（normal・rapid:愛称・express:愛称）/
     delay（分・"入線"）/Line。行先・両数は含まれない。
   駅マスタ: 同 g?arg1=station&arg2=<路線>（主要駅のみ・ナンバリング/英語名）。
     全駅順は全列車時刻表 g?arg1=station&arg2=traintimeinfo&arg3=dia の
     停車列から補完し、ナンバリングは公式既知値の間で駅数が一致する場合のみ補間。
   行先・停車駅時刻・発車案内補完は同時刻表（列車番号キー）をWorkerで切り出す。
   牟岐線・予土線は公式走行位置の対象外のため含まない。 */
export const JRSHIKOKU_LINES=[{"id":"yosan","name":"予讃線（高松〜松山）","symbol":"Y","color":"#F8B500","numScope":"jrshikoku-y","stations":[["高松","Y00","高松"],["香西","Y01","香西"],["鬼無","Y02","鬼無"],["端岡","Y03","端岡"],["国分","Y04","国分"],["讃岐府中","Y05","讃岐府中"],["鴨川","Y06","鴨川"],["八十場","Y07","八十場"],["坂出","Y08","坂出"],["宇多津","Y09","宇多津"],["丸亀","Y10","丸亀"],["讃岐塩屋","Y11","讃岐塩屋"],["多度津","Y12","多度津"],["海岸寺","Y13","海岸寺"],["詫間","Y14","詫間"],["みの","Y15","みの"],["高瀬","Y16","高瀬"],["比地大","Y17","比地大"],["本山","Y18","本山"],["観音寺","Y19","観音寺"],["豊浜","Y20","豊浜"],["箕浦","Y21","箕浦"],["川之江","Y22","川之江"],["伊予三島","Y23","伊予三島"],["伊予寒川","Y24","伊予寒川"],["赤星","Y25","赤星"],["伊予土居","Y26","伊予土居"],["関川","Y27","関川"],["多喜浜","Y28","多喜浜"],["新居浜","Y29","新居浜"],["中萩","Y30","中萩"],["伊予西条","Y31","伊予西条"],["石鎚山","Y32","石鎚山"],["伊予氷見","Y33","伊予氷見"],["伊予小松","Y34","伊予小松"],["玉之江","Y35","玉之江"],["壬生川","Y36","壬生川"],["伊予三芳","Y37","伊予三芳"],["伊予桜井","Y38","伊予桜井"],["伊予富田","Y39","伊予富田"],["今治","Y40","今治"],["波止浜","Y41","波止浜"],["波方","Y42","波方"],["大西","Y43","大西"],["伊予亀岡","Y44","伊予亀岡"],["菊間","Y45","菊間"],["浅海","Y46","浅海"],["大浦","Y47","大浦"],["伊予北条","Y48","伊予北条"],["柳原","Y49","柳原"],["粟井","Y50","粟井"],["光洋台","Y51","光洋台"],["堀江","Y52","堀江"],["伊予和気","Y53","伊予和気"],["三津浜","Y54","三津浜"],["松山","Y55","松山"]]},{"id":"uwajima","name":"予讃線・内子線（松山〜宇和島）","symbol":"U","color":"#F8B500","numScope":"jrshikoku-u","stations":[["松山","U00","松山"],["市坪","U01","市坪"],["北伊予","U02","北伊予"],["南伊予","","南伊予"],["伊予横田","","伊予横田"],["鳥ノ木","","鳥ノ木"],["伊予市","U05","伊予市"],["向井原","U06","向井原"],["伊予大平","U07","伊予大平"],["伊予中山","U08","伊予中山"],["伊予立川","U09","伊予立川"],["内子","U10","内子"],["五十崎","U11","五十崎"],["喜多山","U12","喜多山"],["新谷","U13","新谷"],["伊予大洲","U14","伊予大洲"],["西大洲","U15","西大洲"],["伊予平野","U16","伊予平野"],["千丈","U17","千丈"],["八幡浜","U18","八幡浜"],["双岩","U19","双岩"],["伊予石城","U20","伊予石城"],["上宇和","U21","上宇和"],["卯之町","U22","卯之町"],["下宇和","U23","下宇和"],["立間","U24","立間"],["伊予吉田","U25","伊予吉田"],["高光","U26","高光"],["北宇和島","U27","北宇和島"],["宇和島","U28","宇和島"]]},{"id":"uwajima2","name":"予讃線（向井原〜伊予大洲・海回り）","symbol":"S","color":"#A4B0DA","numScope":"jrshikoku-s","stations":[["向井原","S06","向井原"],["高野川","S07","高野川"],["伊予上灘","S08","伊予上灘"],["下灘","S09","下灘"],["串","S10","串"],["喜多灘","S11","喜多灘"],["伊予長浜","S12","伊予長浜"],["伊予出石","S13","伊予出石"],["伊予白滝","S14","伊予白滝"],["八多喜","S15","八多喜"],["春賀","S16","春賀"],["五郎","S17","五郎"],["伊予大洲","S18","伊予大洲"]]},{"id":"dosan","name":"土讃線（多度津〜高知）","symbol":"D","color":"#DF5280","numScope":"jrshikoku-d","stations":[["多度津","D12","多度津"],["金蔵寺","D13","金蔵寺"],["善通寺","D14","善通寺"],["琴平","D15","琴平"],["塩入","D16","塩入"],["黒川","D17","黒川"],["讃岐財田","D18","讃岐財田"],["坪尻","D19","坪尻"],["箸蔵","D20","箸蔵"],["佃","D21","佃"],["阿波池田","D22","阿波池田"],["三縄","D23","三縄"],["祖谷口","D24","祖谷口"],["阿波川口","D25","阿波川口"],["小歩危","D26","小歩危"],["大歩危","D27","大歩危"],["土佐岩原","D28","土佐岩原"],["豊永","D29","豊永"],["大田口","D30","大田口"],["土佐穴内","D31","土佐穴内"],["大杉","D32","大杉"],["土佐北川","D33","土佐北川"],["角茂谷","D34","角茂谷"],["繁藤","D35","繁藤"],["新改","D36","新改"],["土佐山田","D37","土佐山田"],["山田西町","D38","山田西町"],["土佐長岡","D39","土佐長岡"],["後免","D40","後免"],["土佐大津","D41","土佐大津"],["布師田","D42","布師田"],["土佐一宮","D43","土佐一宮"],["薊野","D44","薊野"],["高知","D45","高知"]]},{"id":"kubokawa","name":"土讃線（高知〜窪川）","symbol":"K","color":"#DF5280","numScope":"jrshikoku-k","stations":[["高知","K00","高知"],["入明","K01","入明"],["円行寺口","K02","円行寺口"],["旭","K03","旭"],["高知商業前","K04","高知商業前"],["朝倉","K05","朝倉"],["枝川","K06","枝川"],["伊野","K07","伊野"],["波川","","波川"],["小村神社前","","小村神社前"],["日下","K09","日下"],["岡花","K10","岡花"],["土佐加茂","K11","土佐加茂"],["西佐川","K12","西佐川"],["佐川","K13","佐川"],["襟野々","K14","襟野々"],["斗賀野","K15","斗賀野"],["吾桑","K16","吾桑"],["多ノ郷","K17","多ノ郷"],["大間","K18","大間"],["須崎","K19","須崎"],["土佐新荘","K20","土佐新荘"],["安和","K21","安和"],["土佐久礼","K22","土佐久礼"],["影野","K23","影野"],["六反地","K24","六反地"],["仁井田","K25","仁井田"],["窪川","K26","窪川"]]},{"id":"koutoku","name":"高徳線（高松〜徳島）","symbol":"T","color":"#8CC220","numScope":"jrshikoku-t","stations":[["高松","T28","高松"],["昭和町","T27","昭和町"],["栗林公園北口","T26","栗林公園北口"],["栗林","T25","栗林"],["木太町","T24","木太町"],["屋島","T23","屋島"],["古高松南","T22","古高松南"],["八栗口","T21","八栗口"],["讃岐牟礼","T20","讃岐牟礼"],["志度","T19","志度"],["オレンジタウン","T18","オレンジタウン"],["造田","T17","造田"],["神前","T16","神前"],["讃岐津田","T15","讃岐津田"],["鶴羽","T14","鶴羽"],["丹生","T13","丹生"],["三本松","T12","三本松"],["讃岐白鳥","T11","讃岐白鳥"],["引田","T10","引田"],["讃岐相生","T09","讃岐相生"],["阿波大宮","T08","阿波大宮"],["板野","T07","板野"],["阿波川端","T06","阿波川端"],["板東","T05","板東"],["池谷","T04","池谷"],["勝瑞","T03","勝瑞"],["吉成","T02","吉成"],["佐古","T01","佐古"],["徳島","T00","徳島"]]},{"id":"tokushima","name":"徳島線（徳島〜阿波池田）","symbol":"B","color":"#145C7D","numScope":"jrshikoku-b","stations":[["徳島","T00","徳島","","","jrshikoku-t"],["佐古","B01","佐古"],["蔵本","B02","蔵本"],["鮎喰","B03","鮎喰"],["府中","B04","府中"],["石井","B05","石井"],["下浦","B06","下浦"],["牛島","B07","牛島"],["麻植塚","B08","麻植塚"],["鴨島","B09","鴨島"],["西麻植","B10","西麻植"],["阿波川島","B11","阿波川島"],["学","B12","学"],["山瀬","B13","山瀬"],["阿波山川","B14","阿波山川"],["川田","B15","川田"],["穴吹","B16","穴吹"],["小島","B17","小島"],["貞光","B18","貞光"],["阿波半田","B19","阿波半田"],["江口","B20","江口"],["三加茂","B21","三加茂"],["阿波加茂","B22","阿波加茂"],["辻","B23","辻"],["佃","B24","佃"],["阿波池田","B25","阿波池田"]]},{"id":"naruto","name":"鳴門線（池谷〜鳴門）","symbol":"N","color":"#8A2155","numScope":"jrshikoku-n","stations":[["池谷","N04","池谷"],["阿波大谷","N05","阿波大谷"],["立道","N06","立道"],["教会前","N07","教会前"],["金比羅前","N08","金比羅前"],["撫養","N09","撫養"],["鳴門","N10","鳴門"]]},{"id":"seto","name":"瀬戸大橋線（児島〜高松）","symbol":"M","color":"#0071BE","numScope":"jrshikoku-m","stations":[["児島","","児島"],["宇多津","Y09","宇多津","","","jrshikoku-y"],["坂出","Y08","坂出","","","jrshikoku-y"],["鴨川","Y06","鴨川","","","jrshikoku-y"],["端岡","Y03","端岡","","","jrshikoku-y"],["鬼無","Y02","鬼無","","","jrshikoku-y"],["香西","Y01","香西","","","jrshikoku-y"],["高松","Y00","高松","","","jrshikoku-y"]]}];
export const JRSHIKOKU_STATION_EN={"高松":"Takamatsu","鬼無":"Kinashi","端岡":"Hashioka","鴨川":"Kamogawa","坂出":"Sakaide","宇多津":"Utazu","丸亀":"Marugame","多度津":"Tadotsu","海岸寺":"Kaiganji","詫間":"Takuma","高瀬":"Takase","本山":"Motoyama","観音寺":"Kan-onji","豊浜":"Toyohama","箕浦":"Minoura","川之江":"Kawanoe","伊予三島":"Iyo-Mishima","伊予寒川":"Iyo-Sangawa","伊予土居":"Iyo-Doi","関川":"Sekigawa","多喜浜":"Takihama","新居浜":"Niihama","中萩":"Nakahagi","伊予西条":"Iyo-Saijo","石鎚山":"Ishizuchiyama","伊予小松":"Iyo-Komatsu","壬生川":"Nyūgawa","伊予三芳":"Iyo-Miyoshi","伊予桜井":"Iyo-Sakurai","伊予富田":"Iyo-Tomita","今治":"Imabari","波止浜":"Hashihama","波方":"Namikata","大西":"Ōnishi","伊予亀岡":"Iyo-kameoka","菊間":"Kikuma","浅海":"Asanami","大浦":"Ōura","伊予北条":"Iyo-Hōjō","粟井":"Awai","堀江":"Horie","伊予和気":"Iyo-Wake","三津浜":"Mitsuhama","松山":"Matsuyama","市坪":"Ichitsubo","北伊予":"Kita-Iyo","伊予市":"Iyoshi","向井原":"Mukaibara","伊予中山":"Iyo-Nakayama","伊予立川":"Iyo-Tachikawa","内子":"Uchiko","新谷":"Niiya","伊予大洲":"Iyo-Ōzu","伊予平野":"Iyo-Hirano","千丈":"Senjō","八幡浜":"Yawatahama","双岩":"Futaiwa","伊予石城":"Iyo-Iwaki","卯之町":"Unomachi","下宇和":"Shimo-Uwa","立間":"Tachima","伊予吉田":"Iyo-Yoshida","北宇和島":"Kita-Uwajima","宇和島":"Uwajima","伊予上灘":"Iyo-Kaminada","伊予長浜":"Iyo-Nagahama","伊予白滝":"Iyo-Shirataki","金蔵寺":"Konzōji","善通寺":"Zentsūji","琴平":"Kotohira","塩入":"Shioiri","讃岐財田":"Sanuki-Saida","坪尻":"Tsubojiri","箸蔵":"Hashikura","佃":"Tsukuda","阿波池田":"Awa-Ikeda","三縄":"Minawa","阿波川口":"Awa-Kawaguchi","小歩危":"Koboke","大歩危":"Ōboke","土佐岩原":"Tosa-Iwahara","豊永":"Toyonaga","大田口":"Ōtaguchi","大杉":"Ōsugi","土佐北川":"Tosa-Kitagawa","繁藤":"Shigetō","新改":"Shingai","土佐山田":"Tosa-Yamada","後免":"Gomen","土佐大津":"Tosa-Ōtsu","土佐一宮":"Tosa-Ikku","薊野":"Azōno","高知":"Kōchi","旭":"Asahi","朝倉":"Asakura","伊野":"Ino","日下":"Kusaka","土佐加茂":"Tosa-Kamo","西佐川":"Nishi-Sakawa","佐川":"Sakawa","斗賀野":"Togano","吾桑":"Asō","多ノ郷":"Ōnogō","須崎":"Susaki","土佐久礼":"Tosa-Kure","影野":"Kageno","窪川":"Kubokawa","栗林":"Ritsurin","屋島":"Yashima","八栗口":"Yakuriguchi","志度":"Shido","オレンジタウン":"Orange-Town","造田":"Zōda","讃岐津田":"Sanuki-Tsuda","鶴羽":"Tsuruwa","丹生":"Nibu","三本松":"Sambommatsu","讃岐白鳥":"Sanuki-Shirotori","引田":"Hiketa","讃岐相生":"Sanuki-Aioi","阿波大宮":"Awa-Ōmiya","板野":"Itano","板東":"Bandō","池谷":"Ikenotani","勝瑞":"Shōzui","吉成":"Yoshinari","佐古":"Sako","徳島":"Tokushima","蔵本":"Kuramoto","府中":"Kō","石井":"Ishii","牛島":"Ushinoshima","鴨島":"Kamojima","阿波川島":"Awa-Kawashima","学":"Gaku","山瀬":"Yamase","川田":"Kawata","穴吹":"Anabuki","小島":"Oshima","貞光":"Sadamitsu","江口":"Eguchi","阿波加茂":"Awa-Kamo","辻":"Tsuji","鳴門":"Naruto","児島":"Kojima"};
export function jrShikokuTrains(line,data){
 const idxByName=new Map(line.stations.map((s,i)=>[s[2],i]));
 const out=[];
 for(const r of data.trains||[]){
  const feedLine={seto:"yosan",naruto:"koutoku",uwajima2:"uwajima"}[line.id]||line.id;
  if(r.line!==feedLine)continue;
  if(line.id==="naruto"&&!(String(r.pos||"").includes("鳴門")||String(r.pos||"").includes("撫養")||r.dest==="鳴門"))continue;
  /* 公式フィードは分岐駅で同一列車を複数路線に重複掲載するため、
     その路線の方面へ行かない行先は除外する */
  const JRS_DEST_EXCLUDE={yosan:["徳島","鳴門","穴吹","阿波池田"],
   koutoku:["多度津","松山","岡山","観音寺","丸亀","坂出","宇多津"],
   tokushima:["鳴門","高松","岡山"],
   seto:null};
  if(line.id==="seto"){
   if(!(r.dest==="岡山"||r.dest==="児島"||String(r.pos||"").includes("児島")))continue;
  }else if(JRS_DEST_EXCLUDE[line.id]&&JRS_DEST_EXCLUDE[line.id].includes(r.dest))continue;
  const pos=String(r.pos||"").replace(/予告窓$/,"");
  let idx=null;
  const m=pos.match(/^(.+?)～(.+?)(?:（(上り|下り)）)?$/);
  if(m){
   const ia=idxByName.get(m[1]),ib=idxByName.get(m[2]);
   if(ia!=null&&ib!=null)idx=(ia+ib)/2;
   else if(ia!=null)idx=ia+(r.dir===1?0.5:-0.5);
   else if(ib!=null)idx=ib+(r.dir===1?-0.5:0.5);
  }else if(pos){
   const i=idxByName.get(pos);
   if(i!=null)idx=i;
  }
  if(idx==null)continue;
  idx=Math.max(-0.5,Math.min(line.stations.length-0.5,idx));
  const typeParts=String(r.type||"normal").split(":");
  const type=typeParts[0]==="express"?"特急":typeParts[0]==="rapid"?"快速":"普通";
  const nick=(typeParts[1]||"").trim();
  const t={originOp:"jrshikoku",key:"jrs_"+line.id+"_"+r.no,no:r.no||"",
   type,dest:r.dest||"",delay:typeof r.delay==="number"?r.delay:0,cars:null,
   up:r.dir===0,posByLine:{[line.id]:idx},nickname:nick,note:nick,raw:r};
  t.stopsLoader=async()=>{
   const d=await window.__genFetchJson(window.__apiBase+"/jrshikoku/stops?no="+encodeURIComponent(r.no));
   return (d.stops||[]).map(x=>({name:x.name,time:x.time||"",passing:false})).filter(x=>x.name);};
  out.push(t);}
 return out;}
