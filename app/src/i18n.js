import { STATION_EN } from "./stationEnData.js";
export { STATION_EN };

export const TYPE_EN = {
  "各駅停車": "Local", "各停": "Local", "普通": "Local", "準急": "Semi Express",
  "通勤準急": "Commuter Semi Express", "急行": "Express", "通勤急行": "Commuter Express",
  "区間急行": "Section Express", "区間準急": "Section Semi Express",
  "快速急行": "Rapid Express", "快速": "Rapid", "区間快速": "Section Rapid",
  "通勤快速": "Commuter Rapid", "特別快速": "Special Rapid", "新快速": "New Rapid",
  "特急": "Limited Express", "通勤特急": "Commuter Limited Express",
  "快速特急": "Rapid Limited Express", "アクセス特急": "Access Express",
  "エアポート快特": "Airport Limited Express", "エアポート急行": "Airport Express",
  "快特": "Limited Express", "東葉快速": "Toyo Rapid", "川越特急": "Kawagoe Limited Express",
  "スカイライナー": "Skyliner", "モーニングライナー": "Morning Liner",
  "イブニングライナー": "Evening Liner", "シティライナー": "City Liner",
  "京王ライナー": "Keio Liner", "拝島ライナー": "Haijima Liner",
  "ウィング号": "Wing", "臨時": "Extra", "回送": "Not in Service",
  "試運転": "Test Run", "団体": "Charter", "新幹線": "Shinkansen",
  "関空特急": "Kansai Airport Limited Express",
  "関空・紀州路快速": "Kansai Airport / Kishuji Rapid",
  "紀州路快速": "Kishuji Rapid", "大和路快速": "Yamatoji Rapid",
  "みやこ路快速": "Miyakoji Rapid", "丹波路快速": "Tambaji Rapid",
  "区間快速急行": "Section Rapid Express", "ミュースカイ": "Mu-Sky",
  "北海道新幹線": "Hokkaido Shinkansen", "貸切": "Charter",
  "Fライナー快速急行": "F Rapid Exp.", "Fライナー急行": "F Exp.",
  "Fライナー特急": "F Ltd. Exp.", "Fライナー（快速急行）": "F Rapid Exp.",
  "Fライナー（急行）": "F Exp.", "Fライナー（特急）": "F Ltd. Exp.",
  "Fライナー": "F Liner", "ライナー": "Liner",
  "直通特急": "Limited Express", "区間特急": "Section Limited Express",
  "S特急": "S Limited Express", "準特急": "Semi Limited Express",
  "ラピートα": "Rapi:t α", "ラピートβ": "Rapi:t β", "サザン": "Southern",
  "こうや": "Koya", "りんかん": "Rinkan", "天空": "Tenku",
  "GRAN 天空": "GRAN Tenku", "泉北ライナー": "Semboku Liner",
  "空港急行": "Airport Express",
};

export const LINE_EN = {
  "小田原線": "Odawara Line", "江ノ島線": "Enoshima Line", "多摩線": "Tama Line",
  "京王線": "Keio Line", "京王新線": "Keio New Line", "相模原線": "Sagamihara Line",
  "井の頭線": "Inokashira Line", "高尾線": "Takao Line", "競馬場線": "Keibajo Line",
  "動物園線": "Dobutsuen Line", "浅草線": "Asakusa Line", "三田線": "Mita Line",
  "新宿線": "Shinjuku Line", "大江戸線": "Oedo Line", "銀座線": "Ginza Line",
  "丸ノ内線": "Marunouchi Line", "日比谷線": "Hibiya Line", "東西線": "Tozai Line",
  "千代田線": "Chiyoda Line", "有楽町線": "Yurakucho Line", "半蔵門線": "Hanzomon Line",
  "南北線": "Namboku Line", "副都心線": "Fukutoshin Line", "池袋線": "Ikebukuro Line",
  "西武新宿線": "Seibu-Shinjuku Line", "西武有楽町線": "Seibu-Yurakucho Line",
  "西武秩父線": "Seibu-Chichibu Line", "拝島線": "Haijima Line", "狭山線": "Sayama Line",
  "豊島線": "Toshima Line", "西武園線": "Seibuen Line", "国分寺線": "Kokubunji Line",
  "多摩湖線": "Tamako Line", "多摩川線": "Tamagawa Line", "山口線": "Yamaguchi Line",
  "本線": "Main Line", "成田スカイアクセス線": "Narita Sky Access Line",
  "押上線": "Oshiage Line", "金町線": "Kanamachi Line", "千葉線": "Chiba Line",
  "千原線": "Chihara Line", "松戸線": "Matsudo Line", "東成田線": "Higashi-Narita Line",
  "空港線": "Airport Line", "大師線": "Daishi Line", "逗子線": "Zushi Line",
  "久里浜線": "Kurihama Line", "ブルーライン": "Blue Line", "グリーンライン": "Green Line",
  "東横線": "Toyoko Line", "目黒線": "Meguro Line", "東急新横浜線": "Tokyu Shin-Yokohama Line",
  "新横浜線": "Shin-Yokohama Line", "田園都市線": "Den-en-toshi Line",
  "大井町線": "Oimachi Line", "池上線": "Ikegami Line", "東急多摩川線": "Tokyu Tamagawa Line",
  "世田谷線": "Setagaya Line", "みなとみらい線": "Minatomirai Line",
  "こどもの国線": "Kodomonokuni Line", "スカイツリーライン": "Skytree Line",
  "伊勢崎線": "Isesaki Line", "日光線": "Nikko Line", "東上線": "Tojo Line",
  "アーバンパークライン": "Urban Park Line", "野田線": "Noda Line",
  "亀戸線": "Kameido Line", "大師線": "Daishi Line", "相鉄本線": "Sotetsu Main Line",
  "いずみ野線": "Izumino Line", "相鉄新横浜線": "Sotetsu Shin-Yokohama Line",
  "山手線": "Yamanote Line", "京浜東北線": "Keihin-Tohoku Line", "中央線": "Chuo Line",
  "中央・総武線": "Chuo-Sobu Line", "総武線": "Sobu Line", "埼京線": "Saikyo Line",
  "湘南新宿ライン": "Shonan-Shinjuku Line", "上野東京ライン": "Ueno-Tokyo Line",
  "常磐線": "Joban Line", "横須賀線": "Yokosuka Line", "東海道線": "Tokaido Line",
  "高崎線": "Takasaki Line", "宇都宮線": "Utsunomiya Line", "京葉線": "Keiyo Line",
  "武蔵野線": "Musashino Line", "南武線": "Nambu Line", "横浜線": "Yokohama Line",
  "根岸線": "Negishi Line", "青梅線": "Ome Line", "五日市線": "Itsukaichi Line",
  "八高線": "Hachiko Line", "相模線": "Sagami Line", "伊東線": "Ito Line",
  "内房線": "Uchibo Line", "外房線": "Sotobo Line", "総武本線": "Sobu Main Line",
  "成田線": "Narita Line", "水戸線": "Mito Line", "川越線": "Kawagoe Line",
  "鶴見線": "Tsurumi Line", "つくばエクスプレス": "Tsukuba Express",
  /* 他地域事業者（JR西日本・JR北海道・京阪・名鉄・近鉄） */
  "JR京都線": "JR Kyoto Line", "JR神戸線・山陽線": "JR Kobe / Sanyo Line",
  "JR宝塚線・福知山線": "JR Takarazuka / Fukuchiyama Line",
  "JR宝塚線": "JR Takarazuka Line", "JR東西線": "JR Tozai Line",
  "JRゆめ咲線": "JR Yumesaki Line", "おおさか東線": "Osaka Higashi Line",
  "きのくに線": "Kinokuni Line", "万葉まほろば線": "Manyo Mahoroba Line",
  "学研都市線": "Gakkentoshi Line", "大和路線": "Yamatoji Line",
  "大阪環状線": "Osaka Loop Line", "奈良線": "Nara Line", "嵯峨野線": "Sagano Line",
  "湖西線": "Kosei Line", "草津線": "Kusatsu Line", "関西線": "Kansai Line",
  "関西空港線": "Kansai Airport Line", "阪和線・羽衣線": "Hanwa / Hagoromo Line",
  "和歌山線": "Wakayama Line", "北陸線・琵琶湖線": "Hokuriku / Biwako Line",
  "北陸線": "Hokuriku Line", "舞鶴線": "Maizuru Line", "播但線": "Bantan Line",
  "山陰線": "Sanin Line", "赤穂線": "Ako Line", "福塩線": "Fukuen Line",
  "伯備線": "Hakubi Line", "山陽線": "Sanyo Line", "瀬戸大橋線": "Seto-Ohashi Line",
  "津山線": "Tsuyama Line", "宇野みなと線": "Uno Minato Line",
  "芸備線": "Geibi Line", "可部線": "Kabe Line", "呉線": "Kure Line",
  "山口線": "Yamaguchi Line", "因美線": "Inbi Line",
  "函館線": "Hakodate Line", "千歳線": "Chitose Line",
  "学園都市線": "Gakuen-Toshi Line", "室蘭線": "Muroran Line",
  "宗谷線": "Soya Line", "石北線": "Sekihoku Line", "石勝線": "Sekisho Line",
  "根室線": "Nemuro Line", "北海道新幹線": "Hokkaido Shinkansen",
  "京阪本線・鴨東線": "Keihan Main / Oto Line", "中之島線": "Nakanoshima Line",
  "交野線": "Katano Line", "宇治線": "Uji Line", "京都線": "Kyoto Line",
  "名古屋本線": "Nagoya Main Line", "豊川線": "Toyokawa Line",
  "西尾線": "Nishio Line", "蒲郡線": "Gamagori Line", "三河線": "Mikawa Line",
  "豊田線": "Toyota Line", "常滑線・空港線": "Tokoname / Airport Line",
  "築港線": "Chikko Line", "河和線": "Kowa Line", "知多新線": "Chita New Line",
  "津島線・尾西線": "Tsushima / Bisai Line", "尾西線": "Bisai Line",
  "竹鼻線・羽島線": "Takehana / Hashima Line", "犬山線": "Inuyama Line",
  "広見線": "Hiromi Line", "小牧線": "Komaki Line", "各務原線": "Kakamigahara Line",
  "瀬戸線": "Seto Line",
  "生駒線": "Ikoma Line", "橿原線": "Kashihara Line", "天理線": "Tenri Line",
  "田原本線": "Tawaramoto Line", "大阪線": "Osaka Line", "信貴線": "Shigi Line",
  "名古屋線": "Nagoya Line", "湯の山線": "Yunoyama Line", "鈴鹿線": "Suzuka Line",
  "山田線": "Yamada Line", "鳥羽線": "Toba Line", "志摩線": "Shima Line",
  "南大阪線": "Minami-Osaka Line", "吉野線": "Yoshino Line",
  "道明寺線": "Domyoji Line", "長野線": "Nagano Line", "御所線": "Gose Line",
  /* Osaka Metro */
  "御堂筋線・北大阪急行線": "Midosuji / Kita-Osaka Kyuko Line",
  "御堂筋線": "Midosuji Line", "北大阪急行線": "Kita-Osaka Kyuko Line",
  "谷町線": "Tanimachi Line", "四つ橋線": "Yotsubashi Line",
  "千日前線": "Sennichimae Line", "堺筋線": "Sakaisuji Line",
  "長堀鶴見緑地線": "Nagahori Tsurumi-ryokuchi Line",
  "今里筋線": "Imazatosuji Line", "ニュートラム": "New Tram",
  /* 阪急・阪神・南海 */
  "神戸本線": "Kobe Line", "宝塚本線": "Takarazuka Line",
  "京都本線": "Kyoto Line", "千里線": "Senri Line",
  "嵐山線": "Arashiyama Line", "今津線": "Imazu Line",
  "伊丹線": "Itami Line", "甲陽線": "Koyo Line", "箕面線": "Minoo Line",
  "本線・神戸高速線": "Main / Kobe Kosoku Line",
  "神戸高速線": "Kobe Kosoku Line", "阪神なんば線": "Hanshin Namba Line",
  "武庫川線": "Mukogawa Line", "南海線": "Nankai Line",
  "高師浜線": "Takashinohama Line", "多奈川線": "Tanagawa Line",
  "加太線": "Kada Line", "高野線": "Koya Line", "泉北線": "Semboku Line",
  "汐見橋線": "Shiomibashi Line",
};

export const OPERATOR_EN = {
  "小田急": "Odakyu", "京王": "Keio", "都営": "Toei", "相鉄": "Sotetsu",
  "西武": "Seibu", "京成": "Keisei", "京急": "Keikyu", "横浜市営": "Yokohama Municipal",
  "メトロ": "Tokyo Metro", "東京メトロ": "Tokyo Metro", "東急": "Tokyu", "東武": "Tobu",
  "小田急電鉄": "Odakyu Electric Railway", "京王電鉄": "Keio Corporation",
  "都営地下鉄": "Toei Subway", "相模鉄道": "Sagami Railway", "西武鉄道": "Seibu Railway",
  "京成電鉄": "Keisei Electric Railway", "京浜急行電鉄": "Keikyu Corporation",
  "横浜市営地下鉄": "Yokohama Municipal Subway", "東急電鉄": "Tokyu Railways",
  "東武鉄道": "Tobu Railway", "JR東日本": "JR East",
  "JR西日本": "JR West", "JR西": "JR West", "JR北海道": "JR Hokkaido",
  "JR北": "JR Hokkaido", "京阪": "Keihan", "近鉄": "Kintetsu", "名鉄": "Meitetsu",
  "京阪電気鉄道": "Keihan Electric Railway",
  "近畿日本鉄道": "Kintetsu Railway", "名古屋鉄道": "Meitetsu",
  "阪急": "Hankyu", "阪神": "Hanshin", "南海": "Nankai",
  "阪急電鉄": "Hankyu Corporation",
  "阪神電気鉄道": "Hanshin Electric Railway",
  "南海電気鉄道": "Nankai Electric Railway",
};

/* UI・備考の定型句。長いものから先に置換する。 */
export const PHRASE_EN = [
  ["停車駅・備考を見る", "Stops & notes"], ["停車駅・備考を閉じる", "Hide stops & notes"],
  ["停車駅案内を読み込んでいます", "Loading stopping stations"],
  ["停車駅案内", "Stopping stations"], ["停車駅・時刻情報は取得できません", "Stop times unavailable"],
  ["停車駅時刻", "Stop times"], ["停車駅", "Stops"], ["備考", "Notes"],
  ["ホーム", "Platform"], ["のりば", "Platform"], ["乗り場", "Platform"],
  ["間を走行中", " (between stations)"], ["を走行中", " running"], ["走行中", "Running"],
  ["にとまります", " stops"], ["に停まります", " stops"], ["とまります", " stops"],
  ["お乗り換えください", "Please transfer"], ["乗り換え", "Transfer"], ["乗換", "Transfer"],
  ["最寄りの停車駅", "the nearest stopping station"],
  ["各駅停車は", "For local stops, "], ["でお乗り換えください", "please transfer"],
  ["現在位置", "Current position"],
  ["発車前", "Not yet departed"], ["始発", "First train"], ["終電", "Last train"],
  ["遅れ", "Delay "], ["遅延", "Delay"], ["運休", "Suspended"], ["運転見合わせ", "Service suspended"],
  ["折り返し", "Turnback"], ["当駅止まり", "Terminates here"], ["当駅始発", "Starts here"],
  ["女性専用車", "Women-only car"], ["優先席", "Priority seats"],
  ["グリーン車", "Green Car"], ["自由席", "Non-reserved"], ["指定席", "Reserved"],
  ["全車指定席", "All reserved"], ["座席指定", "Reserved seating"],
  ["号車", "Car "], ["両編成", " cars"], ["編成", " formation"],
  ["方面", " bound"], ["行き", " bound"],
  ["この先は", "Stops beyond "], ["駅到着後に表示されます", " will be shown after arrival there"],
  ["発車案内・列車走行位置", "Departures / Train locations"],
  ["発車案内", "Departures"], ["列車走行位置", "Train locations"],
  ["駅選択", "Stations"], ["もっと見る", "More"], ["会社選択", "Operators"],
  ["路線選択", "Lines"], ["路線を変更", "Change line"], ["駅を変更", "Change station"],
  ["自動更新", "Auto refresh"], ["テーマ切替", "Theme"], ["更新", "Refresh"],
  ["運行情報", "Service status"], ["閉じる", "Close"], ["再試行", "Retry"],
  ["同じ位置の列車", "Trains at the same position"], ["見たい列車を選んでください", "Select a train"],
  ["列車番号", "Train No."], ["番目の列車", "th train"], ["番目に接近", "th approaching"],
  ["まもなく到着", "Arriving soon"], ["まもなく", "Soon"], ["停車中", "At station"],
  ["駅先", " stations away"], ["現在", "now"], ["頃発", " dep."], ["発車見込", "Est. departure"],
  ["到着予定", "Est. arrival"], ["発車予定", "Scheduled departure"],
  ["定刻", "Scheduled"], ["到着", "arrival"], ["通過", "Passing"], ["次は", "Next: "],
  ["止まり", " (terminates)"], ["方面へ直通します", " through service"],
  ["方面", " bound"], ["行き", " bound"], ["行", " bound"],
  ["発です", " departure"], ["発", " dep."],
  ["表示できる列車がありません", "No trains to display"],
  ["表示できる発車列車がありません", "No departures to display"],
  ["列車位置を取得できないため、発車案内を表示できません", "Train locations unavailable"],
  ["現在この路線に表示できる列車がありません", "No trains on this line"],
  ["停車駅時刻情報がありません", "No stopping-station times"],
  ["列車情報がありません", "No train information"],
  ["相鉄線アプリの停車駅・到着見込時刻と駅時刻表で構成しています", "Sotetsu app times + station timetable"],
  ["在線列車の到着見込から構成した近似表示です（発車時刻・のりばは含まれません）", "Approximate, from live arrival estimates"],
  ["在線列車の到着見込から構成した近似表示です", "Approximate, from live arrival estimates"],
  ["夜間停泊中の初電も含みます", "incl. first trains stabled overnight"],
  ["夜間停泊中の初電です", "First train stabled overnight"],
  ["山手線は時刻表データが無いため、停車駅時刻は表示できません", "No timetable data for the Yamanote Line"],
  ["山手線は列車位置データに時刻表が含まれないため、発車時刻は表示できません。接近順のみ表示します", "Yamanote Line: approaching order only"],
  ["内回り", "Inner loop"], ["外回り", "Outer loop"], ["上り", "Inbound"], ["下り", "Outbound"],
  ["空いている", "Not crowded"], ["やや空いている", "Slightly crowded"],
  ["やや混んでいる", "Crowded"], ["混んでいる", "Crowded"], ["非常に混んでいる", "Very crowded"],
  ["混雑", "Crowding"], ["号車別混雑", "Crowding by car"], ["号車", "Car "],
  ["弱冷", "Weak A/C"], ["車椅子", "Wheelchair"], ["ベビーカー", "Stroller"],
  ["前駅", "Previous"], ["次駅", "Next"], ["不明", "Unknown"], ["現在位置は", "Current position: "],
  ["です", ""], ["両", " cars"], ["分", " min"], ["番線", "Track "],
  ["駅名で検索", "Search stations"], ["路線", "Line"], ["駅", "Station"],
  ["平常どおり運転しています", "Operating normally"],
  ["この画面に関する運行情報はありません", "No service information for this screen"],
  ["取得できませんでした", "could not be retrieved"], ["時間をおいて再試行するか、公式の運行情報をご確認ください", "Please retry later or check official service information"],
  ["直通先の列車位置の一部を取得できませんでした", "Some through-service train locations unavailable"],
  ["メトロ区間のみ表示しています", "Showing Tokyo Metro section only"],
  ["会社を選んでください", "Select an operator"],
  ["を表示します", ""], ["を選んでください", ""],
  ["列車の位置を読み込んでいます", "Loading train locations"],
  ["読み込んでいます", "Loading"], ["取得中", "Loading"],
  ["線内", " section"], ["直通", " through"], ["系統", " service"],
  ["線", " Line"], ["ください", ""], ["します", ""],
];

const KANA = {
  "あ":"a","い":"i","う":"u","え":"e","お":"o","か":"ka","き":"ki","く":"ku","け":"ke","こ":"ko",
  "さ":"sa","し":"shi","す":"su","せ":"se","そ":"so","た":"ta","ち":"chi","つ":"tsu","て":"te","と":"to",
  "な":"na","に":"ni","ぬ":"nu","ね":"ne","の":"no","は":"ha","ひ":"hi","ふ":"fu","へ":"he","ほ":"ho",
  "ま":"ma","み":"mi","む":"mu","め":"me","も":"mo","や":"ya","ゆ":"yu","よ":"yo",
  "ら":"ra","り":"ri","る":"ru","れ":"re","ろ":"ro","わ":"wa","を":"o","ん":"n",
  "が":"ga","ぎ":"gi","ぐ":"gu","げ":"ge","ご":"go","ざ":"za","じ":"ji","ず":"zu","ぜ":"ze","ぞ":"zo",
  "だ":"da","ぢ":"ji","づ":"zu","で":"de","ど":"do","ば":"ba","び":"bi","ぶ":"bu","べ":"be","ぼ":"bo",
  "ぱ":"pa","ぴ":"pi","ぷ":"pu","ぺ":"pe","ぽ":"po","ぁ":"a","ぃ":"i","ぅ":"u","ぇ":"e","ぉ":"o",
  "ゃ":"ya","ゅ":"yu","ょ":"yo","ゎ":"wa",
  "ア":"a","イ":"i","ウ":"u","エ":"e","オ":"o","カ":"ka","キ":"ki","ク":"ku","ケ":"ke","コ":"ko",
  "サ":"sa","シ":"shi","ス":"su","セ":"se","ソ":"so","タ":"ta","チ":"chi","ツ":"tsu","テ":"te","ト":"to",
  "ナ":"na","ニ":"ni","ヌ":"nu","ネ":"ne","ノ":"no","ハ":"ha","ヒ":"hi","フ":"fu","ヘ":"he","ホ":"ho",
  "マ":"ma","ミ":"mi","ム":"mu","メ":"me","モ":"mo","ヤ":"ya","ユ":"yu","ヨ":"yo",
  "ラ":"ra","リ":"ri","ル":"ru","レ":"re","ロ":"ro","ワ":"wa","ヲ":"o","ン":"n",
  "ガ":"ga","ギ":"gi","グ":"gu","ゲ":"ge","ゴ":"go","ザ":"za","ジ":"ji","ズ":"zu","ゼ":"ze","ゾ":"zo",
  "ダ":"da","ヂ":"ji","ヅ":"zu","デ":"de","ド":"do","バ":"ba","ビ":"bi","ブ":"bu","ベ":"be","ボ":"bo",
  "パ":"pa","ピ":"pi","プ":"pu","ペ":"pe","ポ":"po","ァ":"a","ィ":"i","ゥ":"u","ェ":"e","ォ":"o",
  "ャ":"ya","ュ":"yu","ョ":"yo","ヰ":"i","ヱ":"e","ヮ":"wa","ヶ":"ke","ヵ":"ka",
};
const DIGRAPH = { "きゃ":"kya","きゅ":"kyu","きょ":"kyo","しゃ":"sha","しゅ":"shu","しょ":"sho",
  "ちゃ":"cha","ちゅ":"chu","ちょ":"cho","にゃ":"nya","にゅ":"nyu","にょ":"nyo",
  "ひゃ":"hya","ひゅ":"hyu","ひょ":"hyo","みゃ":"mya","みゅ":"myu","みょ":"myo",
  "りゃ":"rya","りゅ":"ryu","りょ":"ryo","ぎゃ":"gya","ぎゅ":"gyu","ぎょ":"gyo",
  "じゃ":"ja","じゅ":"ju","じょ":"jo","ぢゃ":"ja","ぢゅ":"ju","ぢょ":"jo",
  "びゃ":"bya","びゅ":"byu","びょ":"byo","ぴゃ":"pya","ぴゅ":"pyu","ぴょ":"pyo",
  "キャ":"kya","キュ":"kyu","キョ":"kyo","シャ":"sha","シュ":"shu","ショ":"sho",
  "チャ":"cha","チュ":"chu","チョ":"cho","ニャ":"nya","ニュ":"nyu","ニョ":"nyo",
  "ヒャ":"hya","ヒュ":"hyu","ヒョ":"hyo","ミャ":"mya","ミュ":"myu","ミョ":"myo",
  "リャ":"rya","リュ":"ryu","リョ":"ryo","ギャ":"gya","ギュ":"gyu","ギョ":"gyo",
  "ジャ":"ja","ジュ":"ju","ジョ":"jo","ビャ":"bya","ビュ":"byu","ビョ":"byo",
  "ピャ":"pya","ピュ":"pyu","ピョ":"pyo","ティ":"ti","ディ":"di","ファ":"fa","フィ":"fi",
  "フェ":"fe","フォ":"fo","ウィ":"wi","ウェ":"we","ウォ":"wo","ヴァ":"va","ヴィ":"vi",
  "ヴェ":"ve","ヴォ":"vo","ツァ":"tsa","チェ":"che","ジェ":"je","シェ":"she" };

export function kanaToRomaji(s) {
  let out = "";
  const str = String(s || "");
  for (let i = 0; i < str.length; i++) {
    const two = str.slice(i, i + 2);
    if (DIGRAPH[two]) { out += DIGRAPH[two]; i++; continue; }
    const ch = str[i];
    if (ch === "っ" || ch === "ッ") {
      const next = DIGRAPH[str.slice(i + 1, i + 3)] || KANA[str[i + 1]] || "";
      if (next) out += next[0];
      continue;
    }
    if (ch === "ー") { const v = out.match(/[aiueo](?!.*[aiueo])/); if (v) out += v[0]; continue; }
    if (ch === "・") { out += "-"; continue; }
    out += KANA[ch] || ch;
  }
  return out ? out[0].toUpperCase() + out.slice(1) : out;
}

export function stationEn(name) {
  const n = String(name || "").trim();
  if (!n) return n;
  if (STATION_EN[n]) return STATION_EN[n];
  const bare = n.replace(/[〈\[][^〉\]]*[〉\]]$/, "").trim();
  if (STATION_EN[bare]) return STATION_EN[bare];
  /* 会社接頭辞付き（京成上野等）は接頭辞を英語化して残りを引く */
  for (const [ja, en] of Object.entries(OPERATOR_EN)) {
    if (n.startsWith(ja) && n.length > ja.length) {
      const rest = stationEn(n.slice(ja.length));
      if (rest && !/[一-龥ぁ-んァ-ヶ]/.test(rest)) return en + "-" + rest;
    }
  }
  if (/^[ぁ-んァ-ヶー・]+$/.test(n)) return kanaToRomaji(n);
  return n;
}

const sortedEntries = (obj) => Object.entries(obj).sort((a, b) => b[0].length - a[0].length);
let stationPairs = null;

/* テキストノード単位の翻訳。駅名（最長一致）→路線名→種別→定型句の順。
   ナンバリング画像・記号はテキストではないため影響を受けない。 */
export function translateText(text) {
  let s = String(text || "");
  if (!/[一-龥ぁ-んァ-ヶ]/.test(s)) return s;
  if (!stationPairs) stationPairs = sortedEntries(STATION_EN).filter(([k]) => k.length >= 2);
  for (const [ja, en] of stationPairs) {
    if (s.includes(ja)) s = s.split(ja).join(en);
  }
  for (const [ja, en] of sortedEntries(LINE_EN)) {
    if (s.includes(ja)) s = s.split(ja).join(en);
  }
  for (const [ja, en] of sortedEntries(OPERATOR_EN)) {
    if (s.includes(ja)) s = s.split(ja).join(en);
  }
  for (const [ja, en] of sortedEntries(TYPE_EN)) {
    if (s.includes(ja)) s = s.split(ja).join(en);
  }
  /* 数値付き定型（3番ホーム→Platform 3 等）。部分置換で崩れないよう先に処理 */
  s = s.replace(/(\d+)番ホーム/g, "Platform $1")
       .replace(/(\d+)番線/g, "Track $1")
       .replace(/(\d+)番のりば/g, "Platform $1")
       .replace(/(\d+)番目/g, "No. $1")
       .replace(/(\d+)番/g, "No. $1")
       .replace(/現在(.+?)〜(.+?)間を走行中/g, "Between $1 and $2")
       .replace(/現在(.+?)駅停車中/g, "At $1")
       .replace(/まもなく(.+?)に到着/g, "Arriving at $1 soon")
       .replace(/次は(.+?)にとまります/g, "Next stop: $1")
       .replace(/次は(.+?)に停まります/g, "Next stop: $1")
       .replace(/(.+?)駅到着後に表示されます/g, "Shown after arrival at $1")
       .replace(/あと約(\d+)駅/g, "about $1 stations away")
       .replace(/あと(\d+)駅/g, "$1 stations away")
       .replace(/(\d+)分遅れ/g, "$1 min late")
       .replace(/遅れ(\d+)分/g, "$1 min late")
       .replace(/(\d+)両/g, "$1 cars")
       .replace(/(\d+)号車/g, "Car $1");
  for (const [ja, en] of PHRASE_EN) {
    if (s.includes(ja)) s = s.split(ja).join(en);
  }
  /* 残ったかな語はローマ字化する */
  s = s.replace(/[ぁ-んァ-ヶー]{2,}/g, (m) => kanaToRomaji(m));
  s = s.replace(/\s{2,}/g, " ").replace(/ ([,.])/g, "$1");
  return s;
}
