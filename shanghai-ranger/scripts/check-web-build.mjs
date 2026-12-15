// Check the production entry at the same nested path used on the website.
import { readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';

const root = resolve('dist');
const base = new URL('https://evansong.cn/shanghai-ranger/');
const html = readFileSync(resolve(root, 'index.html'), 'utf8');
const urls = Array.from(html.matchAll(/(?:src=|href=|url\()["']?([^"'()\s>]+)/g), m => m[1]);
assert.match(html, /<script[^>]+src="\.\/assets\/[^"]+\.js"/, 'Missing compiled JS entry');
assert(!html.includes('/src/main.tsx'), 'Cannot publish a Vite source entry');
for (const ref of [...urls, 'project-license.json']) {
  const url = new URL(ref, base);
  assert(url.href.startsWith(base.href), `Asset outside game directory: ${ref}`);
  const file = resolve(root, decodeURIComponent(url.pathname.slice(base.pathname.length)));
  const stat = statSync(file);
  assert(stat.isFile() && stat.size > 0, `Missing or empty asset: ${ref}`);
}
console.log(`Checked ${urls.length} web entry references and the game license`);
