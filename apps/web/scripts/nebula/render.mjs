/**
 * Regenerates public/nebula/*.webp: `node scripts/nebula/render.mjs [outDir] [width]` from apps/web.
 * Each texture is drawn by the shader in nebula.html at 3840x2160 and saved smaller for the web.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const out = process.argv[2] ?? 'public/nebula';
const src = Number(process.argv[3] ?? 3840);
const LOOKS = [
  ['intro', 0, 3.1],
  ['movie', 1, 8.4],
  ['book', 2, 5.7],
  ['app', 3, 2.2],
];
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  channel: process.env.CHANNEL ?? 'chrome',
  args: ['--use-angle=default', '--ignore-gpu-blocklist'],
});
const page = await browser.newPage();
page.on('pageerror', (e) => console.error(String(e)));
await page.goto(new URL('./nebula.html', import.meta.url).href);
const save = (name, url) => {
  const buf = Buffer.from(url.split(',')[1], 'base64');
  writeFileSync(`${out}/${name}.webp`, buf);
  console.log(name, Math.round(buf.length / 1024), 'KB');
};
const only = process.env.ONLY?.split(',');
for (const [name, mode, seed] of LOOKS) {
  if (only && !only.includes(name)) continue;
  const draw = (w, q) =>
    page.evaluate((a) => window.render(...a), [mode, seed, src, (src * 9) / 16, w, q]);
  save(name, await draw(Math.min(src, 2560), 0.86));
  if (src >= 3840) save(`${name}-sm`, await draw(1280, 0.82));
}
if (!only) {
  save('stars', await page.evaluate(() => window.stars(2560, 1600, 900, 77, 0.8)));
  save('stars-2', await page.evaluate(() => window.stars(2560, 1600, 260, 4242, 0.8)));
}
await browser.close();
console.log(fileURLToPath(import.meta.url));
