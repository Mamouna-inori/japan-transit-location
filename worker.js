// Cloudflare Worker: GitHub Pages から公式APIを叩くための最小プロキシ。
// 小田急: 公式APIは公式アプリのオリジン以外に CORS を許可していないため、
// ブラウザから直接 fetch できない。ここでサーバー側から取得して CORS を付けて返す。
// x-api-key は公式WebアプリのJSに同梱された公開キーを実行時に抽出する（コードに書かない）。
//
// JR東日本: 列車位置JSONは User-ID 必須。Worker 自身がアプリと同じ登録APIで
// 専用IDを1つ発行して保持する（env.JR_KV バインディングがあればKV、無ければメモリのみ）。
// ID実値はコード・ログ・レスポンスに一切出さない。失効時（403→available確認→再登録→
// 1回リトライ）のみ再登録し、連打防止の最小間隔を入れる。

const APP_ORIGIN = "https://d2zwzqde6wo0xp.cloudfront.net";
const API_ORIGIN = "https://d6oynijiy33tb.cloudfront.net";
const ALLOWED = [
  /^\/trains$/,
  /^\/trains\/[0-9A-Za-z]+$/,
  /^\/trains\/schedules\/(depart|stopsv2|departtime)$/,
  /^\/service\/status_detail$/,
  /^\/service\/status\/[01]$/,
  /^\/master\/data$/,
  /^\/master\/train_type_stoppings$/,
  /^\/bus\/list$/,
  /^\/stations\/[0-9A-Za-z]+$/,
  // ロマンスカー（公式アプリのロマンスカータブ側）: 走行位置・発車案内・停車駅案内。
  // 号数（train_name）と車形（romancecar_type）はこちら側にしか無い。
  /^\/romancecars$/,
  /^\/romancecars\/schedules\/(depart|stopsv2)$/,
];

// ロマンスカー系はクエリも厳格に検証し、正規化したクエリだけを上流へ渡す。
// 位置は短く、発車案内（空席○△×を含む）は中程度、停車駅案内は長めにキャッシュする。
const ROMANCE_CACHE_MS = {
  "/romancecars": 15 * 1000,
  "/romancecars/schedules/depart": 20 * 1000,
  "/romancecars/schedules/stopsv2": 60 * 1000,
};
const romanceCache = new Map(); // pathname+正規化クエリ -> {at, body, status}

function romanceQuery(url) {
  const spec = {
    "/romancecars": {
      up_down: (v) => v === "01" || v === "10",
      mode: (v) => v === "event",
    },
    "/romancecars/schedules/depart": {
      station_code: (v) => /^[0-9]{3}$/.test(v),
      up_down: (v) => v === "01" || v === "10",
      direction: (v) => /^[1-6]$/.test(v),
      mode: (v) => v === "event",
    },
    "/romancecars/schedules/stopsv2": {
      train_code: (v) => /^[0-9A-Za-z]{1,8}$/.test(v),
      up_down: (v) => v === "01" || v === "10",
      direction: (v) => /^[1-6]$/.test(v),
      time: (v) => /^[0-9]{1,6}$/.test(v),
    },
  }[url.pathname];
  if (!spec) return null;
  for (const key of url.searchParams.keys()) {
    if (!(key in spec)) return null;
  }
  const q = new URLSearchParams();
  for (const [key, check] of Object.entries(spec)) {
    const all = url.searchParams.getAll(key);
    if (all.length > 1) return null;
    if (all.length === 0) {
      if (key !== "mode") return null; // mode 以外は必須
      continue;
    }
    if (!check(all[0])) return null;
    q.set(key, all[0]);
  }
  return q;
}

async function handleRomance(request, url) {
  const q = romanceQuery(url);
  if (!q) return jsonResponse(request, { error: "bad request" }, 400);
  const cacheMs = ROMANCE_CACHE_MS[url.pathname];
  const cacheKey = url.pathname + "?" + q.toString();
  const cached = romanceCache.get(cacheKey);
  if (cached && Date.now() - cached.at < cacheMs) {
    return jsonResponse(request, cached.body, cached.status,
      { "Cache-Control": "public, max-age=" + Math.floor(cacheMs / 1000) });
  }
  const key = await getKey();
  const upstream = await fetch(API_ORIGIN + url.pathname + "?" + q.toString(), {
    headers: { "x-api-key": key },
  });
  const body = await upstream.text();
  if (upstream.ok) romanceCache.set(cacheKey, { at: Date.now(), body, status: upstream.status });
  return jsonResponse(request, body, upstream.status,
    { "Cache-Control": "public, max-age=" + Math.floor(cacheMs / 1000) });
}

let cachedKey = null;
let cachedAt = 0;

async function getKey() {
  if (cachedKey && Date.now() - cachedAt < 60 * 60 * 1000) return cachedKey;
  const html = await (await fetch(APP_ORIGIN + "/trainlocation")).text();
  const jsPath = html.match(/src="(\/assets\/[^"]+\.js)"/)?.[1];
  if (!jsPath) throw new Error("app js not found");
  const js = await (await fetch(APP_ORIGIN + jsPath)).text();
  const m = js.match(/"x-api-key"\s*:\s*"([^"]+)"/) || js.match(/x-api-key[^A-Za-z0-9]{0,8}([A-Za-z0-9]{30,})/);
  if (!m) throw new Error("api key not found");
  cachedKey = m[1];
  cachedAt = Date.now();
  return cachedKey;
}

function corsHeaders(request) {
  const origin = request.headers.get("Origin") || "*";
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET, PUT, POST, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Vary": "Origin",
  };
}

function jsonResponse(request, body, status = 200, extra = {}) {
  return new Response(typeof body === "string" ? body : JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...extra,
      ...corsHeaders(request),
    },
  });
}

/* ===== JR東日本 ===== */
const JR_FD = "https://FrontDoorEndPoint01-fheefececgbugmbf.z01.azurefd.net/api/getresource";
const JR_COM = "https://jreapp-apgw.cloudrail.jp/com/api";
const JR_APP_HEADERS = {
  "Platform": "android",
  "Application-Identifier": "jp.co.jreast",
  "Client-Version": "1045",
  "X-Yamachan-Version": "19",
  "User-Agent": "okhttp/4.12.0",
  "Content-Type": "application/json",
};
const JR_UA = "JR%E6%9D%B1%E6%97%A5%E6%9C%AC%E3%82%A2%E3%83%97%E3%83%AA; Dalvik/2.1.0 (Linux; U; Android 16; Pixel 8 Build/AP1A.240405.002)";
const JR_REGISTER_MIN_INTERVAL = 60 * 1000; // 再登録の連打防止
const JR_TRAIN_CACHE_MS = 12 * 1000;
const JR_VERSION_CACHE_MS = 12 * 60 * 60 * 1000;

let jrId = null; // {userId, displayId, registeredAt}
let jrIdLoaded = false;
let jrRegisterPromise = null;
let jrLastRegisterAttempt = 0;
let jrLastReregisterAttempt = 0;
const jrVersionCache = {}; // system -> {at, transactionUrl, masterVersion}
const jrTrainCache = new Map(); // screenCode -> {at, body}

async function jrLoadId(env) {
  if (jrId) return jrId;
  if (!jrIdLoaded) {
    jrIdLoaded = true;
    if (env && env.JR_KV) {
      try {
        const raw = await env.JR_KV.get("jr_user_id");
        if (raw) jrId = JSON.parse(raw);
      } catch (e) { /* KV読み取り失敗時はメモリ運用に落とす */ }
    }
  }
  return jrId;
}

async function jrRegister(env, force) {
  if (jrRegisterPromise) return jrRegisterPromise;
  const now = Date.now();
  if (!force && jrId) return jrId;
  // 連打防止: 初回登録と失効時再登録で別々に最小間隔を見る
  // （初回登録直後に失効判定されても再登録できるようにするため）
  if (force) {
    if (now - jrLastReregisterAttempt < JR_REGISTER_MIN_INTERVAL) {
      throw new Error("jr reregister throttled");
    }
    jrLastReregisterAttempt = now;
  } else if (now - jrLastRegisterAttempt < JR_REGISTER_MIN_INTERVAL) {
    throw new Error("jr register throttled");
  }
  jrLastRegisterAttempt = now;
  jrRegisterPromise = (async () => {
    const r = await fetch(JR_COM + "/userinfo/register", {
      method: "POST",
      headers: JR_APP_HEADERS,
      body: JSON.stringify({ osType: "android" }),
    });
    if (!r.ok) throw new Error("jr register failed: " + r.status);
    const data = await r.json();
    if (!data.userId) throw new Error("jr register: no userId");
    jrId = { userId: data.userId, displayId: data.displayId || "", registeredAt: new Date().toISOString() };
    if (env && env.JR_KV) {
      try { await env.JR_KV.put("jr_user_id", JSON.stringify(jrId)); } catch (e) { /* 保存失敗でもメモリで継続 */ }
    }
    return jrId;
  })();
  try {
    return await jrRegisterPromise;
  } finally {
    jrRegisterPromise = null;
  }
}

async function jrEnsureId(env) {
  const id = await jrLoadId(env);
  if (id) return id;
  return jrRegister(env, false);
}

async function jrCheckAvailable(userId) {
  try {
    const r = await fetch(JR_COM + "/userinfo/available", {
      method: "POST",
      headers: JR_APP_HEADERS,
      body: JSON.stringify({ userId }),
    });
    return r.ok;
  } catch (e) {
    return false;
  }
}

async function jrFetchResource(env, name) {
  const doFetch = async () => {
    const id = await jrEnsureId(env);
    return fetch(JR_FD + "?name=" + encodeURIComponent(name), {
      headers: { "User-ID": id.userId, "User-Agent": JR_UA },
    });
  };
  let r = await doFetch();
  if (r.status === 403 && jrId) {
    // 失効判定: available が無効なら再登録して1回だけリトライ。
    // 有効なのに403なら遮断要因が別なので再登録を繰り返さない。
    const available = await jrCheckAvailable(jrId.userId);
    if (!available) {
      jrId = null;
      await jrRegister(env, true);
      r = await doFetch();
    }
  }
  return r;
}

async function jrTransactionUrl(env, system) {
  const cached = jrVersionCache[system];
  if (cached && Date.now() - cached.at < JR_VERSION_CACHE_MS) return cached;
  const r = await jrFetchResource(env, system + "/version/version.json");
  if (!r.ok) throw new Error("jr version failed: " + r.status);
  const ver = await r.json();
  const entry = {
    at: Date.now(),
    transactionUrl: ver?.transaction?.current?.url || "",
    masterVersion: ver?.screenDefMaster?.current?.version || "",
  };
  if (!entry.transactionUrl) throw new Error("jr version: no transaction url");
  jrVersionCache[system] = entry;
  return entry;
}

async function handleJr(request, env, url) {
  if (url.pathname === "/jr/health") {
    const id = await jrLoadId(env);
    return jsonResponse(request, {
      ok: true,
      hasId: !!id,
      registeredAt: id ? id.registeredAt || null : null,
      kv: !!(env && env.JR_KV),
      masterVersions: {
        jrelines: jrVersionCache.jrelines?.masterVersion || null,
        yamanote: jrVersionCache.yamanote?.masterVersion || null,
      },
    });
  }
  const m = url.pathname.match(/^\/jr\/train\/([0-9]+(?:-[0-9]+)?)$/);
  if (!m) return jsonResponse(request, { error: "not allowed" }, 404);
  const code = m[1];
  const cached = jrTrainCache.get(code);
  if (cached && Date.now() - cached.at < JR_TRAIN_CACHE_MS) {
    return jsonResponse(request, cached.body, 200, { "Cache-Control": "public, max-age=12" });
  }
  const system = code === "68" ? "yamanote" : "jrelines";
  const { transactionUrl } = await jrTransactionUrl(env, system);
  const upstream = await jrFetchResource(env, transactionUrl + "train_" + code + ".json");
  const body = await upstream.text();
  if (upstream.ok) jrTrainCache.set(code, { at: Date.now(), body });
  return jsonResponse(request, body, upstream.status, { "Cache-Control": "public, max-age=12" });
}

/* ===== 都営地下鉄（NAVITIME列車位置） =====
   公式ページ用APIはCORSが公式オリジン固定のためWorkerで中継する。認証不要。 */
const TOEI_CACHE_MS = 8 * 1000;
const toeiCache = new Map(); // lineId -> {at, body}
async function handleToei(request, url) {
  const sm = url.pathname.match(/^\/toei\/stops\/([1-4])$/);
  if (sm) {
    const trainNo = url.searchParams.get("train_no") || "";
    const positionId = url.searchParams.get("position_id") || "";
    const positionDirection = url.searchParams.get("position_direction") || "";
    const stationId = url.searchParams.get("station_id") || "4254";
    if (!/^[0-9A-Za-z-]{1,16}$/.test(trainNo) || !/^[0-9]{1,6}$/.test(positionId) ||
        !/^(left|right)$/.test(positionDirection) || !/^[0-9]{1,8}$/.test(stationId)) {
      return jsonResponse(request, { error: "bad request" }, 400);
    }
    const date = new Date(Date.now() + 9 * 3600 * 1000).toISOString().replace("Z", "+09:00");
    const q = new URLSearchParams({ lang: "ja", train_no: trainNo, date,
      position_id: positionId, position_direction: positionDirection });
    const upstream = await fetch(
      "https://toei.navitime.biz/stops/" + stationId + "/" + sm[1] + "?" + q,
      { headers: { "Accept": "application/json" } });
    const body = await upstream.text();
    return jsonResponse(request, body, upstream.status, { "Cache-Control": "public, max-age=15" });
  }
  const m = url.pathname.match(/^\/toei\/train\/([1-4])$/);
  if (!m) return jsonResponse(request, { error: "not allowed" }, 404);
  const lineId = m[1];
  const cached = toeiCache.get(lineId);
  if (cached && Date.now() - cached.at < TOEI_CACHE_MS) {
    return jsonResponse(request, cached.body, 200, { "Cache-Control": "public, max-age=8" });
  }
  const upstream = await fetch(
    "https://toei.navitime.biz/train/positions/" + lineId + "?lang=ja",
    { headers: { "Accept": "application/json" } }
  );
  const body = await upstream.text();
  if (upstream.ok) toeiCache.set(lineId, { at: Date.now(), body });
  return jsonResponse(request, body, upstream.status, { "Cache-Control": "public, max-age=8" });
}


/* ===== 京急・TX（CORSなしのためWorker中継） =====
   京急: app-kq.net/api、TX: external-data.tx-app.com。認証不要（実測）。
   列車位置は短キャッシュ、停車駅時刻は長めキャッシュで上流負荷を抑える。 */
const relayCache = new Map(); // key -> {at, body, status}
async function relayJson(request, cacheKey, upstreamUrl, cacheMs) {
  const cached = relayCache.get(cacheKey);
  if (cached && Date.now() - cached.at < cacheMs) {
    return jsonResponse(request, cached.body, cached.status,
      { "Cache-Control": "public, max-age=" + Math.floor(cacheMs / 1000) });
  }
  const upstream = await fetch(upstreamUrl, {
    headers: { "Accept": "application/json", "User-Agent": "Mozilla/5.0" },
  });
  const body = await upstream.text();
  if (upstream.ok) relayCache.set(cacheKey, { at: Date.now(), body, status: upstream.status });
  return jsonResponse(request, body, upstream.status,
    { "Cache-Control": "public, max-age=" + Math.floor(cacheMs / 1000) });
}
async function handleKeikyu(request, url) {
  if (url.pathname === "/keikyu/train") {
    return relayJson(request, "keikyu:train", "https://app-kq.net/api/train", 10 * 1000);
  }
  if (url.pathname === "/keikyu/status") {
    return relayJson(request, "keikyu:status",
      "https://app-kq.net/api/serviceStatus/ekitan", 60 * 1000);
  }
  const m = url.pathname.match(/^\/keikyu\/timetable\/(8201|8301|8401|8501|8601)-([01])-([0-9A-Za-z]{1,12})$/);
  if (!m) return jsonResponse(request, { error: "not allowed" }, 404);
  return relayJson(request, "keikyu:tt:" + m[1] + "-" + m[2] + "-" + m[3],
    `https://app-kq.net/api/locationTimetable/${m[1]}-${m[2]}-${m[3]}`, 300 * 1000);
}
async function handleTx(request, url) {
  if (url.pathname === "/tx/trains") {
    return relayJson(request, "tx:trains",
      "https://external-data.tx-app.com/tid/trains.json?" + Date.now(), 10 * 1000);
  }
  if (url.pathname === "/tx/status") {
    return relayJson(request, "tx:status",
      "https://external-data.tx-app.com/status.json", 60 * 1000);
  }
  const m = url.pathname.match(/^\/tx\/stops\/(\d{4}-\d{2}-\d{2})\/([0-9A-Za-z]{1,12})$/);
  if (!m) return jsonResponse(request, { error: "not allowed" }, 404);
  return relayJson(request, "tx:stops:" + m[1] + ":" + m[2],
    `https://external-data.tx-app.com/stop_stations/${m[1]}/${m[2]}.json?${Date.now()}`,
    300 * 1000);
}


/* ===== 東武（列車在線位置ページのHTMLをJSON化して中継） =====
   公式ページはサーバーレンダリングHTML（認証不要、CORSなし）。
   路線コード: 1=スカイツリーライン 2=伊勢崎線 4=日光線 8=アーバンパークライン
   16=亀戸線 32=大師線 4096=東上線 8192=越生線。
   列車は stationBlock（駅）/ stationArea・stationSpace（駅間）の中に
   trainPosition1=上り / trainPosition2=下り として埋め込まれる。
   種別・行先・遅延のみで、列番・両数・時刻はページに無い。 */
const TOBU_CODES = [1, 2, 4, 8, 16, 32, 4096, 8192];
const tobuCache = new Map(); // code -> {at, body}
function parseTobu(html) {
  const timeM = html.match(/(\d+)時(\d+)分の運行情報/);
  const trains = [];
  // 駅ブロックと駅間ブロックを出現順に走査する
  const segRe = /<div class="station(Block|Area|Space)[^"]*"/g;
  const segs = [];
  let m;
  while ((m = segRe.exec(html))) segs.push({ kind: m[1], at: m.index });
  let stationIdx = -1;
  for (let i = 0; i < segs.length; i++) {
    const seg = html.slice(segs[i].at, i + 1 < segs.length ? segs[i + 1].at : html.length);
    if (segs[i].kind === "Block") {
      // 亀戸線中間駅のように複数駅が1ブロックに圧縮される場合がある
      stationIdx += Math.max(1, (seg.match(/class="stationName/g) || []).length);
    }
    const baseIdx = segs[i].kind === "Block" ? stationIdx : stationIdx + 0.5;
    const trainRe = /trainPosition([12]) direction[12][^"]*">([\s\S]*?)(?=trainPosition[12] direction|$)/g;
    let tm;
    while ((tm = trainRe.exec(seg))) {
      const body = tm[2];
      const typeM = body.match(/<div class="trainName">\s*<span>([^<]*)<\/span>/);
      const destM = body.match(/balloonDetailText">\s*([^<]*?)行き<br/);
      if (!typeM || !destM) continue;
      const delayM = body.match(/遅れ(\d+)分/);
      // 駅間サブ位置（stationSpace1/2/3）で駅間内の寄りを補正
      let idx = baseIdx;
      if (segs[i].kind !== "Block") {
        const before = seg.slice(0, tm.index);
        const sub = [...before.matchAll(/stationSpace([123]) stationSpace/g)].pop();
        if (sub) idx = stationIdx + [0.25, 0.5, 0.75][+sub[1] - 1];
      }
      trains.push({ idx, up: tm[1] === "1", type: typeM[1].trim(),
        dest: destM[1].trim(), delay: delayM ? +delayM[1] : 0 });
    }
  }
  return { time: timeM ? timeM[1].padStart(2, "0") + ":" + timeM[2].padStart(2, "0") : "",
    stations: stationIdx + 1, trains };
}
async function handleTobu(request, url) {
  const m = url.pathname.match(/^\/tobu\/line\/(\d+)$/);
  if (!m || !TOBU_CODES.includes(+m[1])) {
    return jsonResponse(request, { error: "not allowed" }, 404);
  }
  const code = m[1];
  const cached = tobuCache.get(code);
  if (cached && Date.now() - cached.at < 15 * 1000) {
    return jsonResponse(request, cached.body, 200, { "Cache-Control": "public, max-age=15" });
  }
  const upstream = await fetch(
    "https://static.tobuspapp.jp/html/operation_tobupo/" + code + ".html",
    { headers: { "User-Agent": "Mozilla/5.0" } });
  if (!upstream.ok) return jsonResponse(request, { error: "upstream " + upstream.status }, 502);
  const body = JSON.stringify(parseTobu(await upstream.text()));
  tobuCache.set(code, { at: Date.now(), body });
  return jsonResponse(request, body, 200, { "Cache-Control": "public, max-age=15" });
}

/* ===== 東急（Firestore trackings + REST） =====
   走行位置は Firestore running/versions/v2.1/{line_id}/trackings。
   未認証では読めないため、Worker が Firebase 匿名認証トークンを取得・保持する。
   クライアントキーは env.TOKYU_FIREBASE_API_KEY（Workerシークレット）からのみ読む。
   キー・トークン実値はコード・ログ・レスポンスに一切出さない。
   REST（lines / stop_stations / tracking_detail）はアプリ形式UA必須・認証不要。
   kd（こどもの国線）は trackings 未提供（空が返る）。tymm は ty と同一列車の別ビュー。 */
const TOKYU_LINE_IDS = ["ty", "mg", "sh", "dt", "om", "ik", "tm", "sg", "tymm", "kd"];
const TOKYU_REST = "https://api.railway.dp.tokyu.co.jp/v2.1";
const TOKYU_UA = "TokyuLine/4.30.0 (jp.co.tokyu.tokyulinesapplication; build:201; Android SDK 36) ";
const TOKYU_TRACK_CACHE_MS = 10 * 1000;
const TOKYU_KINDS = ["LOCAL", "LOCAL_OIMACHI_GREEN", "EXPRESS", "SEMI_EXPRESS",
  "LIMITED_EXPRESS", "COMMUTERS_LIMITED_EXPRESS", "F_LINER", "S_TRAIN",
  "UNDER_ARC", "OTHERS", "UNKNOWN"];
const tokyuTrackCache = new Map(); // lineId -> {at, body}
const tokyuRestCache = new Map(); // key -> {at, body, status, cacheMs}
let tokyuAuth = null; // {idToken, refreshToken, expiresAt}
let tokyuAuthPromise = null;

async function tokyuGetToken(env, force) {
  if (!force && tokyuAuth && Date.now() < tokyuAuth.expiresAt - 5 * 60 * 1000) {
    return tokyuAuth.idToken;
  }
  if (tokyuAuthPromise) return tokyuAuthPromise;
  const apiKey = env && env.TOKYU_FIREBASE_API_KEY;
  if (!apiKey) throw new Error("tokyu auth not configured");
  tokyuAuthPromise = (async () => {
    // まずリフレッシュ、失敗したら匿名サインアップし直す
    if (!force && tokyuAuth && tokyuAuth.refreshToken) {
      try {
        const r = await fetch(
          "https://securetoken.googleapis.com/v1/token?key=" + encodeURIComponent(apiKey),
          { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: "grant_type=refresh_token&refresh_token=" +
              encodeURIComponent(tokyuAuth.refreshToken) });
        if (r.ok) {
          const d = await r.json();
          if (d.id_token) {
            tokyuAuth = { idToken: d.id_token,
              refreshToken: d.refresh_token || tokyuAuth.refreshToken,
              expiresAt: Date.now() + (+d.expires_in || 3600) * 1000 };
            return tokyuAuth.idToken;
          }
        }
      } catch (e) { /* サインアップへフォールバック */ }
    }
    const r = await fetch(
      "https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=" +
        encodeURIComponent(apiKey),
      { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ returnSecureToken: true }) });
    if (!r.ok) throw new Error("tokyu auth failed: " + r.status);
    const d = await r.json();
    if (!d.idToken) throw new Error("tokyu auth: no token");
    tokyuAuth = { idToken: d.idToken, refreshToken: d.refreshToken || "",
      expiresAt: Date.now() + (+d.expiresIn || 3600) * 1000 };
    return tokyuAuth.idToken;
  })();
  try {
    return await tokyuAuthPromise;
  } finally {
    tokyuAuthPromise = null;
  }
}

// Firestore REST の型付き値をプレーンJSONへ変換する
function fsValue(v) {
  if (!v || typeof v !== "object") return null;
  if ("stringValue" in v) return v.stringValue;
  if ("integerValue" in v) return Number(v.integerValue);
  if ("doubleValue" in v) return v.doubleValue;
  if ("booleanValue" in v) return v.booleanValue;
  if ("nullValue" in v) return null;
  if ("arrayValue" in v) return (v.arrayValue.values || []).map(fsValue);
  if ("mapValue" in v) {
    const out = {};
    for (const [k, x] of Object.entries(v.mapValue.fields || {})) out[k] = fsValue(x);
    return out;
  }
  return null;
}

function tokyuSlimSlot(f) {
  const slot = {
    index: f.index, type: f.type, position_id: f.position_id,
    trains: Array.isArray(f.trains) ? f.trains : [],
  };
  if (f.station) {
    slot.station = { id: f.station.id, name: f.station.name,
      line_id: f.station.line_id, icon: f.station.icon,
      stoppable_kinds: f.station.stoppable_kinds || [] };
    if (f.station.through_service_line) {
      slot.station.through_service_line = f.station.through_service_line;
    }
    if (f.station.joint_leave) slot.station.joint_leave = f.station.joint_leave;
  }
  if (f.section) {
    slot.section = { id: f.section.id, name: f.section.name,
      line_id: f.section.line_id, joint: f.section.joint || [] };
  }
  if (Array.isArray(f.convergences) && f.convergences.length) {
    slot.convergences = f.convergences.map((c) => ({
      line_id: c.line_id, line_name: c.line_name || "",
      position_id: c.position_id, trains: c.trains || [],
    }));
  }
  return slot;
}

async function tokyuFetchTrackings(env, lineId) {
  const url = "https://firestore.googleapis.com/v1/projects/rabbit-uh-prod/" +
    "databases/(default)/documents/running/versions/v2.1/" + lineId +
    "/trackings?pageSize=300";
  let token = await tokyuGetToken(env, false);
  let r = await fetch(url, { headers: { "Authorization": "Bearer " + token } });
  if (r.status === 401 || r.status === 403) {
    // トークン失効の可能性: 強制再認証して1回だけリトライ
    token = await tokyuGetToken(env, true);
    r = await fetch(url, { headers: { "Authorization": "Bearer " + token } });
  }
  if (!r.ok) throw new Error("tokyu trackings failed: " + r.status);
  const d = await r.json();
  const slots = (d.documents || []).map((doc) => {
    const f = {};
    for (const [k, v] of Object.entries(doc.fields || {})) f[k] = fsValue(v);
    return tokyuSlimSlot(f);
  }).sort((a, b) => a.index - b.index);
  return { lineId, fetchedAt: new Date().toISOString(), slots };
}

async function tokyuRest(request, cacheKey, path, cacheMs) {
  const cached = tokyuRestCache.get(cacheKey);
  if (cached && Date.now() - cached.at < cacheMs) {
    return jsonResponse(request, cached.body, cached.status,
      { "Cache-Control": "public, max-age=" + Math.floor(cacheMs / 1000) });
  }
  const upstream = await fetch(TOKYU_REST + path, {
    headers: { "Accept": "application/json", "User-Agent": TOKYU_UA },
  });
  const body = await upstream.text();
  if (upstream.ok) {
    tokyuRestCache.set(cacheKey, { at: Date.now(), body, status: upstream.status });
  }
  return jsonResponse(request, body, upstream.status,
    { "Cache-Control": "public, max-age=" + Math.floor(cacheMs / 1000) });
}

async function handleTokyu(request, env, url) {
  if (url.pathname === "/tokyu/health") {
    return jsonResponse(request, {
      ok: true,
      hasKey: !!(env && env.TOKYU_FIREBASE_API_KEY),
      hasToken: !!tokyuAuth,
      tokenExpiresAt: tokyuAuth ? new Date(tokyuAuth.expiresAt).toISOString() : null,
    });
  }
  if (url.pathname === "/tokyu/lines") {
    if ([...url.searchParams.keys()].length) {
      return jsonResponse(request, { error: "bad request" }, 400);
    }
    return tokyuRest(request, "tokyu:lines", "/lines", 60 * 1000);
  }
  let m = url.pathname.match(/^\/tokyu\/trackings\/([a-z]+)$/);
  if (m) {
    if (!TOKYU_LINE_IDS.includes(m[1]) || [...url.searchParams.keys()].length) {
      return jsonResponse(request, { error: "bad request" }, 400);
    }
    const cached = tokyuTrackCache.get(m[1]);
    if (cached && Date.now() - cached.at < TOKYU_TRACK_CACHE_MS) {
      return jsonResponse(request, cached.body, 200, { "Cache-Control": "public, max-age=10" });
    }
    const body = JSON.stringify(await tokyuFetchTrackings(env, m[1]));
    tokyuTrackCache.set(m[1], { at: Date.now(), body });
    return jsonResponse(request, body, 200, { "Cache-Control": "public, max-age=10" });
  }
  m = url.pathname.match(/^\/tokyu\/stop_stations\/([a-z]+)$/);
  if (m) {
    if (!TOKYU_LINE_IDS.includes(m[1]) || [...url.searchParams.keys()].length) {
      return jsonResponse(request, { error: "bad request" }, 400);
    }
    return tokyuRest(request, "tokyu:stop:" + m[1],
      "/lines/" + m[1] + "/stop_stations", 3600 * 1000);
  }
  m = url.pathname.match(/^\/tokyu\/station_timetable\/([a-z]{2,4}-[a-z0-9_]{1,40})$/);
  if (m) {
    const direction = url.searchParams.get("direction") || "";
    if (!["UP", "DOWN"].includes(direction) ||
        [...url.searchParams.keys()].some((k) => k !== "direction")) {
      return jsonResponse(request, { error: "bad request" }, 400);
    }
    return tokyuRest(request, "tokyu:station-tt:" + m[1] + ":" + direction,
      "/stations/" + m[1] + "/timetable?direction=" + direction, 3600 * 1000);
  }
  if (url.pathname === "/tokyu/tracking_detail") {
    // trains[] の値をそのまま渡す設計。許可キー以外・重複・形式不正は400。
    const spec = {
      line_id: (v) => TOKYU_LINE_IDS.includes(v) || v === "sosh",
      tid_operation_number: (v) => /^[0-9]{1,4}$/.test(v),
      tid_train_number: (v) => /^[0-9]{0,8}$/.test(v),
      train_kind: (v) => TOKYU_KINDS.includes(v),
      delay_time: (v) => /^[0-9]{1,3}$/.test(v),
      direction: (v) => v === "UP" || v === "DOWN",
      // 駅間は "ty-myorenji_ty-hakuraku" のように駅IDを "_" で繋いだ形式。
      // 旧正規表現は2つ目のハイフンを弾き、駅間走行中の列車詳細が全て400だった。
      position_id: (v) => /^[a-z]{2,4}-[a-z0-9_]{1,40}(_[a-z]{2,4}-[a-z0-9_]{1,40})?$/.test(v),
      position_type: (v) => v === "STATION" || v === "SECTION",
      tid_orchestration_number: (v) => /^[0-9A-Za-z]{0,4}$/.test(v),
      tid_affiliation: (v) => v.length <= 2,
      number_of_cars: (v) => /^[0-9]{0,2}$/.test(v),
    };
    const q = new URLSearchParams();
    for (const key of url.searchParams.keys()) {
      if (!(key in spec)) return jsonResponse(request, { error: "bad request" }, 400);
    }
    for (const [key, check] of Object.entries(spec)) {
      const all = url.searchParams.getAll(key);
      if (all.length !== 1 || !check(all[0])) {
        return jsonResponse(request, { error: "bad request" }, 400);
      }
      q.set(key, all[0]);
    }
    return tokyuRest(request, "tokyu:detail:" + q.toString(),
      "/tracking_detail?" + q.toString(), 30 * 1000);
  }
  return jsonResponse(request, { error: "not allowed" }, 404);
}


/* ===== 時刻表補完（始発・未出発列車） =====
   厳格なパス・クエリ検証と短期キャッシュで上流負荷を抑える。
   秘密値は扱わない（東急RESTは公開エンドポイント、JR経路検索はアプリ識別ヘッダのみ）。 */
const timetableCache = new Map();
async function cachedUpstream(request, cacheKey, url, cacheMs, opts = {}) {
  const cached = timetableCache.get(cacheKey);
  if (cached && Date.now() - cached.at < cacheMs) {
    return jsonResponse(request, cached.body, cached.status,
      { "Cache-Control": "public, max-age=" + Math.floor(cacheMs / 1000) });
  }
  const upstream = await fetch(url, { headers: opts.headers || { "User-Agent": "Mozilla/5.0" } });
  let body;
  if (opts.encoding) {
    const buf = await upstream.arrayBuffer();
    body = new TextDecoder(opts.encoding).decode(buf);
  } else {
    body = await upstream.text();
  }
  if (opts.ekitanEntries) body = JSON.stringify({ entries: parseEkitanStation(body, opts.tableIndex) });
  else if (opts.htmlText) body = JSON.stringify(htmlTimetableText(body, opts.dw, opts.tableIndex));
  if (upstream.ok) timetableCache.set(cacheKey, { at: Date.now(), body, status: upstream.status });
  return jsonResponse(request, body, upstream.status,
    { "Cache-Control": "public, max-age=" + Math.floor(cacheMs / 1000) });
}
function htmlTextOf(html) {
  return String(html || "")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/&#(\d+);/g, (mm, n) => String.fromCodePoint(+n))
    .replace(/\s+/g, " ").trim();
}
function halfDigits(t) {
  return String(t || "").replace(/[０-９]/g,
    (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0));
}
/* HTML駅時刻表のパース。
   旧実装はテキスト全体への正規表現で、時ブロックの分列挙が次の時まで
   食い続けて全件05時台化（横浜市営・東武）したり、凡例の数字を時と
   誤認して34:xx等のゴミを大量生成（京急）していた。
   構造（東武 diagramBody / tr の時行）で読み、最初の表だけを取る
   （ekitan系は平日表の後に休日表・反対方向表が続く）。
   時刻は時0-27・分0-59の妥当なものだけ返す。 */
function htmlTimetableText(html, dw, tableIndex) {
  let src = String(html || "");
  /* ekitan本家は両方向の表が1ページに並ぶ（愛知環状で実測）。
     方向表の順序が固定の場合だけ tableIndex で対象表に絞る。 */
  if (tableIndex != null) {
    const starts = [...src.matchAll(
      /<table[^>]*class="search-result-data/g)].map((x) => x.index);
    if (starts[tableIndex] != null)
      src = src.slice(starts[tableIndex],
        starts[tableIndex + 1] != null ? starts[tableIndex + 1] : undefined);
  }
  const text = htmlTextOf(src);
  /* 凡例: 「あ・・・あざみ野」「中 = 中央林間」「羽−羽田空港…」「無印＝浦和美園」 */
  const legend = {};
  /* 行き先凡例の区間だけを見る（「種別 無印＝普通」を拾わないため） */
  let legendText = text;
  const legendAt = text.search(/行き先|行先/);
  if (legendAt >= 0) {
    legendText = text.slice(legendAt, legendAt + 600);
    const bikouAt = legendText.indexOf("備考");
    if (bikouAt > 0) legendText = legendText.slice(0, bikouAt);
  }
  for (const lm of legendText.matchAll(/(?:^|\s)(\S{1,3})\s*(?:・・・|−|=|＝)\s*([^\s／/、]+)/g)) {
    if (!legend[lm[1]] && !/^\d+$/.test(lm[1])) legend[lm[1]] = lm[2];
  }
  const expandDest = (abbr) => legend[abbr] || abbr || legend["無印"] || "";
  const validTime = (h, m) => h >= 0 && h <= 27 && m >= 0 && m <= 59;
  const entries = [];
  const push = (h, m, raw) => {
    if (validTime(h, m) && entries.length < 800) {
      entries.push({ time: String(h).padStart(2, "0") + ":" +
        String(m).padStart(2, "0"), raw: String(raw || "").trim() });
    }
  };

  /* 東武: li.diagramBody > div.time + div.weekday/saturday/holiday。
     種別は span の class（d_04等）と凡例の対応、行先は top_mark。 */
  if (src.includes("diagramBody")) {
    const typeByClass = {};
    for (const tm of src.matchAll(/<span class="(d_\d+)">([^<]+)<\/span>/g)) {
      if (!typeByClass[tm[1]]) typeByClass[tm[1]] = tm[2].trim();
    }
    const dayClass = dw === "1" ? "saturday" : dw === "2" ? "holiday" : "weekday";
    for (const row of src.match(/<li class="diagramBody">[\s\S]*?<\/li>/g) || []) {
      const hourM = row.match(/<div class="time">\s*(\d{1,2})\s*<\/div>/);
      if (!hourM) continue;
      const hour = +hourM[1];
      const dayM = row.match(new RegExp(
        '<div class="' + dayClass + '[^"]*">([\\s\\S]*?)(?=<div class="(?:weekday|saturday|holiday)|</li>)'));
      const cell = dayM ? dayM[1] : "";
      for (const train of cell.match(/parallelClockDisp[\s\S]*?(?=parallelClockDisp|$)/g) || []) {
        const minM = train.match(/<span class="(d_\d+)">\s*(\d{2})\s*<\/span>/);
        if (!minM) continue;
        const markM = train.match(/<span class="top_mark">([\s\S]*?)<\/span>/);
        const mark = markM ? htmlTextOf(markM[1]) : "";
        const type = typeByClass[minM[1]] || "普通";
        push(hour, +minM[2], type + " " + expandDest(mark));
      }
    }
    if (entries.length) return { title: text.slice(0, 300), entries };
  }

  /* tr の時行（横浜市営・京急・京成・埼玉高速 ekitan系）。
     時が連続する最初の表だけを取る（次の表の開始で打ち切る）。 */
  const typeBySyasyu = {};
  for (const tm of src.matchAll(/syasyu(\d+)[^>]*>(?:<span[^>]*>[^<]*<\/span>)?\s*([^<\s]+)/g)) {
    if (!typeBySyasyu[tm[1]] && /[^\d]/.test(tm[2])) typeBySyasyu[tm[1]] = tm[2];
  }
  let prevHour = null, hourRows = 0, firstHour = null;
  for (const row of src.match(/<tr[\s\S]*?<\/tr>/gi) || []) {
    const cells = [...row.matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)]
      .map((c) => c[1]);
    if (cells.length < 2) continue;
    const hourText = halfDigits(htmlTextOf(cells[0]));
    if (!/^\d{1,2}$/.test(hourText)) continue;
    const hour = +hourText;
    if (hour > 27) continue;
    /* 時の欠落（列車の無い時）は許すが、最初の時に戻ったら次の表 */
    if (firstHour != null && hour === firstHour && hourRows >= 3) break;
    if (prevHour != null) {
      const diff = (hour - prevHour + 24) % 24;
      if (diff === 0 || diff > 12) break;
    }
    const cell = cells[1];
    const before = entries.length;
    /* 横浜市営 ekitan: li に data-tr-type / data-dest / time-min */
    const lis = [...cell.matchAll(/data-tr-type="([^"]*)" data-dest="([^"]*)"[\s\S]*?time-min[^>]*>\s*(\d{1,2})\s*</g)];
    if (lis.length) {
      for (const li of lis) push(hour, +li[3], li[1] + " " + li[2]);
    } else if (cell.includes("syasyubox")) {
      /* 京急: syasyubox の class が種別、本文が行先略号＋分 */
      for (const boxM of cell.matchAll(/<div class="syasyubox syasyu(\d+)">([\s\S]*?)(?=<div class="syasyubox|<\/td>|$)/g)) {
        const cls = boxM[1];
        const toks = halfDigits(htmlTextOf(boxM[2])).split(" ").filter(Boolean);
        const minTok = toks.find((t) => /^\d{2}$/.test(t));
        if (!minTok) continue;
        const abbr = toks.filter((t) => t !== minTok && !/^[A-Z]$/.test(t)).join("");
        push(hour, +minTok, (typeBySyasyu[cls] || "普通") + " " + expandDest(abbr));
      }
    } else {
      /* 汎用: 「[種別]略号 分」「略号 分」「分」の列挙（全角分含む） */
      const toks = halfDigits(htmlTextOf(cell)).split(" ").filter(Boolean);
      let prefix = [];
      for (const tok of toks) {
        if (/^\d{2}$/.test(tok) && +tok <= 59) {
          let type = "普通", abbr = "";
          for (const pre of prefix) {
            const bm = pre.match(/^\[([^\]]+)\](.*)$/);
            if (bm) { type = bm[1]; if (bm[2]) abbr = bm[2]; }
            else if (/^[A-Z]$/.test(pre)) { /* 備考記号は読み飛ばす */ }
            else abbr = pre;
          }
          push(hour, +tok, type + " " + expandDest(abbr));
          prefix = [];
        } else {
          prefix.push(tok);
        }
      }
    }
    if (firstHour == null) firstHour = hour;
    if (entries.length > before) { prevHour = hour; hourRows++; }
    else if (prevHour != null) prevHour = hour;
  }
  if (entries.length && hourRows >= 2) {
    return { title: text.slice(0, 300), entries };
  }
  entries.length = 0;

  /* コロン形式（「5:21 普通 成田空港 …」）のフォールバック。
     妥当な時刻だけを返し、ゴミ時刻（34:xx等）は出さない。 */
  const re = /(?:^|\s)([0-9]{1,2})\s*[:：]\s*([0-9]{2})(?=\s|$)/g;
  let m;
  while ((m = re.exec(text)) && entries.length < 800) {
    push(+m[1], +m[2], text.slice(m.index, m.index + 80).trim());
  }
  return { title: text.slice(0, 300), entries };
}
/* 駅探（ekitan）駅時刻表の構造化パース。各列車liの data-tr-type/data-dest/
   data-start と列車詳細リンク内の列車番号を取る（青い森・IR・あいの風で実測）。 */
function parseEkitanStation(html, tableIndex) {
  const src = String(html || "");
  const starts = [...src.matchAll(/<table[^>]*class="search-result-data/g)].map((x) => x.index);
  if (starts[tableIndex] == null) return [];
  const part = src.slice(starts[tableIndex], starts[tableIndex + 1]);
  const out = [];
  for (const row of part.match(/<tr[\s\S]*?<\/tr>/gi) || []) {
    const cells = [...row.matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((c) => c[1]);
    if (cells.length < 2) continue;
    const hourText = cells[0].replace(/<[^>]+>/g, " ").trim();
    if (!/^\d{1,2}$/.test(hourText)) continue;
    const hour = +hourText;
    if (hour > 27) continue;
    const liRe = /<li[^>]*data-tr-type="([^"]*)" data-dest="([^"]*)"[^>]*data-start="([^"]*)"[^>]*>[\s\S]*?(?:href="\/timetable\/railway\/train\?[^"]*?-([0-9]+[A-Z])&[^"]*?"[\s\S]*?)?time-min[^>]*>\s*(\d{1,2})\s*</g;
    let mm;
    while ((mm = liRe.exec(cells[1]))) {
      const min = +mm[5];
      if (min > 59 || out.length >= 800) continue;
      out.push({ time: String(hour).padStart(2, "0") + ":" + String(min).padStart(2, "0"),
        type: mm[1], dest: mm[2], no: mm[4] || "", start: mm[3] === "当駅始発" });
    }
  }
  return out;
}

async function handleTimetable(request, url) {
  const path = url.pathname;
  let m;
  if ((m = path.match(/^\/navitime\/timetable\/(keio|tx)\/([0-9]{1,6})\/([0-9]{1,2})\/([01])$/))) {
    const target = url.searchParams.get("target") || "weekday";
    if (!["weekday", "holiday"].includes(target) ||
        [...url.searchParams.keys()].some((k) => k !== "target")) {
      return jsonResponse(request, { error: "bad request" }, 400);
    }
    const upstream = "https://transfer-train.navitime.biz/api/" + m[1] +
      "/timetable/" + m[2] + "/" + m[3] + "/" + m[4] + "?target=" + target + "&lang=ja";
    return cachedUpstream(request, "navitime:" + path + ":" + target, upstream, 3600 * 1000);
  }
  if (path === "/metro/timetable") {
    const numbering = url.searchParams.get("numbering") || "";
    if (!/^[A-Za-z]{1,3}[0-9]{1,3}$/.test(numbering) ||
        [...url.searchParams.keys()].some((k) => k !== "numbering")) {
      return jsonResponse(request, { error: "bad request" }, 400);
    }
    return cachedUpstream(request, "metro-tt:" + numbering,
      "https://tokyometroapp.cld.navitime.jp/api/timetable?numbering=" +
      encodeURIComponent(numbering) + "&lang=ja", 3600 * 1000);
  }
  if ((m = path.match(/^\/keisei\/timetable\/([0-9]{3}-[0-9]{1,2})\/(d[12])$/))) {
    const dw = url.searchParams.get("dw") || "0";
    if (!["0", "1", "2"].includes(dw) ||
        [...url.searchParams.keys()].some((k) => k !== "dw")) {
      return jsonResponse(request, { error: "bad request" }, 400);
    }
    return cachedUpstream(request, "keisei-tt:" + path + ":" + dw,
      "https://keisei.ekitan.com/search/timetable/station/" + m[1] + "/" + m[2] +
      "?dw=" + dw, 3600 * 1000, { htmlText: true, dw });
  }
  if (path === "/keikyu/timetable") {
    const slCode = url.searchParams.get("slCode") || "";
    const d = url.searchParams.get("d") || "";
    const dw = url.searchParams.get("dw") || "0";
    if (!/^[0-9]{3}-[0-9]{1,2}$/.test(slCode) || !["1", "2"].includes(d) ||
        !["0", "1", "2"].includes(dw) ||
        [...url.searchParams.keys()].some((k) => !["slCode", "d", "dw"].includes(k))) {
      return jsonResponse(request, { error: "bad request" }, 400);
    }
    const upstream = "https://norikae.keikyu.co.jp/transit/norikae/T5?USR=PC&slCode=" +
      encodeURIComponent(slCode) + "&rsf=&SJ=0&tFlg=0&dw=" + dw + "&d=" + d;
    return cachedUpstream(request, "keikyu-tt:" + slCode + ":" + d + ":" + dw,
      upstream, 3600 * 1000, { htmlText: true, dw, encoding: "shift_jis" });
  }
  if ((m = path.match(/^\/srail\/timetable\/(289-[1-7])\/(d[12])$/))) {
    const dw = url.searchParams.get("dw") || "0";
    if (!["0", "1", "2"].includes(dw) ||
        [...url.searchParams.keys()].some((k) => k !== "dw")) {
      return jsonResponse(request, { error: "bad request" }, 400);
    }
    return cachedUpstream(request, "srail-tt:" + path + ":" + dw,
      "https://s-rail.ekitan.com/norikae/timetable/station/" + m[1] + "/" + m[2] +
      "?dw=" + dw, 3600 * 1000, { htmlText: true, dw });
  }
  if ((m = path.match(/^\/yokohama\/timetable\/([0-9]{3}-[0-9]{1,2})\/(d[12])$/))) {
    const dw = url.searchParams.get("dw") || "0";
    if (!["0", "1", "2"].includes(dw) ||
        [...url.searchParams.keys()].some((k) => k !== "dw")) {
      return jsonResponse(request, { error: "bad request" }, 400);
    }
    return cachedUpstream(request, "yokohama-tt:" + path + ":" + dw,
      "https://ekitan.com/timetable/railway/line-station/" + m[1] + "/" + m[2] +
      "?dw=" + dw, 3600 * 1000, { htmlText: true, dw });
  }
  /* 愛知環状鉄道: 駅探（ekitan）の駅時刻表。公式駅時刻表は画像のみで
     テキスト取得できないため、横浜市営と同じ駅探経路を使う。
     駅コード408-1〜23は実測収集（クライアント側対応表）。 */
  if ((m = path.match(/^\/aikan\/timetable\/(408-(?:[1-9]|1[0-9]|2[0-3]))\/(d[12])$/))) {
    const dw = url.searchParams.get("dw") || "0";
    if (!["0", "1", "2"].includes(dw) ||
        [...url.searchParams.keys()].some((k) => k !== "dw")) {
      return jsonResponse(request, { error: "bad request" }, 400);
    }
    /* 両方向表が並ぶため d1=岡崎方面表（1表目）/ d2=高蔵寺方面表
       （2表目）を明示選択する。岡崎駅は高蔵寺方面表のみでd1。 */
    return cachedUpstream(request, "aikan-tt:" + path + ":dw" + dw,
      "https://ekitan.com/timetable/railway/line-station/" + m[1] + "/" + m[2] +
      "?dw=" + dw, 3600 * 1000,
      { htmlText: true, dw, tableIndex: m[2] === "d2" ? 1 : 0 });
  }

  /* 青い森535・IRいしかわ543・あいの風544: 駅探（ekitan）の駅時刻表。
     両方向表が並ぶため d1=1表目 / d2=2表目を明示選択する。 */
  if ((m = path.match(/^\/(aoimori|irishikawa|ainokaze)\/timetable\/(535|543|544)-([0-9]{1,2})\/(d[12])$/))) {
    const lineOf = { aoimori: "535", irishikawa: "543", ainokaze: "544" }[m[1]];
    const dw = url.searchParams.get("dw") || "0";
    if (lineOf !== m[2] || !["0", "1", "2"].includes(dw) ||
        [...url.searchParams.keys()].some((k) => k !== "dw")) {
      return jsonResponse(request, { error: "bad request" }, 400);
    }
    return cachedUpstream(request, m[1] + "-tt:" + m[2] + "-" + m[3] + ":" + m[4] + ":dw" + dw,
      "https://ekitan.com/timetable/railway/line-station/" + m[2] + "-" + m[3] + "/" + m[4] + "?dw=" + dw,
      3600 * 1000, { ekitanEntries: true, tableIndex: m[4] === "d2" ? 1 : 0 });
  }
  if (path === "/tobu/timetable") {
    const linkId = url.searchParams.get("linkId") || "";
    const nodeId = url.searchParams.get("nodeId") || "";
    const updown = url.searchParams.get("updown") || "";
    const dw = url.searchParams.get("dw") || "0";
    if (!/^[0-9]{8}$/.test(linkId) || !/^[0-9]{8}$/.test(nodeId) ||
        !["0", "1"].includes(updown) || !["0", "1", "2"].includes(dw) ||
        [...url.searchParams.keys()].some((k) => !["linkId", "nodeId", "updown", "dw"].includes(k))) {
      return jsonResponse(request, { error: "bad request" }, 400);
    }
    const upstream = "https://transfer-internal.navitime.biz/tobu/pc/diagram/BusDiagram?linkId=" +
      linkId + "&nodeId=" + nodeId + "&updown=" + updown;
    return cachedUpstream(request, "tobu-tt:" + linkId + ":" + nodeId + ":" + updown + ":" + dw,
      upstream, 3600 * 1000, { htmlText: true, dw });
  }
  if (path === "/jr/routes") {
    const fromName = url.searchParams.get("fromName") || "";
    const toName = url.searchParams.get("toName") || "";
    const validName = (v) => v.length >= 1 && v.length <= 20 && !/[\u0000-\u001f]/.test(v);
    if (!validName(fromName) || !validName(toName) || fromName === toName ||
        [...url.searchParams.keys()].some((k) => k !== "fromName" && k !== "toName")) {
      return jsonResponse(request, { error: "bad request" }, 400);
    }
    const now = new Date(Date.now() + 9 * 3600 * 1000);
    const date = now.toISOString().slice(0, 10).replace(/-/g, "");
    const time = now.toISOString().slice(11, 16).replace(":", "");
    const q = new URLSearchParams({
      from: fromName, to: toName, fromName, toName,
      fromType: "station", toType: "station", date, time,
      departureOrArrival: "0", departureOrArrivalForPriority: "0",
      hashedUserId: "", useValOpStatus: "true", useRealtime: "true",
      shinkansen: "false", expressTrain: "true", normalbus: "false",
      expressbus: "false", plane: "false", ship: "false", taxi: "false",
      shareCycle: "false", fare: "0", transferTime: "0",
    });
    return cachedUpstream(request, "jr-routes:" + fromName + ">" + toName + ":" + date + time,
      JR_COM + "/mix/routes/realtime?" + q.toString(), 60 * 1000,
      { headers: JR_APP_HEADERS });
  }
  return jsonResponse(request, { error: "not allowed" }, 404);
}

/* ===== 他地域事業者（2026-12-21 公式Web経路を実測して追加） =====
   JR西日本「どこトレ」/ JR北海道 / 京阪: 公式JSON（認証不要・CORSなし）を中継。
   名鉄 / 近鉄: 公式走行位置ページのサーバーレンダリングHTMLを解析してJSON化
   （東武方式）。ページが大きいため短キャッシュで上流負荷を抑える。
   /probe/* は403組（JR東海・JR九州・Osaka Metro）とJR四国の
   Worker egress からの疎通確認用。ステータスと先頭断片だけを返し、
   本体は中継しない。疎通が確認できたら正式ルートに置き換える。 */
const JRWEST_LINES = ["ako","bantan","fukuchiyama","gakkentoshi","hanwahagoromo",
  "hokurikubiwako","kansai","kansaiairport","kinokuni","kobesanyo","kosei","kusatsu",
  "kyoto","maizuru","manyomahoroba","nara","osakahigashi","osakaloop","sagano",
  "sanin1","sanin2","takarazuka","tozai","wakayama1","wakayama2","yamatoji","yumesaki",
  "hokuriku","ako2","fukuen1","hakubi1","sanyo1","setoohashi","tsuyama","unominato",
  "geibi1","kabe","kure","sanyo2","sanyo3","yamaguchi","hakubi2","imbi1","sanin3","sanin4"];
const JRWEST_AREAS = ["kinki","hokuriku","okayama","hiroshima","sanin"];
async function handleJrWest(request, url) {
  let m = url.pathname.match(/^\/jrwest\/line\/([a-z0-9]+)$/);
  if (m && JRWEST_LINES.includes(m[1])) {
    return relayJson(request, "jrwest:line:" + m[1],
      "https://www.train-guide.westjr.co.jp/api/v3/" + m[1] + ".json", 15 * 1000);
  }
  m = url.pathname.match(/^\/jrwest\/traffic\/([a-z]+)$/);
  if (m && JRWEST_AREAS.includes(m[1])) {
    return relayJson(request, "jrwest:traffic:" + m[1],
      "https://www.train-guide.westjr.co.jp/api/v3/area_" + m[1] + "_trafficinfo.json",
      60 * 1000);
  }
  return jsonResponse(request, { error: "not allowed" }, 404);
}

const JRH_ROSEN = ["01","02","03","04","05","06","07","08","09","10","11","12","13","14","15"];
/* daiya がJSONを返す線区コードのみ許可（他はHTMLエラーが返る。2026-12-21実測） */
const JRH_SENKU = ["00","02","05","06","07","09","10","11","12","13","14","15","17","19"];
const jrhDaiyaCache = new Map(); // senku -> {at, trains}
async function handleJrHokkaido(request, url) {
  let m = url.pathname.match(/^\/jrhokkaido\/line\/(\d{2})$/);
  if (m && JRH_ROSEN.includes(m[1])) {
    return relayJson(request, "jrh:line:" + m[1],
      "https://www3.jrhokkaido.co.jp/trainlocation/json/location/now/location_" + m[1] + "_now.json",
      15 * 1000);
  }
  m = url.pathname.match(/^\/jrhokkaido\/daiya\/(\d{2})$/);
  if (m && JRH_SENKU.includes(m[1])) {
    return relayJson(request, "jrh:daiya:" + m[1],
      "https://www3.jrhokkaido.co.jp/webunkou/json/daiya/daiya_" + m[1] + ".json",
      3600 * 1000);
  }
  if (url.pathname === "/jrhokkaido/departures") {
    /* 発車案内補完: 全線区ダイヤ（14本）をWorker側で並行取得・1時間キャッシュし、
       対象駅停車分だけ返す（ブラウザから14本引くと接続数制限で初回描画が遅れるため） */
    const station = url.searchParams.get("station") || "";
    if (!/^[0-9A-Za-z]{1,8}$/.test(station)) {
      return jsonResponse(request, { error: "bad station" }, 400);
    }
    const all = await Promise.all(JRH_SENKU.map(async (senku) => {
      const hit = jrhDaiyaCache.get(senku);
      if (hit && Date.now() - hit.at < 3600 * 1000) return hit.trains;
      try {
        const up = await fetch("https://www3.jrhokkaido.co.jp/webunkou/json/daiya/daiya_" + senku + ".json",
          { headers: { "User-Agent": "Mozilla/5.0" } });
        const data = JSON.parse((await up.text()).replace(/^\uFEFF/, ""));
        const trains = (data.today || []).map((tr) => ({ ...tr, _senku: senku }));
        jrhDaiyaCache.set(senku, { at: Date.now(), trains });
        return trains;
      } catch (e) { return []; }
    }));
    const departures = [];
    for (const daiya of all) for (const tr of daiya) {
      const stops = tr.stations || [];
      const i = stops.findIndex((x) => String(x.key) === station);
      if (i < 0 || i === stops.length - 1) continue;
      /* name は「普通列車」「エアポート１０号」「すずらん１号」等の列車名。
         全件特急にせず種別へ写像する */
      const nm = String(tr.name || "");
      const type = /^普通列車/.test(nm) ? "普通"
        : /エアポート|はこだてライナー|ニセコライナー|ホームライナー|なよろ|きたみ|しれとこ摩周/.test(nm) ? "快速"
        : /はやぶさ|はやて/.test(nm) ? "北海道新幹線"
        : nm ? "特急" : "普通";
      departures.push({ time: String(stops[i].time || "").slice(0, 5),
        destKey: tr.shuEkiKey || "", no: String(tr.cbango || ""), start: i === 0,
        senku: tr._senku || "", type,
        nickname: /^(普通列車|エアポート)/.test(nm) ? "" : nm,
        afterKeys: stops.slice(i + 1).map((x) => String(x.key)),
        cars: tr.ryosu || null });
    }
    departures.sort((a, b) => a.time.localeCompare(b.time));
    return jsonResponse(request, { departures });
  }
  if (url.pathname === "/jrhokkaido/rosen") {
    return relayJson(request, "jrh:rosen",
      "https://www3.jrhokkaido.co.jp/trainlocation/json/rosen/now/rosen_now.json", 60 * 1000);
  }
  return jsonResponse(request, { error: "not allowed" }, 404);
}

/* 京阪: 在線は trainPositionList.json、停車駅時刻は startTimeList.json（約3.9MB）。
   ダイヤはWorkerで1時間キャッシュし、列車単位・駅単位に切り出して返す
   （フロントへ3.9MBを流さない）。 */
let keihanStartCache = null; // {at, byWdf: Map, trains: []}
async function keihanStartList() {
  if (keihanStartCache && Date.now() - keihanStartCache.at < 3600 * 1000) {
    return keihanStartCache;
  }
  const upstream = await fetch("https://www.keihan.co.jp/zaisen-up/startTimeList.json",
    { headers: { "Accept": "application/json", "User-Agent": "Mozilla/5.0" } });
  if (!upstream.ok) throw new Error("keihan startTimeList " + upstream.status);
  const data = await upstream.json();
  const byWdf = new Map();
  const trains = [];
  for (const t of data.TrainInfo || []) {
    const stops = (t.diaStationInfoObjects || []).map((s) => ({
      num: "KH" + String(s.stationNumber).slice(0, 2),
      name: s.stationNameJp, time: s.stationDepTime,
    }));
    const rec = { wdf: String(t.wdfBlockNo), type: t.trainTypeNameJp || t.trainType || "", stops };
    byWdf.set(rec.wdf, rec);
    trains.push(rec);
  }
  keihanStartCache = { at: Date.now(), byWdf, trains };
  return keihanStartCache;
}
async function handleKeihan(request, url) {
  if (url.pathname === "/keihan/position") {
    return relayJson(request, "keihan:position",
      "https://www.keihan.co.jp/zaisen-up/trainPositionList.json", 15 * 1000);
  }
  if (url.pathname === "/keihan/stops") {
    const wdf = url.searchParams.get("wdf") || "";
    if (!/^[0-9]{1,12}$/.test(wdf)) {
      return jsonResponse(request, { error: "bad request" }, 400);
    }
    const { byWdf } = await keihanStartList();
    const rec = byWdf.get(wdf);
    return jsonResponse(request, rec ? { stops: rec.stops } : { stops: [] }, 200,
      { "Cache-Control": "public, max-age=600" });
  }
  if (url.pathname === "/keihan/departures") {
    const station = url.searchParams.get("station") || "";
    if (!/^KH\d{2}$/.test(station)) {
      return jsonResponse(request, { error: "bad request" }, 400);
    }
    const { trains } = await keihanStartList();
    const out = [];
    const validT = (t) => {
      const m = String(t || "").match(/^(\d{2}):(\d{2})$/);
      return !!m && +m[1] <= 27 && +m[2] <= 59;
    };
    for (const t of trains) {
      /* 99:99 は通過・信号場の時刻。寝屋川信号場は駅として扱わない */
      const stops = t.stops.filter((s) => !/信号場$/.test(s.name || ""));
      const i = stops.findIndex((s) => s.num === station && validT(s.time));
      if (i < 0 || i === stops.length - 1) continue;
      const dest = stops[stops.length - 1];
      if (!dest || /信号場$/.test(dest.name || "")) continue;
      const destNo = +dest.num.slice(2);
      /* 方向: 中之島・交野・宇治方面は下り、本線は番号が増える向きが出町柳方面（上り） */
      const up = destNo >= 51 ? false : destNo > +station.slice(2);
      out.push({ time: stops[i].time, dest: dest.name, destNum: dest.num, up, wdf: t.wdf, type: t.type || "" });
    }
    out.sort((a, b) => a.time.localeCompare(b.time));
    return jsonResponse(request, { departures: out }, 200,
      { "Cache-Control": "public, max-age=600" });
  }
  return jsonResponse(request, { error: "not allowed" }, 404);
}

/* 名鉄: 公式走行位置ページHTML。列車ポップアップ（日本語版）から
   種別・行先・残り停車駅時刻を、列車アイコンから遅延（+N分）を取る。
   ポップアップid: tm{dir}{駅コード4桁}{sub}=駅停車 /
   tm{dir}{駅コード4桁}{駅コード4桁}{sub}=駅間。dir2=ページ先頭駅方面。
   列番・両数はページに無い。 */
const MEITETSU_CODES = ["NH","TK","GN1","GN2","MU","MY","TT","TA","CH","KC1","KC2",
  "TB","BS1","BS2","TH","IY","HM","KM","KG","ST"];
const meitetsuCache = new Map(); // code -> {at, body}
function parseMeitetsu(html) {
  const timeM = html.match(/(\d{2}):(\d{2})\s*現在/);
  const delays = {};
  const slotRe = /id="ContentPlaceHolder1_(tm\d+)"/g;
  let sm;
  while ((sm = slotRe.exec(html))) {
    const seg = html.slice(sm.index, sm.index + 800);
    const dm = seg.match(/chienTime(?:Up|Down)Number">\+(\d+)</);
    if (dm) delays[sm[1]] = +dm[1];
  }
  const trains = [];
  const popRe = /<span id="(tm([12])(\d+))" class="PopupDiv PopupTrainInformation">/g;
  const pops = [];
  let pm;
  while ((pm = popRe.exec(html))) pops.push({ id: pm[1], dir: pm[2], rest: pm[3], at: pm.index });
  for (let i = 0; i < pops.length; i++) {
    let seg = html.slice(pops[i].at, i + 1 < pops.length ? pops[i + 1].at : html.length);
    if (!seg.includes("列車情報")) continue; // 英語版ポップアップを除外
    /* 日本語ポップアップの後に英語版ポップアップが続くページでは、
       次の日本語ポップアップまでの区間に英語版の停車駅表も入る。
       英語版の開始位置で切り捨てないと停車駅が日英重複する。 */
    const enAt = seg.search(/Train Information|PopupTrainInformationEn|PopupDiv[^"]*_en|id="tm\d+_en"/);
    if (enAt > 0) seg = seg.slice(0, enAt);
    const typeM = seg.match(/TypeCellDiv ([A-Za-z]+)"><span>([^<]+)<\/span>/);
    const destM = seg.match(/DestinationCell[\s\S]*?ico_station_([a-z]{2})(\d{2})\.svg[^>]*><span>([^<]+?)\s*行<\/span>/);
    if (!typeM || !destM) continue;
    const stops = [];
    const stopRe = /StopStNumCell"><img src="[^"]*ico_station_([a-z]{2})(\d{2})\.svg"[^>]*><\/td>\s*<td class="StopStCell"><span>([^<]+)<\/span><\/td>\s*<td class="ArrTimeCell">(?:<span>([^<]*)<\/span>)?<\/td>\s*<td class="DepTimeCell">(?:<span>([^<]*)<\/span>)?<\/td>/g;
    let stm;
    const seenStop = new Set();
    while ((stm = stopRe.exec(seg))) {
      const stop = { num: stm[1].toUpperCase() + stm[2], name: stm[3].trim(),
        arr: (stm[4] || "").trim(), dep: (stm[5] || "").trim() };
      /* 英語版の行（ASCIIのみの駅名）と同一記号・時刻の重複を除く */
      if (/[A-Za-z]/.test(stop.name) && !/[\u3040-\u30ff\u4e00-\u9fff]/.test(stop.name)) continue;
      const k = stop.num + "|" + stop.arr + "|" + stop.dep;
      if (seenStop.has(k)) continue;
      seenStop.add(k);
      stops.push(stop);
    }
    const rest = pops[i].rest;
    let from = "", to = "";
    if (rest.length === 9) { from = rest.slice(0, 4); to = rest.slice(4, 8); }
    else if (rest.length === 5) { from = rest.slice(0, 4); }
    else continue;
    const routeM = seg.match(/class="Route">[\s\S]*?<span>([^<]+)<\/span>/);
    trains.push({ dir: +pops[i].dir, from, to, type: typeM[2].trim(),
      typeClass: typeM[1], dest: destM[3].trim(),
      destNum: destM[1].toUpperCase() + destM[2],
      delay: delays[pops[i].id] || 0, route: routeM ? routeM[1].trim() : "", stops });
  }
  return { time: timeM ? timeM[1] + ":" + timeM[2] : "", trains };
}
async function handleMeitetsu(request, url) {
  const m = url.pathname.match(/^\/meitetsu\/line\/([A-Z0-9]+)$/);
  if (!m || !MEITETSU_CODES.includes(m[1])) {
    return jsonResponse(request, { error: "not allowed" }, 404);
  }
  const code = m[1];
  const cached = meitetsuCache.get(code);
  if (cached && Date.now() - cached.at < 20 * 1000) {
    return jsonResponse(request, cached.body, 200, { "Cache-Control": "public, max-age=20" });
  }
  const upstream = await fetch(
    "https://top.meitetsu.co.jp/trainlocation/TrainRunningPosition" + code + ".aspx",
    { headers: { "User-Agent": "Mozilla/5.0" } });
  if (!upstream.ok) return jsonResponse(request, { error: "upstream " + upstream.status }, 502);
  const body = JSON.stringify(parseMeitetsu(await upstream.text()));
  meitetsuCache.set(code, { at: Date.now(), body });
  return jsonResponse(request, body, 200, { "Cache-Control": "public, max-age=20" });
}

/* 近鉄: 公式アプリ版走行位置ページHTML（LocationHtml）。
   trainparts の data-y が行（駅=偶数行、駅間=奇数行。Web版 cell=y-1）、
   列車詳細モーダルに種別・行先【ナンバリング】・列車番号・両数・遅延、
   停車駅ご案内 iframe の data-src に停車駅APIのパラメータが入る。
   2026-12-21 実取得で確認。アプリ版が取れない場合はWeb版へフォールバック。 */
const kintetsuCache = new Map(); // code -> {at, body}
function parseKintetsu(html) {
  const timeM = html.match(/(\d{4}\/\d{2}\/\d{2}\s+\d{2}:\d{2})/);
  const trains = [];
  const cellRe = /<div class="cell-(\d+) [^"]*"(?: data-stationcode="\d+")?>/g;
  const cells = [];
  let cm;
  while ((cm = cellRe.exec(html))) cells.push({ n: +cm[1], at: cm.index });
  for (let i = 0; i < cells.length; i++) {
    const seg = html.slice(cells[i].at, i + 1 < cells.length ? cells[i + 1].at : html.length);
    const infoRe = /train-info-(up|down)">([\s\S]*?)(?=train-info-(?:up|down)">|$)/g;
    let im;
    while ((im = infoRe.exec(seg))) {
      const body = im[2];
      const destM = body.match(/train-destination-text[^>]*>([^<]+)</);
      const delayM = body.match(/delay-time">(\d+)</);
      const imgM = body.match(/src="img\/((?:tr|ex)_[rl]_[A-Za-z0-9]+)\.png"/);
      if (!destM || !imgM) continue;
      trains.push({ cell: cells[i].n, up: im[1] === "up", dest: destM[1].trim(),
        delaySec: delayM ? +delayM[1] : 0, typeImg: imgM[1] });
    }
  }
  return { time: timeM ? timeM[1] : "", trains };
}
function parseKintetsuApp(html) {
  const timeM = html.match(/(\d{4}\/\d{2}\/\d{2}\s+\d{2}:\d{2})/);
  const trains = [];
  const partRe = /<span class="trainparts" data-x="(\d+)" data-y="(\d+)">([\s\S]*?)<div class="modal-content"/g;
  let pm;
  while ((pm = partRe.exec(html))) {
    const y = +pm[2];
    const rest = html.slice(pm.index, pm.index + 6000);
    const typeM = rest.match(/class="traintype[^"]*">([^<]+)<\/span>\s*<span class="station">\s*([^<]+?)\s*<\/span>([\s\S]*?)<\/p>/);
    if (!typeM) continue;
    const destRaw = typeM[2].trim();
    const destM = destRaw.match(/^(.+?)【([A-Za-z0-9]+)】$/);
    const tail = typeM[3] || "";
    const noM = tail.match(/class="rightbox trainno">([^<]+)</);
    const carsM = tail.match(/(\d+)両編成/);
    const delayM = rest.match(/遅れ：(\d+)分/);
    const stopM = rest.match(/data-src="\.\/stopinfo\/stopinfo\.html\?([^"]+)"/);
    let stopParams = null, nickname = "";
    if (stopM) {
      const q = new URLSearchParams(stopM[1].replace(/&amp;/g, "&"));
      stopParams = {};
      for (const k of ["region","kind","direction","line","position","dest","trainNo","delay","createdTime","type"])
        stopParams[k] = q.get(k) || "";
      nickname = stopParams.type || "";
    }
    trains.push({
      cell: y - 1,
      up: stopParams ? stopParams.direction === "1" : +pm[1] >= 4,
      dest: destM ? destM[1] : destRaw,
      destNum: destM ? destM[2] : "",
      type: typeM[1].trim(),
      no: noM ? noM[1].trim() : "",
      cars: carsM ? +carsM[1] : null,
      nickname,
      delaySec: delayM ? +delayM[1] * 60 : 0,
      typeImg: "",
      stopParams,
    });
  }
  /* 併結列車は同一セルに複数モーダルが出るため列番+セル+行先で一本化
     （愛称付きを優先） */
  const byKey = new Map();
  for (const t of trains) {
    const k = t.no + "|" + t.cell + "|" + t.dest;
    const prev = byKey.get(k);
    if (!prev || (!prev.nickname && t.nickname)) byKey.set(k, t);
  }
  return { time: timeM ? timeM[1] : "", trains: [...byKey.values()] };
}
async function handleKintetsu(request, url) {
  if (url.pathname === "/kintetsu/stops") {
    /* 停車駅ご案内API中継。パラメータは公式ページ生成値をそのまま渡す。
       2026-12-21 時点で検証環境からは上流403のため、実応答は未確認。
       失敗時はフロントが停車駅なし表示へ落とす。 */
    const q = new URLSearchParams();
    for (const k of ["region","kind","direction","line","position","dest","trainNo","delay","createdTime","type"]) {
      const v = url.searchParams.get(k) || "";
      if (!/^[0-9A-Za-z\u3040-\u30ff\u3400-\u9fffー・]{0,40}$/.test(v))
        return jsonResponse(request, { error: "bad request" }, 400);
      q.set(k, v);
    }
    q.set("innerLink", "true");
    const upstream = await fetch(
      "https://wdoghdpymc.execute-api.ap-northeast-3.amazonaws.com/prod/is-stopinfo/app/stop-stations-1?" + q,
      { headers: { "User-Agent": "Mozilla/5.0",
        "Referer": "https://tid.kintetsu.co.jp/LocationHtml/stopinfo/stopinfo.html",
        "Origin": "https://tid.kintetsu.co.jp",
        "Content-Type": "application/json" } });
    const body = await upstream.text();
    return jsonResponse(request, body, upstream.status,
      { "Cache-Control": "public, max-age=20" });
  }
  const m = url.pathname.match(/^\/kintetsu\/line\/(\d{2})$/);
  if (!m || +m[1] < 1 || +m[1] > 20) {
    return jsonResponse(request, { error: "not allowed" }, 404);
  }
  const code = m[1];
  const cached = kintetsuCache.get(code);
  if (cached && Date.now() - cached.at < 20 * 1000) {
    return jsonResponse(request, cached.body, 200, { "Cache-Control": "public, max-age=20" });
  }
  let parsed = null;
  try {
    const app = await fetch(
      "https://tid.kintetsu.co.jp/LocationHtml/trainlocationinfo" + code + ".html?innerLink=true",
      { headers: { "User-Agent": "Mozilla/5.0" } });
    if (app.ok) {
      const p = parseKintetsuApp(await app.text());
      if (p.trains.length) parsed = p;
    }
  } catch (e) { /* Web版へフォールバック */ }
  if (!parsed) {
    const upstream = await fetch(
      "https://tid.kintetsu.co.jp/LocationWeb/trainlocationinfoweb" + code + ".html",
      { headers: { "User-Agent": "Mozilla/5.0" } });
    if (!upstream.ok) return jsonResponse(request, { error: "upstream " + upstream.status }, 502);
    parsed = parseKintetsu(await upstream.text());
  }
  const body = JSON.stringify(parsed);
  kintetsuCache.set(code, { at: Date.now(), body });
  return jsonResponse(request, body, 200, { "Cache-Control": "public, max-age=20" });
}

/* Osaka Metro（e METRO）: 列車走行位置・運行情報。
   上流は X-Api-Key 必須（公式Webバンドル同梱の公開クライアントキー）。
   キー実値はコードに書かず env.OSAKAMETRO_API_KEY（Workerシークレット）
   からのみ読む。未設定時は 503 を返し、フロントは公式リンク付き
   エラー表示になる（2026-12-21 全9路線 route_code=1..9 で200実測）。 */
async function handleOsakaMetro(request, env, url) {
  const m = url.pathname.match(/^\/osakametro\/(line|operation)\/([1-9])$/);
  if (!m) return jsonResponse(request, { error: "not allowed" }, 404);
  const apiKey = env && env.OSAKAMETRO_API_KEY;
  if (!apiKey) {
    return jsonResponse(request,
      { error: "osakametro not configured" }, 503,
      { "Cache-Control": "no-store" });
  }
  const kind = m[1] === "line" ? "trainlocation" : "operationinfo";
  const cacheMs = m[1] === "line" ? 15 * 1000 : 60 * 1000;
  const cacheKey = "osakametro:" + kind + ":" + m[2];
  const cached = relayCache.get(cacheKey);
  if (cached && Date.now() - cached.at < cacheMs) {
    return jsonResponse(request, cached.body, cached.status,
      { "Cache-Control": "public, max-age=" + Math.floor(cacheMs / 1000) });
  }
  const upstream = await fetch(
    "https://api.mobility-operation-info.emetro-app.osakametro.co.jp" +
    "/app/api/v1/" + kind + "?route_code=" + m[2],
    { headers: { "Accept": "application/json", "Accept-Language": "ja",
        "User-Agent": "Mozilla/5.0", "X-Api-Key": apiKey } });
  const body = await upstream.text();
  if (upstream.ok) {
    relayCache.set(cacheKey, { at: Date.now(), body, status: upstream.status });
  }
  return jsonResponse(request, body, upstream.status,
    { "Cache-Control": "public, max-age=" + Math.floor(cacheMs / 1000) });
}

/* ===== 西鉄・JR東海・JR四国（2026-12-21 実測） =====
   西鉄: busnavi-railway.nnr.co.jp/tenjin_omuta/tenjin-omuta.json（在線）と
     stopStation.json（停車駅パターン）。認証不要。貝塚線は対象外。
   JR東海: traininfo.jr-central.co.jp/zairaisen/data/zaisenichi.json（在線）と
     kobetsujikoku.json（個別列車時刻表・約23MB、Workerで1時間キャッシュして
     列車キー/駅単位に切り出す）。認証不要。Akamaiが断続的に403を返すため
     ブラウザ相当ヘッダ＋最大3回リトライ。
   JR四国: train.jr-shikoku.co.jp/g?arg1=train&arg2=train（在線、Referer必須）と
     g?arg1=station&arg2=traintimeinfo&arg3=dia（全列車時刻表、1時間キャッシュ）。
     認証不要。行先は時刻表の終着駅で補完する。 */
const WEST_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/131.0 Safari/537.36";
async function westFetchJson(url, headers, retries = 1) {
  let lastErr = null;
  for (let i = 0; i < retries; i++) {
    try {
      const res = await fetch(url, { headers });
      const text = await res.text();
      if (!res.ok) throw new Error("upstream " + res.status);
      return JSON.parse(text.replace(/^\uFEFF/, ""));
    } catch (e) {
      lastErr = e;
      if (i + 1 < retries) await new Promise((r) => setTimeout(r, 600));
    }
  }
  throw lastErr || new Error("upstream error");
}

/* --- 西鉄 --- */
let nishitetsuCache = { at: 0, body: null };
async function handleNishitetsu(request, url) {
  if (url.pathname === "/nishitetsu/position") {
    if (nishitetsuCache.body && Date.now() - nishitetsuCache.at < 15 * 1000) {
      return jsonResponse(request, nishitetsuCache.body, 200,
        { "Cache-Control": "public, max-age=15" });
    }
    const bust = Date.now();
    const [pos, stops] = await Promise.all([
      westFetchJson("https://busnavi-railway.nnr.co.jp/tenjin_omuta/tenjin-omuta.json?" + bust,
        { "User-Agent": WEST_UA, "Referer": "https://busnavi-railway.nnr.co.jp/tenjin_omuta/" }),
      westFetchJson("https://busnavi-railway.nnr.co.jp/tenjin_omuta/stopStation.json?" + bust,
        { "User-Agent": WEST_UA, "Referer": "https://busnavi-railway.nnr.co.jp/tenjin_omuta/" }),
    ]);
    const patterns = {};
    for (const p of stops.stopStationInfo || []) {
      patterns[p.infoType] = (p.stopStationInfoObjects || []).map((s) => ({
        stationName: s.stationName, stationNumber: s.stationNumber,
      }));
    }
    const body = JSON.stringify({
      time: pos.fileCreatedTime || "",
      locationObjects: pos.locationObjects || [],
      stopPatterns: patterns,
    });
    nishitetsuCache = { at: Date.now(), body };
    return jsonResponse(request, body, 200, { "Cache-Control": "public, max-age=15" });
  }
  return jsonResponse(request, { error: "not allowed" }, 404);
}

/* --- JR東海 --- */
const JRC_BASE = "https://traininfo.jr-central.co.jp/zairaisen/";
const JRC_HEADERS = {
  "User-Agent": WEST_UA, "Accept": "application/json",
  "Referer": JRC_BASE, "Accept-Language": "ja,en;q=0.8",
};
/* 在線の linename（日本語）→ 線区コード。特急愛称画面・新幹線は除外 */
const JRC_LINE_BY_NAME = {
  "東海道線(熱海～豊橋)": "050010", "東海道線(豊橋～米原)": "050020",
  "中央線": "050030", "関西線": "050040", "紀勢線": "050050",
  "高山線": "050060", "武豊線": "050070", "飯田線": "050080",
  "太多線": "050090", "御殿場線": "050100", "身延線": "050110",
  "参宮線": "050120", "名松線": "050130", "美濃赤坂線": "050240",
  "伊勢鉄道": "350010",
};
function jrcJa(arr) {
  if (!Array.isArray(arr)) return "";
  const ja = arr.find((x) => x && x.lang === "ja");
  return ja ? ja.name || "" : (arr[0] && arr[0].name) || "";
}
let jrCentralPosCache = { at: 0, body: null };
let jrCentralTtCache = { at: 0, byKey: null, trains: null };
async function jrCentralTimetable() {
  if (jrCentralTtCache.byKey && Date.now() - jrCentralTtCache.at < 3600 * 1000) {
    return jrCentralTtCache;
  }
  const data = await westFetchJson(JRC_BASE + "data/kobetsujikoku.json", JRC_HEADERS, 3);
  const byKey = new Map();
  const trains = [];
  for (const t of data.train_info || []) {
    const stops = (t.timetable || []).map((s) => ({
      name: jrcJa(s.station), line: s.run_line || "",
      arr: s.arrivalTime1 || "", dep: s.departureTime1 || "",
      passing: s.stopthroughkbn === "0",
    })).filter((s) => s.name);
    const rec = {
      key: t.train_identification_key || "", no: t.trainnumber || "",
      type: jrcJa(t.traintype), nickname: jrcJa(t.nickname),
      dir: t.direction_kbn, dest: jrcJa(t.terminalStation),
      dest2: jrcJa(t.terminalStation2), stops,
    };
    if (rec.key) byKey.set(rec.key, rec);
    trains.push(rec);
  }
  jrCentralTtCache = { at: Date.now(), byKey, trains };
  return jrCentralTtCache;
}
function jrcTime(hhmm) {
  const s = String(hhmm || "");
  return /^\d{3,4}$/.test(s) ? s.padStart(4, "0").slice(0, 2) + ":" + s.padStart(4, "0").slice(2) : "";
}
async function handleJrCentral(request, url) {
  if (url.pathname === "/jrcentral/position") {
    if (jrCentralPosCache.body && Date.now() - jrCentralPosCache.at < 15 * 1000) {
      return jsonResponse(request, jrCentralPosCache.body, 200,
        { "Cache-Control": "public, max-age=15" });
    }
    const data = await westFetchJson(JRC_BASE + "data/zaisenichi.json", JRC_HEADERS, 3);
    const trains = [];
    for (const t of data.train_info || []) {
      const line = JRC_LINE_BY_NAME[jrcJa(t.linename)];
      if (!line || !t.locationRow) continue;
      trains.push({
        line, key: t.train_identification_key || "", no: t.trainnumber || "",
        type: jrcJa(t.traintype), nickname: jrcJa(t.nickname),
        nicknameNo: t.nickname_no || "", dest: jrcJa(t.tostation),
        dest2: jrcJa(t.tostation2), delay: t.delay_lin || "0",
        row: t.locationRow, col: t.locationCol, pos: t.position,
      });
    }
    const body = JSON.stringify({ time: data.create_time || "", trains });
    jrCentralPosCache = { at: Date.now(), body };
    return jsonResponse(request, body, 200, { "Cache-Control": "public, max-age=15" });
  }
  if (url.pathname === "/jrcentral/stops") {
    const key = url.searchParams.get("key") || "";
    if (!/^[0-9A-Za-z]{1,40}$/.test(key)) {
      return jsonResponse(request, { error: "bad request" }, 400);
    }
    const { byKey } = await jrCentralTimetable();
    const rec = byKey.get(key);
    const stops = rec ? rec.stops.map((s) => ({
      name: s.name, line: s.line, passing: s.passing,
      time: jrcTime(s.dep || s.arr), plan: jrcTime(s.dep || s.arr),
    })) : [];
    return jsonResponse(request, { stops }, 200,
      { "Cache-Control": "public, max-age=600" });
  }
  if (url.pathname === "/jrcentral/departures") {
    const station = url.searchParams.get("station") || "";
    const line = url.searchParams.get("line") || "";
    const dir = url.searchParams.get("dir") || "";
    if (!station || station.length > 30 || !/^\d{6}$/.test(line) ||
        !["up", "down"].includes(dir)) {
      return jsonResponse(request, { error: "bad request" }, 400);
    }
    const { trains } = await jrCentralTimetable();
    const out = [];
    for (const t of trains) {
      if ((t.dir === "0") !== (dir === "up")) continue;
      const i = t.stops.findIndex((s) => s.name === station && s.line === line &&
        !s.passing && s.dep);
      if (i < 0 || i === t.stops.length - 1) continue;
      out.push({
        time: jrcTime(t.stops[i].dep), type: t.type || "普通",
        nickname: t.nickname || "",
        dest: (t.dest2 === "他" && String(t.nickname || "").includes("サンライズ")
          && (t.dest === "高松" || t.dest === "琴平"))
          ? t.dest + "・出雲市"
          : (t.dest2 ? t.dest + "・" + t.dest2 : t.dest),
        no: t.no, key: t.key || "", platform: "", fromName: i === 0 ? "__START__" : "",
      });
    }
    out.sort((a, b) => a.time.localeCompare(b.time));
    return jsonResponse(request, { departures: out }, 200,
      { "Cache-Control": "public, max-age=600" });
  }
  return jsonResponse(request, { error: "not allowed" }, 404);
}


/* --- 東海道・山陽新幹線（JR東海公式JSON中継） ---
   traininfo.jr-central.co.jp/shinkansen/var/train_info/*.json
   東京〜博多の列車位置・発車順序・個別列車時刻・運休/運行情報。
   CORSが無いため中継する。ファイル名は許可リスト形式のみ。 */
const SHINKANSEN_BASE = "https://traininfo.jr-central.co.jp/shinkansen/var/train_info/";
async function handleShinkansen(request, url) {
  const file = url.searchParams.get("file") || "";
  const ok = file === "train_location_info" || file === "service_status" ||
    /^departure_info(_sot)?_\d{1,2}_[12]$/.test(file) ||
    /^train_info_\d{1,3}_\d{1,4}$/.test(file);
  if (url.pathname !== "/shinkansen/file" || !ok) {
    return jsonResponse(request, { error: "not allowed" }, 404);
  }
  const data = await westFetchJson(SHINKANSEN_BASE + file + ".json",
    { "User-Agent": WEST_UA, "Accept": "application/json",
      "Referer": "https://traininfo.jr-central.co.jp/shinkansen/pc/ja/ti08.html" }, 2);
  return jsonResponse(request, data, 200,
    { "Cache-Control": "public, max-age=15" });
}

/* --- JR四国 --- */
const JRS_BASE = "https://train.jr-shikoku.co.jp/";
const JRS_HEADERS = {
  "User-Agent": WEST_UA, "Accept": "application/json", "Referer": JRS_BASE,
};
let jrShikokuTtCache = { at: 0, byNo: null };
async function jrShikokuTimetable() {
  if (jrShikokuTtCache.byNo && Date.now() - jrShikokuTtCache.at < 3600 * 1000) {
    return jrShikokuTtCache;
  }
  const data = await westFetchJson(
    JRS_BASE + "g?arg1=station&arg2=traintimeinfo&arg3=dia", JRS_HEADERS, 2);
  const byNo = new Map();
  for (const obj of Array.isArray(data) ? data : []) {
    for (const [no, v] of Object.entries(obj)) {
      const stops = String(v).split("#").filter(Boolean).map((part) => {
        const bits = part.split(",");
        return { name: bits[0] || "", kind: bits[1] || "", time: bits[2] || "" };
      }).filter((s) => s.name);
      if (stops.length) byNo.set(no, stops);
    }
  }
  jrShikokuTtCache = { at: Date.now(), byNo };
  return jrShikokuTtCache;
}
let jrShikokuPosCache = { at: 0, body: null };
/* --- JR東日本「どこトレ」地方線区（公式JSON中継、CORSなし） --- */
const JRDOKO_LINES = ["158","1591","1592","1593","155","156","157","132","127",
  "141","140","143","1422","2031","2032","106","905","133","108","117","900",
  "125","118","112","110","119","121","111","120","123","124","122","113",
  "114","116","115","804","136","134","3001","3002"];
const jrDokoDiaCache = new Map();
async function handleJrDoko(request, url) {
  let m = url.pathname.match(/^\/jrdoko\/trainstatus\/([0-9A-Za-z]+)$/);
  if (m && JRDOKO_LINES.includes(m[1])) {
    return relayJson(request, "jrdoko:" + m[1],
      "https://doko-train.jp/json/trainstatus/" + m[1] + ".json", 15 * 1000);
  }
  /* 駅時刻表（どこトレ公式 diagram/station、全日分。発車補完・最終判定用） */
  m = url.pathname.match(/^\/jrdoko\/station\/([0-9A-Za-z]+)\/(\d{10})_(up|down)$/);
  if (m && JRDOKO_LINES.includes(m[1])) {
    return relayJson(request, "jrdoko-st:" + m[1] + ":" + m[2] + m[3],
      "https://doko-train.jp/json/diagram/station/" + m[1] + "/" + m[2] +
      "_" + m[3] + ".json", 300 * 1000);
  }
  /* 列車別停車駅（diagram/line を線区単位で5分キャッシュし、該当列車だけ返す） */
  m = url.pathname.match(/^\/jrdoko\/train\/([0-9A-Za-z]+)\/([0-9A-Za-z-]+)$/);
  if (m && JRDOKO_LINES.includes(m[1])) {
    const lineId = m[1], trainNo = m[2];
    let dia = jrDokoDiaCache.get(lineId);
    if (!dia || Date.now() - dia.at > 300 * 1000) {
      const upstream = await fetch(
        "https://doko-train.jp/json/diagram/line/" + lineId + ".json",
        { headers: { "Accept": "application/json", "User-Agent": "Mozilla/5.0" } });
      if (!upstream.ok)
        return jsonResponse(request, { error: "upstream " + upstream.status }, 502);
      dia = { at: Date.now(), data: await upstream.json() };
      jrDokoDiaCache.set(lineId, dia);
    }
    const t = (dia.data.DIAGRAM || []).find((x) => String(x.TRAIN_ID) === trainNo);
    if (!t) return jsonResponse(request, { error: "train not found" }, 404);
    const stops = (t.SDL || []).map((x) => ({
      name: x.RLSTC_LNAME || "",
      time: x.STD || x.STA || "",
      plan: x.STD || x.STA || "",
      passing: ![21, 99].includes(Number(x.PASS_CODE)),
    })).filter((x) => x.name);
    return jsonResponse(request, {
      no: String(t.TRAIN_ID), trainType: Number(t.TRAIN_TYPE) || 1,
      expressCode: Number(t.EXPRESS_CODE) || 1,
      nickname: t.TRAIN_NNAME || "",
      dest: t.END_RLSTC_LNAME || "", from: t.START_RLSTC_LNAME || "",
      cars: Number(t.UNIT_INFO) || null, stops,
    }, 200, { "Cache-Control": "public, max-age=300" });
  }
  return jsonResponse(request, { error: "not allowed" }, 404);
}
async function handleJrShikoku(request, url) {
  if (url.pathname === "/jrshikoku/position") {
    if (jrShikokuPosCache.body && Date.now() - jrShikokuPosCache.at < 15 * 1000) {
      return jsonResponse(request, jrShikokuPosCache.body, 200,
        { "Cache-Control": "public, max-age=15" });
    }
    const [data, tt] = await Promise.all([
      westFetchJson(JRS_BASE + "g?arg1=train&arg2=train", JRS_HEADERS, 2),
      jrShikokuTimetable().catch(() => ({ byNo: new Map() })),
    ]);
    const trains = [];
    let time = "";
    for (const t of Array.isArray(data) ? data : []) {
      if (t.GetDateTime) { time = t.GetDateTime; continue; }
      if (!t.TrainNum) continue;
      const stops = tt.byNo.get(String(t.TrainNum)) || [];
      trains.push({
        no: String(t.TrainNum), pos: t.Pos || "", dir: t.Direction,
        type: String(t.Type || "normal").trim(),
        delay: typeof t.delay === "number" ? t.delay : 0,
        line: t.Line || "",
        dest: stops.length ? stops[stops.length - 1].name : "",
      });
    }
    const body = JSON.stringify({ time, trains });
    jrShikokuPosCache = { at: Date.now(), body };
    return jsonResponse(request, body, 200, { "Cache-Control": "public, max-age=15" });
  }
  if (url.pathname === "/jrshikoku/stops") {
    const no = url.searchParams.get("no") || "";
    if (!/^[0-9A-Za-z]{1,12}$/.test(no)) {
      return jsonResponse(request, { error: "bad request" }, 400);
    }
    const { byNo } = await jrShikokuTimetable();
    const stops = (byNo.get(no) || []).map((s) => ({
      name: s.name,
      time: /^\d{1,2}:\d{2}$/.test(s.time) ? s.time.padStart(5, "0") : "",
    }));
    return jsonResponse(request, { stops }, 200,
      { "Cache-Control": "public, max-age=600" });
  }
  if (url.pathname === "/jrshikoku/departures") {
    const station = url.searchParams.get("station") || "";
    if (!station || station.length > 30) {
      return jsonResponse(request, { error: "bad request" }, 400);
    }
    const { byNo } = await jrShikokuTimetable();
    const out = [];
    for (const [no, stops] of byNo) {
      const i = stops.findIndex((s) => s.name === station && s.kind === "発");
      if (i < 0 || i === stops.length - 1) continue;
      out.push({
        time: stops[i].time.padStart(5, "0"), no,
        dest: stops[stops.length - 1].name,
        next: stops[i + 1] ? stops[i + 1].name : "",
        after: stops.slice(i + 1).map((s) => s.name),
        fromName: i === 0 ? "__START__" : "",
      });
    }
    out.sort((a, b) => a.time.localeCompare(b.time));
    return jsonResponse(request, { departures: out }, 200,
      { "Cache-Control": "public, max-age=600" });
  }
  return jsonResponse(request, { error: "not allowed" }, 404);
}


/* ===== 阪急・阪神・南海（2026-12-21 公式アプリ解析・実測） =====
   阪急: cdn.hankyu-app.com/v1/... x-auth-token必須（アプリ同梱の共通値）。
     値はコードに書かず env.HANKYU_AUTH_TOKEN（Workerシークレット）から読む。
     未設定時は503。positions/detail/station/timetable を中継する。
   阪神: apl.hanshin.co.jp/data/traffic_info.json・ikisaki_{3桁}.json（認証なし）。
   南海: external-data.nankaiapp.com/tid/trains.json（認証なし、CORS *だが
     統一のため中継）と api-service.nankaiapp.com/api/v1/diagram/{train,station}
     （認証なし、CORSなし）。
   山陽: unkou.sanyo-railway.co.jp へ到達できなかったため未実装。
     /probe/sanyo でWorker egressからの疎通だけ確認できるようにする。 */
async function relayJsonCached(request, cacheKey, cacheMs, upstreamUrl, headers) {
  const cached = relayCache.get(cacheKey);
  if (cached && Date.now() - cached.at < cacheMs) {
    return jsonResponse(request, cached.body, cached.status,
      { "Cache-Control": "public, max-age=" + Math.floor(cacheMs / 1000) });
  }
  const upstream = await fetch(upstreamUrl, { headers });
  const body = await upstream.text();
  if (upstream.ok) {
    relayCache.set(cacheKey, { at: Date.now(), body, status: upstream.status });
  }
  return jsonResponse(request, body, upstream.status,
    { "Cache-Control": "public, max-age=" + Math.floor(cacheMs / 1000) });
}
async function handleHankyu(request, env, url) {
  const token = env && env.HANKYU_AUTH_TOKEN;
  if (!token) {
    return jsonResponse(request, { error: "hankyu not configured" }, 503,
      { "Cache-Control": "no-store" });
  }
  const headers = { "Accept": "application/json", "User-Agent": "Mozilla/5.0",
    "x-auth-token": token };
  let m = url.pathname.match(/^\/hankyu\/positions\/([1-9]|10)$/);
  if (m) {
    return relayJsonCached(request, "hankyu:positions:" + m[1], 15 * 1000,
      "https://cdn.hankyu-app.com/v1/train/positions/?train_position_line_id=" + m[1],
      headers);
  }
  if (url.pathname === "/hankyu/detail") {
    const line = url.searchParams.get("line") || "";
    const op = url.searchParams.get("op") || "";
    const dest = url.searchParams.get("dest") || "";
    if (!/^([1-9]|10)$/.test(line) || !/^[0-9]{1,8}$/.test(op) ||
        !/^[0-9]{1,6}$/.test(dest) ||
        [...url.searchParams.keys()].some((k) => !["line", "op", "dest"].includes(k))) {
      return jsonResponse(request, { error: "bad request" }, 400);
    }
    return relayJsonCached(request,
      "hankyu:detail:" + line + ":" + op + ":" + dest, 20 * 1000,
      "https://cdn.hankyu-app.com/v1/train/detail/?operation_number=" + op +
      "&train_position_line_id=" + line + "&line_destination_id=" + dest,
      headers);
  }
  m = url.pathname.match(/^\/hankyu\/station\/([0-9]{1,4})(\/timetable)?$/);
  if (m) {
    if (m[2]) {
      const dir = url.searchParams.get("dir") || "";
      if (!/^[0-9]{1,6}$/.test(dir) ||
          [...url.searchParams.keys()].some((k) => k !== "dir")) {
        return jsonResponse(request, { error: "bad request" }, 400);
      }
      return relayJsonCached(request,
        "hankyu:station-tt:" + m[1] + ":" + dir, 20 * 1000,
        "https://cdn.hankyu-app.com/v1/station/" + m[1] +
        "/timetable/?station_line_direction_id=" + dir, headers);
    }
    return relayJsonCached(request, "hankyu:station:" + m[1], 3600 * 1000,
      "https://cdn.hankyu-app.com/v1/station/" + m[1] + "/", headers);
  }
  return jsonResponse(request, { error: "not allowed" }, 404);
}
async function handleHanshin(request, url) {
  const headers = { "Accept": "application/json", "User-Agent": "Mozilla/5.0" };
  if (url.pathname === "/hanshin/traffic") {
    return relayJsonCached(request, "hanshin:traffic", 15 * 1000,
      "https://apl.hanshin.co.jp/data/traffic_info.json", headers);
  }
  const m = url.pathname.match(/^\/hanshin\/ikisaki\/([0-9]{3})$/);
  if (m) {
    return relayJsonCached(request, "hanshin:ikisaki:" + m[1], 20 * 1000,
      "https://apl.hanshin.co.jp/data/ikisaki_" + m[1] + ".json", headers);
  }
  return jsonResponse(request, { error: "not allowed" }, 404);
}
async function handleNankai(request, url) {
  const headers = { "Accept": "application/json", "User-Agent": "Mozilla/5.0" };
  if (url.pathname === "/nankai/trains") {
    return relayJsonCached(request, "nankai:trains", 15 * 1000,
      "https://external-data.nankaiapp.com/tid/trains.json", headers);
  }
  if (url.pathname === "/nankai/diagram/train" ||
      url.pathname === "/nankai/diagram/station") {
    const isTrain = url.pathname.endsWith("/train");
    const spec = isTrain
      ? { dia_kind: /^[12]$/, interface_no: /^[0-9]{1,3}$/,
          base_time: /^[0-9]{2}:[0-9]{2}:[0-9]{2}$/,
          train_number: /^[0-9A-Za-z]{1,8}$/ }
      : { dia_kind: /^[12]$/, interface_no: /^[0-9]{1,3}$/,
          station_id: /^[0-9]{1,4}$/,
          current_time: /^[0-9]{2}:[0-9]{2}:[0-9]{2}$/ };
    const q = new URLSearchParams();
    for (const [key, re] of Object.entries(spec)) {
      const v = url.searchParams.get(key) || "";
      if (!re.test(v)) return jsonResponse(request, { error: "bad request" }, 400);
      q.set(key, v);
    }
    if ([...url.searchParams.keys()].some((k) => !(k in spec))) {
      return jsonResponse(request, { error: "bad request" }, 400);
    }
    /* station は current_time を除いてキャッシュ（全日分が返る） */
    const cacheKey = isTrain
      ? "nankai:diagram-train:" + q.toString()
      : "nankai:diagram-station:" + q.get("dia_kind") + ":" +
        q.get("interface_no") + ":" + q.get("station_id") + ":" +
        q.get("current_time").slice(0, 4);
    return relayJsonCached(request, cacheKey, isTrain ? 20 * 1000 : 120 * 1000,
      "https://api-service.nankaiapp.com/api/v1/diagram/" +
      (isTrain ? "train" : "station") + "?" + q.toString(), headers);
  }
  return jsonResponse(request, { error: "not allowed" }, 404);
}

/* 403組・JR四国の疎通確認用プローブ（本体は中継しない） */
const PROBE_TARGETS = {
  jrcentral: "https://traininfo.jr-central.co.jp/zairaisen/",
  jrkyushu: "https://www.goto-mirai.jrkyushu.co.jp/",
  osakametro: "https://static.mobility-operation-info.emetro-app.osakametro.co.jp/prod/v1/public/trainlocation/trainlocation.json",
  jrshikoku: "https://train.jr-shikoku.co.jp/",
  sanyo: "https://unkou.sanyo-railway.co.jp/app/h1/html/index.html",
};
async function handleProbe(request, url) {
  const m = url.pathname.match(/^\/probe\/([a-z]+)$/);
  if (!m || !PROBE_TARGETS[m[1]]) {
    return jsonResponse(request, { error: "not allowed" }, 404);
  }
  try {
    const upstream = await fetch(PROBE_TARGETS[m[1]],
      { headers: { "User-Agent": "Mozilla/5.0", "Accept": "application/json,text/html" } });
    const body = await upstream.text();
    return jsonResponse(request, {
      target: m[1], status: upstream.status,
      contentType: upstream.headers.get("content-type") || "",
      bytes: body.length, head: body.slice(0, 200),
    }, 200, { "Cache-Control": "no-store" });
  } catch (e) {
    return jsonResponse(request,
      { target: m[1], status: 0, error: String(e && e.message || e) }, 200,
      { "Cache-Control": "no-store" });
  }
}

/* --- バス接近情報（公式バスロケ統合・2026-12-23） ---
   都営バス: ODPT公開API（キー不要・CC BY 4.0）。
   odpt:Bus（車両位置）＋ odpt:BusroutePattern（停留所順序）から
   指定停留所への接近（何個前か）を計算して返す。
   パターンは約3.2MBあるためWorker側で保持・抽出し、クライアントへは
   停留所名一覧と接近リストだけを返す。 */
async function toeiBusPatterns() {
  const cached = relayCache.get("bus:toei:patterns");
  if (cached && Date.now() - cached.at < 6 * 3600 * 1000) return cached.body;
  const upstream = await fetch(
    "https://api-public.odpt.org/api/v4/odpt:BusroutePattern" +
    "?odpt:operator=odpt.Operator:Toei",
    { headers: { "User-Agent": "Mozilla/5.0" } });
  if (!upstream.ok) throw new Error("upstream " + upstream.status);
  const data = await upstream.json();
  const patterns = new Map();
  const stops = new Set();
  for (const p of data || []) {
    const order = (p["odpt:busstopPoleOrder"] || [])
      .slice().sort((a, b) => (a["odpt:index"] || 0) - (b["odpt:index"] || 0))
      .map((s) => ({ id: s["odpt:busstopPole"] || "", name: s["odpt:note"] || "" }));
    for (const s of order) if (s.name) stops.add(s.name);
    patterns.set(p["owl:sameAs"], {
      title: p["dc:title"] || "", order });
  }
  const body = { patterns, stops: [...stops].sort() };
  relayCache.set("bus:toei:patterns", { at: Date.now(), body });
  return body;
}

/* 京王バス: 公共交通オープンデータ（ODPT）のGTFS静的＋GTFSリアルタイム。
   odpt:Bus形式では提供されずGTFS形式のみ。静的zip（約5.8MB）はWorker側で
   展開・索引化して保持し、trip_updateの遅延とvehicleの現在位置を突合する。
   キーは env.ODPT_CONSUMER_KEY（Workerシークレット）からのみ読む。 */
const odptKey = (env) => {
  const k = env && env.ODPT_CONSUMER_KEY;
  if (!k) throw new Error("ODPT key not configured");
  return k;
};
const fwToHw = (t) => String(t || "").replace(/[０-９Ａ-Ｚａ-ｚ－]/g,
  (c) => c === "－" ? "-" : String.fromCharCode(c.charCodeAt(0) - 0xFEE0));
function csvRows(text) {
  const lines = text.split(/\r?\n/);
  const head = lines[0].split(",");
  const out = [];
  for (let i = 1; i < lines.length; i++) {
    if (!lines[i]) continue;
    const cols = [];
    let cur = "", q = false;
    for (const ch of lines[i]) {
      if (ch === '"') q = !q;
      else if (ch === "," && !q) { cols.push(cur); cur = ""; }
      else cur += ch;
    }
    cols.push(cur);
    const row = {};
    head.forEach((h, j) => row[h] = cols[j] || "");
    out.push(row);
  }
  return out;
}
async function unzipTexts(buf, wanted) {
  const view = new DataView(buf);
  const bytes = new Uint8Array(buf);
  const out = {};
  let off = 0;
  while (off + 30 <= bytes.length && view.getUint32(off, true) === 0x04034b50) {
    const method = view.getUint16(off + 8, true);
    const compSize = view.getUint32(off + 18, true);
    const nameLen = view.getUint16(off + 26, true);
    const extraLen = view.getUint16(off + 28, true);
    const name = new TextDecoder().decode(
      bytes.subarray(off + 30, off + 30 + nameLen));
    const dataStart = off + 30 + nameLen + extraLen;
    if (wanted.includes(name)) {
      const comp = bytes.subarray(dataStart, dataStart + compSize);
      if (method === 0) out[name] = new TextDecoder().decode(comp);
      else {
        const stream = new Blob([comp]).stream()
          .pipeThrough(new DecompressionStream("deflate-raw"));
        out[name] = await new Response(stream).text();
      }
    }
    off = dataStart + compSize;
  }
  return out;
}
const gtfsSec = (t) => {
  const m = String(t || "").match(/^(\d+):(\d\d):(\d\d)$/);
  return m ? +m[1] * 3600 + +m[2] * 60 + +m[3] : null;
};
const secToHm = (sec) => {
  const v = ((sec % 86400) + 86400) % 86400;
  return String(Math.floor(v / 3600)).padStart(2, "0") + ":" +
    String(Math.floor(v % 3600 / 60)).padStart(2, "0");
};
async function keioBusStatic(env) {
  const cached = relayCache.get("bus:keio:static");
  if (cached && Date.now() - cached.at < 12 * 3600 * 1000) return cached.body;
  const upstream = await fetch(
    "https://api.odpt.org/api/v4/files/odpt/KeioBus/AllLines.zip" +
    "?date=current&acl:consumerKey=" + encodeURIComponent(odptKey(env)),
    { headers: { "User-Agent": "Mozilla/5.0" } });
  if (!upstream.ok) throw new Error("upstream " + upstream.status);
  const files = await unzipTexts(await upstream.arrayBuffer(),
    ["stops.txt", "routes.txt", "trips.txt", "stop_times.txt",
     "calendar.txt", "calendar_dates.txt"]);
  const routes = new Map(csvRows(files["routes.txt"]).map((r) =>
    [r.route_id, fwToHw(r.route_short_name)]));
  const stopName = new Map();
  const names = new Set();
  for (const r of csvRows(files["stops.txt"])) {
    stopName.set(r.stop_id, r.stop_name);
    if (r.stop_name) names.add(r.stop_name);
  }
  const trips = [];
  const tripIdx = new Map();
  for (const r of csvRows(files["trips.txt"])) {
    tripIdx.set(r.trip_id, trips.length);
    trips.push({ id: r.trip_id, route: routes.get(r.route_id) || "",
      service: r.service_id, dest: "", destSeq: -1 });
  }
  const calendar = new Map();
  for (const r of csvRows(files["calendar.txt"])) {
    calendar.set(r.service_id, {
      days: [r.monday, r.tuesday, r.wednesday, r.thursday, r.friday,
        r.saturday, r.sunday].map((v) => v === "1"),
      start: r.start_date, end: r.end_date });
  }
  const exceptions = new Map();
  for (const r of csvRows(files["calendar_dates.txt"]))
    exceptions.set(r.service_id + "|" + r.date, r.exception_type === "1");
  /* 停留所名 -> [tripIdx, seq, depSec, arrSec, ...] の平坦配列 */
  const byName = new Map();
  /* stop_timesは約45万行あるため、汎用CSVパースではなく列位置で直接読む */
  const stLines = files["stop_times.txt"].split("\n");
  const stHead = stLines[0].trim().split(",");
  const cTrip = stHead.indexOf("trip_id"), cArr = stHead.indexOf("arrival_time"),
    cDep = stHead.indexOf("departure_time"), cStop = stHead.indexOf("stop_id"),
    cSeq = stHead.indexOf("stop_sequence");
  for (let li = 1; li < stLines.length; li++) {
    if (!stLines[li]) continue;
    const cols = stLines[li].split(",");
    const ti = tripIdx.get(cols[cTrip]);
    const name = stopName.get(cols[cStop]);
    if (ti == null || !name) continue;
    const seq = +cols[cSeq] || 0;
    const dep = gtfsSec(cols[cDep]);
    const arr = gtfsSec(cols[cArr]);
    if (seq >= trips[ti].destSeq) {
      trips[ti].destSeq = seq; trips[ti].dest = name;
    }
    let arrList = byName.get(name);
    if (!arrList) { arrList = []; byName.set(name, arrList); }
    arrList.push(ti, seq, dep == null ? -1 : dep, arr == null ? -1 : arr);
  }
  const body = { trips, byName, calendar, exceptions,
    stops: [...names].sort() };
  relayCache.set("bus:keio:static", { at: Date.now(), body });
  return body;
}
function pbFields(buf) {
  const out = [];
  let i = 0;
  const varint = () => {
    let r = 0, s = 0;
    while (i < buf.length) {
      const x = buf[i++];
      r += (x & 0x7f) * 2 ** s;
      if (!(x & 0x80)) break;
      s += 7;
    }
    return r;
  };
  while (i < buf.length) {
    const tag = varint();
    const fn = Math.floor(tag / 8), wt = tag % 8;
    if (wt === 0) out.push([fn, varint()]);
    else if (wt === 2) {
      const ln = varint();
      out.push([fn, buf.subarray(i, i + ln)]);
      i += ln;
    } else if (wt === 5) { out.push([fn, buf.subarray(i, i + 4)]); i += 4; }
    else if (wt === 1) { out.push([fn, buf.subarray(i, i + 8)]); i += 8; }
    else break;
  }
  return out;
}
const pbStr = (b) => new TextDecoder().decode(b);
async function keioBusRealtime(env) {
  const cached = relayCache.get("bus:keio:rt");
  if (cached && Date.now() - cached.at < 20 * 1000) return cached.body;
  const key = encodeURIComponent(odptKey(env));
  const fetchPb = async (kind) => {
    const r = await fetch("https://api.odpt.org/api/v4/gtfs/realtime/" +
      "odpt_KeioBus_AllLines_" + kind + "?acl:consumerKey=" + key,
      { headers: { "User-Agent": "Mozilla/5.0" } });
    if (!r.ok) throw new Error("upstream " + r.status);
    return new Uint8Array(await r.arrayBuffer());
  };
  const [tuBuf, vehBuf] = await Promise.all(
    [fetchPb("trip_update"), fetchPb("vehicle")]);
  const delays = new Map(); // tripId -> [[seq, delaySec], ...]
  const vehicles = new Map(); // tripId -> {seq, status, label}
  for (const [fn, ent] of pbFields(tuBuf)) {
    if (fn !== 2) continue;
    for (const [f2, tu] of pbFields(ent)) {
      if (f2 !== 3) continue;
      let tripId = "";
      const ups = [];
      for (const [f3, v] of pbFields(tu)) {
        if (f3 === 1) {
          for (const [f4, v4] of pbFields(v))
            if (f4 === 1) tripId = pbStr(v4);
        } else if (f3 === 2) {
          let seq = 0, delay = null;
          for (const [f4, v4] of pbFields(v)) {
            if (f4 === 1) seq = v4;
            else if (f4 === 2 || f4 === 3) {
              for (const [f5, v5] of pbFields(v4))
                if (f5 === 1) delay = v5 > 2 ** 31 ? v5 - 2 ** 32 : v5;
            }
          }
          if (delay != null) ups.push([seq, delay]);
        }
      }
      if (tripId) delays.set(tripId, ups.sort((a, b) => a[0] - b[0]));
    }
  }
  for (const [fn, ent] of pbFields(vehBuf)) {
    if (fn !== 2) continue;
    for (const [f2, veh] of pbFields(ent)) {
      if (f2 !== 4) continue;
      let tripId = "", seq = null, status = null, label = "";
      for (const [f3, v] of pbFields(veh)) {
        if (f3 === 1) {
          for (const [f4, v4] of pbFields(v))
            if (f4 === 1) tripId = pbStr(v4);
        } else if (f3 === 3) seq = v;
        else if (f3 === 4) status = v;
        else if (f3 === 8) {
          for (const [f4, v4] of pbFields(v))
            if (f4 === 2) label = pbStr(v4);
        }
      }
      if (tripId) vehicles.set(tripId, { seq, status, label });
    }
  }
  const body = { delays, vehicles };
  relayCache.set("bus:keio:rt", { at: Date.now(), body });
  return body;
}
async function handleKeioBus(request, env, url) {
  const stat = await keioBusStatic(env);
  if (url.pathname === "/bus/keiobus/stops") {
    const q = (url.searchParams.get("q") || "").trim();
    const hit = q ? stat.stops.filter((s) => s.includes(q)) : stat.stops;
    return jsonResponse(request,
      { stops: hit.slice(0, 80), total: hit.length }, 200,
      { "Cache-Control": "public, max-age=3600" });
  }
  const from = (url.searchParams.get("from") || "").trim();
  const to = (url.searchParams.get("to") || "").trim();
  if (!from || !to)
    return jsonResponse(request, { error: "from/to required" }, 400);
  const rt = await keioBusRealtime(env);
  /* JSTの現在時刻。深夜帯は前日の運行日として扱う（24時超え表記） */
  const jst = new Date(Date.now() + 9 * 3600 * 1000);
  let nowSec = jst.getUTCHours() * 3600 + jst.getUTCMinutes() * 60 +
    jst.getUTCSeconds();
  const svcDate = new Date(jst);
  if (jst.getUTCHours() < 4) {
    svcDate.setUTCDate(svcDate.getUTCDate() - 1);
    nowSec += 86400;
  }
  const dateStr = svcDate.toISOString().slice(0, 10).replace(/-/g, "");
  const dow = (svcDate.getUTCDay() + 6) % 7; // 月=0
  const active = (service) => {
    const ex = stat.exceptions.get(service + "|" + dateStr);
    if (ex != null) return ex;
    const cal = stat.calendar.get(service);
    return !!(cal && cal.days[dow] &&
      dateStr >= cal.start && dateStr <= cal.end);
  };
  const fromEntries = stat.byName.get(from) || [];
  const toEntries = stat.byName.get(to) || [];
  const toByTrip = new Map();
  for (let i = 0; i < toEntries.length; i += 4) {
    const ti = toEntries[i];
    if (!toByTrip.has(ti)) toByTrip.set(ti, []);
    toByTrip.get(ti).push([toEntries[i + 1], toEntries[i + 3]]);
  }
  const buses = [];
  const seenTrip = new Set();
  for (let i = 0; i < fromEntries.length; i += 4) {
    const ti = fromEntries[i], seq = fromEntries[i + 1];
    const dep = fromEntries[i + 2];
    if (dep < 0 || seenTrip.has(ti)) continue;
    const trip = stat.trips[ti];
    if (!active(trip.service)) continue;
    const toHit = (toByTrip.get(ti) || []).find(([s]) => s > seq);
    if (!toHit) continue;
    const ups = rt.delays.get(trip.id) || [];
    let delay = 0;
    for (const [s, d] of ups) { if (s <= seq) delay = d; else break; }
    if (ups.length && ups[0][0] > seq) delay = ups[0][1];
    const predDep = dep + delay;
    if (predDep < nowSec - 180 || predDep > nowSec + 5400) continue;
    seenTrip.add(ti);
    const veh = rt.vehicles.get(trip.id);
    let stopsAway = null;
    if (veh && veh.seq != null) {
      stopsAway = veh.status === 1 ? seq - veh.seq : seq - veh.seq + 1;
      if (stopsAway < 0) stopsAway = 0;
    }
    const depTime = secToHm(predDep);
    buses.push({ company: "京王バス", route: trip.route, dest: trip.dest,
      depTime, arrTime: toHit[1] >= 0 ? secToHm(toHit[1] + delay) : "",
      minutes: Math.max(0, Math.round((predDep - nowSec) / 60)),
      stopsAway, delay: delay >= 60 ? Math.round(delay / 60) : null,
      vehicle: veh?.label || "",
      note: depTime + "発車予定" +
        (delay >= 60 ? "（約" + Math.round(delay / 60) + "分遅れ）" : "") });
  }
  buses.sort((a, b) => a.minutes - b.minutes ||
    a.depTime.localeCompare(b.depTime));
  return jsonResponse(request,
    { buses: buses.slice(0, 20), total: buses.length }, 200,
    { "Cache-Control": "public, max-age=20" });
}
/* 西武バス: ODPT JSON（odpt:Bus＋BusroutePattern）。都営バスと同型だが
   キー必須で、停留所名は "名前:コード:のりば名" 形式で入っている。 */
async function seibuBusPatterns(env) {
  const cached = relayCache.get("bus:seibu:patterns");
  if (cached && Date.now() - cached.at < 6 * 3600 * 1000) return cached.body;
  const upstream = await fetch(
    "https://api.odpt.org/api/v4/odpt:BusroutePattern" +
    "?odpt:operator=odpt.Operator:SeibuBus&acl:consumerKey=" +
    encodeURIComponent(odptKey(env)),
    { headers: { "User-Agent": "Mozilla/5.0" } });
  if (!upstream.ok) throw new Error("upstream " + upstream.status);
  const data = await upstream.json();
  const patterns = new Map();
  const stops = new Set();
  for (const p of data || []) {
    const order = (p["odpt:busstopPoleOrder"] || [])
      .slice().sort((a, b) => (a["odpt:index"] || 0) - (b["odpt:index"] || 0))
      .map((s) => ({ id: s["odpt:busstopPole"] || "",
        name: String(s["odpt:note"] || "").split(":")[0] }));
    for (const s of order) if (s.name) stops.add(s.name);
    patterns.set(p["owl:sameAs"],
      { title: fwToHw(p["dc:title"] || ""), order });
  }
  const body = { patterns, stops: [...stops].sort() };
  relayCache.set("bus:seibu:patterns", { at: Date.now(), body });
  return body;
}
async function handleSeibuBus(request, env, url) {
  const { patterns, stops } = await seibuBusPatterns(env);
  if (url.pathname === "/bus/seibubus/stops") {
    const q = (url.searchParams.get("q") || "").trim();
    const hit = q ? stops.filter((s) => s.includes(q)) : stops;
    return jsonResponse(request,
      { stops: hit.slice(0, 80), total: hit.length }, 200,
      { "Cache-Control": "public, max-age=3600" });
  }
  const from = (url.searchParams.get("from") || "").trim();
  const to = (url.searchParams.get("to") || "").trim();
  if (!from) return jsonResponse(request, { error: "from required" }, 400);
  const cached = relayCache.get("bus:seibu:buses");
  let buses;
  if (cached && Date.now() - cached.at < 20 * 1000) buses = cached.body;
  else {
    const upstream = await fetch(
      "https://api.odpt.org/api/v4/odpt:Bus" +
      "?odpt:operator=odpt.Operator:SeibuBus&acl:consumerKey=" +
      encodeURIComponent(odptKey(env)),
      { headers: { "User-Agent": "Mozilla/5.0" } });
    if (!upstream.ok)
      return jsonResponse(request,
        { error: "upstream " + upstream.status }, 502);
    buses = await upstream.json();
    relayCache.set("bus:seibu:buses", { at: Date.now(), body: buses });
  }
  const out = [];
  for (const b of buses || []) {
    const pat = patterns.get(b["odpt:busroutePattern"]);
    if (!pat) continue;
    const order = pat.order;
    const targetIdx = order.findIndex((s) => s.name === from);
    if (targetIdx < 0) continue;
    if (to && !order.slice(targetIdx + 1).some((s) => s.name === to))
      continue;
    const fromId = b["odpt:fromBusstopPole"] || "";
    const toId = b["odpt:toBusstopPole"] || "";
    let fromIdx = order.findIndex((s) => s.id === fromId);
    const toIdx = order.findIndex((s) => s.id === toId);
    if (fromIdx < 0 && toIdx >= 0) fromIdx = toIdx - 1;
    if (fromIdx < 0) continue;
    const stopsAway = targetIdx - fromIdx;
    if (stopsAway <= 0) continue;
    out.push({ company: "西武バス", route: pat.title,
      dest: order[order.length - 1]?.name || "",
      stopsAway, minutes: null,
      fromStop: order[fromIdx]?.name || "",
      nextStop: order[fromIdx + 1]?.name || "",
      vehicle: b["odpt:busNumber"] || "",
      note: stopsAway === 1 ? "まもなく" : stopsAway + "個前の停留所" });
  }
  out.sort((a, b) => a.stopsAway - b.stopsAway);
  return jsonResponse(request,
    { buses: out.slice(0, 40), total: out.length }, 200,
    { "Cache-Control": "public, max-age=20" });
}
async function handleBus(request, env, url) {
  if (url.pathname.startsWith("/bus/keiobus/")) {
    try { return await handleKeioBus(request, env, url); }
    catch (e) {
      return jsonResponse(request, { error: String(e.message || e) }, 502);
    }
  }
  if (url.pathname.startsWith("/bus/seibubus/")) {
    try { return await handleSeibuBus(request, env, url); }
    catch (e) {
      return jsonResponse(request, { error: String(e.message || e) }, 502);
    }
  }
  if (url.pathname === "/bus/toei/stops") {
    const q = (url.searchParams.get("q") || "").trim();
    try {
      const { stops } = await toeiBusPatterns();
      const hit = q ? stops.filter((s) => s.includes(q)) : stops;
      return jsonResponse(request,
        { stops: hit.slice(0, 80), total: hit.length }, 200,
        { "Cache-Control": "public, max-age=3600" });
    } catch (e) {
      return jsonResponse(request, { error: String(e.message || e) }, 502);
    }
  }
  if (url.pathname === "/bus/toei/approach") {
    const stop = (url.searchParams.get("stop") || "").trim();
    if (!stop) return jsonResponse(request, { error: "stop required" }, 400);
    try {
      const { patterns } = await toeiBusPatterns();
      const cached = relayCache.get("bus:toei:buses");
      let buses;
      if (cached && Date.now() - cached.at < 20 * 1000) buses = cached.body;
      else {
        const upstream = await fetch(
          "https://api-public.odpt.org/api/v4/odpt:Bus" +
          "?odpt:operator=odpt.Operator:Toei",
          { headers: { "User-Agent": "Mozilla/5.0" } });
        if (!upstream.ok)
          return jsonResponse(request,
            { error: "upstream " + upstream.status }, 502);
        buses = await upstream.json();
        relayCache.set("bus:toei:buses", { at: Date.now(), body: buses });
      }
      const out = [];
      for (const b of buses || []) {
        const pat = patterns.get(b["odpt:busroutePattern"]);
        if (!pat) continue;
        const order = pat.order;
        const targetIdx = order.findIndex((s) => s.name === stop);
        if (targetIdx < 0) continue;
        const fromId = b["odpt:fromBusstopPole"] || "";
        const toId = b["odpt:toBusstopPole"] || "";
        let fromIdx = order.findIndex((s) => s.id === fromId);
        const toIdx = order.findIndex((s) => s.id === toId);
        if (fromIdx < 0 && toIdx >= 0) fromIdx = toIdx - 1;
        if (fromIdx < 0) continue;
        /* 対象停留所を既に過ぎたバスは出さない。
           fromIdx は直近通過停留所。対象が次の停留所なら「まもなく」。 */
        const stopsAway = targetIdx - fromIdx;
        if (stopsAway <= 0) continue;
        const note = String(b["odpt:note"] || "");
        const routeName = note.split(/\s+/)[0] || "";
        const dest = order[order.length - 1]?.name || "";
        out.push({
          company: "都営バス", route: routeName, dest,
          stopsAway,
          fromStop: order[fromIdx]?.name || "",
          nextStop: order[fromIdx + 1]?.name || "",
          vehicle: b["odpt:busNumber"] || "",
          updated: b["dc:date"] || "",
        });
      }
      out.sort((a, b) => a.stopsAway - b.stopsAway);
      return jsonResponse(request,
        { stop, buses: out.slice(0, 40), total: out.length }, 200,
        { "Cache-Control": "public, max-age=20" });
    } catch (e) {
      return jsonResponse(request, { error: String(e.message || e) }, 502);
    }
  }
  /* 神奈川中央交通: 公式バスロケ（区間指定型）。
     バス停検索はプレーンテキスト、接近はShift_JIS HTMLをパース。 */
  if (url.pathname === "/bus/kanachu/stops") {
    const q = (url.searchParams.get("q") || "").trim();
    if (!q) return jsonResponse(request, { stops: [], total: 0 }, 200);
    try {
      const upstream = await fetch(
        "https://real.kanachu.jp/sp/StopList?fromToCd=1&q=" +
        encodeURIComponent(q),
        { headers: { "User-Agent": "Mozilla/5.0" } });
      if (!upstream.ok)
        return jsonResponse(request,
          { error: "upstream " + upstream.status }, 502);
      const text = await upstream.text();
      const stops = [];
      for (const line of text.split(/\r?\n/).slice(1)) {
        const m = line.match(/^(.+),(\d+)$/);
        if (!m) continue;
        stops.push({ name: m[1].replace(/\([^)]*\)$/, ""), code: m[2] });
      }
      return jsonResponse(request,
        { stops: stops.slice(0, 80), total: stops.length }, 200,
        { "Cache-Control": "public, max-age=3600" });
    } catch (e) {
      return jsonResponse(request, { error: String(e.message || e) }, 502);
    }
  }
  if (url.pathname === "/bus/kanachu/approach") {
    let from = url.searchParams.get("from") || "";
    let to = url.searchParams.get("to") || "";
    const resolveKanachu = async (name) => {
      if (/^\d+$/.test(name)) return name;
      const up = await fetch(
        "https://real.kanachu.jp/sp/StopList?fromToCd=1&q=" +
        encodeURIComponent(name),
        { headers: { "User-Agent": "Mozilla/5.0" } });
      if (!up.ok) return "";
      let first = "";
      for (const line of (await up.text()).split(/\r?\n/).slice(1)) {
        const mm = line.match(/^(.+),(\d+)$/);
        if (!mm) continue;
        if (!first) first = mm[2];
        if (mm[1].replace(/\([^)]*\)$/, "") === name) return mm[2];
      }
      return first;
    };
    from = await resolveKanachu(from);
    to = await resolveKanachu(to);
    if (!from || !to)
      return jsonResponse(request, { buses: [], total: 0 }, 200);
    try {
      const upstream = await fetch(
        "https://real.kanachu.jp/sp/DisplayApproachInfo?fNO=" + from +
        "&tNO=" + to, { headers: { "User-Agent": "Mozilla/5.0" } });
      if (!upstream.ok)
        return jsonResponse(request,
          { error: "upstream " + upstream.status }, 502);
      const html = new TextDecoder("shift_jis")
        .decode(await upstream.arrayBuffer());
      const text = html
        .replace(/<script[\s\S]*?<\/script>/g, " ")
        .replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ")
        .replace(/\s+/g, " ");
      const buses = [];
      const re = /系統\s+(\S+)\s+バスルートを表示\s+行先\s+(\S+)\s+経由\s+(\S+)\s+車両番号\s+(\S+)[\s\S]*?接近情報\s+(?:\d+:\d+現在\s+)?(.+?)\s+再読み込み\s+目的地までの所要時分\s+(\d+)分[\s\S]*?(\d+番のりば)?/g;
      let m;
      while ((m = re.exec(text)) && buses.length < 20) {
        buses.push({ company: "神奈川中央交通", route: m[1], dest: m[2],
          via: m[3], vehicle: m[4], note: m[5].trim(),
          minutes: null, stopsAway: null, rideMinutes: +m[6],
          pole: m[7] || "" });
      }
      return jsonResponse(request, { buses, total: buses.length }, 200,
        { "Cache-Control": "public, max-age=30" });
    } catch (e) {
      return jsonResponse(request, { error: String(e.message || e) }, 502);
    }
  }
  /* WGP系（NEC）公式バスナビ共通。停留所名キー・区間指定型。
     「バスあと何分」収録のWGP全社を同じ経路で叩く。
     共同運行便は会社名付きで混ざって返る（同時表示の実態）。 */
  const BUS_WGP = {
    odakyubus: ["https://odakyu.bus-navigation.jp", "小田急バス"],
    sotetsubus: ["https://sotetsu-bus.bus-navigation.jp", "相鉄バス"],
    kantobus_tokyo: ["https://kanto-bus.bus-navigation.jp", "関東バス"],
    kawasakibus: ["https://kcbn.bus-navigation.jp", "川崎市バス"],
    rinkobus: ["https://rinkobus.bus-navigation.jp", "臨港バス"],
    kantobus_tochigi: ["https://kantobus.bus-navigation.jp", "関東自動車"],
    toyobus: ["https://toyo-bus.bus-navigation.jp", "東洋バス"],
    kominatobus: ["https://kominato-bus.bus-navigation.jp", "小湊バス"],
    enodenbus: ["https://enoden-bus.bus-navigation.jp", "江ノ電バス"],
    izuhakonebus: ["https://izuhakone.bus-navigation.jp", "伊豆箱根バス"],
    sendaibus: ["https://www.dokobasu.kotsu.city.sendai.jp", "仙台市バス"],
    yamakobus: ["https://yamakobus.bus-navigation.jp", "山交バス"],
    hachinohebus: ["https://city-hachinohe.bus-navigation.jp", "八戸市営バス"],
    aizubus: ["https://aizubus.bus-navigation.jp", "会津バス"],
    hakobus: ["https://hakobus.bus-navigation.jp", "函館バス"],
    /* 2026-12-28追加収録（実測確認済み）。京成バスはNAVITIME系403から
       WGP系公式バスナビへ移行しており、こちらで取得できる。 */
    keiseibus: ["https://keiseibus.bus-navigation.jp", "京成バス"],
    asahibus: ["https://asahibus.bus-navigation.jp", "朝日自動車"],
    kyotobus: ["https://kyotobus.bus-navigation.jp", "京都バス"],
    miyakou: ["https://miyakou.bus-navigation.jp", "宮城交通"],
    ichibata: ["https://mi.bus-navigation.jp", "一畑バス・松江市営バス"],
    tokushimabus: ["https://tokus-bus.bus-navigation.jp", "徳島バス"],
    itamicitybus: ["https://itamicity-bus.bus-navigation.jp", "伊丹市営バス"],
    ubebus: ["https://ube.bus-navigation.jp", "宇部市営バス"],
    iyotetsubus: ["https://iyotetsu.bus-navigation.jp", "伊予鉄バス"],
    /* 2026-12-30追加収録（実測確認済み）: 京成バス東京（旧京成タウンバス） */
    keiseitownbus: ["https://keisei-townbus.bus-navigation.jp",
      "京成バス東京"],
  };
  const BUS_JOINT_COMPANIES = ["神奈川中央交通", "小田急バス", "相鉄バス",
    "関東バス", "川崎市バス", "臨港バス", "関東自動車", "東洋バス",
    "小湊バス", "江ノ電バス", "伊豆箱根バス", "仙台市バス", "山交バス",
    "八戸市営バス", "会津バス", "函館バス", "京王バス", "西東京バス",
    "東急バス", "横浜市営バス", "都営バス", "京成バス", "朝日自動車",
    "京都バス", "宮城交通", "一畑バス", "松江市営バス", "徳島バス",
    "伊丹市営バス", "宇部市営バス", "伊予鉄バス", "京成バス東京"];
  const busText = (html) => html
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<script[\s\S]*?<\/script>/g, " ")
    .replace(/<style[\s\S]*?<\/style>/g, " ")
    .replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&").replace(/\s+/g, " ");
  const wgp = url.pathname.match(/^\/bus\/([a-z_]+)\/(stops|approach)$/);
  if (wgp && BUS_WGP[wgp[1]]) {
    const [host, company] = BUS_WGP[wgp[1]];
    try {
      if (wgp[2] === "stops") {
        const q = (url.searchParams.get("q") || "").trim();
        if (!q) return jsonResponse(request, { stops: [], total: 0 }, 200);
        const upstream = await fetch(host + "/wgsys/wgp/fromsearch.htm", {
          method: "POST",
          headers: { "User-Agent": "Mozilla/5.0",
            "Content-Type": "application/x-www-form-urlencoded" },
          body: "term=" + encodeURIComponent(q) +
            "&language=ja&gps=false&mapFlag=false" });
        if (!upstream.ok)
          return jsonResponse(request,
            { error: "upstream " + upstream.status }, 502);
        const data = await upstream.json();
        const stops = (data || [])
          .filter((x) => String(x.stopType) === "1")
          .map((x) => ({ name: x.stopName, code: x.stopName }));
        return jsonResponse(request,
          { stops: stops.slice(0, 80), total: stops.length }, 200,
          { "Cache-Control": "public, max-age=3600" });
      }
      const from = url.searchParams.get("from") || "";
      const to = url.searchParams.get("to") || "";
      if (!from || !to)
        return jsonResponse(request, { error: "from/to required" }, 400);
      const sess = await fetch(host + "/wgsys/wgp/fromsearch.htm", {
        method: "POST",
        headers: { "User-Agent": "Mozilla/5.0",
          "Content-Type": "application/x-www-form-urlencoded" },
        body: "term=" + encodeURIComponent(from) +
          "&language=ja&gps=false&mapFlag=false" });
      const cookie = (sess.headers.get("set-cookie") || "").split(";")[0];
      await sess.text();
      const upstream = await fetch(host + "/wgsys/wgp/bus.htm?from=" +
        encodeURIComponent(from) + "&fromType=1&to=" +
        encodeURIComponent(to) + "&toType=1&locale=ja&bsid=1",
        { headers: { "User-Agent": "Mozilla/5.0",
          "Accept-Language": "ja", "Referer": host + "/wgsys/wgp/",
          ...(cookie ? { Cookie: cookie } : {}) } });
      if (!upstream.ok)
        return jsonResponse(request,
          { error: "upstream " + upstream.status }, 502);
      let text = busText(await upstream.text());
      const cut = text.indexOf("凡例");
      if (cut > 0) text = text.slice(0, cut);
      const buses = [];
      /* A/B/C/D型共通: 「系統 [経由 経由] 行先 行き …」ブロック単位。
         所要時間・発車予測・到着予測の位置は会社ごとに違うため
         ブロック内から個別に拾う。 */
      const re = /(\S+)\s+(?:(\S+)\s+経由\s+)?(\S+)\s+行き/g;
      /* 系統名に数字が無い会社（宮城交通「泉桜ヶ丘線」等）もあるため、
         数字必須にはしない。代わりにブロック内に予定時刻・発車予測・
         所要時間のいずれかがあるものだけを接近ブロックとみなす。 */
      const allHits = [...text.matchAll(re)]
        .filter((m) => m[1].length <= 16 && !/^(発|着|乗|降)$/.test(m[1]));
      const hits = allHits.filter((m, i) => {
        const seg = text.slice(m.index,
          i + 1 < allHits.length ? allHits[i + 1].index : undefined);
        return /[0-9０-９]/.test(m[1]) ||
          /(予定時刻|計画時刻|発車予測|所要時間)/.test(seg);
      });
      for (let i = 0; i < hits.length && buses.length < 20; i++) {
        const m = hits[i];
        const seg = text.slice(m.index,
          i + 1 < hits.length ? hits[i + 1].index : undefined);
        const ride = seg.match(/所要時間(?:\(目安\))?：\s*(\d+)\s*分/);
        const dep = seg.match(/(?:発車予測|予測)\s*(\d+:\d+)/) ||
          seg.match(/(?:予定時刻|計画時刻|時刻表)\s*(\d+:\d+)/);
        const arr = seg.match(/到着予測\s*(\d+:\d+)/);
        const noteM = seg.match(
          /(まもなく発車します|約\s*\d+\s*分で発車します|\d+\s*個前の停留所を通過)/);
        const before = text.slice(Math.max(0, m.index - 30), m.index);
        const away = before.match(/(\d+)\s*個前の停留所を通過/) ||
          seg.match(/(\d+)\s*個前の停留所を通過/);
        const joint = BUS_JOINT_COMPANIES.find((c) =>
          c !== company && seg.includes(c));
        const mins = seg.match(/約\s*(\d+)\s*分で発車します/);
        buses.push({ company: joint || company, route: m[1],
          via: (m[2] || "").replace(/経由$/, "").replace(/:/g, "・"),
          dest: m[3],
          rideMinutes: ride ? +ride[1] : null,
          depTime: dep ? dep[1] : "", arrTime: arr ? arr[1] : "",
          minutes: mins ? +mins[1] : null,
          stopsAway: away ? +away[1] : null,
          note: noteM ? noteM[1].replace(/\s+/g, "") :
            (dep ? dep[1] + "発車予測" : "") });
      }
      return jsonResponse(request, { buses, total: buses.length }, 200,
        { "Cache-Control": "public, max-age=30" });
    } catch (e) {
      return jsonResponse(request, { error: String(e.message || e) }, 502);
    }
  }
  /* BusVision系: 検索は擬似JSON（teeda.ajax）またはセッションフォーム、
     接近はHTML。2026-12-28に三重交通・大阪シティバス・岡山3社・
     茨城交通・南部バス・福島交通を追加収録（実測確認済み）。
     [host, slug, customerCd, 会社名, 検索方式] */
  const BUS_VISION = {
    shinkeiseibus: ["bus-vision.jp", "skbus", 1, "新京成バス", "ajax"],
    tachikawabus: ["bus-vision.jp", "tachikawabus", 14, "立川バス", "ajax"],
    sancobus: ["bus-vision.jp", "sanco", 9, "三重交通", "ajax"],
    osakacitybus: ["oc.bus-vision.jp", "osakacitybus", 18,
      "大阪シティバス", "ajax"],
    okayamabus: ["loc.bus-vision.jp", "ryobi", 10000,
      "両備バス・岡電バス・中鉄バス", "ajax"],
    ibarakibus: ["mc.bus-vision.jp", "ibako", 52, "茨城交通", "form"],
    nanbubus: ["mc.bus-vision.jp", "nanbubus", 53, "南部バス", "form"],
    fukushimabus: ["mc.bus-vision.jp", "fukushima", 50, "福島交通", "form"],
    nankaibus: ["loc.bus-vision.jp", "nankai", 20000, "南海バス", "ajax"],
    wakayamabus: ["loc.bus-vision.jp", "wakayama", 60000,
      "和歌山バス", "ajax"],
    fukuyamabus: ["bus-vision.jp", "fukuyama", 7,
      "中国バス・鞆鉄バス", "ajax"],
    nagaokabus: ["bus-vision.jp", "nagaoka", 6, "越後交通", "ajax"],
    kumamotobus: ["km.bus-vision.jp", "kumamoto", 17,
      "産交バス・熊本都市バス・熊本バス・熊本電鉄バス", "ajax"],
    iwatekenpokubus: ["mc.bus-vision.jp", "iwate-kenpokubus", 51,
      "岩手県北バス", "form"],
  };
  if (wgp && BUS_VISION[wgp[1]]) {
    const [bvHost, slug, customerCd, company, searchMode] =
      BUS_VISION[wgp[1]];
    const base = "https://" + bvHost + "/" + slug + "/view/";
    const ua = { "User-Agent": "Mozilla/5.0" };
    const searchStopsAjax = async (q) => {
      const upstream = await fetch(base + "teeda.ajax", {
        method: "POST",
        headers: { ...ua,
          "Content-Type": "application/x-www-form-urlencoded" },
        body: "component=searchStopPage&action=ajaxGetStopFrom&customerCd=" +
          customerCd + "&stopNmFrom=" + encodeURIComponent(q) +
          "&stopCdTo=-1&lang=0" });
      if (!upstream.ok) throw new Error("upstream " + upstream.status);
      const text = await upstream.text();
      return [...text.matchAll(/\{value:(\d+),label:"([^"]+)"\}/g)]
        .map((m) => ({ name: m[2], code: m[1] }));
    };
    /* mc系はajax検索が無効なため、検索フォームをセッション付きで辿る。
       候補リンクの stopCdFrom が停留所コード。 */
    const searchStopsForm = async (q) => {
      const first = await fetch(base + "searchStop.html", { headers: ua });
      if (!first.ok) throw new Error("upstream " + first.status);
      const cookie = (first.headers.get("set-cookie") || "").split(";")[0];
      const page = await first.text();
      const actionM = page.match(/<form[^>]*action="([^"]+)"/);
      if (!actionM) throw new Error("form not found");
      const fields = new URLSearchParams();
      for (const im of page.matchAll(/<input[^>]*>/g)) {
        const nm = im[0].match(/name="([^"]+)"/);
        const vl = im[0].match(/value="([^"]*)"/);
        if (nm) fields.set(nm[1],
          (vl ? vl[1] : "").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
            .replace(/&quot;/g, '"').replace(/&amp;/g, "&"));
      }
      fields.set("form:stopNmFrom", q);
      fields.set("form:stopNmTo", "");
      fields.set("form:doSearch", "検 索");
      const action = new URL(actionM[1].replace(/&amp;/g, "&"), base);
      const upstream = await fetch(action, {
        method: "POST",
        headers: { ...ua, Cookie: cookie,
          "Content-Type": "application/x-www-form-urlencoded" },
        body: fields.toString() });
      if (!upstream.ok) throw new Error("upstream " + upstream.status);
      const body = await upstream.text();
      return [...body.matchAll(
        /href="searchStop\.html\?stopCdFrom=(\d+)[^"]*"><div id="label"[^>]*>([^<]+)<\/div>/g)]
        .map((m) => ({ name: m[2], code: m[1] }));
    };
    const searchStops = searchMode === "form"
      ? searchStopsForm : searchStopsAjax;
    try {
      if (wgp[2] === "stops") {
        const q = (url.searchParams.get("q") || "").trim();
        if (!q) return jsonResponse(request, { stops: [], total: 0 }, 200);
        const stops = await searchStops(q);
        return jsonResponse(request,
          { stops: stops.slice(0, 80), total: stops.length }, 200,
          { "Cache-Control": "public, max-age=3600" });
      }
      const from = url.searchParams.get("from") || "";
      const to = url.searchParams.get("to") || "";
      if (!from || !to)
        return jsonResponse(request, { error: "from/to required" }, 400);
      const resolve = async (name) => {
        if (/^\d+$/.test(name)) return name;
        const hits = await searchStops(name);
        return (hits.find((h) => h.name === name) || hits[0] || {}).code || "";
      };
      const fromCd = await resolve(from);
      const toCd = await resolve(to);
      if (!fromCd || !toCd)
        return jsonResponse(request, { buses: [], total: 0 }, 200);
      const upstream = await fetch(base +
        "approach.html?searchAD=-1&stopCdFrom=" + fromCd +
        "&stopCdTo=" + toCd,
        { headers: ua });
      if (!upstream.ok)
        return jsonResponse(request,
          { error: "upstream " + upstream.status }, 502);
      const html = await upstream.text();
      const buses = [];
      /* 新形式: approachDataブロック単位。passTimeInfo（発着時刻）、
         guideNumber/routeNm（系統・経路）、destNm（行先）で拾う。 */
      const blocks = html.split('class="approachData"').slice(1);
      for (const block of blocks) {
        if (buses.length >= 20) break;
        const text = busText(block);
        const pass = block.match(
          /id="passTimeInfo"[^>]*>([^<]*)</);
        const passText = pass ? pass[1] : "";
        const depM = passText.match(/(\d+:\d+)発/);
        const arrM = passText.match(/(\d+:\d+)着/);
        const guide = block.match(/id="guideNumber">([^<]*)</);
        const routeNm = block.match(/id="routeNm">([^<]*)</);
        const destNm = block.match(/id="destNm">([^<]*)</);
        let route = guide ? guide[1].trim() : "";
        let dest = destNm
          ? destNm[1].trim().replace(/(行き|行)$/, "") : "";
        let via = "";
        if (routeNm) {
          /* 「50 茨大前→栄町・大工町・水戸駅北口・本町・大洗→アクアワールド」
             先頭の系統番号と、→区切りの経路から経由・行先を取る。 */
          let rn = routeNm[1].trim();
          const rnM = rn.match(/^(\S+)\s+(.+)$/);
          if (rnM && /[0-9０-９]/.test(rnM[1]) && rnM[2].includes("→")) {
            if (!route) route = rnM[1];
            rn = rnM[2];
          }
          const parts = rn.split("→").map((x) => x.trim()).filter(Boolean);
          if (parts.length >= 2) {
            if (!dest) dest = parts[parts.length - 1];
            via = parts.slice(1, -1).join("・");
          } else if (parts.length === 1) {
            /* routeNmが系統名だけ（大阪シティバス「53号」等） */
            if (!route && dest) route = parts[0];
            else if (!dest) dest = parts[0];
          }
        }
        if (!dest && !route) continue;
        const delay = text.match(/約(\d+)分遅れ/);
        const away = text.match(/（\s*(\d+)個前\s*）/) ||
          text.match(/（\s*(\d+)つ前\s*）/);
        const mins = text.match(/あと(\d+)分で到着予定/);
        buses.push({ company, route, dest, via,
          depTime: depM ? depM[1] : "", arrTime: arrM ? arrM[1] : "",
          minutes: mins ? +mins[1] : null,
          stopsAway: away ? +away[1] : null,
          delay: delay ? +delay[1] : null,
          note: depM ? depM[1] + "発車予定" : "" });
      }
      if (!buses.length) {
        /* 旧形式（新京成・立川等）: 「HH:MM発 ⇒ HH:MM着（予測） 系統 行先行き」 */
        const text = busText(html);
        const re = /(\d+:\d+)発\s*⇒\s*(\d+:\d+)着（(?:予測|予定)）\s*(\S+)\s+(\S+?)行き/g;
        let m;
        while ((m = re.exec(text)) && buses.length < 20) {
          const seg = text.slice(m.index, m.index + 400);
          const delay = seg.match(/約(\d+)分遅れ/);
          const away = seg.match(/（\s*(\d+)個前\s*）/);
          buses.push({ company, route: m[3], dest: m[4],
            depTime: m[1], arrTime: m[2], minutes: null,
            stopsAway: away ? +away[1] : null,
            delay: delay ? +delay[1] : null,
            note: m[1] + "発車予定" });
        }
      }
      return jsonResponse(request, { buses, total: buses.length }, 200,
        { "Cache-Control": "public, max-age=30" });
    } catch (e) {
      return jsonResponse(request, { error: String(e.message || e) }, 502);
    }
  }
  /* 東急バス blsys: 停留所検索→のりば一覧→のりば別接近を集約。 */
  if (wgp && wgp[1] === "tokyubus") {
    const host = "https://tokyu.bus-location.jp/blsys/navis";
    const ua = { "User-Agent": "Mozilla/5.0" };
    const searchStops = async (q) => {
      const upstream = await fetch(host + "?VID=ssp&EID=nt&DSN=" +
        encodeURIComponent(q), { headers: ua });
      if (!upstream.ok) throw new Error("upstream " + upstream.status);
      const html = await upstream.text();
      return [...html.matchAll(
        /linkSelect\('nt','(\d+)'\);">([^<]+)</g)]
        .map((m) => ({ name: m[2], code: m[1] }));
    };
    try {
      if (wgp[2] === "stops") {
        const q = (url.searchParams.get("q") || "").trim();
        if (!q) return jsonResponse(request, { stops: [], total: 0 }, 200);
        const stops = await searchStops(q);
        return jsonResponse(request,
          { stops: stops.slice(0, 80), total: stops.length }, 200,
          { "Cache-Control": "public, max-age=3600" });
      }
      const from = url.searchParams.get("from") || "";
      const to = url.searchParams.get("to") || "";
      if (!from) return jsonResponse(request, { error: "from required" }, 400);
      let fromCd = from, fromName = from;
      if (!/^\d+$/.test(from)) {
        const hits = await searchStops(from);
        const hit = hits.find((h) => h.name === from) || hits[0];
        if (!hit) return jsonResponse(request, { buses: [], total: 0 }, 200);
        fromCd = hit.code; fromName = hit.name;
      }
      /* セッションが要るため、検索→のりば一覧を同一クッキーで辿る */
      const first = await fetch(host + "?VID=ssp&EID=nt&DSN=" +
        encodeURIComponent(fromName), { headers: ua });
      const cookie = (first.headers.get("set-cookie") || "")
        .split(";")[0];
      await first.text();
      const lsp = await fetch(host + "?VID=lsp&EID=nt&PRM=&SCT=2&DSN=" +
        encodeURIComponent(fromName) + "&FDSN=0&DSMK=" + fromCd,
        { headers: { ...ua, Cookie: cookie } });
      const lspHtml = await lsp.text();
      const poles = [...lspHtml.matchAll(/linkNext\('nt','(\d+)'\)/g)]
        .map((m) => m[1]).slice(0, 16);
      const buses = [];
      for (const pole of poles) {
        const r = await fetch(host + "?VID=ldt&EID=nt&DSMK=" + fromCd +
          "&DPMK=" + pole + "&FDSN=0&PRM=&SCT=2",
          { headers: { ...ua, Cookie: cookie } });
        if (!r.ok) continue;
        const text = busText(await r.text());
        const re = /(\S+)\s+(?:終\))?(?:\(折\))?(\S+?)行\s+(到着済|まもなく|(\d+)つ前の停留所|(\d+)分待ち)/g;
        let m;
        while ((m = re.exec(text)) && buses.length < 40) {
          if (to && m[2] !== to && !m[2].includes(to) &&
              !to.includes(m[2]) &&
              !to.startsWith(m[2].slice(0, 2))) continue;
          buses.push({ company: "東急バス", route: m[1], dest: m[2],
            minutes: m[5] ? +m[5] : null,
            stopsAway: m[4] ? +m[4] : null,
            note: m[3] === "到着済" ? "まもなく発車" : m[3] });
        }
      }
      return jsonResponse(request, { buses, total: buses.length }, 200,
        { "Cache-Control": "public, max-age=30" });
    } catch (e) {
      return jsonResponse(request, { error: String(e.message || e) }, 502);
    }
  }
  /* 横浜市営バス BLT系: 検索JSON→のりば→接近。 */
  if (wgp && wgp[1] === "yokohamabus") {
    const host = "https://navi.hamabus.city.yokohama.lg.jp";
    const ua = { "User-Agent": "Mozilla/5.0" };
    const searchStops = async (q) => {
      const upstream = await fetch(host +
        "/koutuu/smart/common/suggest/SuggestNodeList/json?input=" +
        encodeURIComponent(q) + "&offset=0&limit=30&type=json&nodeType=",
        { headers: ua });
      if (!upstream.ok) throw new Error("upstream " + upstream.status);
      const data = await upstream.json();
      return (data.items || []).map((x) => ({ name: x.name, code: x.id }));
    };
    try {
      if (wgp[2] === "stops") {
        const q = (url.searchParams.get("q") || "").trim();
        if (!q) return jsonResponse(request, { stops: [], total: 0 }, 200);
        const stops = await searchStops(q);
        return jsonResponse(request,
          { stops: stops.slice(0, 80), total: stops.length }, 200,
          { "Cache-Control": "public, max-age=3600" });
      }
      const from = url.searchParams.get("from") || "";
      const to = url.searchParams.get("to") || "";
      if (!from) return jsonResponse(request, { error: "from required" }, 400);
      let fromId = from;
      if (!/^\d+$/.test(from)) {
        const hits = await searchStops(from);
        const hit = hits.find((h) => h.name === from) || hits[0];
        if (!hit) return jsonResponse(request, { buses: [], total: 0 }, 200);
        fromId = hit.code;
      }
      let toId = "";
      if (to && /^\d+$/.test(to)) toId = to;
      else if (to) {
        const hits = await searchStops(to);
        toId = (hits.find((h) => h.name === to) || hits[0] || {}).code || "";
      }
      const r = await fetch(host +
        "/koutuu/smart/location/BusLocationResult?startId=" + fromId +
        (toId ? "&goalId=" + toId : ""),
        { headers: ua });
      if (!r.ok)
        return jsonResponse(request, { error: "upstream " + r.status }, 502);
      const html = await r.text();
      const poleIds = [...html.matchAll(/poleId=(\d+)/g)]
        .map((m) => m[1]).filter((v, i, a) => a.indexOf(v) === i)
        .slice(0, 16);
      const buses = [];
      for (const poleId of poleIds) {
        const pr = await fetch(host +
          "/koutuu/smart/location/BusLocationSearchTargetCourse?startId=" +
          fromId + "&poleId=" + poleId, { headers: ua });
        if (!pr.ok) continue;
        const text = busText(await pr.text());
        const re = /(\S+)\s+(\S+?)ゆき\s+(?:(\d+:\d+)に当該バス停を発車予定|あと約(\d+)分|まもなく)/g;
        let m;
        while ((m = re.exec(text)) && buses.length < 40) {
          if (to && m[2] !== to && !m[2].includes(to) &&
              !to.includes(m[2])) continue;
          if (!/[0-9０-９]/.test(m[1])) continue;
          buses.push({ company: "横浜市営バス", route: m[1], dest: m[2],
            depTime: m[3] || "", minutes: m[4] ? +m[4] : null,
            stopsAway: null,
            note: m[3] ? m[3] + "発車予定" : (m[4] ? "あと約" + m[4] + "分" : "まもなく") });
        }
      }
      return jsonResponse(request, { buses, total: buses.length }, 200,
        { "Cache-Control": "public, max-age=30" });
    } catch (e) {
      return jsonResponse(request, { error: String(e.message || e) }, 502);
    }
  }
  /* 神姫バス（神姫バスNavi）: 停留所検索は無認証JSON、接近は
     発着ペアの運行案内検索（CSRF＋POST、HTML）＋bus_proxy（遅れJSON）。
     乗車停留所のみの全系統表示は公式側に無いため区間指定型。
     2026-12-30実測。 */
  if (wgp && wgp[1] === "shinkibus") {
    const host = "https://navi.shinkibus.jp";
    const ua = { "User-Agent": "Mozilla/5.0" };
    const searchStops = async (q) => {
      const upstream = await fetch(host +
        "/busstop-search/?limit=100&text=" + encodeURIComponent(q),
        { headers: ua });
      if (!upstream.ok) throw new Error("upstream " + upstream.status);
      const data = await upstream.json().catch(() => []);
      return (Array.isArray(data) ? data : [])
        .map((x) => ({ name: x.tname, code: String(x.tcode) }))
        .filter((x) => x.name && x.code);
    };
    const getCsrf = async (force) => {
      const cached = relayCache.get("bus:shinki:csrf");
      if (!force && cached && Date.now() - cached.at < 6 * 3600 * 1000)
        return cached.body;
      const top = await fetch(host + "/s/", { headers: ua });
      const cookie = (top.headers.get("set-cookie") || "").split(";")[0];
      await top.text();
      if (!cookie) throw new Error("csrf cookie not found");
      relayCache.set("bus:shinki:csrf", { at: Date.now(), body: cookie });
      return cookie;
    };
    try {
      if (wgp[2] === "stops") {
        const q = (url.searchParams.get("q") || "").trim();
        if (!q) return jsonResponse(request, { stops: [], total: 0 }, 200);
        const stops = await searchStops(q);
        return jsonResponse(request,
          { stops: stops.slice(0, 80), total: stops.length }, 200,
          { "Cache-Control": "public, max-age=3600" });
      }
      const from = url.searchParams.get("from") || "";
      const to = url.searchParams.get("to") || "";
      if (!from || !to)
        return jsonResponse(request, { error: "from/to required" }, 400);
      const resolve = async (name) => {
        if (/^\d+$/.test(name)) return name;
        const hits = await searchStops(name);
        return (hits.find((h) => h.name === name) || {}).code || "";
      };
      const fromCd = await resolve(from);
      const toCd = await resolve(to);
      if (!fromCd || !toCd)
        return jsonResponse(request, { buses: [], total: 0 }, 200);
      const postUnkoh = async (cookie) => {
        const jst = new Date(Date.now() + 9 * 3600 * 1000);
        const fields = new URLSearchParams({
          csrfmiddlewaretoken: cookie.split("=").slice(1).join("="),
          from_busstop: fromCd, to_busstop: toCd,
          date_year: String(jst.getUTCFullYear()),
          date_month: String(jst.getUTCMonth() + 1),
          date_day: String(jst.getUTCDate()),
          date_hour: String(jst.getUTCHours()),
          date_minute: String(jst.getUTCMinutes()),
          this_time_is: "start", genjikoku_isset: "yes" });
        return fetch(host + "/s/unkoh", {
          method: "POST",
          headers: { ...ua, Cookie: cookie,
            "Content-Type": "application/x-www-form-urlencoded" },
          body: fields.toString() });
      };
      let upstream = await postUnkoh(await getCsrf(false));
      if (upstream.status === 403) {
        await upstream.text();
        upstream = await postUnkoh(await getCsrf(true));
      }
      if (!upstream.ok)
        return jsonResponse(request,
          { error: "upstream " + upstream.status }, 502);
      const html = await upstream.text();
      const jst = new Date(Date.now() + 9 * 3600 * 1000);
      const nowMin = jst.getUTCHours() * 60 + jst.getUTCMinutes();
      const diffMin = (hhmm) => {
        const m = String(hhmm || "").match(/(\d+):(\d+)/);
        if (!m) return null;
        let d = (+m[1]) * 60 + (+m[2]) - nowMin;
        if (d < -720) d += 1440;
        if (d > 720) d -= 1440;
        return d;
      };
      const buses = [];
      const stepwells = [];
      for (const block of html.split('class="kensaku_res"').slice(1)) {
        if (buses.length >= 20) break;
        const title = (block.match(/<p>([^<]+)<\/p>/) || [])[1] || "";
        /* 乗換案内は接近表示に混ぜない */
        if (title.includes("乗り換え")) continue;
        const ride = title.match(/\((\d+)分\)/);
        const dep = (block.match(/class="res_hatsu">\s*([0-9:]+)/) ||
          [])[1] || "";
        const arr = (block.match(/class="res_chaku">\s*([0-9:]+)/) ||
          [])[1] || "";
        const routeNo = (block.match(
          /class="res_no res_no_content">([^<]+)</) || [])[1] || "";
        const path = ((block.match(/class="right_pad">([^<]+)</) ||
          [])[1] || "").trim();
        const parts = path.split("～").map((x) => x.trim()).filter(Boolean);
        const poleM = (parts[0] || "").match(/[\[［]([^\]］]+)[\]］]/);
        const dest = parts.length >= 2 ? parts[parts.length - 1] : "";
        const via = parts.length >= 3 ? parts.slice(1, -1).join("・") : "";
        const sw = block.match(
          /stepwell_(\d+)_(\d+)_([0-9:]+)_(\d+)_(\d+)_(\d+)/);
        const bus = { company: "神姫バス", route: routeNo.trim(),
          dest, via, depTime: dep, arrTime: arr,
          rideMinutes: ride ? +ride[1] : null,
          minutes: diffMin(dep), stopsAway: null, delay: null,
          pole: poleM
            ? poleM[1] + (/のりば/.test(poleM[1]) ? "" : "のりば") : "",
          note: "" };
        if (!bus.dest && !bus.route) continue;
        buses.push(bus);
        stepwells.push(sw ? sw.slice(1) : null);
      }
      /* 遅れ・運休はbus_proxy（無認証JSON）で補う。GPS対象外の便は
         欠けるため、欠けた便は時刻表時刻のまま表示する。 */
      const tuples = stepwells.filter(Boolean);
      if (tuples.length) {
        try {
          const qs = ["x", "y", "z", "t", "u"].map((k, i) =>
            k + "=" + encodeURIComponent(
              tuples.map((t) => t[i]).join(","))).join("&");
          const pr = await fetch(host + "/bus_proxy/?" + qs,
            { headers: ua });
          const pdata = await pr.json().catch(() => null);
          if (Array.isArray(pdata)) {
            const norm = (v) => String(v).replace(/^0+(?=\d)/, "");
            const byKey = new Map(pdata.map((p) => [
              [p.company_id, p.keitou_cd, p.start_time,
                norm(p.act_no), p.eigyosho_cd].join("|"), p]));
            buses.forEach((bus, i) => {
              const t = stepwells[i];
              if (!t) return;
              const p = byKey.get(
                [t[0], t[1], t[2], norm(t[3]), t[4]].join("|"));
              if (!p) return;
              if (p.unkyu_info === "運休") {
                bus.note = "運休";
                bus.minutes = null;
              } else if (typeof p.delay_time === "number") {
                bus.delay = p.delay_time || null;
                if (bus.minutes != null)
                  bus.minutes = Math.max(0, bus.minutes + p.delay_time);
              }
            });
          }
        } catch (e) { /* 遅れが取れなくても時刻表表示は維持する */ }
      }
      return jsonResponse(request, { buses, total: buses.length }, 200,
        { "Cache-Control": "public, max-age=30" });
    } catch (e) {
      return jsonResponse(request, { error: String(e.message || e) }, 502);
    }
  }
  /* 神戸市バス（神戸市交通局バスロケーション）: 停留所検索・時刻表・
     リアルタイム（TripUpdates）を公式APIで取得しtripIdで突き合わせる。
     神姫バス・山陽バスの共同運行便も同じAPIに混ざって返る。
     APIキーは公式ページのJSに埋め込まれた公開キーを実行時に抽出する
     （コードには書かない。ローテーション時は401で再抽出）。
     2026-12-30実測。 */
  if (wgp && wgp[1] === "kobecitybus") {
    /* 公式JSは fetch(url, {mode:"cors", credentials:"include",
       headers:{"Content-Type":"application/json","x-api-key":公開キー}})
       のみで叩く。2026-12-30実測ではVMからは同一ヘッダでも最小ヘッダ
       でも200（UAなしだけ403 JSON）だが、Worker経由はnginx HTML 403
       （APIGW到達前）だった。ブラウザ実fetchのヘッダ一式を完全再現
       して再測する（それでも403ならCF egress IP/ASN・TLS指紋遮断）。 */
    const chromeUa = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) " +
      "AppleWebKit/537.36 (KHTML, like Gecko) " +
      "Chrome/131.0.0.0 Safari/537.36";
    const ua = { "User-Agent": chromeUa,
      "Accept": "text/html,application/xhtml+xml,application/xml;" +
        "q=0.9,image/avif,image/webp,*/*;q=0.8",
      "Accept-Language": "ja",
      "sec-ch-ua": "\"Chromium\";v=\"131\", \"Google Chrome\";v=\"131\", " +
        "\"Not_A Brand\";v=\"24\"",
      "sec-ch-ua-mobile": "?0",
      "sec-ch-ua-platform": "\"Windows\"",
      "sec-fetch-dest": "document", "sec-fetch-mode": "navigate",
      "sec-fetch-site": "none", "sec-fetch-user": "?1",
      "Upgrade-Insecure-Requests": "1" };
    const apiHeaders = { "User-Agent": chromeUa,
      "Accept": "*/*", "Accept-Language": "ja",
      "Content-Type": "application/json",
      "Origin": "https://kotsucitykobe.bus-service.jp",
      "Referer": "https://kotsucitykobe.bus-service.jp/ja/",
      "sec-ch-ua": "\"Chromium\";v=\"131\", \"Google Chrome\";v=\"131\", " +
        "\"Not_A Brand\";v=\"24\"",
      "sec-ch-ua-mobile": "?0",
      "sec-ch-ua-platform": "\"Windows\"",
      "sec-fetch-dest": "empty", "sec-fetch-mode": "cors",
      "sec-fetch-site": "cross-site" };
    const apiBase = "https://kobe-mobustaapi.mcapps.jp";
    const getKey = async (force) => {
      const cached = relayCache.get("bus:kobecity:key");
      if (!force && cached && Date.now() - cached.at < 6 * 3600 * 1000)
        return cached.body;
      const top = await fetch("https://kotsucitykobe.bus-service.jp/ja/",
        { headers: ua });
      const html = await top.text();
      const srcs = [...new Set(
        [...html.matchAll(/(?:src|href)="([^"]+\.js[^"]*)"/g)]
          .map((m) => new URL(m[1],
            "https://kotsucitykobe.bus-service.jp/ja/").href))];
      for (let i = 0; i < srcs.length; i += 8) {
        const texts = await Promise.all(srcs.slice(i, i + 8).map(
          async (u) => {
            try {
              return await (await fetch(u, { headers: ua })).text();
            } catch (e) { return ""; }
          }));
        for (const t of texts) {
          const m = t.match(/mobustation:\{apiKey:"([^"]+)"/);
          if (m) {
            relayCache.set("bus:kobecity:key",
              { at: Date.now(), body: m[1] });
            return m[1];
          }
        }
      }
      throw new Error("api key not found");
    };
    const kobeApi = async (path) => {
      let r = await fetch(apiBase + path,
        { headers: { ...apiHeaders, "x-api-key": await getKey(false) } });
      if (r.status === 401) {
        await r.text();
        r = await fetch(apiBase + path,
          { headers: { ...apiHeaders, "x-api-key": await getKey(true) } });
      }
      if (!r.ok) throw new Error("upstream " + r.status + " " +
        (await r.text()).slice(0, 160).replace(/\s+/g, " "));
      return r.json();
    };
    const searchStops = async (q) => {
      const data = await kobeApi("/api/v1/Stops/Search?Name=" +
        encodeURIComponent(q) +
        "&Quadkey=&Language=ja&Lat=&Lon=&SamePoleId=&Limit=20");
      /* のりば単位で返るため同名を1件に集約する。代表ポールは
         乗降可（3）→乗車のみ（2）→降車のみ（1）の順でid昇順。 */
      const byName = new Map();
      for (const x of data.list || []) {
        if (!x.name || !x.id) continue;
        const rank = x.pickupAndDropoff === 3 ? 0
          : x.pickupAndDropoff === 2 ? 1 : 2;
        const cur = byName.get(x.name);
        if (!cur || rank < cur.rank ||
            (rank === cur.rank && x.id < cur.code))
          byName.set(x.name, { name: x.name, code: x.id, rank });
      }
      return [...byName.values()].map(({ name, code }) => ({ name, code }));
    };
    try {
      if (wgp[2] === "stops") {
        const q = (url.searchParams.get("q") || "").trim();
        if (!q) return jsonResponse(request, { stops: [], total: 0 }, 200);
        const stops = await searchStops(q);
        return jsonResponse(request,
          { stops: stops.slice(0, 80), total: stops.length }, 200,
          { "Cache-Control": "public, max-age=3600" });
      }
      const from = url.searchParams.get("from") || "";
      const to = url.searchParams.get("to") || "";
      if (!from || !to)
        return jsonResponse(request, { error: "from/to required" }, 400);
      const resolve = async (name) => {
        if (name.includes("@")) return name;
        const hits = await searchStops(name);
        return (hits.find((h) => h.name === name) || {}).code || "";
      };
      const fromId = await resolve(from);
      const toId = await resolve(to);
      if (!fromId || !toId)
        return jsonResponse(request, { buses: [], total: 0 }, 200);
      const [detail, updates, brothers] = await Promise.all([
        kobeApi("/api/v1/Stops/detailfromto?StopIdFrom=" +
          encodeURIComponent(fromId) + "&StopIdTo=" +
          encodeURIComponent(toId) + "&Date=&Language=ja&IdType=stopId"),
        kobeApi("/api/v1/TripUpdates/SearchByStopFromTo?StopIdFrom=" +
          encodeURIComponent(fromId) + "&StopIdTo=" +
          encodeURIComponent(toId) + "&TimeFrom=60&TimeTo=")
          .catch(() => ({ tripUpdates: [] })),
        kobeApi("/api/v1/Stops/brothersfromto?StopIdFrom=" +
          encodeURIComponent(fromId) +
          "&StopIdTo=&Date=&Language=ja&IdType=stopId")
          .catch(() => ({ brothers: [] })),
      ]);
      const rtByTrip = new Map((updates.tripUpdates || [])
        .map((u) => [u.trip && u.trip.trip_id, u]));
      const poleDesc = new Map((brothers.brothers || detail.brothers || [])
        .filter((b) => b.id && b.desc).map((b) => [b.id, b.desc]));
      const jst = new Date(Date.now() + 9 * 3600 * 1000);
      const nowMin = jst.getUTCHours() * 60 + jst.getUTCMinutes() +
        jst.getUTCSeconds() / 60;
      const fmtMin = (min) => {
        const m = ((Math.round(min) % 1440) + 1440) % 1440;
        return String(Math.floor(m / 60)).padStart(2, "0") + ":" +
          String(m % 60).padStart(2, "0");
      };
      /* .NET系の$id/$ref参照圧縮をrouteについて解決する */
      const routeByRef = new Map();
      const buses = [];
      for (const st of detail.stopTimes || []) {
        let route = st.trip && st.trip.route;
        if (route && route.$id) routeByRef.set(route.$id, route);
        else if (route && route.$ref) route = routeByRef.get(route.$ref);
        const depM = String(st.departureTime || "").match(/(\d+):(\d+)/);
        if (!depM) continue;
        const depMin = (+depM[1]) * 60 + (+depM[2]);
        let diff = depMin - nowMin;
        if (diff < -720) diff += 1440;
        if (diff > 720) diff -= 1440;
        const rt = rtByTrip.get(st.tripId);
        let delay = null, minutes, depTime, note = "", stopsAway = null;
        if (rt) {
          if (rt.finished) continue;
          const stu = (rt.stop_time_update || [])[0] || {};
          const curSeq = stu.stop_sequence;
          if (typeof curSeq === "number" &&
              typeof st.stopSequence === "number") {
            if (curSeq > st.stopSequence) continue;
            if (curSeq === st.stopSequence && stu.departure &&
                stu.departure.time &&
                stu.departure.time * 1000 < Date.now() - 60000) continue;
            if (curSeq < st.stopSequence)
              stopsAway = st.stopSequence - curSeq;
          }
          delay = Math.round((rt.delay || 0) / 60) || null;
          minutes = Math.floor(diff + (rt.delay || 0) / 60);
          if (minutes < -2 || minutes > 180) continue;
          minutes = Math.max(0, minutes);
          depTime = fmtMin(depMin + (rt.delay || 0) / 60);
        } else {
          /* まだ走行していない便は時刻表時刻で表示する */
          if (diff < 0 || diff > 120) continue;
          minutes = Math.floor(diff);
          depTime = fmtMin(depMin);
          note = depTime + "発車予定";
        }
        const agency = (route && route.agencyName) || "神戸市交通局";
        buses.push({
          company: agency === "神戸市交通局" ? "神戸市バス" : agency,
          route: st.ikisakiNo || "",
          dest: (route && route.destinationStop) ||
            String(st.ikisakiMain || "").replace(/方面$/, ""),
          via: st.ikisakiSub || (route && route.viaStop) || "",
          depTime, arrTime: "", minutes, stopsAway, delay,
          pole: poleDesc.get(st.stopId)
            ? poleDesc.get(st.stopId) + "行き" : "",
          note, _rt: !!rt, _stopId: st.stopId, _sched: fmtMin(depMin) });
      }
      /* 同じ便が別routeIdで重複して入ることがある（7系統等）ため、
         会社・系統・行先・のりば・発車時刻が同じものは1件にし、
         リアルタイム情報がある方を残す。 */
      const deduped = [];
      const seenBus = new Map();
      for (const b of buses) {
        const key = [b.company, b.route, b.dest, b._stopId,
          b._sched].join("|");
        const cur = seenBus.get(key);
        if (!cur) { seenBus.set(key, b); deduped.push(b); }
        else if (b._rt && !cur._rt) {
          deduped[deduped.indexOf(cur)] = b;
          seenBus.set(key, b);
        }
      }
      for (const b of deduped) { delete b._rt; delete b._stopId; delete b._sched; }
      deduped.sort((a, b) => a.minutes - b.minutes ||
        String(a.depTime).localeCompare(String(b.depTime)));
      return jsonResponse(request,
        { buses: deduped.slice(0, 20), total: deduped.length }, 200,
        { "Cache-Control": "public, max-age=30" });
    } catch (e) {
      return jsonResponse(request, { error: String(e.message || e) }, 502);
    }
  }
  /* mobustation系（ASP.NET共通）: 停留所検索は
     POST /Approach/GetKeywordCompletionByFreeword、接近は
     POST /Approach/Result（JSON文字列化HTML断片）。
     Resultは1のりば自動選択のため、ModalDialogByNoribaで標柱一覧を
     取り、ChangeNoribaで全のりば（最大12）を取得して集約する。
     2026-12-30実測（沖縄・秋田中央交通・大分・京成バス千葉ウエスト・
     茨城急行自動車）。 */
  const BUS_MOBU = {
    okinawabus: ["https://www.busnavi-okinawa.com/top",
      "琉球バス交通・沖縄バス・那覇バス・東陽バス"],
    akitabus: ["https://akichu.mobustation.jp/map", "秋田中央交通"],
    oitabus: ["https://www.busdoko-oita.jp/map",
      "大分交通・大分バス・亀の井バス"],
    keiseichibawest: ["https://transitbus.mobustation.jp/map",
      "京成バス千葉ウエスト"],
    ibakyubus: ["https://ibakyu.mobustation.jp/map", "茨城急行自動車"],
  };
  if (wgp && BUS_MOBU[wgp[1]]) {
    const [base, company] = BUS_MOBU[wgp[1]];
    const ua = { "User-Agent": "Mozilla/5.0", "Accept-Language": "ja" };
    const postJson = async (path, body) => {
      const r = await fetch(base + path, { method: "POST",
        headers: { ...ua, "Content-Type": "application/json" },
        body: JSON.stringify(body) });
      if (!r.ok) throw new Error("upstream " + r.status);
      const text = await r.text();
      try { return JSON.parse(text); } catch (e) { return text; }
    };
    const searchStops = async (q) => {
      const data = await postJson(
        "/Approach/GetKeywordCompletionByFreeword",
        { selectLang: "ja", freeword: q });
      const seen = new Set(), out = [];
      for (const x of Array.isArray(data) ? data : []) {
        if (!x.Name || seen.has(x.Name)) continue;
        seen.add(x.Name);
        out.push({ name: x.Name, code: x.Name,
          _sta: x.StationCode, _comp: x.CompanyID });
      }
      return out;
    };
    const cellText = (html, cls) => {
      const m = html.match(new RegExp(
        'class="[^"]*' + cls + '[^"]*"[^>]*>([\\s\\S]*?)</td>'));
      return m ? busText(m[1]).trim() : "";
    };
    const parseMobu = (html, fromName) => {
      const buses = [];
      if (typeof html !== "string") return buses;
      const selName = (html.match(
        /_hdnSelectStationName"[^>]*value="([^"]*)"/) || [])[1] || "";
      let pole = selName.replace(/[　\s]+/g, " ").trim();
      if (fromName && pole.startsWith(fromName))
        pole = pole.slice(fromName.length).trim();
      if (pole === fromName) pole = "";
      if (/^[0-9０-９①-⑳]+$/.test(pole)) pole += "のりば";
      const jst = new Date(Date.now() + 9 * 3600 * 1000);
      const nowMin = jst.getUTCHours() * 60 + jst.getUTCMinutes();
      const diffMin = (hhmm) => {
        const m = String(hhmm || "").match(/(\d+):(\d+)/);
        if (!m) return null;
        let d = (+m[1]) * 60 + (+m[2]) - nowMin;
        if (d < -720) d += 1440;
        if (d > 720) d -= 1440;
        return d;
      };
      for (const lm of html.matchAll(
          /<li class="(bus-[^"]*)">([\s\S]*?)<\/li>/g)) {
        const block = lm[2];
        if (/通過済/.test(block)) continue;
        const depTime = (cellText(block, "Time").match(/\d+:\d+/) ||
          [])[0] || "";
        const course = cellText(block, "CourseGroupName")
          .replace(/\s+/g, " ").trim();
        const minCell = cellText(block, "DelayTime_Minutes");
        const hhmmCell = cellText(block, "DelayTime_HHMM");
        const predTime = (hhmmCell.match(/\d+:\d+/) || [])[0] || "";
        const current = cellText(block, "TsuukaStationName")
          .replace(/\s+/g, "").replace(/本日は.*$/, "");
        const ikisaki = cellText(block, "IkisakiName")
          .replace(/（終点）$/, "").trim();
        let route = cellText(block, "KeitouNo")
          .replace(/\s+/g, " ").trim();
        let dest = ikisaki, via = "";
        if (!dest) {
          let c = course;
          const bracket = c.match(/^\[([^\]]+)\]\s*(.*)$/);
          if (bracket) {
            if (!route) route = bracket[1];
            c = bracket[2];
          }
          const keiyu = c.match(
            /経由\s*(\S+?)(?:\s*[（(]([^）)]+)[）)])?$/);
          const paren = c.match(/^(.+?)\s*[（(]([^）)]+)[）)]$/);
          if (keiyu) { dest = keiyu[1]; via = (keiyu[2] || "").trim(); }
          else if (paren) {
            dest = paren[1].trim().split(/\s+/).pop();
            via = paren[2].trim().replace(/\s+/g, "・");
          }
          else if (c.includes("～")) {
            const parts = c.split("～").map((x) => x.trim())
              .filter(Boolean);
            dest = parts[parts.length - 1] || c;
            via = parts.length >= 3 ? parts.slice(1, -1).join("・") : "";
          } else dest = c;
        }
        if (!dest && !route) continue;
        const wait = current.includes("出発待ち");
        let minutes = /^\d+$/.test(minCell) ? +minCell
          : diffMin(predTime || depTime);
        if (minutes == null || minutes < 0 || minutes > 180) continue;
        const busCompany = lm[1] === "bus-oitabus" ? "大分バス"
          : company;
        buses.push({ company: busCompany, route, dest, via,
          depTime: predTime || depTime, arrTime: "", minutes,
          stopsAway: null, delay: null, pole,
          note: wait ? (depTime ? depTime + "発車予定" : "出発待ち")
            : (current && current !== "出発待ち" ? current : "") });
      }
      return buses;
    };
    try {
      if (wgp[2] === "stops") {
        const q = (url.searchParams.get("q") || "").trim();
        if (!q) return jsonResponse(request, { stops: [], total: 0 }, 200);
        const stops = (await searchStops(q))
          .map(({ name, code }) => ({ name, code }));
        return jsonResponse(request,
          { stops: stops.slice(0, 80), total: stops.length }, 200,
          { "Cache-Control": "public, max-age=3600" });
      }
      const from = url.searchParams.get("from") || "";
      const to = url.searchParams.get("to") || "";
      if (!from || !to)
        return jsonResponse(request, { error: "from/to required" }, 400);
      const resolve = async (name) => {
        const hits = await searchStops(name);
        return hits.find((h) => h.name === name) || hits[0] || null;
      };
      const f = await resolve(from);
      const t = await resolve(to);
      if (!f || !t)
        return jsonResponse(request, { buses: [], total: 0 }, 200);
      const first = await postJson("/Approach/Result",
        { selectLang: "ja", startStaCode: f._sta, startCompId: f._comp,
          goalStaCode: t._sta, goalCompId: t._comp, listSortMode: 1 });
      let buses = parseMobu(first, f.name);
      /* 全のりば集約: 標柱一覧から他ののりばも取得する（失敗は無視） */
      try {
        const sid = typeof first === "string" ? (first.match(
          /_hdnSelectStationSid" type="hidden" value="([^"]+)"/) ||
          [])[1] : "";
        const modal = await (await fetch(base +
          "/Approach/ModalDialogByNoriba?selectLang=ja&startStaCode=" +
          encodeURIComponent(f._sta) + "&startCompId=" +
          encodeURIComponent(f._comp) + "&selectStationSid=" +
          encodeURIComponent(sid || ""), { headers: ua })).text()
          .then((x) => { try { return JSON.parse(x); }
            catch (e) { return x; } });
        const sids = [...new Set([...String(modal).matchAll(
          /(?:showApproachResultPage|changeNoriba)\('([0-9a-fA-F-]{36})'/g)]
          .map((m) => m[1]))].filter((x) => x !== sid).slice(0, 11);
        const others = await Promise.all(sids.map(async (stationSid) => {
          try {
            const h = await postJson("/Approach/ChangeNoriba",
              { selectLang: "ja", stationSid, goalStaCode: t._sta,
                goalCompId: t._comp, listSortMode: 1 });
            return parseMobu(h, f.name);
          } catch (e) { return []; }
        }));
        buses = buses.concat(others.flat());
      } catch (e) { /* 集約できなくても自動選択のりば分は表示する */ }
      const seen = new Set();
      buses = buses.filter((b) => {
        const key = [b.company, b.route, b.dest, b.depTime, b.pole]
          .join("|");
        if (seen.has(key)) return false;
        seen.add(key); return true;
      });
      buses.sort((a, b) => a.minutes - b.minutes ||
        String(a.depTime).localeCompare(String(b.depTime)));
      return jsonResponse(request,
        { buses: buses.slice(0, 20), total: buses.length }, 200,
        { "Cache-Control": "public, max-age=30" });
    } catch (e) {
      return jsonResponse(request, { error: String(e.message || e) }, 502);
    }
  }
  /* 岐阜バス（岐阜バスナビ）: 停留所検索はPOST /suggest、接近は
     POST /route_search（系統・行先・発着・のりば・遅延文言）。
     2026-12-30実測（ＪＲ岐阜→岐阜公園・岐阜城）。 */
  if (wgp && wgp[1] === "gifubus") {
    const host = "https://navi.gifu-bus.com";
    const ua = { "User-Agent": "Mozilla/5.0", "Accept-Language": "ja" };
    const searchStops = async (q) => {
      const r = await fetch(host + "/suggest", { method: "POST",
        headers: { ...ua,
          "Content-Type": "application/x-www-form-urlencoded" },
        body: "word=" + encodeURIComponent(q) });
      if (!r.ok) throw new Error("upstream " + r.status);
      const data = await r.json().catch(() => []);
      return (Array.isArray(data) ? data : [])
        .map((x) => ({ name: x.stop_name, code: x.stop_name }))
        .filter((x) => x.name);
    };
    try {
      if (wgp[2] === "stops") {
        const q = (url.searchParams.get("q") || "").trim();
        if (!q) return jsonResponse(request, { stops: [], total: 0 }, 200);
        const stops = await searchStops(q);
        return jsonResponse(request,
          { stops: stops.slice(0, 80), total: stops.length }, 200,
          { "Cache-Control": "public, max-age=3600" });
      }
      const from = url.searchParams.get("from") || "";
      const to = url.searchParams.get("to") || "";
      if (!from || !to)
        return jsonResponse(request, { error: "from/to required" }, 400);
      const jst = new Date(Date.now() + 9 * 3600 * 1000);
      const pad = (n) => String(n).padStart(2, "0");
      const dateTime = jst.getUTCFullYear() + "-" +
        pad(jst.getUTCMonth() + 1) + "-" + pad(jst.getUTCDate()) + " " +
        pad(jst.getUTCHours()) + ":" + pad(jst.getUTCMinutes());
      const r = await fetch(host + "/route_search", { method: "POST",
        headers: { ...ua,
          "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ dept: from, dest: to,
          date_time: dateTime, radio1: "1", radio2: "1" }).toString() });
      if (!r.ok)
        return jsonResponse(request,
          { error: "upstream " + r.status }, 502);
      const data = await r.json().catch(() => null);
      const nowMin = jst.getUTCHours() * 60 + jst.getUTCMinutes();
      const buses = [];
      const seen = new Set();
      for (const cand of (data && data.cndidateList) || []) {
        const leg = (cand.routeList || [])[0];
        if (!leg || seen.has(leg.tripId)) continue;
        seen.add(leg.tripId);
        const depM = String(leg.stTime || "").match(/(\d+):(\d+)/);
        if (!depM) continue;
        let minutes = (+depM[1]) * 60 + (+depM[2]) - nowMin;
        if (minutes < -720) minutes += 1440;
        const delayM = String(leg.delay || "").match(/(\d+)分/);
        const delay = delayM ? +delayM[1] : null;
        if (delay) minutes += delay;
        if (minutes < 0 || minutes > 180) continue;
        const head = String(leg.stopHeadSign || "")
          .normalize("NFKC").trim();
        const bracket = head.match(/^【([^】]+)】\s*(.*?)\s*行き?$/);
        let route = leg.routeShortName || "";
        let dest = head.replace(/\s*行き?$/, "");
        if (bracket) {
          if (/[0-9]/.test(bracket[1])) route = bracket[1];
          dest = bracket[2];
        }
        const rideM = String(leg.elapsedTime || "").match(/(\d+)分/);
        buses.push({ company: "岐阜バス", route, dest, via: "",
          depTime: leg.stTime, arrTime: leg.edTime || "", minutes,
          stopsAway: null, delay,
          rideMinutes: rideM ? +rideM[1] : null,
          pole: String(leg.stPlatform || "").replace(/[（）()]/g, ""),
          note: [leg.delay, leg.vehicleMeaage,
            cand.transfer && !cand.transfer.includes("0回")
              ? cand.transfer : ""].filter(Boolean).join(" ") ||
            leg.stTime + "発車予定" });
      }
      buses.sort((a, b) => a.minutes - b.minutes);
      return jsonResponse(request,
        { buses: buses.slice(0, 20), total: buses.length }, 200,
        { "Cache-Control": "public, max-age=30" });
    } catch (e) {
      return jsonResponse(request, { error: String(e.message || e) }, 502);
    }
  }
  /* 京阪グループバス（京阪バス・京阪京都交通・京都京阪バス・江若交通）:
     停留所検索はPOST /pc/suggesteki、接近は降車絞込付きのりば一覧
     GET /pc/busstatepole（qry=降車停留所）→のりば別
     GET /pc/busstatedtlを集約する。2026-12-30実測
     （枚方市駅北口→阪急高槻）。 */
  if (wgp && wgp[1] === "keihanbus") {
    const host = "https://busnavi.keihanbus.jp/pc";
    const ua = { "User-Agent": "Mozilla/5.0", "Accept-Language": "ja",
      "Referer": host + "/busstate" };
    try {
      if (wgp[2] === "stops") {
        const q = (url.searchParams.get("q") || "").trim();
        if (!q) return jsonResponse(request, { stops: [], total: 0 }, 200);
        const r = await fetch(host + "/suggesteki", { method: "POST",
          headers: { ...ua,
            "Content-Type": "application/x-www-form-urlencoded" },
          body: "qry=" + encodeURIComponent(q) + "&mode=4" });
        if (!r.ok) throw new Error("upstream " + r.status);
        const data = await r.json().catch(() => null);
        const stops = (((data || {}).body || {}).ekis || [])
          .filter((x) => x.kubun === "B")
          .map((x) => ({ name: x.value, code: x.value }));
        return jsonResponse(request,
          { stops: stops.slice(0, 80), total: stops.length }, 200,
          { "Cache-Control": "public, max-age=3600" });
      }
      const from = url.searchParams.get("from") || "";
      const to = url.searchParams.get("to") || "";
      if (!from || !to)
        return jsonResponse(request, { error: "from/to required" }, 400);
      const poleUrl = host + "/busstatepole?mode=4&fr=" +
        encodeURIComponent(from) + "&frsk=B&tosk=&dgmpl=" +
        encodeURIComponent(from) + "&p=0%2C14%2C15&qry=" +
        encodeURIComponent(to);
      const poleRes = await fetch(poleUrl, { headers: ua });
      if (!poleRes.ok)
        return jsonResponse(request,
          { error: "upstream " + poleRes.status }, 502);
      const poleHtml = await poleRes.text();
      const poles = [];
      for (const block of poleHtml.split("grouppole").slice(1)) {
        const prms = (block.match(
          /class="pole_prms" value="([^"]*)"/) || [])[1];
        if (!prms) continue;
        const header = busText((block.match(
          /class="list-header">([\s\S]*?)<\/p>/) || [])[1] || "")
          .replace(/\s+/g, " ").trim();
        const hm = header.match(/〔([^〕]+)〕\s*(.*)/);
        poles.push({ prms, company: hm ? hm[1] : "京阪バス",
          pole: hm ? hm[2].trim() : "" });
        if (poles.length >= 8) break;
      }
      const perPole = await Promise.all(poles.map(async (p) => {
        try {
          const r = await fetch(host + "/busstatedtl?mode=4&fr=" +
            encodeURIComponent(from) + "&frsk=B&tosk=&dgmpl=" +
            encodeURIComponent(p.prms) + "&p=0%2C14%2C15",
            { headers: ua });
          if (!r.ok) return [];
          const text = busText(await r.text())
            .replace(/&nbsp;/g, " ");
          const out = [];
          const re = /定刻：\s*(\d+:\d+)\s*(?:\(([^)]*)\))?[\s\S]*?約(?:(\d+)時間)?(\d+)分後に到着\s*(?:\d+:\d+\s*到着予定|定刻\s*\d+:\d+)?\s*系統：\s*\[([^\]]+)\]\s*行先：\s*(\S+?)行\s*(?:定刻：\s*\d+:\d+\s*(?:\([^)]*\))?)?\s*経由：\s*(\S*)/g;
          let m;
          while ((m = re.exec(text))) {
            const minutes = (m[3] ? +m[3] * 60 : 0) + (+m[4]);
            if (minutes > 120) continue;
            const delayM = String(m[2] || "").match(/(\d+)分遅/);
            out.push({ company: p.company, route: m[5].trim(),
              dest: m[6], via: m[7] && m[7] !== "---" ? m[7] : "",
              depTime: m[1], arrTime: "", minutes, stopsAway: null,
              delay: delayM ? +delayM[1] : null, pole: p.pole,
              note: "" });
          }
          return out;
        } catch (e) { return []; }
      }));
      const seenBus = new Set();
      const buses = perPole.flat().filter((b) => {
        const key = [b.company, b.route, b.dest, b.depTime, b.pole]
          .join("|");
        if (seenBus.has(key)) return false;
        seenBus.add(key); return true;
      });
      buses.sort((a, b) => a.minutes - b.minutes ||
        String(a.depTime).localeCompare(String(b.depTime)));
      return jsonResponse(request,
        { buses: buses.slice(0, 20), total: buses.length }, 200,
        { "Cache-Control": "public, max-age=30" });
    } catch (e) {
      return jsonResponse(request, { error: String(e.message || e) }, 502);
    }
  }
  /* NAVITIME系（東武・国際興業。京成はWGP系へ移行済み）:
     APK記載の transfer-cloud / transfer 経路をそのまま叩く。 */
  const BUS_NAVITIME = {
    tobubus: ["tobubus", "東武バス"],
    kokusaibus: ["5931bus", "国際興業バス"],
  };
  if (wgp && (BUS_NAVITIME[wgp[1]] || wgp[1] === "keiobus")) {
    const ua = { "User-Agent": "Mozilla/5.0", "Accept-Language": "ja" };
    try {
      if (wgp[1] === "keiobus") {
        /* 京王バス・西東京バス BLT系 bus-navi */
        const host = "https://transfer.navitime.biz/bus-navi";
        const searchStops = async (q) => {
          const upstream = await fetch(host +
            "/smart/common/suggest/SuggestNodeList/json?input=" +
            encodeURIComponent(q) + "&offset=0&limit=30&type=json&nodeType=",
            { headers: ua });
          if (!upstream.ok) throw new Error("upstream " + upstream.status);
          const data = await upstream.json();
          return (data.items || []).map((x) => ({ name: x.name, code: x.id }));
        };
        if (wgp[2] === "stops") {
          const q = (url.searchParams.get("q") || "").trim();
          if (!q) return jsonResponse(request, { stops: [], total: 0 }, 200);
          const stops = await searchStops(q);
          return jsonResponse(request,
            { stops: stops.slice(0, 80), total: stops.length }, 200,
            { "Cache-Control": "public, max-age=3600" });
        }
        const from = url.searchParams.get("from") || "";
        const to = url.searchParams.get("to") || "";
        if (!from) return jsonResponse(request, { error: "from required" }, 400);
        let fromId = from;
        if (!/^\d+$/.test(from)) {
          const hits = await searchStops(from);
          const hit = hits.find((h) => h.name === from) || hits[0];
          if (!hit) return jsonResponse(request, { buses: [], total: 0 }, 200);
          fromId = hit.code;
        }
        let toId = "";
        if (to && /^\d+$/.test(to)) toId = to;
        else if (to) {
          const hits = await searchStops(to);
          toId = (hits.find((h) => h.name === to) || hits[0] || {}).code || "";
        }
        const r = await fetch(host +
          "/smart/location/BusLocationResult?startId=" + fromId +
          (toId ? "&goalId=" + toId : "") + "&sort=predictionDep",
          { headers: ua });
        if (!r.ok)
          return jsonResponse(request,
            { error: "upstream " + r.status }, 502);
        const text = busText(await r.text());
        const buses = [];
        const re = /(\S+)\s+(\S+?)行き[\s\S]{0,300}?(まもなく|発車まで約(\d+)分|あと約(\d+)分|(\d+)分後|(\d+)個前)/g;
        let m;
        while ((m = re.exec(text)) && buses.length < 40) {
          buses.push({ company: "京王バス・西東京バス", route: m[1],
            dest: m[2],
            minutes: m[4] ? +m[4] : (m[5] ? +m[5] : (m[6] ? +m[6] : null)),
            stopsAway: m[7] ? +m[7] : null, note: m[3] });
        }
        return jsonResponse(request, { buses, total: buses.length }, 200,
          { "Cache-Control": "public, max-age=30" });
      }
      const [slug, company] = BUS_NAVITIME[wgp[1]];
      const host = "https://transfer-cloud.navitime.biz";
      const searchStops = async (q) => {
        const upstream = await fetch(host + "/apiv1/" + slug +
          "/busstops?name=" + encodeURIComponent(q), { headers: ua });
        if (!upstream.ok) throw new Error("upstream " + upstream.status);
        const data = await upstream.json();
        const items = data.busstops || data.items || data || [];
        return (Array.isArray(items) ? items : []).map((x) => ({
          name: x.name || x.busstopName || "",
          code: String(x.id || x.busstopId || x.code || "") }))
          .filter((x) => x.name && x.code);
      };
      if (wgp[2] === "stops") {
        const q = (url.searchParams.get("q") || "").trim();
        if (!q) return jsonResponse(request, { stops: [], total: 0 }, 200);
        const stops = await searchStops(q);
        return jsonResponse(request,
          { stops: stops.slice(0, 80), total: stops.length }, 200,
          { "Cache-Control": "public, max-age=3600" });
      }
      const from = url.searchParams.get("from") || "";
      const to = url.searchParams.get("to") || "";
      if (!from) return jsonResponse(request, { error: "from required" }, 400);
      let fromId = from;
      if (!/^\d+$/.test(from)) {
        const hits = await searchStops(from);
        const hit = hits.find((h) => h.name === from) || hits[0];
        if (!hit) return jsonResponse(request, { buses: [], total: 0 }, 200);
        fromId = hit.code;
      }
      let toId = "";
      if (to && /^\d+$/.test(to)) toId = to;
      else if (to) {
        const hits = await searchStops(to);
        toId = (hits.find((h) => h.name === to) || hits[0] || {}).code || "";
      }
      const r = await fetch(host + "/" + slug +
        "/approachings?departure-busstop=" + fromId +
        (toId ? "&arrival-busstop=" + toId : ""), { headers: ua });
      if (!r.ok)
        return jsonResponse(request, { error: "upstream " + r.status }, 502);
      const text = busText(await r.text());
      const buses = [];
      const re = /(\S+)\s+(\S+?)行き[\s\S]{0,300}?(まもなく|あと約(\d+)分|(\d+)分後|(\d+)個前)/g;
      let m;
      while ((m = re.exec(text)) && buses.length < 40) {
        buses.push({ company, route: m[1], dest: m[2],
          minutes: m[4] ? +m[4] : (m[5] ? +m[5] : null),
          stopsAway: m[6] ? +m[6] : null, note: m[3] });
      }
      return jsonResponse(request, { buses, total: buses.length }, 200,
        { "Cache-Control": "public, max-age=30" });
    } catch (e) {
      return jsonResponse(request, { error: String(e.message || e) }, 502);
    }
  }
  return jsonResponse(request, { error: "not allowed" }, 404);
}

/* --- 全国追加事業者（2026-12-23実測） --- */
/* 静的GTFS時刻表（富山地鉄・万葉線・函館市電・豊橋鉄道）と
   宇都宮Lロケ時刻表の復元。依存なしパーサ。 */
async function unzipTextsCentral(arrayBuffer, wanted) {
  const buf = new Uint8Array(arrayBuffer);
  const dv = new DataView(arrayBuffer);
  // End of central directory を末尾から探す
  let eocd = -1;
  for (let i = buf.length - 22; i >= 0 && i > buf.length - 66000; i--) {
    if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error("zip: EOCD not found");
  const count = dv.getUint16(eocd + 10, true);
  let off = dv.getUint32(eocd + 16, true);
  const out = {};
  const dec = new TextDecoder("utf-8");
  for (let n = 0; n < count; n++) {
    if (dv.getUint32(off, true) !== 0x02014b50) break;
    const method = dv.getUint16(off + 10, true);
    const compSize = dv.getUint32(off + 20, true);
    const nameLen = dv.getUint16(off + 28, true);
    const extraLen = dv.getUint16(off + 30, true);
    const commentLen = dv.getUint16(off + 32, true);
    const localOff = dv.getUint32(off + 42, true);
    const name = dec.decode(buf.subarray(off + 46, off + 46 + nameLen));
    off += 46 + nameLen + extraLen + commentLen;
    const base = name.split("/").pop();
    if (wanted && !wanted.includes(base)) continue;
    // local header からデータ開始位置を計算 (extra 長が central と違う場合あり)
    const lNameLen = dv.getUint16(localOff + 26, true);
    const lExtraLen = dv.getUint16(localOff + 28, true);
    const dataStart = localOff + 30 + lNameLen + lExtraLen;
    const comp = buf.subarray(dataStart, dataStart + compSize);
    let raw;
    if (method === 0) raw = comp;
    else if (method === 8) {
      const stream = new Blob([comp]).stream()
        .pipeThrough(new DecompressionStream("deflate-raw"));
      raw = new Uint8Array(await new Response(stream).arrayBuffer());
    } else throw new Error("zip: unsupported method " + method);
    out[base] = dec.decode(raw).replace(/^\uFEFF/, "");
  }
  return out;
}

// ---------- CSV (引用符・CRLF 対応の最小実装) ----------
function parseCsv(text) {
  const rows = [];
  let row = [], cell = "", inQ = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQ) {
      if (c === '"') {
        if (text[i + 1] === '"') { cell += '"'; i++; }
        else inQ = false;
      } else cell += c;
    } else if (c === '"') inQ = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); cell = "";
      if (row.length > 1 || row[0] !== "") rows.push(row);
      row = [];
    } else cell += c;
  }
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  const head = rows.shift() || [];
  return rows.map(r => Object.fromEntries(head.map((h, i) => [h.trim(), r[i] ?? ""])));
}

// ---------- GTFS: 指定日 (JST, YYYYMMDD) に有効な service と trips ----------
const DOW = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
function activeServiceIds(calendar, calendarDates, yyyymmdd) {
  const y = +yyyymmdd.slice(0, 4), m = +yyyymmdd.slice(4, 6) - 1, d = +yyyymmdd.slice(6, 8);
  const dow = DOW[new Date(Date.UTC(y, m, d)).getUTCDay()];
  const active = new Set();
  for (const c of calendar) {
    if (yyyymmdd >= c.start_date && yyyymmdd <= c.end_date && c[dow] === "1")
      active.add(c.service_id);
  }
  for (const cd of calendarDates) {
    if (cd.date !== yyyymmdd) continue;
    if (cd.exception_type === "1") active.add(cd.service_id);
    else if (cd.exception_type === "2") active.delete(cd.service_id);
  }
  return active;
}

// 返却形 (Worker→クライアント想定のコンパクトJSON):
// { date, feedVersion, stops:{stopId:name},
//   trips:[{tripId,routeId,headsign,dir,stops:[[seq,stopId,"HH:MM"arr,"HH:MM"dep],...]}] }
async function gtfsTimetableForDate(arrayBuffer, yyyymmdd) {
  const files = await unzipTextsCentral(arrayBuffer,
    ["calendar.txt", "calendar_dates.txt", "trips.txt", "stop_times.txt",
     "stops.txt", "feed_info.txt", "routes.txt"]);
  const active = activeServiceIds(
    parseCsv(files["calendar.txt"] || ""),
    parseCsv(files["calendar_dates.txt"] || ""), yyyymmdd);
  const stops = {};
  for (const s of parseCsv(files["stops.txt"] || "")) stops[s.stop_id] = s.stop_name;
  const tripMeta = new Map();
  for (const t of parseCsv(files["trips.txt"] || "")) {
    if (!active.has(t.service_id)) continue;
    tripMeta.set(t.trip_id, {
      tripId: t.trip_id, routeId: t.route_id, serviceId: t.service_id,
      headsign: t.trip_headsign || "", dir: t.direction_id ?? "", stops: [],
    });
  }
  for (const st of parseCsv(files["stop_times.txt"] || "")) {
    const trip = tripMeta.get(st.trip_id);
    if (!trip) continue;
    trip.stops.push([+st.stop_sequence, st.stop_id,
      (st.arrival_time || "").slice(0, 5), (st.departure_time || "").slice(0, 5)]);
  }
  const trips = [...tripMeta.values()].filter(t => t.stops.length);
  for (const t of trips) t.stops.sort((a, b) => a[0] - b[0]);
  trips.sort((a, b) => (a.stops[0][3] || "").localeCompare(b.stops[0][3] || ""));
  const feed = parseCsv(files["feed_info.txt"] || "")[0] || {};
  return { date: yyyymmdd, serviceIds: [...active],
    feedVersion: feed.feed_version || "", feedEnd: feed.feed_end_date || "",
    stops, trips };
}

// ---------- 宇都宮 Lロケ route_ttable → trips 復元 ----------
// Days[].InfoTimeTable[] は停留場ごとの時刻列。各停留場の本数は同数で
// 順序も保存される (2027-01-02 実測: 全12ルート×全DayTypeで単調性確認済)。
// i 番目の時刻同士を結ぶと1便になる。便キー = RouteId + 始発 HHMM
// (= bus_maps / sujidetails の SujiId 末尾と一致)。
function utsunomiyaTrips(routeTtable, dayTypeFlag) {
  const day = (routeTtable.Days || []).find(d => d.DayTypeFlag === dayTypeFlag);
  if (!day) return [];
  const tables = day.InfoTimeTable || [];
  const perStop = tables.map(t => (t.Hours || [])
    .flatMap(h => (h.Mins || []).map(m => h.Hour * 60 + m.Min))
    .sort((a, b) => a - b));
  const n = perStop[0]?.length || 0;
  if (perStop.some(a => a.length !== n)) return []; // 本数不一致は復元しない
  const fmt = min => String(Math.floor(min / 60)).padStart(2, "0") + ":" +
    String(min % 60).padStart(2, "0");
  const trips = [];
  for (let i = 0; i < n; i++) {
    const times = perStop.map(a => a[i]);
    if (times.some((t, j) => j && t < times[j - 1])) continue; // 非単調は捨てる
    const hhmm = fmt(times[0]).replace(":", "");
    trips.push({
      sujiId: routeTtable.RouteId + "-" + hhmm,
      routeId: routeTtable.RouteId, routeName: routeTtable.RouteName,
      dayTypeFlag,
      stops: tables.map((t, j) => [t.SequeanceInSuji, t.BusStopName, fmt(times[j])]),
    });
  }
  return trips;
}

// 当日の DayTypeFlag 判定: Calender の曜日 + OpeDates/OffDates (YYYY-MM-DD 列挙)
// 優先順: OpeDates に含まれる DayType > 曜日一致かつ OffDates に無い DayType
function utsunomiyaDayType(routeTtable, yyyymmdd) {
  const iso = yyyymmdd.slice(0, 4) + "-" + yyyymmdd.slice(4, 6) + "-" + yyyymmdd.slice(6, 8);
  const dowName = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
    [new Date(Date.UTC(+yyyymmdd.slice(0, 4), +yyyymmdd.slice(4, 6) - 1, +yyyymmdd.slice(6, 8))).getUTCDay()];
  const has = (list) => (list || "").split(",").map(s => s.trim()).includes(iso);
  for (const d of routeTtable.Days || [])
    if (has(d.Calender?.OpeDates) && !has(d.Calender?.OffDates)) return d.DayTypeFlag;
  for (const d of routeTtable.Days || [])
    if (d.Calender?.[dowName] && !has(d.Calender?.OffDates)) return d.DayTypeFlag;
  return null;
}


async function handleExtraOperators(request, url) {
  /* 江ノ電: Referer必須・CORSなし */
  if (url.pathname === "/enoden/trains") {
    const cached = relayCache.get("enoden:trains");
    if (cached && Date.now() - cached.at < 10 * 1000)
      return jsonResponse(request, cached.body, 200,
        { "Cache-Control": "public, max-age=10" });
    const upstream = await fetch(
      "https://www.enoden-location.jp/Home/TrainList?mode=1",
      { headers: { "Referer": "https://www.enoden-location.jp/?mode=1",
        "User-Agent": "Mozilla/5.0" } });
    const body = await upstream.text();
    if (upstream.ok)
      relayCache.set("enoden:trains", { at: Date.now(), body });
    return jsonResponse(request, body, upstream.status,
      { "Cache-Control": "public, max-age=10" });
  }
  /* IGR: ジョルダンMovEasy JSON（約155KB・5言語）からjaのみ抽出 */
  if (url.pathname === "/igr/trains") {
    const cached = relayCache.get("igr:trains");
    if (cached && Date.now() - cached.at < 15 * 1000)
      return jsonResponse(request, cached.body, 200,
        { "Cache-Control": "public, max-age=15" });
    const upstream = await fetch(
      "https://igr.jorudan.biz/contents/realtime_info.json",
      { headers: { "User-Agent": "Mozilla/5.0" } });
    if (!upstream.ok)
      return jsonResponse(request, { error: "upstream " + upstream.status }, 502);
    const data = await upstream.json();
    const ja = (v) => (v && typeof v === "object" ? (v.ja || "") : (v || ""));
    const out = { filedate: ja(data.filedate), datas: (data.datas || []).map((slot) => ({
      disp_name: slot.disp_name || "", direction: slot.direction,
      datas: (slot.datas || []).map((r) => {
        const tt = r.timetable || {};
        return { line_no: r.line_no || "", delay: r.dely_time_min || 0,
          type: ja(tt.line_kubun_ml), dest: ja(tt.shuten_ml),
          stations: (tt.stations || []).map((s) => ({
            name: ja(s.station_ml), arr: ja(s.arr_time), dep: ja(s.dep_time),
            arrDely: ja(s.arr_time_dely), depDely: ja(s.dep_time_dely),
            passed: s.is_passed ? 1 : 0 })) };
      }) })) };
    const body = JSON.stringify(out);
    relayCache.set("igr:trains", { at: Date.now(), body });
    return jsonResponse(request, body, 200,
      { "Cache-Control": "public, max-age=15" });
  }
  /* 青い森: 公式SVG（httpのみ）を取得して列車スロットをJSON化 */
  if (url.pathname === "/aoimori/trains") {
    const cached = relayCache.get("aoimori:trains");
    if (cached && Date.now() - cached.at < 30 * 1000)
      return jsonResponse(request, cached.body, 200,
        { "Cache-Control": "public, max-age=30" });
    const upstream = await fetch("http://aoimoriunkou.xsrv.jp/aoi_jp.svg",
      { headers: { "User-Agent": "Mozilla/5.0" } });
    if (!upstream.ok)
      return jsonResponse(request, { error: "upstream " + upstream.status }, 502);
    const svg = await upstream.text();
    const date = (svg.match(/date="([^"]*)"/) || [])[1] || "";
    const trains = [];
    const slotRe = /<svg id="(up|dw)"[^>]*style="display:(none|inherit);?"[^>]*>([\s\S]*?)<\/svg>/g;
    let m;
    while ((m = slotRe.exec(svg))) {
      if (m[2] !== "inherit") continue;
      const path = m[3].match(/<path id="(\d{4})"[^>]*text1="([^"]*)"[^>]*text2="([^"]*)"[^>]*text3="([^"]*)"[^>]*text4="([^"]*)"/);
      if (!path || !path[2]) continue;
      trains.push({ slot: +path[1].slice(0, 2), up: m[1] === "up",
        dest: path[2], type: path[3].replace(/[▲▼]/g, "").trim() || "普通",
        label: path[4], delay: parseInt(path[5], 10) || 0 });
    }
    const body = JSON.stringify({ date, trains });
    relayCache.set("aoimori:trains", { at: Date.now(), body });
    return jsonResponse(request, body, 200,
      { "Cache-Control": "public, max-age=30" });
  }
  /* IRいしかわ: ODPT風JSON（CORS遮断のため中継） */
  if (url.pathname === "/irishikawa/trains") {
    const cached = relayCache.get("ir:trains");
    if (cached && Date.now() - cached.at < 15 * 1000)
      return jsonResponse(request, cached.body, 200,
        { "Cache-Control": "public, max-age=15" });
    const upstream = await fetch(
      "https://www.ishikawa-railway.jp/api/v1/trains",
      { headers: { "User-Agent": "Mozilla/5.0" } });
    const body = await upstream.text();
    if (upstream.ok)
      relayCache.set("ir:trains", { at: Date.now(), body });
    return jsonResponse(request, body, upstream.status,
      { "Cache-Control": "public, max-age=15" });
  }
  /* ハピラインふくい: ハピラインNAVI traffic_info.json 中継 */
  if (url.pathname === "/hapiline/trains") {
    const cached = relayCache.get("hapi:trains");
    if (cached && Date.now() - cached.at < 15 * 1000)
      return jsonResponse(request, cached.body, 200,
        { "Cache-Control": "public, max-age=15" });
    const upstream = await fetch(
      "https://trainlocation.hapi-line.co.jp/data/traffic_info.json?" +
        Date.now(),
      { headers: { "User-Agent": "Mozilla/5.0",
        "Referer": "https://trainlocation.hapi-line.co.jp/" } });
    const body = await upstream.text();
    if (upstream.ok)
      relayCache.set("hapi:trains", { at: Date.now(), body });
    return jsonResponse(request, body, upstream.status,
      { "Cache-Control": "public, max-age=15" });
  }

  /* 静的GTFS時刻表: 当日有効便だけをコンパクトJSONで返す。
     富山地鉄・万葉線はgtfs-data.jp（CC0）、函館市電はODPT公開（CC BY 4.0）、
     豊橋鉄道はbus-vision GTFS。trip_idがGTFS-RTと一致する事業者は
     在線列車の停車駅・時刻・行先が確定する。 */
  const gtfsTt = url.pathname.match(/^\/gtfs-timetable\/(toyama|manyo|hakodate|toyohashi)$/);
  if (gtfsTt) {
    const op = gtfsTt[1];
    let date = url.searchParams.get("date") || "";
    if (!date) {
      const now = new Date(Date.now() + 9 * 3600 * 1000);
      if (now.getUTCHours() < 4) now.setUTCDate(now.getUTCDate() - 1);
      date = now.toISOString().slice(0, 10).replace(/-/g, "");
    }
    if (!/^20\d{6}$/.test(date) ||
        [...url.searchParams.keys()].some((k) => k !== "date"))
      return jsonResponse(request, { error: "bad request" }, 400);
    const key = "gtfs-tt:" + op + ":" + date;
    const cached = relayCache.get(key);
    if (cached && Date.now() - cached.at < 6 * 3600 * 1000)
      return jsonResponse(request, cached.body, 200,
        { "Cache-Control": "public, max-age=3600" });
    const FEEDS = {
      toyama: "https://api.gtfs-data.jp/v2/organizations/chitetsu/feeds/chitetsushinaidensha/files/feed.zip?rid=current",
      manyo: "https://api.gtfs-data.jp/v2/organizations/manyosen/feeds/manyosen/files/feed.zip?rid=current",
      hakodate: "https://api-public.odpt.org/api/v4/files/odpt/HakodateCity/Alllines.zip?date=current",
      toyohashi: "https://loc.bus-vision.jp/gtfs_v2/toyohashitetsudo/gtfsFeed",
    };
    try {
      const upstream = await fetch(FEEDS[op],
        { headers: { "User-Agent": "Mozilla/5.0" } });
      if (!upstream.ok) throw new Error("upstream " + upstream.status);
      const data = await gtfsTimetableForDate(await upstream.arrayBuffer(), date);
      const body = JSON.stringify(data);
      relayCache.set(key, { at: Date.now(), body });
      return jsonResponse(request, body, 200,
        { "Cache-Control": "public, max-age=3600" });
    } catch (e) {
      if (cached) return jsonResponse(request, cached.body, 200,
        { "Cache-Control": "public, max-age=3600" });
      return jsonResponse(request, { error: "upstream" }, 502);
    }
  }
  /* 宇都宮ライトレール: Lロケ route_ttable（12ルート）を集約し、
     当日DayTypeの便を復元して返す。SujiIdで在線と照合できる。
     2027-01-04/09改正に追随するためキャッシュは1時間。 */
  if (url.pathname === "/utsunomiya/timetable") {
    const cached = relayCache.get("utsu-tt");
    if (cached && Date.now() - cached.at < 3600 * 1000)
      return jsonResponse(request, cached.body, 200,
        { "Cache-Control": "public, max-age=3600" });
    try {
      const routesRes = await fetch(
        "https://miyarail.busyohou.jp/api/v2/busstop/routes",
        { headers: { "User-Agent": "Mozilla/5.0" } });
      const routes = await routesRes.json();
      const list = Array.isArray(routes) ? routes : (routes.Routes || routes.routes || []);
      const now = new Date(Date.now() + 9 * 3600 * 1000);
      if (now.getUTCHours() < 4) now.setUTCDate(now.getUTCDate() - 1);
      const ymd = now.toISOString().slice(0, 10).replace(/-/g, "");
      const trips = [];
      for (const r of list) {
        const rid = r.RouteId || r.routeId || r.Id || r.id;
        if (!rid) continue;
        const ttRes = await fetch(
          "https://miyarail.busyohou.jp/api/v1/busstop/route_ttable/?rid=" +
            encodeURIComponent(rid),
          { headers: { "User-Agent": "Mozilla/5.0" } });
        if (!ttRes.ok) continue;
        const tt = await ttRes.json();
        tt.RouteId = rid; tt.RouteName = r.Name || r.RouteName || "";
        const dayType = utsunomiyaDayType(tt, ymd);
        if (dayType == null) continue;
        trips.push(...utsunomiyaTrips(tt, dayType));
      }
      const body = JSON.stringify({ date: ymd, trips });
      relayCache.set("utsu-tt", { at: Date.now(), body });
      return jsonResponse(request, body, 200,
        { "Cache-Control": "public, max-age=3600" });
    } catch (e) {
      if (cached) return jsonResponse(request, cached.body, 200,
        { "Cache-Control": "public, max-age=3600" });
      return jsonResponse(request, { error: "upstream" }, 502);
    }
  }
  /* 東京さくらトラム: ODPT列車時刻表（calendar指定で1000件上限を回避）。
     在線trainNumber+当日calendarで照合する。 */
  if (url.pathname === "/sakura/timetable") {
    const cal = url.searchParams.get("calendar") || "";
    if (!["Weekday", "Saturday", "Holiday"].includes(cal) ||
        [...url.searchParams.keys()].some((k) => k !== "calendar"))
      return jsonResponse(request, { error: "bad request" }, 400);
    return cachedUpstream(request, "sakura-tt:" + cal,
      "https://api-public.odpt.org/api/v4/odpt:TrainTimetable" +
        "?odpt:railway=odpt.Railway:Toei.Arakawa" +
        "&odpt:calendar=odpt.Calendar:" + cal,
      3600 * 1000);
  }
  /* 富山地鉄市内・万葉線: buscatch GTFS-RT (.pb) バイナリ中継 */
  const gtfsrt = url.pathname.match(/^\/gtfsrt\/(toyama|manyo)$/);
  if (gtfsrt) {
    const key = "gtfsrt:" + gtfsrt[1];
    const cached = relayCache.get(key);
    if (cached && Date.now() - cached.at < 15 * 1000)
      return new Response(cached.body, { status: 200, headers: {
        "Content-Type": "application/x-protobuf",
        "Cache-Control": "public, max-age=15", ...corsHeaders(request) } });
    const upstream = await fetch(
      "https://gtfs-rt-files.buscatch.jp/toyama/" +
        (gtfsrt[1] === "toyama" ? "chitetsu_tram" : "manyo_line") +
        "/VehiclePositions.pb",
      { headers: { "User-Agent": "Mozilla/5.0" } });
    if (!upstream.ok)
      return jsonResponse(request, { error: "upstream " + upstream.status }, 502);
    const body = await upstream.arrayBuffer();
    relayCache.set(key, { at: Date.now(), body });
    return new Response(body, { status: 200, headers: {
      "Content-Type": "application/x-protobuf",
      "Cache-Control": "public, max-age=15", ...corsHeaders(request) } });
  }
  /* 豊橋鉄道: のってみりん＋埋め込みJSON＋車両詳細で行先解決 */
  if (url.pathname === "/toyohashi/trains") {
    const cached = relayCache.get("toyohashi:trains");
    if (cached && Date.now() - cached.at < 30 * 1000)
      return jsonResponse(request, cached.body, 200,
        { "Cache-Control": "public, max-age=30" });
    const vehicles = [];
    for (const [line, cd] of [["atsumi", 64], ["city", 65]]) {
      const upstream = await fetch(
        "https://bus-viewer.jp/toyotetsu/view/approachMap.html?lineMapCd=" +
          cd + "&lang=0",
        { headers: { "User-Agent": "Mozilla/5.0" } });
      if (!upstream.ok) continue;
      const html = await upstream.text();
      const items = [];
      const re = /"stopNm":"([^"]*)"[^}]*?"passTime":"([^"]*)"[^}]*?"floor":"([^"]*)"[^}]*?"vehicleCorpCd":"([^"]*)","vehicleCd":"([^"]*)"/g;
      let m;
      while ((m = re.exec(html)))
        items.push({ line, stopNm: m[1], passTime: m[2], floor: m[3],
          vehicleCorpCd: m[4], vehicleCd: m[5], dest: "" });
      await Promise.all(items.map(async (v) => {
        try {
          const detail = await fetch(
            "https://bus-viewer.jp/toyotetsu/view/mapApproachVehicle.html" +
              "?vehicleCorpCd=" + v.vehicleCorpCd +
              "&vehicleCd=" + v.vehicleCd,
            { headers: { "User-Agent": "Mozilla/5.0" } });
          const text = await detail.text();
          const dm = text.match(/(?:渥美線|市内線)(?:\s*\S+発)?\s*([^\s<]+?行き)/);
          if (dm) v.dest = dm[1];
        } catch (e) { /* 行先不明のまま */ }
      }));
      vehicles.push(...items);
    }
    const body = JSON.stringify({ vehicles });
    relayCache.set("toyohashi:trains", { at: Date.now(), body });
    return jsonResponse(request, body, 200,
      { "Cache-Control": "public, max-age=30" });
  }
  /* えちごトキめき鉄道: 公式「本日の運行状況」当日表（列車番号・
     各駅時刻・区間運休注記）をパースしてJSON化。当日ダイヤのため
     土休日の番号変更（9xxxM等）もその日の番号で引ける。 */
  if (url.pathname === "/tokimeki/timetable") {
    const cached = relayCache.get("tokimeki:timetable");
    if (cached && Date.now() - cached.at < 3600 * 1000)
      return jsonResponse(request, cached.body, 200,
        { "Cache-Control": "public, max-age=3600" });
    const upstream = await fetch(
      "https://www.echigo-tokimeki.co.jp/traininfo/",
      { headers: { "User-Agent": "Mozilla/5.0" } });
    if (!upstream.ok)
      return jsonResponse(request, { error: "upstream " + upstream.status }, 502);
    const html = await upstream.text();
    const trips = [];
    const tables = [...html.matchAll(
      /<div class="timetable">([\s\S]*?)<\/div>/g)].map((x) => x[1]);
    /* 表順: はねうま上り（妙高高原方面）・はねうま下り・
       ひすい上り（泊方面）・ひすい下り（直江津方面）。
       方向は駅列の並びからクライアント側でも判定できるよう
       駅名列をそのまま返す。 */
    const lineIds = ["haneuma", "haneuma", "hisui", "hisui"];
    tables.forEach((tbl, ti) => {
      const head = [...tbl.matchAll(/<th>([^<]*)<\/th>/g)].map((x) => x[1].trim());
      const stations = head.slice(3, -1);
      for (const tr of tbl.match(/<tr>[\s\S]*?<\/tr>/g) || []) {
        const cells = [...tr.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)]
          .map((c) => htmlTextOf(c[1]));
        if (cells.length < 4 || !cells[1]) continue;
        const stops = stations.map((name, i) => ({
          name, time: cells[3 + i] || "" }))
          .filter((s) => s.time);
        if (!stops.length) continue;
        trips.push({ line: lineIds[ti] || "", no: cells[1],
          info: cells[0] || "", from: cells[2] || "",
          to: cells[cells.length - 1] || "", stops });
      }
    });
    const body = JSON.stringify({ trips });
    relayCache.set("tokimeki:timetable", { at: Date.now(), body });
    return jsonResponse(request, body, 200,
      { "Cache-Control": "public, max-age=3600" });
  }
  /* 愛知環状鉄道: 公式在線HTML表をパースしてJSON化。
     4区画×14セル。駅スロットは公式イメージマップ座標から抽出。 */
  if (url.pathname === "/aikan/trains") {
    const cached = relayCache.get("aikan:trains");
    if (cached && Date.now() - cached.at < 30 * 1000)
      return jsonResponse(request, cached.body, 200,
        { "Cache-Control": "public, max-age=30" });
    const upstream = await fetch(
      "https://www.aikanrailway.co.jp/AikanJsp/ZaisenInfo3.jsp",
      { headers: { "User-Agent": "Mozilla/5.0" } });
    if (!upstream.ok)
      return jsonResponse(request, { error: "upstream " + upstream.status }, 502);
    const buf = await upstream.arrayBuffer();
    const html = new TextDecoder("shift_jis").decode(buf);
    /* 区画ごとの [セル位置, 駅index] */
    const blocks = [
      [[0, 0], [2, 1], [5, 2], [8, 3], [10, 4], [12, 5]],
      [[1, 6], [3, 7], [4, 8], [7, 9], [9, 10], [12, 11]],
      [[1, 12], [2, 13], [4, 14], [5, 15], [8, 16], [11, 17]],
      [[0, 18], [3, 19], [6, 20], [9, 21], [13, 22]],
    ];
    const slotIdx = (block, cell) => {
      const pts = blocks[block];
      if (cell <= pts[0][0])
        return pts[0][1] - (pts[0][0] - cell) * 0.5;
      for (let i = 1; i < pts.length; i++) {
        if (cell <= pts[i][0]) {
          const [c0, s0] = pts[i - 1], [c1, s1] = pts[i];
          return s0 + (s1 - s0) * (cell - c0) / (c1 - c0);
        }
      }
      const last = pts[pts.length - 1];
      return last[1] + (cell - last[0]) * 0.5;
    };
    const trains = [];
    const rowRe = /<tr align="center" valign="middle">([\s\S]*?)<\/tr>/g;
    let block = -1, rm;
    while ((rm = rowRe.exec(html))) {
      const row = rm[1];
      if (row.includes("Rail_")) { block++; continue; }
      /* 列車アイコン行（Rail行の直前が上り側、直後が下り側の2行構成） */
      const cells = [...row.matchAll(/<td width="51"[^>]*>([\s\S]*?)<\/td>/g)];
      cells.forEach((c, cell) => {
        const im = c[1].match(
          /Train(?:2000|JR)([RL])?\.gif"[^>]*alt="([0-9A-Za-z]+)\s*([^"]*)"/);
        if (!im) return;
        const delayM = im[3].match(/(\d+)\s*分/);
        trains.push({ no: im[2], dir: im[1] || "R",
          delay: delayM ? +delayM[1] : 0,
          idx: slotIdx(Math.max(0, block + (trains._afterRail ? 0 : 0)), cell),
          block, cell });
      });
    }
    /* Rail行より前のアイコン行はその区画、後の行も同じ区画。
       上の走査では block が Rail 行で進むため、Rail前の行は
       block+1 区画として補正する。 */
    const body = JSON.stringify({ trains: aikanFixBlocks(html, trains, slotIdx) });
    relayCache.set("aikan:trains", { at: Date.now(), body });
    return jsonResponse(request, body, 200,
      { "Cache-Control": "public, max-age=30" });
  }
  return jsonResponse(request, { error: "not allowed" }, 404);
}
/* 愛環: 区画判定をやり直す（Rail_1..4 の前後行がその区画の列車行） */
function aikanFixBlocks(html, trains, slotIdx) {
  const events = [];
  const rowRe = /<tr align="center" valign="middle">([\s\S]*?)<\/tr>/g;
  let rm, order = 0;
  while ((rm = rowRe.exec(html))) {
    const row = rm[1];
    if (/Rail_(\d)\.gif/.test(row))
      events.push({ order: order++, rail: +row.match(/Rail_(\d)\.gif/)[1] - 1 });
    else if (row.includes("Train2000") || row.includes("TrainJR"))
      events.push({ order: order++, row });
    else order++;
  }
  const out = [];
  let currentBlock = 0;
  for (const ev of events) {
    if (ev.rail != null) { currentBlock = ev.rail; continue; }
    /* Rail行の直前行は次の区画、直後行はその区画。
       直前か直後かは次のイベントが Rail かで判定する */
    const next = events[events.indexOf(ev) + 1];
    const block = next && next.rail != null ? next.rail : currentBlock;
    const cells = [...ev.row.matchAll(/<td width="51"[^>]*>([\s\S]*?)<\/td>/g)];
    cells.forEach((c, cell) => {
      const im = c[1].match(
        /Train(?:2000|JR)([RL])?\.gif"[^>]*alt="([0-9A-Za-z]+)\s*([^"]*)"/);
      if (!im) return;
      const delayM = im[3].match(/(\d+)\s*分/);
      out.push({ no: im[2], dir: im[1] || "R",
        delay: delayM ? +delayM[1] : 0, idx: slotIdx(block, cell) });
    });
  }
  return out;
}

/* ===== ログイン同期（SNS連携） =====
   Google: クライアントが Google Identity Services のIDトークンを
   Authorization: Bearer で送り、Worker が tokeninfo で検証する
   （aud=env.GOOGLE_CLIENT_ID 必須）。
   GitHub / Discord / LINE / X: Worker が OAuth 2.0 認可コードフロー
   （X は PKCE 付き）を仲介する。
     GET /sync/providers          有効なプロバイダ一覧
     GET /sync/auth/<provider>    認可画面へリダイレクト
     GET /sync/callback/<provider> コード交換→セッション発行→アプリへ戻る
     DELETE /sync/session         セッション破棄（ログアウト）
   セッショントークンは KV (JR_KV) に30日保存し、同期データは
   sync:<provider>:<sub>（Google は従来通り sync:<sub>）キーに保存する。
   各社のクライアントID/シークレットは Worker の環境変数・シークレット
   （GITHUB_CLIENT_ID/SECRET 等）で設定し、未設定の社は無効。
   発行手順は README「ログイン同期」参照。 */
const SYNC_PROVIDERS = {
  github: {
    label: "GitHub", idEnv: "GITHUB_CLIENT_ID", secretEnv: "GITHUB_CLIENT_SECRET",
    authorizeUrl: "https://github.com/login/oauth/authorize",
    tokenUrl: "https://github.com/login/oauth/access_token",
    userUrl: "https://api.github.com/user", scope: "read:user",
    userHeaders: { Accept: "application/vnd.github+json", "User-Agent": "japan-transit-location" },
    pick: (u) => ({ sub: String(u.id || ""), label: u.login || "" }),
  },
  discord: {
    label: "Discord", idEnv: "DISCORD_CLIENT_ID", secretEnv: "DISCORD_CLIENT_SECRET",
    authorizeUrl: "https://discord.com/oauth2/authorize",
    tokenUrl: "https://discord.com/api/oauth2/token",
    userUrl: "https://discord.com/api/users/@me", scope: "identify",
    pick: (u) => ({ sub: String(u.id || ""), label: u.username || "" }),
  },
  line: {
    label: "LINE", idEnv: "LINE_CLIENT_ID", secretEnv: "LINE_CLIENT_SECRET",
    authorizeUrl: "https://access.line.me/oauth2/v2.1/authorize",
    tokenUrl: "https://api.line.me/oauth2/v2.1/token",
    userUrl: "https://api.line.me/v2/profile", scope: "profile openid",
    pick: (u) => ({ sub: String(u.userId || ""), label: u.displayName || "" }),
  },
  x: {
    label: "X", idEnv: "X_CLIENT_ID", secretEnv: "X_CLIENT_SECRET",
    authorizeUrl: "https://twitter.com/i/oauth2/authorize",
    tokenUrl: "https://api.twitter.com/2/oauth2/token",
    userUrl: "https://api.twitter.com/2/users/me", scope: "tweet.read users.read",
    pkce: true, basicAuthToken: true,
    pick: (u) => ({ sub: String(u.data?.id || ""),
      label: u.data?.username ? "@" + u.data.username : "" }),
  },
};
function syncProviderEnabled(env, id) {
  const c = SYNC_PROVIDERS[id];
  return !!(c && env && env[c.idEnv] && env[c.secretEnv] && env.JR_KV);
}
function syncRandomHex(bytes = 32) {
  const a = new Uint8Array(bytes); crypto.getRandomValues(a);
  return [...a].map((b) => b.toString(16).padStart(2, "0")).join("");
}
async function syncPkceChallenge(verifier) {
  const digest = await crypto.subtle.digest("SHA-256",
    new TextEncoder().encode(verifier));
  return btoa(String.fromCharCode(...new Uint8Array(digest)))
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function syncReturnUrlOk(u) {
  try {
    const url = new URL(u);
    return url.protocol === "https:" && url.hostname === "mamouna.net" ||
      (url.hostname === "127.0.0.1" || url.hostname === "localhost");
  } catch { return false; }
}
async function handleSyncAuth(request, env, url, providerId) {
  const c = SYNC_PROVIDERS[providerId];
  if (!c || !syncProviderEnabled(env, providerId))
    return jsonResponse(request, { error: "not configured" }, 501);
  const returnUrl = url.searchParams.get("return") || "";
  if (!syncReturnUrlOk(returnUrl))
    return jsonResponse(request, { error: "bad return url" }, 400);
  const state = syncRandomHex();
  const record = { provider: providerId, returnUrl };
  const params = new URLSearchParams({
    client_id: env[c.idEnv], response_type: "code", scope: c.scope, state,
    redirect_uri: url.origin + "/sync/callback/" + providerId,
  });
  if (c.pkce) {
    record.verifier = syncRandomHex(48);
    params.set("code_challenge", await syncPkceChallenge(record.verifier));
    params.set("code_challenge_method", "S256");
  }
  await env.JR_KV.put("syncstate:" + state, JSON.stringify(record),
    { expirationTtl: 600 });
  return Response.redirect(c.authorizeUrl + "?" + params.toString(), 302);
}
async function handleSyncCallback(request, env, url, providerId) {
  const c = SYNC_PROVIDERS[providerId];
  if (!c || !syncProviderEnabled(env, providerId))
    return jsonResponse(request, { error: "not configured" }, 501);
  const code = url.searchParams.get("code") || "";
  const state = url.searchParams.get("state") || "";
  const raw = state ? await env.JR_KV.get("syncstate:" + state) : null;
  if (!code || !raw) return jsonResponse(request, { error: "bad state" }, 400);
  await env.JR_KV.delete("syncstate:" + state);
  const record = JSON.parse(raw);
  if (record.provider !== providerId || !syncReturnUrlOk(record.returnUrl))
    return jsonResponse(request, { error: "bad state" }, 400);
  const body = new URLSearchParams({
    grant_type: "authorization_code", code,
    redirect_uri: url.origin + "/sync/callback/" + providerId,
    client_id: env[c.idEnv],
  });
  const headers = { "Content-Type": "application/x-www-form-urlencoded",
    Accept: "application/json" };
  if (c.basicAuthToken)
    headers.Authorization = "Basic " + btoa(env[c.idEnv] + ":" + env[c.secretEnv]);
  else body.set("client_secret", env[c.secretEnv]);
  if (record.verifier) body.set("code_verifier", record.verifier);
  const tr = await fetch(c.tokenUrl, { method: "POST", headers, body });
  if (!tr.ok) return jsonResponse(request, { error: "token exchange failed" }, 502);
  const tj = await tr.json().catch(() => null);
  if (!tj?.access_token)
    return jsonResponse(request, { error: "token exchange failed" }, 502);
  const ur = await fetch(c.userUrl, { headers: {
    Authorization: "Bearer " + tj.access_token, ...(c.userHeaders || {}) } });
  if (!ur.ok) return jsonResponse(request, { error: "profile fetch failed" }, 502);
  const { sub, label } = c.pick(await ur.json());
  if (!sub) return jsonResponse(request, { error: "profile fetch failed" }, 502);
  const session = syncRandomHex();
  await env.JR_KV.put("syncsession:" + session,
    JSON.stringify({ provider: providerId, sub, label }),
    { expirationTtl: 60 * 60 * 24 * 30 });
  const back = new URL(record.returnUrl);
  back.hash = new URLSearchParams({ sync_token: session,
    sync_provider: c.label, sync_label: label }).toString();
  return Response.redirect(back.toString(), 302);
}
async function verifyGoogleToken(token, env) {
  if (!env || !env.GOOGLE_CLIENT_ID) return { error: "not configured", status: 501 };
  const r = await fetch("https://oauth2.googleapis.com/tokeninfo?id_token=" +
    encodeURIComponent(token));
  if (!r.ok) return { error: "unauthorized", status: 401 };
  const info = await r.json();
  if (info.aud !== env.GOOGLE_CLIENT_ID || !info.sub ||
      !/^(https:\/\/)?accounts\.google\.com$/.test(info.iss || "") ||
      (+info.exp || 0) * 1000 < Date.now())
    return { error: "unauthorized", status: 401 };
  return { provider: "google", sub: info.sub, email: info.email || "" };
}
async function verifySyncAuth(request, env) {
  const auth = request.headers.get("Authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!token) return { error: "unauthorized", status: 401 };
  if (env?.JR_KV) {
    const raw = await env.JR_KV.get("syncsession:" + token);
    if (raw) {
      const s = JSON.parse(raw);
      return { provider: s.provider, sub: s.sub, email: s.label || "" };
    }
  }
  return verifyGoogleToken(token, env);
}
async function handleSync(request, env) {
  const v = await verifySyncAuth(request, env);
  if (v.error) return jsonResponse(request, { error: v.error }, v.status);
  if (!env.JR_KV) return jsonResponse(request, { error: "kv unavailable" }, 501);
  const key = v.provider === "google" ? "sync:" + v.sub
    : "sync:" + v.provider + ":" + v.sub;
  if (request.method === "GET") {
    const raw = await env.JR_KV.get(key);
    return jsonResponse(request, raw ? JSON.parse(raw)
      : { data: null, updatedAt: 0, email: v.email });
  }
  if (request.method === "PUT") {
    const body = await request.json().catch(() => null);
    if (!body || typeof body.data !== "object" || body.data === null ||
        JSON.stringify(body.data).length > 200000)
      return jsonResponse(request, { error: "bad request" }, 400);
    const updatedAt = +body.updatedAt || Date.now();
    const raw = await env.JR_KV.get(key);
    const cur = raw ? JSON.parse(raw) : null;
    if (cur && cur.updatedAt > updatedAt)
      return jsonResponse(request, { ok: false, updatedAt: cur.updatedAt });
    await env.JR_KV.put(key, JSON.stringify(
      { data: body.data, updatedAt, email: v.email }));
    return jsonResponse(request, { ok: true, updatedAt });
  }
  return jsonResponse(request, { error: "not allowed" }, 404);
}
/* ===== 現在地から近い駅・バス停 =====
   駅: HeartRails Express 最寄駅情報取得API（登録不要）。
   バス停: OpenStreetMap（ODbL）をブラウザからOverpass APIで検索する。
   座標は検索にのみ使い、保存・キャッシュしない。 */
function haversineM(lat1, lon1, lat2, lon2) {
  const rad = (d) => d * Math.PI / 180;
  const a = Math.sin(rad(lat2 - lat1) / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) *
    Math.sin(rad(lon2 - lon1) / 2) ** 2;
  return Math.round(6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}
async function nearbyStations(lat, lon) {
  const r = await fetch("https://express.heartrails.com/api/json?method=getStations&x=" +
    lon + "&y=" + lat, { headers: { "User-Agent": "japan-transit-location/1.0" } });
  if (!r.ok) throw new Error("heartrails " + r.status);
  const d = await r.json();
  const rows = (d.response?.station || []).map((s) => ({
    name: s.name, line: s.line, prefecture: s.prefecture,
    lat: s.y, lon: s.x,
    distance: parseInt(String(s.distance || "").replace(/[^0-9]/g, ""), 10) ||
      haversineM(lat, lon, s.y, s.x),
  })).sort((a, b) => a.distance - b.distance);
  /* 同名で近接する駅（乗換駅の各社ホーム等）は1駅にまとめ、路線を併記する */
  const merged = [];
  for (const row of rows) {
    const hit = merged.find((m) => m.name === row.name &&
      haversineM(m.lat, m.lon, row.lat, row.lon) < 800);
    if (hit) {
      if (!hit.lines.includes(row.line)) hit.lines.push(row.line);
    } else {
      merged.push({ name: row.name, lines: [row.line],
        prefecture: row.prefecture, lat: row.lat, lon: row.lon,
        distance: row.distance });
    }
    if (merged.length >= 5 && row.distance > merged[4].distance + 800) break;
  }
  return merged.slice(0, 5);
}
async function handleNearby(request, url) {
  const lat = Number(url.searchParams.get("lat"));
  const lon = Number(url.searchParams.get("lon"));
  if (!Number.isFinite(lat) || !Number.isFinite(lon) ||
      lat < 20 || lat > 46 || lon < 122 || lon > 154) {
    return jsonResponse(request, { error: "bad request" }, 400);
  }
  /* バス停（OpenStreetMap/Overpass）はWorker経由だと取得できないため
     ブラウザから直接検索する。ここでは駅（HeartRails）のみ返す。 */
  try {
    const stations = await nearbyStations(lat, lon);
    return jsonResponse(request, { stations, stationError: false },
      200, { "Cache-Control": "no-store" });
  } catch (e) {
    return jsonResponse(request, { stations: [], stationError: true },
      200, { "Cache-Control": "no-store" });
  }
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(request) });
    }
    if (url.pathname === "/sync") {
      return handleSync(request, env);
    }
    if (url.pathname === "/sync/providers" && request.method === "GET") {
      return jsonResponse(request, { providers: Object.keys(SYNC_PROVIDERS)
        .filter((id) => syncProviderEnabled(env, id))
        .map((id) => ({ id, label: SYNC_PROVIDERS[id].label })) });
    }
    if (url.pathname === "/sync/session" && request.method === "DELETE") {
      const auth = request.headers.get("Authorization") || "";
      const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
      if (token && env?.JR_KV) await env.JR_KV.delete("syncsession:" + token);
      return jsonResponse(request, { ok: true });
    }
    const syncAuthM = url.pathname.match(/^\/sync\/(auth|callback)\/([a-z]+)$/);
    if (syncAuthM && request.method === "GET") {
      return syncAuthM[1] === "auth"
        ? handleSyncAuth(request, env, url, syncAuthM[2])
        : handleSyncCallback(request, env, url, syncAuthM[2]);
    }
    if (request.method !== "GET") {
      return jsonResponse(request, { error: "not allowed" }, 404);
    }
    try {
      if (url.pathname.startsWith("/navitime/timetable/") ||
          url.pathname === "/metro/timetable" ||
          url.pathname.startsWith("/keisei/timetable/") ||
          url.pathname === "/keikyu/timetable" ||
          url.pathname.startsWith("/yokohama/timetable/") ||
          url.pathname.startsWith("/srail/timetable/") ||
          url.pathname.startsWith("/aikan/timetable/") ||
          url.pathname.startsWith("/aoimori/timetable/") ||
          url.pathname.startsWith("/irishikawa/timetable/") ||
          url.pathname.startsWith("/ainokaze/timetable/") ||
          url.pathname === "/tobu/timetable" ||
          url.pathname === "/jr/routes") {
        return await handleTimetable(request, url);
      }
      if (url.pathname.startsWith("/keikyu/")) {
        return await handleKeikyu(request, url);
      }
      if (url.pathname.startsWith("/tx/")) {
        return await handleTx(request, url);
      }
      if (url.pathname.startsWith("/toei/")) {
        return await handleToei(request, url);
      }
      if (url.pathname === "/metro/detail") {
        const numbering = url.searchParams.get("numbering") || "";
        const trainNo = url.searchParams.get("train_no") || "";
        if (!/^[A-Za-z]{1,3}[0-9]{1,3}$/.test(numbering) ||
            !/^[0-9A-Za-z]{1,12}$/.test(trainNo) ||
            [...url.searchParams.keys()].some((k) => k !== "numbering" && k !== "train_no")) {
          return jsonResponse(request, { error: "bad request" }, 400);
        }
        const upstream = await fetch(
          "https://tokyometroapp.cld.navitime.jp/api/train/congestion?numbering=" +
          encodeURIComponent(numbering) + "&train_no=" + encodeURIComponent(trainNo) + "&lang=ja");
        const body = await upstream.text();
        return jsonResponse(request, body, upstream.status,
          { "Cache-Control": "public, max-age=30" });
      }
      if (url.pathname.startsWith("/tobu/")) {
        return await handleTobu(request, url);
      }
      if (url.pathname.startsWith("/tokyu/")) {
        return await handleTokyu(request, env, url);
      }
      if (url.pathname.startsWith("/jrwest/")) {
        return await handleJrWest(request, url);
      }
      if (url.pathname.startsWith("/jrhokkaido/")) {
        return await handleJrHokkaido(request, url);
      }
      if (url.pathname.startsWith("/keihan/")) {
        return await handleKeihan(request, url);
      }
      if (url.pathname.startsWith("/meitetsu/")) {
        return await handleMeitetsu(request, url);
      }
      if (url.pathname.startsWith("/kintetsu/")) {
        return await handleKintetsu(request, url);
      }
      if (url.pathname.startsWith("/osakametro/")) {
        return await handleOsakaMetro(request, env, url);
      }
      if (url.pathname.startsWith("/nishitetsu/")) {
        return await handleNishitetsu(request, url);
      }
      if (url.pathname.startsWith("/jrcentral/")) {
        return await handleJrCentral(request, url);
      }
      if (url.pathname.startsWith("/shinkansen/")) {
        return await handleShinkansen(request, url);
      }
      if (url.pathname.startsWith("/jrshikoku/")) {
        return await handleJrShikoku(request, url);
      }
      if (url.pathname.startsWith("/jrdoko/")) {
        return await handleJrDoko(request, url);
      }
      if (url.pathname.startsWith("/hankyu/")) {
        return await handleHankyu(request, env, url);
      }
      if (url.pathname.startsWith("/hanshin/")) {
        return await handleHanshin(request, url);
      }
      if (url.pathname.startsWith("/nankai/")) {
        return await handleNankai(request, url);
      }
      if (url.pathname === "/nearby") {
        return await handleNearby(request, url);
      }
      if (url.pathname.startsWith("/bus/")) {
        return await handleBus(request, env, url);
      }
      if (url.pathname.startsWith("/enoden/") ||
          url.pathname.startsWith("/igr/") ||
          url.pathname.startsWith("/aoimori/") ||
          url.pathname.startsWith("/irishikawa/") ||
          url.pathname.startsWith("/hapiline/") ||
          url.pathname.startsWith("/gtfsrt/") ||
          url.pathname.startsWith("/gtfs-timetable/") ||
          url.pathname === "/utsunomiya/timetable" ||
          url.pathname === "/sakura/timetable" ||
          url.pathname.startsWith("/toyohashi/") ||
          url.pathname.startsWith("/tokimeki/") ||
          url.pathname.startsWith("/aikan/")) {
        return await handleExtraOperators(request, url);
      }
      if (url.pathname.startsWith("/probe/")) {
        return await handleProbe(request, url);
      }
      if (url.pathname.startsWith("/jr/")) {
        return await handleJr(request, env, url);
      }
      if (!ALLOWED.some((re) => re.test(url.pathname))) {
        return jsonResponse(request, { error: "not allowed" }, 404);
      }
      if (url.pathname.startsWith("/romancecars")) {
        return await handleRomance(request, url);
      }
      const key = await getKey();
      const upstream = await fetch(API_ORIGIN + url.pathname + url.search, {
        headers: { "x-api-key": key },
      });
      const body = await upstream.text();
      return jsonResponse(request, body, upstream.status, { "Cache-Control": "public, max-age=15" });
    } catch (e) {
      return jsonResponse(request, { error: String(e && e.message || e) }, 502);
    }
  },
};
