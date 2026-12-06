// Copies the static site into dist/ and fills in the absolute site URL that
// link previews (WhatsApp, iMessage, Telegram) need for og:image / og:url.
//
// On Vercel the production domain comes from VERCEL_PROJECT_PRODUCTION_URL.
// To force a custom domain, set SITE_URL (e.g. https://jubilee.example.com)
// in the Vercel project's Environment Variables.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'dist');

const host =
  process.env.SITE_URL ||
  process.env.VERCEL_PROJECT_PRODUCTION_URL ||
  process.env.VERCEL_URL ||
  '';
const siteUrl = host ? (host.startsWith('http') ? host : `https://${host}`).replace(/\/$/, '') : '';

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

for (const dir of ['css', 'js', 'images']) {
  cpSync(join(root, dir), join(out, dir), { recursive: true });
}

const html = readFileSync(join(root, 'index.html'), 'utf8').replaceAll('__SITE_URL__', siteUrl);
writeFileSync(join(out, 'index.html'), html);

console.log(`Built dist/ (link previews use: ${siteUrl || 'relative URLs — set SITE_URL for absolute'})`);
