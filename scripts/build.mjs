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

for (const dir of ['css', 'js', 'images', 'audio']) {
  cpSync(join(root, dir), join(out, dir), { recursive: true });
}

// Tag every stylesheet and script with this build's version, so a browser that
// cached an older copy can never mix old styles with new code.
const version = (process.env.VERCEL_GIT_COMMIT_SHA || Date.now().toString(36)).slice(0, 10);
const html = readFileSync(join(root, 'index.html'), 'utf8')
  .replaceAll('__SITE_URL__', siteUrl)
  .replace(/(href|src)="((?:css|js)\/[^"?]+)"/g, `$1="$2?v=${version}"`);
writeFileSync(join(out, 'index.html'), html);

console.log(`Built dist/ (link previews use: ${siteUrl || 'relative URLs — set SITE_URL for absolute'})`);
