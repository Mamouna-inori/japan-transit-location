// 世代ずれ対策: ハッシュ付きassetsを現行＋旧2世代分残す。
// 旧index.html（HTTP/CDN/SWキャッシュ）が削除済みengine-*.jsを参照して
// 初期化に失敗するのを防ぐため、ビルドで旧assetsを全削除しない。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const assetsDir = path.join(root, 'assets');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const current = new Set([...html.matchAll(/(?:src|href)="\.\/assets\/([^"]+)"/g)].map((m) => m[1]));
// engine等の遅延チャンクはindex.htmlに直接出ないため、現行index JS内の参照も拾う
for (const name of [...current]) {
  if (!name.endsWith('.js')) continue;
  const js = fs.readFileSync(path.join(assetsDir, name), 'utf8');
  for (const m of js.matchAll(/assets\/([A-Za-z0-9_-]+\.(?:js|css))/g)) current.add(m[1]);
  for (const m of js.matchAll(/["'](?:\.\/)?([A-Za-z]+-[A-Za-z0-9_-]+\.js)["']/g)) {
    if (fs.existsSync(path.join(assetsDir, m[1]))) current.add(m[1]);
  }
}
const files = fs.readdirSync(assetsDir)
  .map((name) => ({ name, mtime: fs.statSync(path.join(assetsDir, name)).mtimeMs }))
  .sort((a, b) => b.mtime - a.mtime);
const KEEP_OLD = 6; // 旧2世代分（index/engine/css × 2）
let keptOld = 0;
for (const f of files) {
  if (current.has(f.name)) continue;
  if (keptOld < KEEP_OLD) { keptOld += 1; continue; }
  fs.rmSync(path.join(assetsDir, f.name));
  console.log('pruned old asset:', f.name);
}
console.log('assets kept:', fs.readdirSync(assetsDir).sort().join(', '));
