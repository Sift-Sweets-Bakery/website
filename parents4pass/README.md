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

- **Colors and fonts:** everything lives in `src/styles/tokens.css`. The font `@import` is at the top of that file, and the colors are named by role (`--brand-ink`, `--brand-orange`, `--brand-blue`, `--brand-green`, tints and neutrals). The current values are temporary, sampled from the WSF and PASS Partner lockup. Replace them with the official brand file and the whole page follows.
- **Accent words in headings:** wrap a word in `*asterisks*` in `content.json` (for example `"Everything you need, *free* to use"`) to give it the italic accent font and color.
- **Logo lockup:** `logos.lockupLight` (light backgrounds: header and trust strip) and `logos.lockupDark` (footer) in `config.json`. Both are transparent WebP files in `src/assets/img/`.
- **Parents4PASS logo:** set `logos.parents4pass` once a logo file exists. Until then a text wordmark shows.
- **Share image:** replace `src/assets/img/og-image.png` (1200 x 630).
- **Photos:** set `hero.imageSrc` and `about.photoSrc` in `content.json` (for example `"/assets/img/hero.jpg"`). Until then an illustrated placeholder with a review flag shows.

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

## Parent stories (blog submissions)

Parents submit stories through the **Share your story** form on the page. It uses [Netlify Forms](https://docs.netlify.com/forms/setup/), so there is no server or database to run.

**One-time setup in Netlify:**
1. Site configuration → Forms → **Enable form detection**, then redeploy.
2. Forms → Form notifications → add an **email notification** for the `parent-story` form so your team hears about new submissions.
3. Optional: turn on spam filtering (a hidden honeypot field is already in the form).

**Moderation workflow (nothing is published automatically):**
1. Read the submission in Netlify → Forms → `parent-story`. Photos are attached as file links.
2. Check that the parent ticked both consent boxes. Remove anything that identifies a child or describes a specific school's security gaps. Email the parent if you edit anything meaningful.
3. Add the story to `stories.posts` in `src/content.json`:

```json
{
  "slug": "how-our-pto-started",
  "title": "How our PTO started the conversation",
  "author": "Jamie R.",
  "role": "Parent, Austin, TX",
  "date": "2027-01-15",
  "excerpt": "One or two sentences for the card.",
  "body": "First paragraph.\n\nSecond paragraph.",
  "image": "/assets/img/stories/how-our-pto-started.jpg",
  "imageAlt": "Describe the photo"
}
```

4. Deploy. The story appears in the Stories section (newest first) and gets its own page at `/stories/<slug>/`, which is added to the sitemap.

A story with `externalUrl` instead of `body` links out (used for Candice's "I'm Just a Mom" post). Delete the sample placeholder story before launch. Form wording, guidelines and the success message are all under `stories.form` in `content.json`. Hide the whole section with `features.showStories: false`.

Note: Netlify's free tier includes 100 form submissions a month; check the current limit against expected volume.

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
| `story_submit` | Parent story form sent | |

## Domain

Set `siteUrl` in `config.json`. It drives the canonical URL, Open Graph tags, sitemap and every `{{siteUrl}}` in the copy. Currently the working name `https://parents4pass.org`.

## Deploy to Netlify

1. In Netlify: **Add new site → Import an existing project**, pick this repo.
2. Netlify reads `netlify.toml`: build command `node build.mjs`, publish directory `dist`.
3. Add the custom domain under **Domain management** and update `siteUrl` to match.

## Accessibility notes

Labelled form fields with inline error messages that move focus to the problem, semantic landmarks and headings, skip link, visible focus rings, native `<details>` accordions (keyboard accessible without JS), ARIA tabs with arrow-key support (all emails show if JS is off), reduced-motion support and AA contrast on text. Re-check contrast if brand colors change.
