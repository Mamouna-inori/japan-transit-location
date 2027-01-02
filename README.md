# 全国鉄道・バス走行位置・発車案内

全国の鉄道事業者の列車走行位置・駅発車案内と、バスの接近情報を
1つのWebアプリにまとめた非公式の個人開発アプリです。
各社公式アプリ／公式サイトが公開している走行位置情報を利用し、
直通運転する系統は会社をまたいで1画面で表示します。
ダイヤ乱れ時に公式表示で消えてしまう行先・停車駅も、
データに含まれている範囲で出し続けます。

公開版: https://mamouna.net/japan-transit-location/

> 本アプリは各鉄道・バス事業者とは無関係の非公式アプリです。
> 表示は実際の運行と異なる場合があります。正確な運行情報は
> 各社の公式情報をご確認ください。

## 対応範囲

- 鉄道: JR東日本（全画面・地方線区含む）、JR西日本、JR北海道、
  JR東海、JR四国、東京メトロ、都営地下鉄、小田急、京王、東急、
  東武、西武、京成、京急、相鉄、つくばエクスプレス、横浜市営地下鉄、
  埼玉高速鉄道、京阪、阪急、阪神、近鉄、名鉄、南海、Osaka Metro、
  西日本鉄道ほか、公式の走行位置を取得できる事業者・路線
  （詳細と未対応の事業者はアプリ内「もっと見る」を参照）
- バス: 都営バス、神奈川中央交通、小田急バス、東急バス、
  横浜市営バスほか公式バスロケーション48件（共同運行の複数社を
  含む収録単位）
  （別会社・別系統でも同じ区間を行くバスはまとめて表示）

## 使い方

1. 会社選択で事業者を選び、路線・駅を選ぶと発車案内と
   列車走行位置が表示されます。
2. 列車カードや発車案内の列車をタップすると、停車駅・時刻・
   混雑情報などの詳細が開きます。
3. 駅選択からMy駅を登録できます。駅画面の「バス接近情報」から
   その駅周辺のバス接近情報へ移動できます。
4. 下部ナビ「バス」ではバス停名で検索し、乗車・降車バス停を
   指定して接近情報を確認できます。お気に入りバス停も登録できます。
5. 会社選択・バス画面の「現在地から探す」では、現在地から近い駅5件と
   バス停5件を表示し、選ぶと駅画面／バス接近情報へ移動できます。
   駅はHeartRails Express最寄駅API（Worker `/nearby` 経由）、
   バス停はOpenStreetMap（ODbL、ブラウザからOverpass APIで直接検索。
   混雑時の容量エラーに備え複数ミラーへフォールバックします）を
   利用します。駅はHeartRailsの結果にOpenStreetMapの駅で補完し、
   近い順に5件表示します。現在地は検索時のみ送信され、
   保存されません。対応画面へ照合できない駅は対応外として表示し、
   バス停は名前で全社横断検索するため、公式の停留所名と異なる場合は
   見つからないことがあります。
6. テーマ（自動／ライト／ダーク）と自動更新は
   「もっと見る」の設定から切り替えられます。PWAとして
   ホーム画面に追加することもできます。

## データ出典・ライセンス

- 走行位置・時刻表データは各社公式アプリ／公式サイトの公開情報、
  および公共交通オープンデータ協議会のオープンデータ
  （CC BY 4.0 / CC0 1.0）を利用しています。
  出典の詳細はアプリ内「もっと見る」の
  「データの出典」「画像の出典」「路線記号アイコンの出典」、
  および本READMEの各節を参照してください。
- 発車案内の補完列車（時刻表で足した列車）の時刻・種別・行先と
  停車駅・時刻は、事業者ごとに次の取得元を利用しています。
  小田急・西武・相鉄・東急・京成・京急・阪急・阪神・南海・JR北海道・
  JR東海・JR四国・JR東日本（どこトレ区間）は各社の公式アプリ／
  公式サイトの時刻表・列車詳細、京王・つくばエクスプレスは
  NAVITIMEの時刻表（停車駅・時刻は各社の公式データ）、
  東京メトロ・都営地下鉄は東京メトロ公式アプリ向けNAVITIMEの
  時刻表・列車詳細、京成・埼玉高速鉄道は各社の公式時刻表
  （駅探の仕組み）、横浜市営地下鉄は駅探（ekitan）の時刻表、
  東武は東武鉄道公式時刻表（在線列車の時刻は種別・行先・現在位置から照合できた場合のみ推定表示）、JR東日本は公式アプリの
  経路検索とJR東海公式の新幹線発車情報です。列車番号は取得元に
  ある場合のみ表示し（東急は運用番号）、停車駅・時刻が取得できない
  列車は種別ごとの停車駅パターン（各社公式停車駅案内をもとに保持）
  で表示するか取得できない旨を表示します。推測表示はしません。
  アプリ内「もっと見る」の「発車案内の補完情報の出典」にも
  同じ内容を掲載しています。
- 駅ナンバリング・路線記号画像は Wikimedia Commons 素材
  （パブリックドメイン／CC BY-SA 4.0等）等を利用しています。
  帰属表示は「路線記号アイコンの出典・ライセンス」節にあります。
- 使用ライブラリ: React / React DOM（MIT）、MUI（MIT）、
  Material Icons（Apache License 2.0）、Emotion（MIT）、
  Vite（MIT、ビルド）、Noto Sans JP（SIL Open Font License 1.1）、
  デジタル庁デザインシステム（デザイントークンの値を利用）。
  アプリ内「もっと見る」の「オープンソースライセンス」にも
  同じ内容を掲載しています。

## 開発者コンタクト

- メール: [mamouna.inori@outlook.jp](mailto:mamouna.inori@outlook.jp)
- Twitter（X）: [@Mamouna_inori](https://x.com/Mamouna_inori)

不具合の報告やご意見は上記までお願いします。

## デザイン（デジタル庁デザインシステム準拠）

アプリの基本デザイン（シェル・AppBar・ナビゲーション・ボタン・チップ・
検索バー・リスト・ダイアログ/シート・カード等のコントロール類）は
[デジタル庁デザインシステムβ版](https://design.digital.go.jp/dads/) に
準拠する。色・角丸・エレベーションは公式デザイントークン
`@digital-go-jp/design-tokens` 2.1.0 の実値（キーカラー Blue-900
`#0017c1`、淡色 Blue-50 `#e8f1fe`、エラー `#ec0000`、テキスト
Gray-900 `#1a1a1a`、入力枠 Gray-600 `#666`、フォーカスは黒4px
アウトライン＋Yellow-300 `#ffd43d` リング）、書体は Noto Sans JP、
本文は Std-17N-170（17px／行間1.7）、ボタン最小寸法は
大136×56／中96×48／小80×36、入力は枠1px・角丸0.5rem・
padding 0.75rem 1rem。コンポーネント寸法は公式サンプル実装
（Button／Input／Tab／MenuList／HorizontalMenu／ModalDialog／
NotificationBanner／ChipLabel／Switch／Link／Heading）の値に合わせた
（路線切替＝タブ、方向選択＝ボタン小、会社カード＝カード作例、
駅リスト＝メニューリスト、運行情報＝ノティフィケーションバナー等）。
実装は `app/src/App.jsx` のMUIテーマと `app/src/shell.css` 末尾の
DADSレイヤーが担い、`app/test/dads-audit.mjs` で実DOM監査する。

鉄道表示部分（JRアプリ骨格・列車カード・路線色・種別色・ナンバリング）
の情報設計は維持し、基本デザイン言語だけをDADSに合わせた。以下の点は
DADSからの逸脱であり、理由とともに明記する。

- ダークモード: DADSに規定が無いため、同一のグレースケール・Blue階調
  からコントラスト比を満たすよう派生させた（地 Gray-900、文字 Gray-50、
  主色 Blue-300、選択地 Blue-900等）。フォーカス表示は公式仕様のまま。
- 列車カード内・ナンバリング・遅延吹き出し等のグラフィック要素の
  14px未満テキスト: 駅間タイル内に収める鉄道表示固有の制約のため維持。
  補助テキスト（発車案内のメタ情報・注記等）は14px下限へ引き上げた。
- AppBar下辺・駅ヘッダー左辺・分岐ピルの路線色: 路線の識別情報のため
  キーカラーではなく路線色を維持（寸法は見出し飾り罫 rule-4 等に準拠）。
- 更新ボタン: DADSにFABが無いため、Button大寸法（56px・角丸8px・
  solid-fill）のフローティングボタンとした。
- ボトムシート: DADSに相当コンポーネントが無いため、モーダルダイアログ
  仕様（黒枠・elevation-3）に上辺角丸16pxを組み合わせた。
- 下部ナビ／左レールのラベル14px: DADSの下限値。16pxでは
  「列車走行位置」が収まらないため。

## 特徴

- PC幅（>=1024px）: 左に列車走行位置（選択駅中心）、右に発車案内の2ペイン。
  スマホ: 下部ナビで 発車案内／列車走行位置／駅選択・My駅／もっと見る を切替。
- ライト／ダーク両対応（自動・手動切替、永続化）。
- 小田急: ダイヤ乱れ時（`departure_status === 0` の方面別表示）でも
  公式と違い、行先・発車リスト・停車駅を出し続ける。
- 列車詳細はボトムシート。通過済み駅の実績時刻（`arrive_times[].passed`）も
  タイムラインに含み、初期表示は次駅位置にスクロールする。停車駅の間の
  通過駅も表示する。
- 京王: 京王線・相模原線・井の頭線＋高尾線／競馬場線／動物園線／京王新線の
  分岐表示。データは `i.opentidkeio.jp` の公開JSON
  （traffic_info / position / ikisaki / dia）をブラウザから直接取得。
  発車案内は在線列車＋dia突合で構成するため、未発車列車は表示されない。
- JR東日本: 全68画面（山手線含む）と地方線区の列車走行位置と駅発車標。
  地方線区は別事業者に分けずJR東日本に統合する。路線選択はJR東日本公式運行情報のカテゴリ（関東エリア各方面・
  東北エリア・信越エリア・新幹線・在来線特急等）でグループ化する。
  ナンバリング記号が無い路線は路線色の正方形を記号代わりに表示する。
  地方線区は公式時刻表（駅時刻表・列車別停車駅）も活用し、発車案内
  補完・停車駅時刻・種別・両数・線区外行先・最終列車判定に使う。
  画面定義は `jr-screens-data.js` に同梱（マスタ2.0.9／山手線1.0.1から抽出）。
  列車位置は Worker の `/jr/train/<screenCode>` 経由（User-IDはWorkerが
  登録APIで発行して保持、KVバインディング `JR_KV` があれば永続化）。
  発車標は在線列車の到着見込からの近似（のりば・未発車列車なし）。
  山手線は時刻表データが無いため接近順のみ表示し、詳細は号車別混雑を出す。
- 西武・京成・京急・つくばエクスプレス・横浜市営地下鉄・東京メトロ:
  会社選択・発車案内・走行位置・駅一覧・詳細シート・My駅・ナンバリングを
  既存事業者と統一UIで追加。西武（アプリAPI直fetch）、京成（公式Web版直fetch）、
  横浜市営（NAVITIME直fetch）、メトロ（Firestore直fetch、403時はエラー表示に
  フォールバックし駅一覧・My駅は利用可）。京急・TXはCORSが無いため
  Worker中継（`/keikyu/*`・`/tx/*`、要Worker再デプロイ）。
  深夜調査で実レコード未確認のフィールド（西武の種別形式、京成TS/EK実レコード、
  京急locationTimetable、メトロ種別・両数・停車駅時刻等）は、取れた場合だけ
  表示し推測で補わない。日中帯の実データ確認が前提。
- 東京メトロは直通系統ごとに1画面で表示（2026-12-21朝、初電後もFirestore
  未認証200を確認して接続）。千代田線は小田急（本厚木〜代々木上原）＋JR常磐線
  各駅停車（綾瀬〜取手）、東西線はJR中央・総武線各駅停車（三鷹〜中野／
  西船橋〜津田沼）、有楽町線・副都心線は西武直通系統と和光市方面系統、
  南北線は都営三田線直通系統と埼玉高速（浦和美園）方面系統に分離。
  埼玉高速区間（川口元郷SR20〜浦和美園SR26）は駅・駅選択・発車案内
  （埼玉高速公式時刻表 s-rail.ekitan.com の補完）・列車詳細（メトロ詳細に
  停車駅を含む）まで対応するが、区間内の列車位置はメトロFirestoreにも
  埼玉高速公式にも公開経路が無いため列車カードは推測表示しない
  （2026-12-22実測）。直通区間の列車は各社データを取り込み、区間色・
  区間名で描き分ける。東葉高速線内は位置データが無いため表示しない。
- 東武: 公式アプリの列車在線位置ページ（static.tobuspapp.jp、認証不要・
  サーバーレンダリングHTML）をWorker `/tobu/line/<code>` でJSON化して中継
  （要Worker再デプロイ、KV `JR_KV` と既存シークレット保持）。種別・行先・
  遅延のみで列番・両数・時刻は無い。収録範囲は公式ページ通り
  （スカイツリーラインは東武動物公園まで、伊勢崎線は茂林寺前まで、
  日光線は栃木まで）。
- 走行位置カードは進行方向で情報順序を反転する（JRアプリ式）。上りは
  遅延ピル→帯→アイコン→列番等、下りは列番等→アイコン→帯→遅延ピルの順で、
  帯と遅延ピルを常に進行方向側に置く。全事業者のカード生成は
  `trainCardBodyHtml` を通し、full-audit / other-regions で実描画ジオメトリを監査する。
- 他地域事業者（2026-12-21 公式Web経路を実測して追加）:
  JR西日本「どこトレ」（45線区、公式JSONをWorker `/jrwest/*` 中継。
  停車駅時刻が無いため発車案内は接近順のみ）、
  JR北海道（15線区、公式JSON＋ダイヤをWorker `/jrhokkaido/*` 中継。
  発車案内はダイヤで未出発列車を補完）、
  京阪（本線・鴨東線／中之島線／交野線／宇治線、公式JSONをWorker `/keihan/*` 中継。
  ダイヤ約3.9MBはWorkerでキャッシュし列車・駅単位に切り出す。位置は公式
  グリッド由来で終端付近は粗い）、
  名鉄（20ページ、公式走行位置HTMLをWorker `/meitetsu/line/<code>` でJSON化。
  列番・両数なし、停車駅時刻は定時）、
  近鉄（20路線、公式アプリ版走行位置HTMLをWorker `/kintetsu/line/<01-20>` で
  JSON化。列車番号・両数・愛称を表示し、停車駅・時刻は公式「停車駅ご案内」
  APIをWorker `/kintetsu/stops` で中継して取得する。発車案内は接近順のみ）。
  いずれも会社選択・路線選択・発車案内・走行位置・詳細・My駅・直通リンク・
  乗換チップ・英語表示を既存事業者と統一UIで提供する（要Worker再デプロイ）。
  ナンバリングは `other-numbering-data-1.js`〜`other-numbering-data-17.js`／
  `west-numbering-data-1.js`〜`west-numbering-data-5.js`（分割ファイル）に
  会社・エリア別スコープで収録し、同記号（A/B/S等）の他社画像を誤用しない。
  JR西・名鉄・JR東海・伊豆急は numbering.kei-31.net 素材。
  自前描画（公式様式で描き直した画像）は2026-12-21に全削除した
  （Osaka Metro駅139・近鉄駅257・JR四国226・JR北海道210・阪急駅102・
  阪神51・京阪60・神戸47・南海高野系等41・山陽49・西鉄66・京都市営駅15・
  けいはんな駅7・阪急能勢NS記号・JR西/名鉄の路線記号キー等）。
  Wikimedia Commons素材がある分は差し替えた（Osaka Metro全9路線記号、
  近鉄・けいはんな線の路線記号、近鉄駅番号41件、南海駅番号63件
  NK01〜NK45系、京都市営烏丸線K記号、阪急HK・阪神HS・京阪KH・神戸KB・
  南海NK・山陽SYの路線記号、芝山鉄道SR01）。
  素材が無い駅は他社画像を流用せず、テキストバッジで表示する。
  JR西日本（記号あり37路線）と名鉄（20路線）の路線記号は2026-12-21に
  Wikimedia Commons素材で画像化した（JR西: `JRW kinki-*.svg` 21件・
  `JRW hiro-*.svg` 5件・`JRW oka-*.svg` 10件、by SEASONposter、
  パブリックドメイン。ただし `JRW oka-T.svg`・`JRW oka-U.svg`・
  `JRW oka-Z.svg` の3件は CC BY-SA 4.0。名鉄: `MT number-*.svg` 17件、
  by 渡海 千明、CC BY-SA 4.0。いずれも144px WebP化し、帰属は
  アプリ「もっと見る」にも表示する。近畿M・NはCommonsに素材が無く、
  広島GRはG・R連結画像のため単独記号としては使わない）。
  路線記号画像が無いのはCommons素材が無いJR北海道・JR四国・西鉄のみ。
  テキストバッジ（素材が無い駅・路線記号）はWikipedia
  Category:Japan rail station number templates のテンプレート実物
  （Template:JRH Station Numbering／Template:JRS Station Numbering）の
  様式に統一した（白地・太い路線色／記号色枠・円形・黒文字・
  font-weight:600・記号上段／番号下段。西鉄用テンプレートは同カテゴリに
  無いため同様式で赤枠。JR北海道・JR四国はテンプレートの記号色表を使う）。
  公式素材がある駅・路線は画像のままでテキスト化しない。
  種別色は実際の車両が出す行先表示に合わせた（2026-12-28調査。
  行先表示wiki・Wikipedia「日本の鉄道ラインカラー一覧」の列車種別案内色・
  実車LED表示記録等を参照。白地に色文字・縁取り・部分色分けのある種別は
  その形で表示する。公式hex値はほぼ全社未公表のため、hexは表示色に
  寄せた近似で、公式値ではない。形式により表示が異なる種別は
  フルカラーLED車の表示を基準とした）。
  乗換チップと行先記号は地域（関東／関西／中部／北海道）で分離し、
  同名駅（橋本・京都等）の他地域誤用を防ぐ。行先駅コードが分かる列車は
  名前一致よりコードで記号を解決する。
- 阪急・阪神・南海（2026-12-21追加）: 公式アプリ配信データをWorker
  `/hankyu/*`・`/hanshin/*`・`/nankai/*` で中継する（要Worker再デプロイ）。
  阪急はWorkerシークレット `HANKYU_AUTH_TOKEN` が必須。阪急・阪神の公式
  駅案内補完は直近4本までで40本には届かない。南海は公式ダイヤ補完で
  40本まで表示する。山陽電車は下記のとおり未対応（probeのみ）。
- 未対応の事業者（2026-12-21調査。アプリ「もっと見る」にも一覧化）:
  JR東海（在来線）／JR九州「トレインナビ」／Osaka Metro は公式配信が403のため
  取得不可（Worker `/probe/<jrcentral|jrkyushu|osakametro|jrshikoku>` で
  Worker egress からの疎通確認用ルートを用意。疎通が確認できたら正式実装する）。
  JR四国は公式ページがあるがデータ取得仕様が未確定。
  山陽電車は公式アプリの在線配信ホストへVMから到達できず
  （2026-12-21確認）、Worker `/probe/sanyo` によるWorker egress疎通確認待ち。
  阪神画面では西代までの直通列車のみ表示する。
  福岡市営地下鉄は走行位置が画像表示のみ。
  名古屋・京都・神戸・仙台・札幌市営地下鉄は公式の列車走行位置表示なし
  （札幌は運行情報Web表示も停止中）。ハピラインふくい等は未調査。
- ナンバリング画像は `new-numbering-data.js`（西武・メトロ・横浜グリーンライン・
  JR路線記号等、numbering.kei-31.netから取得し72pxに縮小）を追加。
  JR路線一覧・駅ヘッダーは画像ナンバリングに統一。
- 直通区間の駅・行先ナンバリングは区間の所属会社の記号で出す
  （相鉄経路は相鉄アプリの駅ID帯で東急/メトロ/西武/東武/都営/JR/埼玉高速を判別。
  例: 東急直通の武蔵小杉TY11・渋谷TY01、目黒経路の武蔵小杉MG11、
  相鉄横浜行SO01、JR直通新宿行JA11。記号が無い駅は他社記号で代用しない）。
- JR東海⇔JR東日本は境界で途切れさせない。直通列車が走る東海道線
  （JR東海画面で東京〜豊橋）と中央線（同 名古屋〜塩尻〜長野、特急しなの）は
  JR東日本区間を繋いで1画面表示し、相手列車を駅名で写像する
  （東日本区間はJT/SN/SE等の東日本記号、東海区間はCA/CF等の東海記号）。
  御殿場線（国府津）・身延線（甲府）・飯田線（辰野、JR画面に支線駅行が
  無いためみどり湖／塩尻から遷移）は分岐ピルで双方向に接続する。
  JR西日本との境界（米原・亀山・新宮）も分岐ピルで接続する
  （猪谷はJR西側に高山線画面が無く接続不可）。
- 東海道・山陽新幹線はJR東海画面に東京〜博多1画面を追加（2026-12-22）。
  JR東海公式JSON（列車走行位置・発車順序・個別列車時刻）をWorker
  `/shinkansen/file` で中継。のぞみ・ひかり・こだま・みずほ・さくら・
  つばめ、番線・遅延・停車駅時刻・発車案内補完に対応。九州新幹線
  （博多以南）は公式データ範囲外のため未対応。
- JR東日本新幹線（東北・北海道／上越／北陸／山形／秋田）の停車駅時刻は
  timetableInfo の編成配下ネストから取得（2026-12-22修正）。
- 運行情報バナーは「運行情報あり」の小表示のみとし、押すと詳細ダイアログ。
- 東海道線・上野東京ライン・宇都宮線は黒磯〜神戸を1画面で連続表示する
  （JR東海画面内、2026-12-21）。JR東日本・JR東海・JR西日本の各画面からは
  東京・上野・黒磯・熱海・豊橋・名古屋・米原等の主要駅のピルでこの画面へ
  入れ、逆方向ピルも用意した。JR東日本の上野東京ライン画面（102-12）も
  黒磯〜熱海まで拡張し、宇都宮線画面（34）の列車を取り込む。
  ナンバリングは区間所属会社の記号（JU/JT/CA/A等）で出し、境界駅は
  列車の所属路線側の記号にする（熱海はJR東日本列車JT21／JR東海列車CA00）。
- 停車駅タイムラインのナンバリングは、その列車が走る路線の記号で統一する
  （2026-12-21）。停車駅列全体から路線系列を推定する経路解決器
  （`routeNumberingForStops`）を通し、他社画面から見ても常磐線はJJ、
  宇都宮線はJU等の記号になる。同名駅は地域・同名分離クラスタで分け、
  大和（小田急・相鉄／水戸線）、大宮（JR・東武／阪急HK84）、橋本等を
  誤統合・誤表示しない。記号の無い駅は空欄にし他社記号で代用しない。
- 女性専用車バッジ（2026-12-21）: 公式情報と同人誌「弱冷房車&女性専用車
  データベース 2026冬」原稿データ（2026-11-14調査）に基づき、事業者・
  路線・種別・行先・編成両数・現在時刻から判定できる列車のカードに
  「女性専用車 ◯号車」バッジを表示する。基準駅の到着/発車時刻で定義
  される設定は現在時刻による近似判定で、祝日・お盆/年末年始の土休日
  ダイヤ日・ダイヤ乱れ時の設定中止は判定できない。号車が公式に確認
  できない路線は号車を出さない。JR東海・名鉄等設定の無い事業者には出さない。
  発車案内と列車詳細のチップには、各社公式ページで確認できた設定区間を
  「女性専用車 ◯号車（○○〜○○）」と併記する。終点より手前で終了する
  設定（総武線三鷹行は御茶ノ水まで、南海なんば行は天下茶屋まで等）は
  終了駅までを明示し、公式に区間の明記がないもの（都営新宿線・大江戸線、
  京急、西鉄等）は区間を出さない。列車カードのバッジは幅の都合で
  「女性専用車」のみ。
- 停車駅・時刻情報の取得可否（2026-12-21検証）: 同一路線内で取得できる
  列車とできない列車が混在する主因は、直通相手列車と駅時刻表補完列車に
  停車駅ローダーが無かったこと。補完列車は列車番号等で公式詳細が引ける
  事業者（東京メトロ・京成・TX・阪神行先案内）にローダーを付け、メトロは
  前駅に番号が無い場合も次駅・最寄り番号付き駅を鍵に詳細を引くようにした。
  阪神は公式在線の停車駅案内文（stp）から、Osaka Metroは全列車各駅停車の
  ため現在位置から行先までの駅列から、停車駅を時刻なしで表示する
  （堺筋線の阪急直通先は種別が分からず行先のみ）。一方、東武（公式在線に
  列車番号・停車駅・時刻が無い）とJR西日本（どこトレAPIに列車単位の
  停車駅・時刻エンドポイントが無い）は本当に取得できないため、停車駅案内を
  表示せず推測表示もしない。直通先画面（東急画面の東武列車等）でも同様。
- PWA対応（manifest / icon.svg / sw.js）。アプリシェルのみキャッシュし、
  API応答はキャッシュしない。
- 駅・方面・My駅・履歴・自動更新（30秒）・テーマは localStorage に永続化。
  初期表示は My駅1件目 → 履歴 → 新宿。URLパラメータ
  `station_code` / `up_down` / `direction_code` / `operator=keio` があれば優先。

- Fライナーは愛称であり種別ではないため、区間会社の種別・種別色で表示し
  （西武線内=紫・快速急行、東武線内=青・快速急行、副都心線内=赤・急行、
  東急・みなとみらい線内=オレンジ・特急。英: F Rapid Exp. / F Exp. /
  F Ltd. Exp.）、種別バッジ・走行位置カード帯・列車詳細にFライナーロゴを
  併記する。メトロ（`trainFliner`）・東急（`kind=F_LINER`）はデータの
  フラグで判定し、愛称フラグの無い東武・西武は元町・中華街行き快速急行を
  Fライナーとして扱う。ロゴ画像は指定画像 `F_Line_logo.svg` を縮小PNG化して
  data URI 化したもの（`app/src/flinerLogo.js`）。「Fライナー」は東武・西武・
  東京メトロ・東急・横浜高速鉄道の登録商標。
- 行先ナンバリングは経路・所属会社で解決する。副都心線・東横線・東上線・
  西武線系統の湘南台・海老名・大和等は相鉄記号（SO37/SO18/SO14）で出し、
  小田急江ノ島線の同名駅記号（OE09/OH32/OE05）は使わない（小田急所属列車を除く）。
  中央林間も半蔵門線・田園都市線系統では東急DT27で出す。

## なぜ公式で消えるのか（2026-12-20 公式JSで確認）

- `status_detail` の `status[].departure_status === 0` のとき方面別表示になる。
- 地図上のラベルは `destination_name` の代わりに `direction_name + " 方面"`。
- 列車詳細モーダルは行先が「○○ 方面」になり、停車駅テーブル自体が描画されない。
- API側には行先・停車駅等のデータが残っているため、このページでは常に出す。

## 路線記号アイコンの出典・ライセンス

路線記号アイコン（`route-icon-data.js` の `window.ROUTE_ICONS`、全76記号）は
Wikimedia Commons の
[Category:Rapid transit icons of Japan](https://commons.wikimedia.org/wiki/Category:Rapid_transit_icons_of_Japan)
配下（首都圏は同 Greater Tokyo 配下）の素材を、72×72px PNGに縮小・減色（128色）して
data URI化したもの。駅ナンバリング画像は従来データのまま。
なお HC（`JR HC line symbol.svg`）と TX（`Tsukuba Express symbol.svg`）の2件は
同カテゴリ配下には無く、Commons内の同種素材を使用した。
関西圏の路線記号（HK・HS・KH・KB・NK・SY）は同カテゴリ Keihanshin 配下の素材（CC0／パブリックドメイン）を使用。JR東海の路線記号（CA・CB・CC・CD・CE・CF・CG・CI・CJ）は Wikimedia Commons の JR Central 各線記号SVG（東海旅客鉄道、パブリックドメイン）を144px PNG化して `route-icon-data.js` に追加し、JR東海の路線選択・見出しで優先表示する（2026-12-21）。自前生成の角丸四角テンプレート画像（旧 `__SYM__` 路線記号71件を含む）は全削除し、公式素材（Wikimedia／numbering.kei-31.net／小田急公式SVG）だけを残し、公式様式で描き直した自前画像も全削除した（2026-12-21）。素材が無い駅はテキストバッジ表示。埼玉高速鉄道 SR19〜SR26・SR記号も numbering.kei-31.net 素材へ差し替えた。
なお SR01 は「実在しない」のではなく芝山鉄道・芝山千代田駅の駅番号
（埼玉高速は SR19〜SR26）で、削除は誤りだったため、Wikimedia Commons
`SR-01 station number.png`（CrossHatch、CC BY-SA 4.0）を72px PNG化して
`extra-numbering-data.js` へ復旧した（2026-12-21）。
Osaka Metro 路線記号9件は Commons `Osaka Metro * line symbol.svg`
（TilmannR、パブリックドメイン）、近鉄・けいはんな線路線記号16件は
`KT number-*.svg`（SEASONposter、CC BY-SA 4.0）、近鉄駅番号41件は
`* kintetsu.png`（Motomachi Mirai、CC BY-SA 4.0）ほか道明寺線2件
（名鉄6000系、CC BY-SA 4.0）を、余白切り取り・144px WebP化して
`other-numbering-data-*.js`／`west-numbering-data-*.js` の該当スコープへ
差し替えた。帰属はアプリ「もっと見る」（`ROUTE_ICON_CREDITS_HTML`）にも表示する。JR東海CA/CF等の駅ナンバリング画像は numbering.kei-31.net 素材を使用する（2026-12-21差し替え）。江ノ電 EN01〜EN15・東京さくらトラム SA01〜SA30 の駅ナンバリング画像は Wikimedia Commons `EN-XX station number.png` / `SA-XX station number.png`（CrossHatch、CC BY-SA 4.0）を96px PNG化して `extra-numbering-data.js` に追加した（2026-12-23）。路線記号 EN（`Number prefix Enoden.svg`、パブリックドメイン）、SA（`Tokyo Sakura Tram symbol.svg`、東京都交通局、CC BY-SA 4.0）、函館市電 Y・D（`Hakodate-red/blue-symbol.svg`、MapperGuy87、CC0）も`route-icon-data.js` に追加した。函館市電 DY/Y/D、IRいしかわ・宇都宮ライトレール・豊橋鉄道・愛知環状鉄道の数字番号は画像素材が見つからなかったため、番号コードのみ収録してテキストバッジ表示とする。富山地方鉄道市内電車 C は駅ごとの対応が未確認のため未収録。IGR・青い森・あいの風・えちごトキめき・万葉線はナンバリング制度自体が無いため現状維持。
JG・OI は同カテゴリ／Commons検索で対応素材が見つからなかったため未収録で、
従来の `*-00` 画像（または記号テキスト）へフォールバックする。

全76件中69件はパブリックドメイン（帰属表示不要）。
以下の7件は CC BY-SA 4.0 のため帰属を表示する（改変は上記の縮小・減色のみで、
改変部分も同ライセンス）。全件のファイル名・作者・ライセンス・出典URLは
`route-icon-data.js` の `window.ROUTE_ICON_CREDITS` に収録し、
アプリの「もっと見る」画面用HTML断片は `window.ROUTE_ICON_CREDITS_HTML`。

| 記号 | ファイル名 | 作者 | ライセンス |
|---|---|---|---|
| OH | [Odakyu odawara.svg](https://commons.wikimedia.org/wiki/File:Odakyu_odawara.svg) | Hide1228 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| SI | [SeibuIkebukuro.svg](https://commons.wikimedia.org/wiki/File:SeibuIkebukuro.svg) | Hide1228 / Syohei Arai | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| SK | [SeibuKokubunji.svg](https://commons.wikimedia.org/wiki/File:SeibuKokubunji.svg) | Kaze315 / ButuCC | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| SS | [SeibuShinjuku.svg](https://commons.wikimedia.org/wiki/File:SeibuShinjuku.svg) | Hide1228 / Syohei Arai | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| ST | [SeibuTamako.svg](https://commons.wikimedia.org/wiki/File:SeibuTamako.svg) | Kaze315 / ButuCC | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| SW | [SeibuTamagawa.svg](https://commons.wikimedia.org/wiki/File:SeibuTamagawa.svg) | Kaze315 / ButuCC | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| SY | [SeibuYamaguchi.svg](https://commons.wikimedia.org/wiki/File:SeibuYamaguchi.svg) | Kaze315 / ButuCC | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |

## 構成

- `index.html` — ページ本体（GitHub Pages に置く）
- `config.js` — APIプロキシ（Cloudflare Worker）のURL
- `worker.js` — Cloudflare Worker（小田急プロキシ＋JR・都営・京急・TX・東武・東急・他地域5事業者中継／HTML解析、403組プローブ）
- `other-numbering-data-1.js`〜`other-numbering-data-17.js` / `west-numbering-data-1.js`〜`west-numbering-data-5.js` — 他地域事業者の駅ナンバリング画像（会社・エリア別スコープ。JR西・名鉄・JR東海・伊豆急は numbering.kei-31.net 素材、Osaka Metro・近鉄・南海等の路線記号と近鉄駅41件・南海駅63件・芝山SR01・京都市営K記号はWikimedia Commons素材。自前描画は2026-12-21全削除し、素材が無い駅はテキストバッジ。push容量制限のため各500KB以下に分割）
- `app/src/otherOperatorsData.js` — 他地域5事業者の路線・駅マスタ（公式取得から生成）
- `numbering-data.js` — 京王駅ナンバリング画像（data URI）
- `jr-screens-data.js` — JR画面定義（68画面、抽出済み）
- `route-icon-data.js` — 路線記号アイコン（Wikimedia Commons素材、72px data URI）＋帰属情報
- `manifest.webmanifest` / `icon.svg` / `sw.js` — PWA

## CORS の制約（実測）

小田急公式APIは公式アプリのオリジンにしか `Access-Control-Allow-Origin` を
返さないため、GitHub Pages 単体では直接 fetch できない。プロキシが必須。
プロキシは公式WebアプリJSから公開キーを実行時に抽出してサーバー側でAPIを
叩き、CORS ヘッダを付けて返す。キー値はコード・リポジトリに書かない。

京王の `i.opentidkeio.jp` は Origin を反射するためブラウザ直 fetch 可能。

## デプロイ手順

1. Cloudflare Worker に `worker.js` をデプロイし、URLを `config.js` に設定。
2. `index.html` / `config.js` / `images/` を GitHub Pages に公開。

## 開発（Vite + React + MUI）

操作系UIは Vite + React + MUI（Material UI）で、`app/` 配下がソースです。
鉄道表示部（路線図・列車カード・停車駅タイムライン等）とデータ取得ロジックは
`app/src/engine.js`、My駅の保存層は `app/src/myStationsStore.js`（localStorage実装。
将来 Firebase Auth + Firestore 同期へ差し替え可能な抽象化）です。

```sh
cd app
npm install
npm run build   # 成果物（index.html + assets/）をリポジトリルートへ出力
```

ビルド成果物はルートに置かれ、GitHub Pages（main / root）でそのまま公開されます。
ハッシュ付き `assets/` は現行＋旧2世代分を残します（`app/scripts/prune-assets.mjs`）。
キャッシュに残った旧 `index.html` が削除済みチャンクを参照して初期化に失敗するのを
防ぐためで、push時に旧assetsを手で全削除しないでください。`sw.js` のキャッシュ名
（`train-location-shell-vNN`）はpushのたびに上げてください。
data JS群（ナンバリング・JR画面定義）と `config.js`・`sw.js`・`manifest.webmanifest` は
ルートに置いたまま相対パスで読み込みます。`app/legacy/index-legacy.html` は移行前の単一ファイル版です。

## 監査テスト

表示は日本語のみです（英語表示は2026-12-21に削除）。

```sh
cd app
npm run build
node test/full-audit.mjs      # 全事業者監査（ナンバリング/直通/種別色/略称/方向/英語/カード方向反転）
node test/other-regions.mjs   # 他地域5事業者監査（マスタ/画像スコープ/英語/地域分離/描画）
node test/through-links.mjs   # 直通リンク台帳・JR分岐ピル
node test/numbering-audit.mjs # ナンバリング網羅監査
node test/metro-through.mjs   # メトロ直通系統
node test/smoke.mjs           # 実データ描画・事業者切替
node test/scroll-keep.mjs     # スクロール保持
node test/dads-audit.mjs      # デジタル庁デザインシステム準拠監査
node test/through-dom.mjs     # 直通ピル遷移DOM
```

Worker の時刻表補完ルート（`/navitime/timetable/*`、`/metro/timetable`、
`/keisei/timetable/*`、`/keikyu/timetable`、`/yokohama/timetable/*`、
`/tobu/timetable`、`/jr/routes`、`/tokyu/station_timetable/*`）と
他地域ルート（`/jrwest/*`、`/jrhokkaido/*`、`/keihan/*`、`/meitetsu/*`、
`/kintetsu/*`、`/probe/*`）は `worker.js` の再デプロイが必要です。
デプロイ後は `/probe/jrcentral` 等で403組の疎通を確認してください。

## 全国追加事業者（2026-12-23）

公式の列車走行位置提供を全国棚卸しし、取得経路を実測できた事業者を追加した。

- 江ノ島電鉄: 公式JSON（Referer必須・Worker `/enoden/trains` 中継）。
  行先・遅延は公式データに無い。公式データの列車番号が時刻表の列車番号と
  一致し、現在位置と所定位置の時刻差が±12分以内の場合のみ、保持時刻表
  （全日共通ダイヤ、2025年3月15日修正分）と照合して行先・時刻を
  「(推定)」付きで表示する。合致しない場合は「○○方面行」のみ。
  発車案内は保持時刻表で補完し、最終列車判定も行う。
  車両形式は公式JSONの編成単位情報（藤沢方・鎌倉方、併結時は2編成）を
  発車案内・列車詳細に表示する。
- 東京さくらトラム: ODPT公開API（キー不要・CORS `*`・CC BY 4.0）。
  位置は直近停留場のみ。
- IGRいわて銀河鉄道: ジョルダンMovEasy JSON（Worker `/igr/trains` でja抽出）。
  列車別停車駅時刻表まで内蔵。
- 青い森鉄道: 公式SVG（httpのみ・Worker `/aoimori/trains` でパース）。
  位置は主要駅間単位。
- IRいしかわ鉄道: 公式ODPT風JSON（CORS遮断・Worker `/irishikawa/trains` 中継）。
- あいの風とやま鉄道: 公式「あいトレ」JSONをブラウザ直fetch。
  キャッシュバスター必須（付けないとCDNキャッシュで古くなることを実測。
  バスター付き鮮度は7〜26秒）。遅延は秒を公式換算表で分に変換。
- えちごトキめき鉄道: 公式POST API直fetch（CORS `*`）。公式「本日の運行状況」当日表をWorker `/tokimeki/timetable` でパースし、列車番号で照合して種別・行先・停車駅時刻と発車案内補完・最終列車判定に使う（遅延加算分は推定表示）。
  位置は時刻表補間のため注記する。
- 宇都宮ライトレール: 公式「Lロケ」JSON直fetch（CORS `*`）。
- 函館市電: ODPT公開GTFS-RT直fetch（キー不要・CORS `*`・CC BY 4.0）。
  行先は静的GTFSのtripパターンから解決。
- 富山地方鉄道市内電車・万葉線: buscatch GTFS-RTをWorker `/gtfsrt/*` 中継。
  静的GTFSはCC0。
- 豊橋鉄道: 「のってみりん＋」埋め込みJSON＋車両詳細をWorker
  `/toyohashi/trains` で集約。位置は直近通過停留所。
- 青い森鉄道・IRいしかわ鉄道・あいの風とやま鉄道: 駅探（ekitan）の駅時刻表（Worker `/{op}/timetable/*`、構造化entries）。IR・あいの風は列車番号、青い森は種別・行先・位置で照合し、見込み時刻は「(推定)」付きで表示する。発車案内補完・最終列車判定にも使う。
- 富山地方鉄道市内電車・万葉線: 静的GTFS（gtfs-data.jp、CC0）をWorker `/gtfs-timetable/*` で当日便に絞って返し、GTFS-RTのtrip_idで照合して停車駅・時刻・行先を表示する（遅延加算分は推定）。
- 函館市電: ODPT公開GTFS（CC BY 4.0）とGTFS-RTをtrip_idで照合する。
- 東京さくらトラム: ODPT列車時刻表（CC BY 4.0、calendar指定）を在線trainNumberで照合する。年末年始は休日ダイヤとして扱う。
- 宇都宮ライトレール: 公式Lロケのroute_ttableをWorker `/utsunomiya/timetable` で集約・復元し、SujiIdで照合する。
- 豊橋鉄道: bus-vision GTFS時刻表。照合キーが無いため直近通過停留所・通過時刻・行先で候補が一意な場合のみ推定表示する。
- 愛知環状鉄道: 公式在線HTML表をWorker `/aikan/trains` でパース。発車案内は駅探（ekitan）の駅時刻表（Worker `/aikan/timetable/*`、両方向表から方向表を選択）で補完し、在線列車の行先・時刻は現在位置・遅延と照合でき候補が一意な場合のみ「(推定)」付きで表示する。
  行先は公式データに無いため「○○方面行」で表示する。

取得できなかったもの（2026-12-23実測、推測表示はしない）:

- ハピラインふくい: 公式「ハピラインNAVI」は稼働中だが、配信ホストへ
  このVM・Cloudflare Workerの双方から到達できない（空応答／522）。
  データ形式は公式JSから特定済みで中継経路（`/hapiline/trains`）と
  クライアント実装は用意したが、会社選択からは外している。
- 日暮里・舎人ライナー: 公式の列車走行位置提供なし。
- 阪堺電車: 公式提供は南海アプリ内のみで取得経路未特定。
- 札幌市電: 公式「札幌市電Navi」公開停止中。
- 伊予鉄道市内電車・広島電鉄: 停留所別到着予測のみで車両単位の
  位置が無く、位置表示は推定になるため入れていない。

常磐線各駅停車は千代田線・小田急線と直通1画面
（「常磐線各駅停車・千代田線・小田急線」伊勢原〜取手）に統合し、
JR画面49への遷移はすべてこの直通画面へ寄せる。北千住はC18、
綾瀬〜北千住間の快速表記は出さない。

日吉のナンバリングは、日吉止まりはMG13、新横浜行き・相鉄線直通は
日吉発車後からSH03（逆方向も同様に日吉発車後からMG13）。

## バス接近情報（2026-12-23）

公式バスロケ統合アプリ「バスあと何分」の使いやすい点（バス停検索・
お気に入り・並べ替え・まとめて表示・「○個前の停留所」表示）を取り入れ、
電車とは分けた「バス」画面として統合した。駅画面の乗換チップ
「バス接近情報」から駅名でバス検索へ飛べる（小田急アプリ式導線）。
同名停留所は複数会社・複数系統をまとめて同時表示する（共同運行対応）。

- 都営バス: ODPT公開API（キー不要・CC BY 4.0）。Worker `/bus/toei/stops`
  （バス停検索）と `/bus/toei/approach`（接近計算）で中継する。
  `odpt:Bus`（車両位置）と `odpt:BusroutePattern`（停留所順序）から
  「まもなく／○個前の停留所」を計算する。パターン約3.2MBはWorker側で
  保持し、クライアントへは検索結果と接近リストだけを返す。
- 神奈川中央交通: 公式バスロケ（区間指定型）。Worker `/bus/kanachu/stops`
  （バス停検索テキスト）と `/bus/kanachu/approach`（Shift_JIS HTMLパース）。
  系統・行先・経由・車両番号・接近文・所要時分・のりばを表示する。
- 小田急バス・相鉄バス: WGP系公式バスナビ（停留所名キー・区間指定型）。
  Worker `/bus/odakyubus/*`・`/bus/sotetsubus/*` 共通パーサ。
  共同運行便（例: 小田急バス検索に神奈川中央交通便）は会社名付きで
  混ざって返るため、そのまま同時表示する。
- 「バスあと何分」収録会社を全社収録した（2026-12-23）。WGP系15社
  （小田急・関東（東京）・川崎市・臨港・相鉄・関東自動車・東洋・小湊・
  江ノ電・伊豆箱根・仙台市・山交・八戸市営・会津・函館）は共通パーサ、
  BusVision系2社（新京成・立川）、東急バス（blsys、のりば集約）、
  横浜市営バス（BLT、のりば集約）を追加した。
- 別会社・別系統でも同じ区間を行くバスは、乗車・降車バス停名で
  全社横断検索して運行会社名付きでまとめて表示する
  （例: 調布中学校→調布駅北口の小田急バス境91と京王バス武91）。
- 京王バスは公共交通オープンデータ（ODPT）のGTFS静的データ＋
  GTFSリアルタイム（trip_update／vehicle）をWorkerで突合して表示する
  （キーはWorkerシークレットに保持）。西武バスはODPTの
  odpt:Bus＋BusroutePatternで表示する（2026-12-24）。
- 東武・国際興業（NAVITIME系）はAPK記載の経路をそのまま
  実装したが、公式配信がCloudFront 403でWorkerからも取得できず、
  ODPT通常キーでも開かないため、現時点では接近情報が返らない
  （2026-12-23・24実測）。取得できない会社がある場合は、接近情報の
  下にその旨を注記し、無言で欠けた表示にしない。
  大分バス・西東京単独は旧システム終了のため収録対象外。
- 未収録会社の追加収録（2026-12-28実測）。WGP系公式バスナビで
  京成バス（NAVITIME系403から移行しており取得可能になった）、
  朝日自動車、京都バス、宮城交通、一畑バス・松江市営バス、
  徳島バス、伊丹市営バス、宇部市営バス、伊予鉄バスを追加した。
  BusVision系で三重交通、大阪シティバス、両備バス・岡電バス・
  中鉄バス、南海バス、和歌山バス、中国バス・鞆鉄バス、越後交通、
  産交バス・熊本都市バス・熊本バス・熊本電鉄バスを追加し、
  セッションフォーム検索のmc系で茨城交通、南部バス、福島交通、
  岩手県北バスを追加した。接近情報の取得は乗車バス停を持つ
  会社だけに絞り、共同運行・同区間他社の同時表示は維持する。
  京都市バスは停留所検索はできるが接近一覧が常に空のため未収録。
  京浜急行バス・阪急バス等NAVITIME系はCloudFront 403で取得できない。
  広島電鉄・広島バス等広島県内各社、青森市営バス、京福バス、
  群馬県内各社、とさでん交通等はGTFS-RTオープンデータで取得可能
  だが、静的GTFSが大きく（広島電鉄は約13MB）全社一斉のバス停検索に
  そのまま載せると検索全体が重くなるため、索引の持ち方を決めてから
  追加する（2026-12-28調査）。
- 神姫バス・神戸市バスを追加収録した（2026-12-30実測）。神姫バスは
  神姫バスNaviの停留所検索JSONと発着ペアの運行案内検索（CSRF＋POST）
  ＋遅れ情報JSON、神戸市バスは神戸市交通局バスロケーションの
  停留所検索・時刻表・リアルタイム情報をtripIdで突き合わせて表示する
  （神姫バス・山陽バスとの共同運行便も会社名付きで同時表示）。
  神戸市バスのAPIキーは公式ページのJSに埋め込まれた公開キーを
  Workerが実行時に抽出して使う（コードには書かない）。ただし
  神戸市バスAPIはWorkerからの接続を403で弾く。公式JSのfetch
  （Content-Type: application/json＋公開キー）に加え、ブラウザ実fetchの
  ヘッダ一式（Chrome UA、Accept、Accept-Language: ja、sec-ch-ua／
  sec-fetch系、Limit=20）まで完全再現して再測してもnginxのHTML 403
  （APIゲートウェイ到達前）のままで、ヘッダ再現では回避できない
  （Cloudflareのegress IP／ASNまたはTLSフィンガープリント遮断とみられる。
  2026-12-30実測）。現時点では神戸市バスの検索・接近は返らない
  （ローカル実測では取得可能。上流の遮断が解ければそのまま表示される。
  日本回線の実機からの確認は未了）。神姫バスは表示可能。
- 京成バス東京、mobustation系5件、岐阜バス、京阪グループバスを
  追加収録した（2026-12-30実測、収録48→56件）。京成バス東京
  （旧京成タウンバス）はWGP系公式バスナビ。mobustation系は
  琉球バス交通・沖縄バス・那覇バス・東陽バス、秋田中央交通、
  大分交通・大分バス・亀の井バス、京成バス千葉ウエスト、
  茨城急行自動車で、停留所検索と接近（Result）の共通経路を使い、
  自動選択された1のりばだけでなく標柱一覧から全のりば（最大12）を
  集約して近い便順に表示する（通過済みは除外、出発待ちは定刻表示）。
  岐阜バスは停留所検索（/suggest）と経路検索（/route_search）の
  系統・行先・のりば・遅延文言を表示する。京阪グループバス
  （京阪バス・京阪京都交通・京都京阪バス・江若交通）は停留所検索
  （/pc/suggesteki）と降車絞込付きのりば一覧→のりば別接近を集約する。
  いずれも公開Worker経由で検索・接近の実データ返却を確認済み。
- 未収録の残候補と理由（2026-12-30調査）。広島くるけん
  （広島電鉄・広島バス等）、京都市バス、名古屋市バス、名鉄バス、
  GTFS-RT系（青森市営バス、京福バス、群馬県内各社、とさでん交通等）は
  設計判断が必要なため今回は実装していない（GTFS-RT系は静的GTFSが
  大きく、全社一斉のバス停検索にそのまま載せると重くなるため索引の
  持ち方を決めてから追加する。京都市バスは停留所検索はできるが
  接近一覧が常に空）。関東鉄道、西鉄バス、奈良交通、近鉄バス等と
  京浜急行バス・阪急バス等NAVITIME系はCloudFront 403で
  Workerから取得できない。
- アプリ名を「全国鉄道・バス走行位置・発車案内」に一般化した。
  リポジトリ名は `japan-transit-location` に変更済み
  （公開URLが変わるためPWA再インストール・ブックマーク更新が必要）。

## 開発者コンタクト・オープンソースライセンス

- メール: [mamouna.inori@outlook.jp](mailto:mamouna.inori@outlook.jp)
- Twitter（X）: [@Mamouna_inori](https://x.com/Mamouna_inori)

本リポジトリのソースコードは [MIT License](LICENSE) で公開している。
ただし、運行データ・路線記号画像等の第三者素材にはそれぞれの
出典・ライセンスが適用され、MIT License の対象外。
アプリ内「もっと見る」に開発者コンタクトとオープンソース
ライセンス表示を置いている。使用ライブラリ: React / React DOM
（MIT）、MUI（MIT）、Material Icons（Apache License 2.0）、
Emotion（MIT）、Vite（MIT、ビルド）、Noto Sans JP
（SIL Open Font License 1.1）、デジタル庁デザインシステム
（デザイントークンの値を利用）。データ・画像の出典と
ライセンスは本READMEの各節およびアプリ内表示を参照。

## ログイン同期（SNS連携）

My駅・バスお気に入り・履歴・テーマ設定を、SNSログインで端末間同期できる。
対応は Google / GitHub / Discord / LINE / X。保存は Cloudflare Worker
（`odakyu-train-proxy` の `/sync` エンドポイント）+ KV。
Google は Identity Services の ID トークンを Worker が
`oauth2.googleapis.com/tokeninfo` で検証し（`aud` 一致必須）、
GitHub / Discord / LINE / X は Worker が OAuth 2.0 認可コードフロー
（X は PKCE 付き）を仲介してセッショントークンを発行する。
同期データはプロバイダ＋ユーザーIDをキーに保存する。
クライアントシークレット等の秘密情報はコードに含めず、
Worker のシークレットにのみ設定する。

有効化手順（管理者作業）。使いたい社だけ設定すればよく、
設定済みの社だけログイン欄にボタンが出る。

- Google: Google Cloud Console で OAuth クライアント
  （ウェブアプリケーション）を作成し、承認済み JavaScript 生成元に
  `https://mamouna.net` を登録する。クライアントIDを `config.js` の
  `window.GOOGLE_CLIENT_ID` と Worker 環境変数 `GOOGLE_CLIENT_ID` に設定する。
- GitHub: Settings → Developer settings → OAuth Apps でアプリを作成し、
  Authorization callback URL に
  `https://odakyu-train-proxy.kotohanakaki.workers.dev/sync/callback/github`
  を登録する。Worker シークレット `GITHUB_CLIENT_ID` /
  `GITHUB_CLIENT_SECRET` に設定する。
- Discord: Discord Developer Portal でアプリを作成し、OAuth2 の
  Redirects に `.../sync/callback/discord`（同ホスト）を登録する。
  Worker シークレット `DISCORD_CLIENT_ID` / `DISCORD_CLIENT_SECRET`。
- LINE: LINE Developers で LINEログインのチャネルを作成し、コールバックURLに
  `.../sync/callback/line` を登録する。Worker シークレット
  `LINE_CLIENT_ID`（チャネルID）/ `LINE_CLIENT_SECRET`（チャネルシークレット）。
- X: X Developer Portal でアプリを作成し、OAuth 2.0 のコールバックURLに
  `.../sync/callback/x` を登録する（利用には開発者アカウントと
  プラン条件の確認が必要）。Worker シークレット `X_CLIENT_ID` /
  `X_CLIENT_SECRET`。

Worker を再デプロイする際は KV バインディング `JR_KV` と
既存シークレットを保持すること。未設定の間は「もっと見る」の
ログイン同期欄に準備中と表示され、機能は無効。
同期は更新時刻による後勝ち（ログイン時に新しい方を採用、
変更は15秒間隔で自動送信）。
