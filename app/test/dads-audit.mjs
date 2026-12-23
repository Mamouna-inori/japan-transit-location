// デジタル庁デザインシステム（DADS β版）準拠監査
// 公式トークン @digital-go-jp/design-tokens 2.1.0 と
// 公式サンプル実装のコンポーネント寸法に合っているかを実DOMで検証する。
// 使い方: npm run build && node test/dads-audit.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  let file = path.join(root, decodeURIComponent(url.pathname));
  if (url.pathname.endsWith('/')) file = path.join(file, 'index.html');
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
    res.end(data);
  });
});
await new Promise((r) => server.listen(0, r));
const base = `http://127.0.0.1:${server.address().port}/`;
const exe = process.env.CHROMIUM_PATH
  || `${process.env.HOME}/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome`;
const browser = await chromium.launch({ executablePath: exe });
const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
const page = await context.newPage();
await page.route('**/*', async (route) => {
  const url = route.request().url();
  if (url.startsWith(base) || url.startsWith('data:') || url.startsWith('blob:')) return route.continue();
  // 外部API・フォントはモック（デザイン監査に実データは不要）
  return route.fulfill({ status: 200, contentType: 'application/json',
    headers: { 'Access-Control-Allow-Origin': '*' }, body: '{}' });
});
await page.goto(base, { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(4000);
await page.evaluate(() => window.__trainApp?.setView('more'));
await page.waitForTimeout(800);
await page.evaluate(() => window.__trainApp?.setView('stations'));
await page.waitForTimeout(1500);
// 実データ無しでは駅一覧が空になるため、寸法監査用に全ペインを表示状態にする
await page.evaluate(() => {
  document.querySelectorAll('.pane').forEach((el) => { el.style.display = 'block'; });
});
await page.waitForTimeout(500);

const results = [];
const check = (name, ok, extra = '') => {
  results.push(ok);
  console.log(ok ? 'OK ' : 'NG ', name, extra);
};
const m = await page.evaluate(() => {
  const cs = (el) => (el ? getComputedStyle(el) : null);
  const body = cs(document.body);
  const visible = (sel) => [...document.querySelectorAll(sel)]
    .find((el) => el.getBoundingClientRect().height > 0);
  const chip = visible('.MuiChip-root');
  const search = document.querySelector('.MuiOutlinedInput-root');
  const searchInput = document.querySelector('.MuiOutlinedInput-input');
  const navLabel = document.querySelector('.MuiBottomNavigationAction-label');
  const title = document.querySelector('#appTitle');
  const section = visible('.section-title');
  const listItem = visible('.MuiListItemButton-root');
  const fab = document.querySelector('.MuiFab-root');
  const rootStyle = getComputedStyle(document.documentElement);
  return {
    themeColor: document.querySelector('meta[name="theme-color"]')?.content,
    fontFamily: body.fontFamily,
    bodyFontSize: body.fontSize,
    bodyLineHeight: body.lineHeight,
    bodyColor: body.color,
    bodyBg: body.backgroundColor,
    key900: rootStyle.getPropertyValue('--dads-blue-900').trim(),
    blue50: rootStyle.getPropertyValue('--dads-blue-50').trim(),
    error: rootStyle.getPropertyValue('--dads-red-800').trim(),
    chipH: chip?.getBoundingClientRect().height,
    chipFont: cs(chip)?.fontSize,
    chipRadius: cs(chip)?.borderRadius,
    searchH: search?.getBoundingClientRect().height,
    searchRadius: cs(search)?.borderRadius,
    searchFont: cs(searchInput)?.fontSize,
    navLabelFont: cs(navLabel)?.fontSize,
    titleFont: cs(title)?.fontSize,
    titleWeight: cs(title)?.fontWeight,
    sectionFont: cs(section)?.fontSize,
    listMinH: listItem?.getBoundingClientRect().height,
    fabW: fab?.getBoundingClientRect().width,
    fabRadius: cs(fab)?.borderRadius,
    fabBg: cs(fab)?.backgroundColor,
  };
});
check('theme-color = Blue-900 #0017c1', m.themeColor === '#0017c1', m.themeColor);
check('本文フォント Noto Sans JP', /Noto Sans JP/.test(m.fontFamily), m.fontFamily);
check('本文 Std-17N-170 (17px/1.7)', m.bodyFontSize === '17px' && parseFloat(m.bodyLineHeight) / 17 > 1.65,
  `${m.bodyFontSize}/${m.bodyLineHeight}`);
check('本文色 Gray-900 #1a1a1a', m.bodyColor === 'rgb(26, 26, 26)', m.bodyColor);
check('地色 White', m.bodyBg === 'rgb(255, 255, 255)', m.bodyBg);
check('トークン Blue-900', m.key900 === '#0017c1', m.key900);
check('トークン Blue-50', m.blue50 === '#e8f1fe', m.blue50);
check('トークン error-1 #ec0000', m.error === '#ec0000', m.error);
check('チップ Button sm 高さ36以上', m.chipH >= 36, String(m.chipH));
check('チップ文字16px', m.chipFont === '16px', m.chipFont);
check('チップ radius-6', m.chipRadius === '6px', m.chipRadius);
check('検索 Input lg 高さ56', Math.round(m.searchH) === 56, String(m.searchH));
check('検索 radius-8', m.searchRadius === '8px', m.searchRadius);
check('検索文字16px', m.searchFont === '16px', m.searchFont);
check('下部ナビラベル14px（下限）', m.navLabelFont === '14px', m.navLabelFont);
check('AppBarタイトル 20B', m.titleFont === '20px' && m.titleWeight === '700',
  `${m.titleFont}/${m.titleWeight}`);
check('セクション見出し16px', m.sectionFont === '16px', m.sectionFont);
check('リスト行 min-h-44以上', m.listMinH >= 44, String(m.listMinH));
check('更新ボタン Button lg 高さ56相当・radius-8・key-900（ラベル付き拡張FAB）',
  Math.round(m.fabW) >= 56 && m.fabRadius === '8px' && m.fabBg === 'rgb(0, 23, 193)',
  `${m.fabW}/${m.fabRadius}/${m.fabBg}`);

// フォーカスインジケーター: 黒4pxアウトライン＋黄2pxリング
await page.keyboard.press('Tab');
await page.keyboard.press('Tab');
await page.keyboard.press('Tab');
const focus = await page.evaluate(() => {
  const el = document.activeElement;
  const s = getComputedStyle(el);
  return { tag: el.tagName, cls: el.className, ow: s.outlineWidth, oc: s.outlineColor, shadow: s.boxShadow };
});
check('フォーカス 黒4pxアウトライン', focus.ow === '4px' && focus.oc === 'rgb(0, 0, 0)',
  `${focus.tag}.${focus.cls} ${focus.ow} ${focus.oc}`);
check('フォーカス 黄(Yellow-300)リング', /rgb\(255, 212, 61\)/.test(focus.shadow), focus.shadow);

// ダークモードでもトークン階調が維持されること
await page.evaluate(() => { window.__trainApp.cycleTheme(); window.__trainApp.cycleTheme(); });
await page.waitForTimeout(800);
const dark = await page.evaluate(() => ({
  theme: document.documentElement.dataset.theme,
  bg: getComputedStyle(document.body).backgroundColor,
  color: getComputedStyle(document.body).color,
}));
check('ダークモード Gray-900地・Gray-50文字',
  dark.theme === 'dark' && dark.bg === 'rgb(26, 26, 26)' && dark.color === 'rgb(242, 242, 242)',
  JSON.stringify(dark));

await browser.close();
server.close();
const ng = results.filter((r) => !r).length;
console.log(ng === 0 ? `ALL OK (${results.length} checks)` : `${ng} NG / ${results.length}`);
process.exit(ng === 0 ? 0 : 1);
