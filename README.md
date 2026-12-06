# Golden Jubilee Invitation

A static, mobile-first invitation site. No framework and no dependencies. Vercel runs one small build step (`scripts/build.mjs`) that copies the site to `dist/` and fills in the absolute link-preview URLs.

## Deploy to Vercel

**Option A: Vercel CLI** (run from this folder)

```
npx vercel          # first time: links/creates the project, makes a preview URL
npx vercel --prod   # publishes to your production URL
```

**Option B: GitHub.** Push this folder to a repository, then on vercel.com choose **Add New → Project** and import it. `vercel.json` already sets the build command and output folder, so leave the defaults as they are.

### Link previews (WhatsApp / iMessage)
When the invitation is shared, the photo and title come from the `og:` tags in `index.html`. On Vercel the build fills in your production domain automatically. If you add a custom domain, set an environment variable `SITE_URL=https://your-domain` in the Vercel project settings and redeploy.

WhatsApp caches previews. If you shared the link before deploying, the old preview may linger for a while.

### Privacy
The page sends `noindex, nofollow` (a meta tag plus a header), so search engines won't list it. Anyone with the link can still open it.

## Files

| Path | What it is |
|------|-----------|
| `index.html` | Page markup |
| `css/style.css` | Original design |
| `css/enhance.css` | Mobile fixes and the animation layer (loaded after `style.css`) |
| `js/app.js` | All interactions (seal, scratch card, countdown, gallery, map, music) |
| `images/` | Photos |
| `scripts/build.mjs` | Vercel build: copies to `dist/` and fills in the site URL |
| `standalone.html` | The original single-file version from the zip, kept for reference and not deployed |

## Preview locally

```
node scripts/build.mjs
python -m http.server 5317 --directory dist
```

Then open http://localhost:5317.
