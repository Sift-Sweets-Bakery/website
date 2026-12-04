# Parents4PASS landing page

A single-page, mobile-first toolkit site for **#Parents4PASS**, powered by SIA Women in Security Forum. Plain HTML, CSS and vanilla JS with a tiny Node build step (no dependencies).

```
src/
  content.json      ← all page copy (emails, captions, FAQs, talking points...)
  config.json       ← domain, GA4 ID, download links, logos, video, feature flags
  styles/tokens.css ← brand colors, fonts, radii (swap the brand here)
  styles/main.css   ← layout and components
  js/main.js        ← copy buttons, tabs, mobile nav, share, analytics events
  assets/           ← images, video, downloadable files
build.mjs           ← renders src/ into dist/
netlify.toml        ← Netlify build + headers
```

## Preview locally

```bash
node build.mjs
```

```bash
npx serve dist
```

Requires Node 18 or newer. The build prints how many placeholder flags are still on the page.

## Editing copy

Open `src/content.json` and change the text between the quotes. A few conventions:

- `[Square brackets]` render as highlighted fill-in fields (for example `[School Name]` in an email).
- Anything containing `TBD` or `PLACEHOLDER` renders as a loud yellow review flag so it is easy to spot before launch. Delete the note once the real copy is in.
- `{{siteUrl}}` is replaced with the site address from `config.json`.
- Inside an email body, `\n\n` starts a new paragraph and `\n` is a line break.
- Draft badges on the email, social and talking points sections come from `"isDraft": true`. Set it to `false` when final copy lands (or turn all badges off with `features.showDraftBadges` in `config.json`).
- The hero tagline is flagged as a placeholder by `"taglineIsPlaceholder": true`.

If the build fails after an edit, the error points to the file; it is almost always a missing comma or an unescaped `"` (write it as `\"`).

## Swapping brand assets

- **Colors and fonts:** edit `src/styles/tokens.css`. Fonts load from Google Fonts in `build.mjs` (the `<link>` in the page head); replace that link if the brand uses other fonts.
- **Logos:** drop files in `src/assets/img/` and set `logos.parents4pass` and `logos.wsf` in `config.json` (for example `"/assets/img/parents4pass-logo.svg"`). Until then a text wordmark and a yellow WSF placeholder show.
- **Share image:** replace `src/assets/img/og-image.png` (1200 x 630).
- **Hero photo:** the hero currently shows an illustrated placeholder. Swap the `.photo-ph` block in `build.mjs` for an `<img>` once photography is chosen.

## Links, downloads and video

All in `src/config.json`:

| Key | What it does |
|---|---|
| `links.passGuidelinesPdf` | Hero button and toolkit card. Empty = falls back to passk12.org with a TBD flag. |
| `links.passChecklistPdf` | Checklist card. Same fallback. |
| `links.socialGraphicsZip` | Graphics card and the "Graphic" buttons on each caption. Empty = "Coming soon". |
| `links.toolkitZip` | "Download everything (ZIP)" button. Empty = disabled. |
| `links.contactEmail` | Footer contact link. |
| `video.src` / `poster` / `captions` | Candice's self-hosted video, e.g. `/assets/video/explainer.mp4` with a `.vtt` captions file. |

Local files go in `src/assets/downloads/` and are linked as `/assets/downloads/<file>`.

## Webinar section

Built but hidden. When the date, speaker and registration link are confirmed:

1. Fill in `webinar` in `content.json` (`date`, `speaker`, `href`).
2. Set `features.showWebinar` to `true` in `config.json`.

## Analytics (GA4)

Set `ga4MeasurementId` in `config.json`. While it is `G-XXXXXXX`, no tracking code loads and events print to the browser console instead. Events sent:

| Event | When | `label` |
|---|---|---|
| `guidelines_download` | Any PASS Guidelines button | `hero` or `guidelines` |
| `asset_download` | Checklist, graphics, ZIP downloads | asset id |
| `copy_text` | Any Copy button | `email_<id>` or `caption_<id>` |
| `email_open` | "Open in email" | `email_<id>` |
| `outbound_click` | Any link to passk12.org | link text + `link_url` |
| `share_click` | Share button in the closing band | method |
| `toolkit_view` | "View & copy" toolkit cards | card id |

## Domain

Set `siteUrl` in `config.json`. It drives the canonical URL, Open Graph tags, sitemap and every `{{siteUrl}}` in the copy. Currently the working name `https://parents4pass.org`.

## Deploy to Netlify

1. In Netlify: **Add new site → Import an existing project**, pick this repo.
2. Netlify reads `netlify.toml`: build command `node build.mjs`, publish directory `dist`.
3. Add the custom domain under **Domain management** and update `siteUrl` to match.

## Accessibility notes

Semantic landmarks and headings, skip link, visible focus rings, native `<details>` accordions (keyboard accessible without JS), ARIA tabs with arrow-key support (all emails show if JS is off), reduced-motion support and AA contrast on text. Re-check contrast if brand colors change.
