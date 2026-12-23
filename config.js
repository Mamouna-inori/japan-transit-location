// プロキシ（Cloudflare Worker）のURL。
window.ODAKYU_PROXY_BASE = "https://odakyu-train-proxy.kotohanakaki.workers.dev";
// Googleログイン同期のOAuthクライアントID（公開情報。空の間は同期無効）。
// 発行手順は README「ログイン同期」参照。Worker側にも同じ値を
// 環境変数 GOOGLE_CLIENT_ID として設定すること。
window.GOOGLE_CLIENT_ID = "698095916420-ustkm18j5ikb4iilnth0nvfpheer4t3h.apps.googleusercontent.com";
