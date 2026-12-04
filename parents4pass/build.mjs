// Parents4PASS static site builder.
// Reads src/content.json + src/config.json and writes a fully rendered page to dist/.
// No dependencies: run with `node build.mjs`.

import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const src = join(root, "src");
const out = join(root, "dist");

function loadJson(name) {
  const file = join(src, name);
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch (err) {
    console.error(`\n✖ Could not read src/${name}. Check for a missing comma or quote.\n  ${err.message}\n`);
    process.exit(1);
  }
}

const config = loadJson("config.json");
const c = loadJson("content.json");
const siteUrl = config.siteUrl.replace(/\/$/, "");
const showDraft = config.features.showDraftBadges;
const links = config.links;

// ---------- text helpers ----------
const esc = (s = "") =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const fill = (s = "") => String(s).replaceAll("{{siteUrl}}", siteUrl);

// Escape, then highlight [bracketed] text. TBD/PLACEHOLDER = review flag, anything else = fill-in field.
const rich = (s = "") =>
  esc(fill(s)).replace(/\[([^\]]+)\]/g, (_, inner) =>
    /TBD|PLACEHOLDER/i.test(inner)
      ? `<span class="ph">${inner}</span>`
      : `<mark class="field">[${inner}]</mark>`
  );

const paras = (s = "") =>
  fill(s)
    .split(/\n{2,}/)
    .map((p) => `<p>${rich(p).replace(/\n/g, "<br>")}</p>`)
    .join("");

const isPh = (s = "") => /TBD|PLACEHOLDER/i.test(s);
const flag = (s) => (s ? `<p class="ph-note">${rich(s)}</p>` : "");
const draft = (on) => (on && showDraft ? `<span class="badge-draft" title="Final copy in progress">Draft</span>` : "");

const isOutbound = (href) => /^https?:\/\//.test(href) && !href.startsWith(siteUrl);
const ext = (href) => (isOutbound(href) ? ` target="_blank" rel="noopener"` : "");

// ---------- icons ----------
const ICON_PATHS = {
  book: '<path d="M4 19.5V5a2 2 0 0 1 2-2h13v16H6.5A2.5 2.5 0 0 0 4 21.5"/><path d="M19 17v4H6.5A2.5 2.5 0 0 1 4 18.5"/><path d="M9 7h6"/>',
  check: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="m8.5 11 2 2 4-4"/><path d="M8.5 17h7"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><circle cx="17.5" cy="9" r="2.5"/><path d="M17 14.5a5 5 0 0 1 4.5 5"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/>',
  download: '<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/>',
  copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>',
  send: '<path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4z"/>',
  share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4"/><path d="m15.4 6.5-6.8 4"/>',
  arrow: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
  up: '<path d="M12 19V5"/><path d="m6 11 6-6 6 6"/>',
  menu: '<path d="M4 7h16"/><path d="M4 12h16"/><path d="M4 17h16"/>',
  close: '<path d="M6 6l12 12"/><path d="M18 6 6 18"/>',
  puzzle: '<path d="M10 3h4v2.5a1.5 1.5 0 0 0 3 0V3h4v7h-2.5a1.5 1.5 0 0 0 0 3H21v8h-7v-2.5a1.5 1.5 0 0 0-3 0V21H3v-8h2.5a1.5 1.5 0 0 0 0-3H3V3h7z"/>',
  flame: '<path d="M12 22c4 0 7-2.7 7-6.8 0-3.7-2.6-6.4-4.3-8.2-.4 2-1.6 3.4-3 3.9.4-3.1-.9-6.3-3.7-7.9.1 3.6-3 6.2-3 10.6C5 19.3 8 22 12 22z"/>',
  play: '<path d="M8 5v14l11-7z"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
};
const icon = (name, cls = "icon") =>
  `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICON_PATHS[name] || ""}</svg>`;

// ---------- brand ----------
const p4pLogo = config.logos.parents4pass
  ? `<img src="${esc(config.logos.parents4pass)}" alt="Parents4PASS" class="logo-img">`
  : `<span class="wordmark" aria-label="Parents4PASS">Parents<span class="wordmark-4">4</span>PASS</span>`;

const wsfLockup = (cls = "") => `
  <span class="wsf ${cls}">
    ${config.logos.wsf
      ? `<img src="${esc(config.logos.wsf)}" alt="SIA Women in Security Forum" class="wsf-img">`
      : `<span class="wsf-mark" aria-hidden="true">WSF</span>`}
    <span class="wsf-text"><span class="wsf-kicker">Powered by</span> SIA Women in Security Forum</span>
  </span>`;

// ---------- sections ----------
const guidelinesHref = links.passGuidelinesPdf || links.passHome;

const header = () => `
<a class="skip-link" href="#main">Skip to main content</a>
<header class="site-header" data-header>
  <div class="container header-inner">
    <a href="#top" class="brand">${p4pLogo}</a>
    ${wsfLockup("wsf--header")}
    <nav class="site-nav" aria-label="On this page">
      <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="nav-list" data-nav-toggle>
        ${icon("menu", "icon icon-open")}${icon("close", "icon icon-close")}<span class="visually-hidden">Menu</span>
      </button>
      <ul id="nav-list" class="nav-list" data-nav-list>
        ${c.nav.map((n) => `<li><a href="${esc(n.href)}">${esc(n.label)}</a></li>`).join("")}
        <li class="nav-cta-item"><a class="btn btn-primary btn-sm" href="#toolkit">${esc(c.hero.primaryCta)}</a></li>
      </ul>
    </nav>
  </div>
</header>`;

const hero = () => `
<section class="hero" id="top" aria-labelledby="hero-title">
  <div class="container hero-grid">
    <div class="hero-copy">
      <p class="eyebrow">${esc(c.hero.eyebrow)}</p>
      <h1 id="hero-title" class="hero-title">Parents<span class="hero-4">4</span>PASS</h1>
      <p class="hero-tagline">${c.hero.taglineIsPlaceholder ? `<span class="ph-inline" title="Placeholder tagline">${esc(c.hero.tagline)}</span>` : esc(c.hero.tagline)}</p>
      <p class="hero-support">${rich(c.hero.supporting)}</p>
      <div class="btn-row">
        <a class="btn btn-primary btn-lg" href="#toolkit">${esc(c.hero.primaryCta)} ${icon("arrow")}</a>
        <a class="btn btn-outline btn-lg" href="${esc(guidelinesHref)}"${ext(guidelinesHref)} data-track="guidelines_download" data-label="hero">${icon("download")} ${esc(c.hero.secondaryCta)}</a>
      </div>
      ${!links.passGuidelinesPdf ? `<p class="ph-note ph-note--sm"><span class="ph">TBD: direct Guidelines PDF link (currently goes to passk12.org)</span></p>` : ""}
    </div>
    <figure class="hero-media">
      <div class="photo-ph" role="img" aria-label="${esc(c.hero.imageAlt)}">
        <svg class="photo-ph-art" viewBox="0 0 400 320" aria-hidden="true">
          <circle cx="320" cy="70" r="38" class="art-sun"/>
          <path d="M60 300V150l110-70 110 70v150z" class="art-school"/>
          <path d="M150 300v-70h40v70z" class="art-door"/>
          <rect x="90" y="170" width="34" height="34" rx="4" class="art-window"/>
          <rect x="216" y="170" width="34" height="34" rx="4" class="art-window"/>
          <path d="M170 80v-36h30l-6 9 6 9h-30" class="art-flag"/>
          <path d="M0 300h400v20H0z" class="art-ground"/>
          <circle cx="306" cy="232" r="14" class="art-person"/><path d="M286 300v-34a20 20 0 0 1 40 0v34z" class="art-person"/>
          <circle cx="346" cy="254" r="10" class="art-kid"/><path d="M332 300v-22a14 14 0 0 1 28 0v22z" class="art-kid"/>
        </svg>
      </div>
      <figcaption>${rich(c.hero.imageNote)}</figcaption>
    </figure>
  </div>
</section>`;

const video = () => {
  if (!config.features.showVideo) return "";
  const v = config.video;
  const player = v.src
    ? `<video class="video" controls preload="metadata" playsinline ${v.poster ? `poster="${esc(v.poster)}"` : ""}>
         <source src="${esc(v.src)}" type="video/mp4">
         ${v.captions ? `<track kind="captions" src="${esc(v.captions)}" srclang="en" label="English" default>` : ""}
         Your browser can't play this video.
       </video>`
    : `<div class="video video-ph">${icon("play", "icon video-ph-icon")}<span>${rich(c.why.video.placeholder)}</span></div>`;
  return `
    <div class="video-block">
      <div class="video-copy">
        <h3>${esc(c.why.video.title)}</h3>
        <p>${rich(c.why.video.caption)}</p>
        <a class="text-link" href="${esc(links.imJustAMomBlog)}"${ext(links.imJustAMomBlog)}>${esc(c.footer.blogLabel)} ${icon("arrow")}</a>
      </div>
      ${player}
    </div>`;
};

const why = () => `
<section class="section" id="why" aria-labelledby="why-title">
  <div class="container">
    <header class="section-head">
      <p class="eyebrow">${esc(c.why.eyebrow)}</p>
      <h2 id="why-title">${esc(c.why.title)}</h2>
      <p class="lead">${rich(c.why.intro)}</p>
      ${flag(c.why.draftNote)}
    </header>
    <ul class="point-grid" role="list">
      ${c.why.points.map((p, i) => `
        <li class="point">
          <span class="point-num" aria-hidden="true">0${i + 1}</span>
          <h3>${esc(p.title)}</h3>
          <p>${rich(p.body)}</p>
        </li>`).join("")}
    </ul>
    <aside class="callout" aria-label="${esc(c.why.callout.title)}">
      ${icon("flame", "icon callout-icon")}
      <div>
        <h3>${esc(c.why.callout.title)}</h3>
        <p>${rich(c.why.callout.body)}</p>
        ${flag(c.why.callout.note)}
      </div>
    </aside>
    ${video()}
  </div>
</section>`;

const puzzle = () => `
<section class="band band-puzzle" aria-labelledby="puzzle-title">
  <div class="container band-inner">
    ${icon("puzzle", "icon band-icon")}
    <div>
      <p class="eyebrow eyebrow-light">${esc(c.puzzle.eyebrow)}</p>
      <h2 id="puzzle-title">${esc(c.puzzle.title)}</h2>
      <p>${rich(c.puzzle.body)}</p>
    </div>
  </div>
</section>`;

const getStarted = () => `
<section class="section section-tint" id="get-started" aria-labelledby="gs-title">
  <div class="container">
    <header class="section-head">
      <p class="eyebrow">${esc(c.getStarted.eyebrow)}</p>
      <h2 id="gs-title">${esc(c.getStarted.title)}</h2>
    </header>
    <ol class="steps">
      ${c.getStarted.steps.map((s, i) => `
        <li class="step">
          <span class="step-num" aria-hidden="true">${i + 1}</span>
          <h3>${esc(s.title)}</h3>
          <p>${rich(s.body)}</p>
        </li>`).join("")}
    </ol>
    <div class="contacts">
      <h3>${esc(c.getStarted.contactsTitle)}</h3>
      <ul class="chips" role="list">
        ${c.getStarted.contacts.map((x) => `<li class="chip">${esc(x)}</li>`).join("")}
      </ul>
    </div>
  </div>
</section>`;

const assetButton = (card) => {
  if (card.href) {
    return `<a class="btn btn-secondary" href="${esc(card.href)}" data-track="toolkit_view" data-label="${esc(card.id)}">${esc(card.button)} ${icon("arrow")}</a>`;
  }
  const href = links[card.linkKey];
  // PASS PDFs fall back to passk12.org until direct links arrive; other assets show as "coming soon".
  if (href || card.id === "guidelines" || card.id === "checklist") {
    const h = href || links.passHome;
    return `<a class="btn btn-primary" href="${esc(h)}"${ext(h)} ${href ? "download" : ""} data-track="${esc(card.event || "asset_download")}" data-label="${esc(card.id)}">${icon("download")} ${esc(card.button)}</a>`;
  }
  return `<button class="btn btn-disabled" type="button" disabled>${icon("download")} Coming soon</button>`;
};

const toolkit = () => `
<section class="section" id="toolkit" aria-labelledby="toolkit-title">
  <div class="container">
    <header class="section-head">
      <p class="eyebrow">${esc(c.toolkit.eyebrow)}</p>
      <h2 id="toolkit-title">${esc(c.toolkit.title)}</h2>
      <p class="lead">${rich(c.toolkit.intro)}</p>
    </header>
    <ul class="card-grid" role="list">
      ${c.toolkit.cards.map((card) => `
        <li class="asset-card">
          <div class="asset-preview asset-preview--${esc(card.icon)}">${icon(card.icon, "icon asset-icon")}</div>
          <div class="asset-body">
            <h3>${esc(card.title)}</h3>
            <p>${rich(card.description)}</p>
            <p class="asset-meta"><span class="visually-hidden">Format: </span>${esc(card.format)}</p>
            ${card.status ? `<p class="ph-note ph-note--sm">${rich(card.status)}</p>` : ""}
          </div>
          <div class="asset-action">${assetButton(card)}</div>
        </li>`).join("")}
    </ul>
    <div class="zip-band">
      <div>
        <h3>${esc(c.toolkit.zip.title)}</h3>
        <p>${rich(c.toolkit.zip.body)}</p>
        ${links[c.toolkit.zip.linkKey] ? "" : `<p class="ph-note ph-note--sm">${rich(c.toolkit.zip.status)}</p>`}
      </div>
      ${links[c.toolkit.zip.linkKey]
        ? `<a class="btn btn-accent btn-lg" href="${esc(links[c.toolkit.zip.linkKey])}" download data-track="asset_download" data-label="toolkit_zip">${icon("download")} ${esc(c.toolkit.zip.button)}</a>`
        : `<button class="btn btn-disabled btn-lg" type="button" disabled>${icon("download")} ${esc(c.toolkit.zip.button)}</button>`}
    </div>
  </div>
</section>`;

const mailto = (e) =>
  `mailto:?subject=${encodeURIComponent(fill(e.subject))}&body=${encodeURIComponent(fill(e.body))}`;

const emails = () => `
<section class="section section-tint" id="emails" aria-labelledby="emails-title">
  <div class="container container-narrow">
    <header class="section-head">
      <p class="eyebrow">${esc(c.emails.eyebrow)} ${draft(c.emails.isDraft)}</p>
      <h2 id="emails-title">${esc(c.emails.title)}</h2>
      <p class="lead">${rich(c.emails.intro)}</p>
    </header>
    <div class="tabs" data-tabs>
      <div class="tab-list" role="tablist" aria-label="Sample emails" hidden data-tablist>
        ${c.emails.items.map((e, i) => `
          <button class="tab" role="tab" type="button" id="tab-${esc(e.id)}" aria-controls="${esc(e.id)}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}">${esc(e.tab)}</button>`).join("")}
      </div>
      ${c.emails.items.map((e) => `
        <article class="email-card" id="${esc(e.id)}" role="tabpanel" aria-labelledby="tab-${esc(e.id)}" tabindex="0">
          <p class="email-audience">${esc(e.audience)}</p>
          <div class="email-subject"><span class="email-label">Subject</span> ${rich(e.subject)}</div>
          <div class="email-body">${paras(e.body)}</div>
          <div class="btn-row">
            <button class="btn btn-primary" type="button" data-copy="${esc(e.id)}" data-label="email_${esc(e.id)}">${icon("copy")} <span data-copy-label>Copy email</span></button>
            <a class="btn btn-outline" href="${esc(mailto(e))}" data-track="email_open" data-label="email_${esc(e.id)}">${icon("send")} Open in email</a>
          </div>
        </article>`).join("")}
    </div>
  </div>
</section>`;

const social = () => `
<section class="section" id="social" aria-labelledby="social-title">
  <div class="container">
    <header class="section-head">
      <p class="eyebrow">${esc(c.social.eyebrow)} ${draft(c.social.isDraft)}</p>
      <h2 id="social-title">${esc(c.social.title)}</h2>
      <p class="lead">${rich(c.social.intro)}</p>
    </header>
    <ul class="caption-grid" role="list">
      ${c.social.items.map((s) => `
        <li class="caption-card">
          <p class="caption-label">${esc(s.label)}</p>
          <p class="caption-text">${rich(s.text).replace(/#Parents4PASS/g, '<span class="hashtag">#Parents4PASS</span>')}</p>
          <div class="caption-actions">
            <button class="btn btn-secondary btn-sm" type="button" data-copy="${esc(s.id)}" data-label="caption_${esc(s.id)}">${icon("copy")} <span data-copy-label>Copy caption</span></button>
            ${links.socialGraphicsZip
              ? `<a class="btn btn-ghost btn-sm" href="${esc(links.socialGraphicsZip)}" download data-track="asset_download" data-label="graphics_${esc(s.id)}">${icon("image")} Graphic</a>`
              : `<span class="ph ph-sm">Graphic TBD</span>`}
          </div>
        </li>`).join("")}
    </ul>
  </div>
</section>`;

const talking = () => `
<section class="section section-tint" id="talking-points" aria-labelledby="tp-title">
  <div class="container">
    <header class="section-head">
      <p class="eyebrow">${esc(c.talkingPoints.eyebrow)} ${draft(c.talkingPoints.isDraft)}</p>
      <h2 id="tp-title">${esc(c.talkingPoints.title)}</h2>
      <p class="lead">${rich(c.talkingPoints.intro)}</p>
    </header>
    <ul class="tp-grid" role="list">
      ${c.talkingPoints.items.map((t) => `
        <li class="tp-card">
          <p class="tp-hear"><span class="tp-label">${esc(c.talkingPoints.hearLabel)}</span>“${rich(t.hear)}”</p>
          <p class="tp-say"><span class="tp-label tp-label--say">${esc(c.talkingPoints.sayLabel)}</span>${rich(t.say)}</p>
        </li>`).join("")}
    </ul>
  </div>
</section>`;

const faqs = () => `
<section class="section" id="faqs" aria-labelledby="faq-title">
  <div class="container container-narrow">
    <header class="section-head">
      <p class="eyebrow">${esc(c.faqs.eyebrow)}</p>
      <h2 id="faq-title">${esc(c.faqs.title)}</h2>
      ${flag(c.faqs.reviewNote)}
    </header>
    <div class="faq-list">
      ${c.faqs.items.map((f) => `
        <details class="faq">
          <summary><h3>${esc(f.q)}</h3><span class="faq-toggle" aria-hidden="true"></span></summary>
          <div class="faq-answer"><p>${rich(f.a)}</p></div>
        </details>`).join("")}
    </div>
    <p class="faq-more"><a class="text-link" href="${esc(links.passFaqs)}"${ext(links.passFaqs)}>${esc(c.faqs.moreLabel)} ${icon("arrow")}</a></p>
  </div>
</section>`;

const webinar = () => {
  if (!config.features.showWebinar) return "";
  const w = c.webinar;
  return `
<section class="section" id="webinar" aria-labelledby="webinar-title">
  <div class="container">
    <div class="webinar-card">
      ${icon("calendar", "icon webinar-icon")}
      <div>
        <p class="eyebrow">${esc(w.eyebrow)}</p>
        <h2 id="webinar-title">${esc(w.title)}</h2>
        <p>${rich(w.description)}</p>
        <p class="webinar-meta">${rich(w.date)}<br>${rich(w.speaker)}</p>
      </div>
      ${w.href
        ? `<a class="btn btn-accent btn-lg" href="${esc(w.href)}"${ext(w.href)} data-track="webinar_register">${esc(w.button)}</a>`
        : `<button class="btn btn-disabled btn-lg" type="button" disabled>${esc(w.button)} (link TBD)</button>`}
    </div>
  </div>
</section>`;
};

const closing = () => `
<section class="closing" aria-labelledby="closing-title">
  <div class="container closing-inner">
    <h2 id="closing-title" class="closing-lines">${c.closing.lines.map((l) => `<span>${esc(l)}</span>`).join("")}</h2>
    <p class="closing-summary">${rich(c.closing.summary)}</p>
    <div class="btn-row btn-row--center">
      <a class="btn btn-accent btn-lg" href="#toolkit">${esc(c.closing.primaryCta)} ${icon("arrow")}</a>
      <button class="btn btn-light btn-lg" type="button" data-share>${icon("share")} <span data-share-label>${esc(c.closing.shareCta)}</span></button>
    </div>
  </div>
</section>`;

const footer = () => `
<footer class="site-footer">
  <div class="container footer-grid">
    <div class="footer-brand">
      <a href="#top" class="brand brand--light">${p4pLogo}</a>
      ${wsfLockup("wsf--footer")}
    </div>
    <ul class="footer-links" role="list">
      <li><a href="${esc(links.passHome)}"${ext(links.passHome)}>${esc(c.footer.passLabel)}</a></li>
      <li><a href="${esc(links.imJustAMomBlog)}"${ext(links.imJustAMomBlog)}>${esc(c.footer.blogLabel)}</a></li>
      <li>${links.contactEmail
        ? `<a href="mailto:${esc(links.contactEmail)}">${esc(c.footer.contactLabel)}</a>`
        : `${esc(c.footer.contactLabel)}: <span class="ph">${esc(c.footer.contactPlaceholder.replace(/[[\]]/g, ""))}</span>`}</li>
    </ul>
    <div class="footer-legal">
      <p>${rich(c.footer.disclaimer)}</p>
      ${flag(c.footer.disclaimerNote)}
      <p>&copy; ${new Date().getFullYear()} Parents4PASS &middot; #Parents4PASS</p>
    </div>
    <a class="back-to-top" href="#top">${icon("up")} ${esc(c.footer.backToTop)}</a>
  </div>
</footer>`;

// ---------- data for copy buttons ----------
const copyData = {};
c.emails.items.forEach((e) => (copyData[e.id] = `Subject: ${fill(e.subject)}\n\n${fill(e.body)}`));
c.social.items.forEach((s) => (copyData[s.id] = fill(s.text)));

// ---------- analytics ----------
const gaId = config.ga4MeasurementId;
const gaEnabled = gaId && !/X{3,}/.test(gaId);
const gaSnippet = gaEnabled
  ? `<script async src="https://www.googletagmanager.com/gtag/js?id=${esc(gaId)}"></script>
  <script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${esc(gaId)}');</script>`
  : `<!-- GA4 disabled: set ga4MeasurementId in src/config.json -->`;

// ---------- page ----------
const seo = config.seo;
const ogImage = seo.ogImage.startsWith("http") ? seo.ogImage : siteUrl + seo.ogImage;

const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(seo.title)}</title>
  <meta name="description" content="${esc(seo.description)}">
  <link rel="canonical" href="${esc(siteUrl)}/">
  <meta name="theme-color" content="#16264a">

  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Parents4PASS">
  <meta property="og:title" content="${esc(seo.title)}">
  <meta property="og:description" content="${esc(seo.description)}">
  <meta property="og:url" content="${esc(siteUrl)}/">
  <meta property="og:image" content="${esc(ogImage)}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="Parents4PASS: free school safety tools for parents">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(seo.title)}">
  <meta name="twitter:description" content="${esc(seo.description)}">
  <meta name="twitter:image" content="${esc(ogImage)}">

  <link rel="icon" href="/assets/img/favicon.svg" type="image/svg+xml">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Nunito:wght@600;800;900&family=Nunito+Sans:opsz,wght@6..12,400;6..12,600;6..12,700&display=swap">
  <link rel="stylesheet" href="/styles/tokens.css">
  <link rel="stylesheet" href="/styles/main.css">
  ${gaSnippet}
</head>
<body>
${header()}
<main id="main">
${hero()}
${why()}
${puzzle()}
${getStarted()}
${toolkit()}
${emails()}
${social()}
${talking()}
${faqs()}
${webinar()}
${closing()}
</main>
${footer()}
<div class="toast" role="status" aria-live="polite" data-toast></div>
<script type="application/json" id="copy-data">${JSON.stringify(copyData).replace(/</g, "\\u003c")}</script>
<script type="application/json" id="share-data">${JSON.stringify({ url: siteUrl + "/", text: c.closing.shareText, title: "Parents4PASS" }).replace(/</g, "\\u003c")}</script>
<script src="/js/main.js" defer></script>
</body>
</html>
`;

// ---------- write ----------
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
for (const dir of ["styles", "js", "assets"]) {
  if (existsSync(join(src, dir))) cpSync(join(src, dir), join(out, dir), { recursive: true });
}
writeFileSync(join(out, "index.html"), html);
writeFileSync(join(out, "robots.txt"), `User-agent: *\nAllow: /\nSitemap: ${siteUrl}/sitemap.xml\n`);
writeFileSync(
  join(out, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${esc(siteUrl)}/</loc></url></urlset>\n`
);

const placeholders = (html.match(/class="ph[ "-]/g) || []).length;
console.log(`✓ Built dist/index.html  (${placeholders} placeholder flags to review, GA4 ${gaEnabled ? "on" : "off"}, webinar ${config.features.showWebinar ? "shown" : "hidden"})`);
