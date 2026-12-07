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
  esc(fill(s)).replace(/\*([^*\n]+)\*/g, '<em class="accent">$1</em>').replace(/\[([^\]]+)\]/g, (_, inner) =>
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
  spark: '<path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6 5.6 18.4"/>',
  heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',
  chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>',
  checkCircle: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
};
const icon = (name, cls = "icon") =>
  `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICON_PATHS[name] || ""}</svg>`;

// ---------- brand ----------
const p4pLogo = config.logos.parents4pass
  ? `<img src="${esc(config.logos.parents4pass)}" alt="Parents4PASS" class="logo-img">`
  : `<span class="wordmark" aria-label="Parents4PASS">Parents<span class="wordmark-4">4</span>PASS</span>`;

// "SIA Women in Security Forum | PASS Partner" lockup. Light version for light backgrounds, dark for dark.
const lockup = (variant = "light", cls = "") => {
  const srcPath = variant === "dark" ? config.logos.lockupDark : config.logos.lockupLight;
  if (!srcPath) return "";
  return `<img class="lockup ${cls}" src="${esc(srcPath)}" alt="${esc(c.trust.lockupAlt)}" width="1200" height="241" decoding="async">`;
};

// Photo slot: shows the real image once a src is set, otherwise a friendly illustrated placeholder.
const photo = ({ src = "", alt = "", note = "", cls = "", art = "school" }) => {
  if (src) return `<figure class="photo ${cls}"><img src="${esc(src)}" alt="${esc(alt)}" loading="lazy"></figure>`;
  const arts = {
    school: `<svg class="photo-art" viewBox="0 0 400 300" aria-hidden="true" preserveAspectRatio="xMidYMax meet">
        <circle cx="318" cy="70" r="34" class="a-sun"/>
        <path d="M70 300V160l100-64 100 64v140z" class="a-bldg"/>
        <path d="M152 300v-62h36v62z" class="a-door"/>
        <rect x="98" y="182" width="30" height="30" rx="5" class="a-win"/><rect x="212" y="182" width="30" height="30" rx="5" class="a-win"/>
        <path d="M170 96V58h28l-6 8 6 8h-28" class="a-flag"/>
        <path d="M0 292h400v8H0z" class="a-ground"/>
        <circle cx="300" cy="226" r="14" class="a-p1"/><path d="M280 300v-36a20 20 0 0 1 40 0v36z" class="a-p1"/>
        <circle cx="342" cy="248" r="10" class="a-p2"/><path d="M328 300v-24a14 14 0 0 1 28 0v24z" class="a-p2"/>
      </svg>`,
    people: `<svg class="photo-art" viewBox="0 0 400 300" aria-hidden="true" preserveAspectRatio="xMidYMax meet">
        <circle cx="70" cy="60" r="26" class="a-sun"/>
        <circle cx="150" cy="150" r="30" class="a-p1"/><path d="M100 300v-70a50 50 0 0 1 100 0v70z" class="a-p1"/>
        <circle cx="260" cy="140" r="30" class="a-p3"/><path d="M210 300v-72a50 50 0 0 1 100 0v72z" class="a-p3"/>
        <circle cx="205" cy="210" r="16" class="a-p2"/><path d="M180 300v-40a25 25 0 0 1 50 0v40z" class="a-p2"/>
      </svg>`,
  };
  return `<figure class="photo photo--ph ${cls}" role="img" aria-label="${esc(alt)}">${arts[art] || arts.school}${note ? `<figcaption><span class="ph">${esc(note.replace(/^\[|\]$/g, ""))}</span></figcaption>` : ""}</figure>`;
};

const eyebrow = (text, extra = "", cls = "") => `<p class="eyebrow ${cls}">${icon("spark", "icon eyebrow-icon")}<span>${esc(text)}</span>${extra}</p>`;
const chipBtn = (label, href, { cls = "btn-primary", attrs = "", iconName = "arrow" } = {}) =>
  `<a class="btn btn-chip ${cls}" href="${esc(href)}"${ext(href)}${attrs}><span>${esc(label)}</span><span class="btn-chip-icon" aria-hidden="true">${icon(iconName)}</span></a>`;


// ---------- social share buttons (personal TikTok, Instagram, Facebook) ----------
const BRAND_ICONS = {
  facebook: '<path d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4a21 21 0 0 0-2.4-.1c-2.4 0-4 1.4-4 4.1v2.1H7.6v3h2.6V21z"/>',
  instagram: '<path fill-rule="evenodd" d="M7.5 3h9A4.5 4.5 0 0 1 21 7.5v9a4.5 4.5 0 0 1-4.5 4.5h-9A4.5 4.5 0 0 1 3 16.5v-9A4.5 4.5 0 0 1 7.5 3zm0 1.8A2.7 2.7 0 0 0 4.8 7.5v9a2.7 2.7 0 0 0 2.7 2.7h9a2.7 2.7 0 0 0 2.7-2.7v-9a2.7 2.7 0 0 0-2.7-2.7zM12 7.6a4.4 4.4 0 1 1 0 8.8 4.4 4.4 0 0 1 0-8.8zm0 1.8a2.6 2.6 0 1 0 0 5.2 2.6 2.6 0 0 0 0-5.2zM17 5.9a1.1 1.1 0 1 1 0 2.2 1.1 1.1 0 0 1 0-2.2z"/>',
  tiktok: '<path d="M16.6 3c.4 2.1 1.8 3.7 3.9 4v3.1a7 7 0 0 1-3.9-1.2v6.4a5.6 5.6 0 1 1-5.6-5.6l.8.1v3.2l-.8-.1a2.4 2.4 0 1 0 2.4 2.4V3z"/>',
};
const brandIcon = (name) =>
  `<svg class="icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">${BRAND_ICONS[name] || ""}</svg>`;
const fbShareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(siteUrl + "/")}`;

// key = which caption (from copyData) gets copied when a platform button is used.
const shareBar = (key, { compact = false, label = c.social.shareLabel } = {}) => {
  const P = c.social.platforms;
  const btn = (id) => {
    const inner = `${brandIcon(id)}<span class="${compact ? "visually-hidden" : ""}">${compact ? `Share to ${esc(P[id].name)}` : esc(P[id].name)}</span>`;
    const data = ` data-share-platform="${id}" data-copy-key="${esc(key)}" data-toast="${esc(P[id].toast)}"`;
    const title = compact ? ` title="Share to ${esc(P[id].name)}"` : "";
    return id === "facebook"
      ? `<a class="share-btn share-btn--${id}" href="${esc(fbShareUrl)}" target="_blank" rel="noopener"${title}${data}>${inner}</a>`
      : `<button class="share-btn share-btn--${id}" type="button"${title}${data}>${inner}</button>`;
  };
  return `<div class="share-bar${compact ? " share-bar--compact" : ""}">${label ? `<span class="share-bar-label">${esc(label)}</span>` : ""}${["tiktok", "instagram", "facebook"].map(btn).join("")}</div>`;
};

// ---------- sections ----------
// BASE is "" on the home page and "/" on story pages, so "#toolkit" becomes "/#toolkit" there.
let BASE = "";
const guidelinesHref = links.passGuidelinesPdf || links.passHome;

const topbar = () => `
<div class="topbar">
  <div class="container topbar-inner">
    <p>${rich(c.topbar.text)}</p>
    <a href="${esc(guidelinesHref)}"${ext(guidelinesHref)} data-track="guidelines_download" data-label="topbar">${esc(c.topbar.link)} ${icon("arrow")}</a>
  </div>
</div>`;

const header = () => `
<a class="skip-link" href="#main">Skip to main content</a>
${topbar()}
<header class="site-header" data-header>
  <div class="container header-inner">
    <a href="${BASE}#top" class="brand">${p4pLogo}</a>
    <span class="header-lockup">${lockup("light", "lockup--header")}</span>
    <nav class="site-nav" aria-label="On this page">
      <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="nav-list" data-nav-toggle>
        ${icon("menu", "icon icon-open")}${icon("close", "icon icon-close")}<span class="visually-hidden">Menu</span>
      </button>
      <ul id="nav-list" class="nav-list" data-nav-list>
        ${c.nav.map((n) => `<li><a href="${esc(BASE + n.href)}">${esc(n.label)}</a></li>`).join("")}
        <li class="nav-cta-item">${chipBtn(c.hero.primaryCta, BASE + "#toolkit", { cls: "btn-primary btn-sm" })}</li>
      </ul>
    </nav>
  </div>
</header>`;

const hero = () => {
  const h = c.hero;
  return `
<section class="hero" id="top" aria-labelledby="hero-title">
  <div class="hero-stage">
    <div class="hero-glow" aria-hidden="true"></div>
    <div class="container hero-grid">
      <div class="hero-copy">
        <p class="hero-pill"><span class="hero-pill-dots" aria-hidden="true"><i></i><i></i><i></i></span>${h.badges.map((b) => `<span>${esc(b)}</span>`).join('<span class="dot" aria-hidden="true">·</span>')}</p>
        <p class="hero-eyebrow">${esc(h.eyebrow)}</p>
        <h1 id="hero-title" class="hero-title">Parents<span class="hero-4">4</span>PASS</h1>
        <p class="hero-tagline">${h.taglineIsPlaceholder ? `<span class="ph-inline" title="Placeholder tagline">${rich(h.tagline)}</span>` : rich(h.tagline)}</p>
        <p class="hero-support">${rich(h.supporting)}</p>
        <div class="btn-row">
          ${chipBtn(h.primaryCta, "#toolkit", { cls: "btn-accent btn-lg" })}
          <a class="btn btn-glass btn-lg" href="${esc(guidelinesHref)}"${ext(guidelinesHref)} data-track="guidelines_download" data-label="hero">${icon("download")} ${esc(h.secondaryCta)}</a>
        </div>
        ${!links.passGuidelinesPdf ? `<p class="ph-note ph-note--sm"><span class="ph">TBD: direct Guidelines PDF link (currently goes to passk12.org)</span></p>` : ""}
      </div>
      <div class="hero-media">
        ${photo({ src: h.imageSrc, alt: h.imageAlt, note: h.imageNote, cls: "photo--hero" })}
        <div class="hero-stat" aria-hidden="true"><strong>${esc(h.statChip.value)}</strong><span>${esc(h.statChip.label)}</span></div>
        <a class="hero-float" href="${esc(h.floatCard.href)}">
          <span class="avatars" aria-hidden="true"><i>${icon("users")}</i><i>${icon("mail")}</i><i>${icon("share")}</i></span>
          <span class="hero-float-text"><small>${esc(h.floatCard.kicker)}</small><strong>${esc(h.floatCard.title)}</strong></span>
          <span class="hero-float-arrow" aria-hidden="true">${icon("arrow")}</span>
        </a>
      </div>
    </div>
  </div>
</section>`;
};

const trust = () => `
<section class="trust" aria-label="${esc(c.trust.label)}">
  <div class="container"><div class="trust-inner">
    <div class="trust-brand">
      <p class="trust-label">${esc(c.trust.label)}</p>
      ${lockup("light", "lockup--trust")}
    </div>
    <ul class="trust-items" role="list">
      ${c.trust.items.map((t) => `<li>${icon("checkCircle")}<span>${esc(t)}</span></li>`).join("")}
    </ul>
  </div></div>
</section>`;

const why = () => {
  const w = c.why;
  const icons = ["heart", "layers", "chat"];
  const tones = ["light", "accent", "dark"];
  return `
<section class="section" id="why" aria-labelledby="why-title">
  <div class="container">
    <header class="split-head">
      <div>
        ${eyebrow(w.eyebrow)}
        <h2 id="why-title">${rich(w.title)}</h2>
      </div>
      <div>
        <p class="lead">${rich(w.intro)}</p>
        ${flag(w.draftNote)}
      </div>
    </header>
    <ul class="feature-grid" role="list">
      ${w.points.map((p, i) => `
        <li class="feature feature--${tones[i % 3]}">
          <div class="feature-body">
            <span class="feature-icon" aria-hidden="true">${icon(icons[i % 3])}</span>
            <h3>${esc(p.title)}</h3>
            <p>${rich(p.body)}</p>
          </div>
          <a class="feature-tab" href="${esc(p.href)}">${esc(p.linkLabel)} ${icon("arrow")}</a>
        </li>`).join("")}
    </ul>
  </div>
</section>`;
};

const videoSlot = () => {
  if (!config.features.showVideo) return photo({ alt: c.about.photoAlt, art: "people", cls: "photo--wide" });
  const v = config.video;
  return v.src
    ? `<div class="collage-video"><video class="video" controls preload="metadata" playsinline ${v.poster ? `poster="${esc(v.poster)}"` : ""}>
         <source src="${esc(v.src)}" type="video/mp4">
         ${v.captions ? `<track kind="captions" src="${esc(v.captions)}" srclang="en" label="English" default>` : ""}
         Your browser can't play this video.
       </video></div>`
    : `<div class="collage-video video-ph">
         <span class="video-ph-play" aria-hidden="true">${icon("play")}</span>
         <span class="video-ph-title">${esc(c.why.video.title)}</span>
         <span class="ph">${esc(c.why.video.placeholder.replace(/^\[|\]$/g, ""))}</span>
       </div>`;
};

const about = () => {
  const a = c.about;
  return `
<section class="section section-tint" id="about" aria-labelledby="about-title">
  <div class="container about-grid">
    <div class="collage">
      ${videoSlot()}
      <div class="collage-stat">
        <span class="collage-stat-icon" aria-hidden="true">${icon("checkCircle")}</span>
        <strong>${esc(a.stat.value)}</strong>
        <span>${esc(a.stat.label)}</span>
      </div>
      ${photo({ src: a.photoSrc, alt: a.photoAlt, note: a.photoNote, art: "people", cls: "photo--collage" })}
    </div>
    <div class="about-copy">
      ${eyebrow(a.eyebrow)}
      <h2 id="about-title">${rich(a.title)}</h2>
      <p class="lead">${rich(a.body)}</p>
      <div class="about-actions">
        ${chipBtn(a.cta, links.passHome, { cls: "btn-outline", attrs: ' data-label="about_pass"' })}
        ${config.logos.pass ? `<a class="about-logo" href="${esc(links.passHome)}"${ext(links.passHome)} data-label="pass_logo"><img src="${esc(config.logos.pass)}" alt="PASS: Partner Alliance for Safer Schools" width="200" height="84"></a>` : ""}
      </div>
      <div class="mini-cards">
        <div class="mini-card">
          <h3>${esc(a.layersTitle)}</h3>
          <ol class="layer-list">${a.layers.map((l, i) => `<li><span aria-hidden="true">${i + 1}</span>${esc(l)}</li>`).join("")}</ol>
        </div>
        <div class="mini-card">
          <h3>${esc(a.tiersTitle)}</h3>
          <div class="tier-bars" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
          <p>${rich(a.tiersBody)}</p>
          <ul class="tag-list" role="list">${a.chips.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
        </div>
      </div>
      <p class="about-blog">${rich(c.why.video.caption)} <a class="text-link" href="${esc(links.imJustAMomBlog)}"${ext(links.imJustAMomBlog)}>${esc(c.footer.blogLabel)} ${icon("arrow")}</a></p>
    </div>
  </div>
  <div class="container">
    <aside class="callout" aria-label="${esc(c.why.callout.title)}">
      <span class="callout-icon" aria-hidden="true">${icon("flame")}</span>
      <div>
        <h3>${esc(c.why.callout.title)}</h3>
        <p>${rich(c.why.callout.body)}</p>
        ${flag(c.why.callout.note)}
      </div>
    </aside>
  </div>
</section>`;
};

const puzzle = () => `
<section class="puzzle" aria-labelledby="puzzle-title">
  <div class="container">
    <div class="puzzle-stage">
      <div class="puzzle-orb" aria-hidden="true">${icon("puzzle")}</div>
      ${eyebrow(c.puzzle.eyebrow, "", "eyebrow--dark")}
      <h2 id="puzzle-title">${rich(c.puzzle.title)}</h2>
      <p>${rich(c.puzzle.body)}</p>
    </div>
  </div>
</section>`;

const getStarted = () => {
  const g = c.getStarted;
  const icons = ["book", "mail", "users", "share"];
  return `
<section class="section" id="get-started" aria-labelledby="gs-title">
  <div class="container">
    <header class="center-head">
      ${eyebrow(g.eyebrow)}
      <h2 id="gs-title">${rich(g.title)}</h2>
      ${g.intro ? `<p class="lead">${rich(g.intro)}</p>` : ""}
    </header>
    <ol class="journey">
      ${g.steps.map((s, i) => `
        <li class="journey-step${i === 1 ? " journey-step--featured" : ""}">
          ${i === 1 ? '<span class="journey-deco" aria-hidden="true"></span>' : ""}
          <span class="journey-icon" aria-hidden="true">${icon(icons[i % 4])}</span>
          <span class="journey-num">Step ${i + 1}</span>
          <h3>${esc(s.title)}</h3>
          <p>${rich(s.body)}</p>
          ${i === 1 ? `<a class="journey-link" href="#emails">See the sample emails ${icon("arrow")}</a>` : ""}
        </li>`).join("")}
    </ol>
    <div class="contacts">
      <h3>${esc(g.contactsTitle)}</h3>
      <ul class="chips" role="list">
        ${g.contacts.map((x) => `<li class="chip">${esc(x)}</li>`).join("")}
      </ul>
    </div>
  </div>
</section>`;
};

const assetButton = (card, cls = "btn-primary") => {
  if (card.href) {
    return `<a class="btn btn-secondary" href="${esc(card.href)}" data-track="toolkit_view" data-label="${esc(card.id)}">${esc(card.button)} ${icon("arrow")}</a>`;
  }
  const href = links[card.linkKey];
  // PASS PDFs fall back to passk12.org until direct links arrive; other assets show as "coming soon".
  if (href || card.id === "guidelines" || card.id === "checklist") {
    const h = href || links.passHome;
    return `<a class="btn ${cls}" href="${esc(h)}"${ext(h)} ${href ? "download" : ""} data-track="${esc(card.event || "asset_download")}" data-label="${esc(card.id)}">${icon("download")} ${esc(card.button)}</a>`;
  }
  return `<button class="btn btn-disabled" type="button" disabled>${icon("download")} Coming soon</button>`;
};

const toolkit = () => `
<section class="section section-tint" id="toolkit" aria-labelledby="toolkit-title">
  <div class="container">
    <header class="split-head">
      <div>
        ${eyebrow(c.toolkit.eyebrow)}
        <h2 id="toolkit-title">${rich(c.toolkit.title)}</h2>
      </div>
      <p class="lead">${rich(c.toolkit.intro)}</p>
    </header>
    <ul class="card-grid" role="list">
      ${c.toolkit.cards.map((card, i) => `
        <li class="asset-card${i === 0 ? " asset-card--featured" : ""}">
          <div class="asset-top">
            <span class="asset-icon asset-icon--${esc(card.icon)}" aria-hidden="true">${icon(card.icon)}</span>
            <p class="asset-meta"><span class="visually-hidden">Format: </span>${esc(card.format)}</p>
          </div>
          <div class="asset-body">
            <h3>${esc(card.title)}</h3>
            <p>${rich(card.description)}</p>
            ${card.status ? `<p class="ph-note ph-note--sm">${rich(card.status)}</p>` : ""}
          </div>
          <div class="asset-action">${assetButton(card, i === 0 ? "btn-accent" : "btn-primary")}</div>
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
<section class="section" id="emails" aria-labelledby="emails-title">
  <div class="container emails-grid">
    <header class="emails-head">
      ${eyebrow(c.emails.eyebrow, draft(c.emails.isDraft))}
      <h2 id="emails-title">${rich(c.emails.title)}</h2>
      <p class="lead">${rich(c.emails.intro)}</p>
    </header>
    <div class="tabs" data-tabs>
      <div class="tab-list" role="tablist" aria-label="Sample emails" hidden data-tablist>
        ${c.emails.items.map((e, i) => `
          <button class="tab" role="tab" type="button" id="tab-${esc(e.id)}" aria-controls="${esc(e.id)}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}">${icon(i === 0 ? "mail" : "users")}<span>${esc(e.tab)}</span></button>`).join("")}
      </div>
      ${c.emails.items.map((e) => `
        <article class="email-card" id="${esc(e.id)}" role="tabpanel" aria-labelledby="tab-${esc(e.id)}" tabindex="0">
          <div class="email-chrome" aria-hidden="true"><i></i><i></i><i></i></div>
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
<section class="section section-sky" id="social" aria-labelledby="social-title">
  <div class="container">
    <header class="center-head">
      ${eyebrow(c.social.eyebrow, draft(c.social.isDraft))}
      <h2 id="social-title">${rich(c.social.title)}</h2>
      <p class="lead">${rich(c.social.intro)}</p>
    </header>
    <ul class="caption-grid" role="list">
      ${c.social.items.map((s) => `
        <li class="caption-card">
          <div class="post-head">
            <span class="post-avatar" aria-hidden="true">${icon("users")}</span>
            <span><strong>${esc(c.social.postName)}</strong><small>${esc(c.social.postHandle)}</small></span>
            <span class="caption-label">${esc(s.label)}</span>
          </div>
          <p class="caption-text">${rich(s.text).replace(/#Parents4PASS/g, '<span class="hashtag">#Parents4PASS</span>')}</p>
          <div class="caption-actions">
            <button class="btn btn-primary btn-sm" type="button" data-copy="${esc(s.id)}" data-label="caption_${esc(s.id)}">${icon("copy")} <span data-copy-label>Copy caption</span></button>
            ${shareBar(s.id, { compact: true, label: "" })}
          </div>
          <div class="caption-graphic">
            ${links.socialGraphicsZip
              ? `<a class="text-link" href="${esc(links.socialGraphicsZip)}" download data-track="asset_download" data-label="graphics_${esc(s.id)}">${icon("image")} Download the graphic</a>`
              : `<span class="ph ph-sm">Graphic TBD</span>`}
          </div>
        </li>`).join("")}
      ${c.social.tip ? `<li class="caption-card caption-tip">
          <span class="caption-tip-icon" aria-hidden="true">${icon("heart")}</span>
          <h3>${esc(c.social.tip.title)}</h3>
          <ul class="tick-list">${c.social.tip.items.map((t) => `<li>${rich(t)}</li>`).join("")}</ul>
        </li>` : ""}
    </ul>
  </div>
</section>`;

const talking = () => `
<section class="section" id="talking-points" aria-labelledby="tp-title">
  <div class="container">
    <header class="split-head">
      <div>
        ${eyebrow(c.talkingPoints.eyebrow, draft(c.talkingPoints.isDraft))}
        <h2 id="tp-title">${rich(c.talkingPoints.title)}</h2>
      </div>
      <p class="lead">${rich(c.talkingPoints.intro)}</p>
    </header>
    <ul class="tp-grid" role="list">
      ${c.talkingPoints.items.map((t) => `
        <li class="tp-card">
          <p class="tp-hear"><span class="tp-label">${icon("chat")} ${esc(c.talkingPoints.hearLabel)}</span>“${rich(t.hear)}”</p>
          <p class="tp-say"><span class="tp-label tp-label--say">${icon("heart")} ${esc(c.talkingPoints.sayLabel)}</span>${rich(t.say)}</p>
        </li>`).join("")}
    </ul>
  </div>
</section>`;

const faqs = () => `
<section class="section section-tint" id="faqs" aria-labelledby="faq-title">
  <div class="container faq-grid">
    <header class="faq-head">
      ${eyebrow(c.faqs.eyebrow)}
      <h2 id="faq-title">${rich(c.faqs.title)}</h2>
      ${c.faqs.intro ? `<p class="lead">${rich(c.faqs.intro)}</p>` : ""}
      ${flag(c.faqs.reviewNote)}
      <p class="faq-more"><a class="text-link" href="${esc(links.passFaqs)}"${ext(links.passFaqs)}>${esc(c.faqs.moreLabel)} ${icon("arrow")}</a></p>
    </header>
    <div class="faq-list">
      ${c.faqs.items.map((f) => `
        <details class="faq">
          <summary><h3>${esc(f.q)}</h3><span class="faq-toggle" aria-hidden="true"></span></summary>
          <div class="faq-answer"><p>${rich(f.a)}</p></div>
        </details>`).join("")}
    </div>
  </div>
</section>`;

const webinar = () => {
  if (!config.features.showWebinar) return "";
  const w = c.webinar;
  return `
<section class="section" id="webinar" aria-labelledby="webinar-title">
  <div class="container">
    <div class="webinar-card">
      <span class="webinar-icon" aria-hidden="true">${icon("calendar")}</span>
      <div>
        ${eyebrow(w.eyebrow)}
        <h2 id="webinar-title">${rich(w.title)}</h2>
        <p>${rich(w.description)}</p>
        <p class="webinar-meta">${rich(w.date)}<br>${rich(w.speaker)}</p>
      </div>
      ${w.href
        ? chipBtn(w.button, w.href, { cls: "btn-accent btn-lg", attrs: ' data-track="webinar_register"' })
        : `<button class="btn btn-disabled btn-lg" type="button" disabled>${esc(w.button)} (link TBD)</button>`}
    </div>
  </div>
</section>`;
};

const closing = () => `
<section class="closing" aria-labelledby="closing-title">
  <div class="container">
    <div class="closing-card">
      <div class="closing-orb" aria-hidden="true"></div>
      <h2 id="closing-title" class="closing-lines">${c.closing.lines.map((l) => `<span>${esc(l)}</span>`).join("")}</h2>
      <p class="closing-summary">${rich(c.closing.summary)}</p>
      <div class="btn-row btn-row--center">
        ${chipBtn(c.closing.primaryCta, "#toolkit", { cls: "btn-primary btn-lg" })}
      </div>
      <div class="closing-share">
        <p class="closing-share-title">${esc(c.closing.shareTitle)}</p>
        ${shareBar("share-default", { label: "" })}
        <button class="btn btn-ghost btn-sm" type="button" data-share>${icon("share")} <span data-share-label>${esc(c.closing.shareCta)}</span></button>
      </div>
    </div>
  </div>
</section>`;

const footer = () => `
<footer class="site-footer">
  <div class="container">
    <div class="footer-top">
      <div class="footer-brand">
        <a href="${BASE}#top" class="brand brand--light">${p4pLogo}</a>
        <p>${rich(c.hero.supporting)}</p>
      </div>
      <div class="footer-lockup">
        <p class="trust-label">${esc(c.trust.label)}</p>
        ${lockup("dark", "lockup--footer")}
      </div>
    </div>
    <div class="footer-grid">
      <nav aria-label="Footer">
        <h2 class="footer-title">On this page</h2>
        <ul class="footer-links" role="list">
          ${c.nav.map((n) => `<li><a href="${esc(BASE + n.href)}">${esc(n.label)}</a></li>`).join("")}
        </ul>
      </nav>
      <div>
        <h2 class="footer-title">Resources</h2>
        <ul class="footer-links" role="list">
          <li><a href="${esc(links.passHome)}"${ext(links.passHome)}>${esc(c.footer.passLabel)}</a></li>
          <li><a href="${esc(links.imJustAMomBlog)}"${ext(links.imJustAMomBlog)}>${esc(c.footer.blogLabel)}</a></li>
          <li>${links.contactEmail
            ? `<a href="mailto:${esc(links.contactEmail)}">${esc(c.footer.contactLabel)}</a>`
            : `${esc(c.footer.contactLabel)}: <span class="ph">${esc(c.footer.contactPlaceholder.replace(/[[\]]/g, ""))}</span>`}</li>
        </ul>
      </div>
      <div class="footer-legal">
        <h2 class="footer-title">About this site</h2>
        <p>${rich(c.footer.disclaimer)}</p>
        ${flag(c.footer.disclaimerNote)}
      </div>
    </div>
    <div class="footer-bottom">
      <p>&copy; ${new Date().getFullYear()} Parents4PASS &middot; #Parents4PASS</p>
      <a class="back-to-top" href="#main">${icon("up")} ${esc(c.footer.backToTop)}</a>
    </div>
  </div>
</footer>`;

// ---------- parent stories ----------
const S = c.stories;
const plain = (s = "") => fill(s).replace(/\[(?:TBD|PLACEHOLDER):?\s*([^\]]*)\]/gi, "$1").replace(/[[\]]/g, "");
const fmtDate = (d) => {
  const t = Date.parse(d);
  return isNaN(t) ? esc(d || "") : new Date(t).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
};
const posts = (S.posts || []).slice().sort((a, b) => String(b.date).localeCompare(String(a.date)));
const storyHref = (p) => p.externalUrl || `/stories/${p.slug}/`;

const storyCard = (p) => `
  <li class="story-card">
    <p class="story-meta">${p.date ? `<time datetime="${esc(p.date)}">${fmtDate(p.date)}</time>` : ""}</p>
    <h3><a href="${esc(storyHref(p))}"${ext(storyHref(p))} class="story-link">${rich(p.title)}</a></h3>
    <p class="story-excerpt">${rich(p.excerpt)}</p>
    <p class="story-byline"><span class="story-avatar" aria-hidden="true">${esc(plain(p.author).trim().charAt(0) || "P")}</span><span><strong>${rich(p.author)}</strong>${p.role ? `<br><span class="story-role">${rich(p.role)}</span>` : ""}</span></p>
    ${p.note ? `<p class="ph-note ph-note--sm">${rich(p.note)}</p>` : ""}
    <span class="story-more" aria-hidden="true">${esc(S.readMore)}${p.externalUrl ? " on passk12.org" : ""} ${icon("arrow")}</span>
  </li>`;

const F = S.form, L = F.fields, formName = config.forms.storyFormName;
const storyForm = () => `
  <div class="share-story" id="share-story">
    <div class="share-story-intro">
      <h3 class="share-title">${esc(F.title)}</h3>
      <p>${rich(F.intro)}</p>
      <h4>${esc(F.guidelinesTitle)}</h4>
      <ul class="tick-list">${F.guidelines.map((g) => `<li>${rich(g)}</li>`).join("")}</ul>
      ${flag(F.privacyNote)}
    </div>
    <form class="story-form" name="${esc(formName)}" method="POST" action="/thanks/" enctype="multipart/form-data"
          data-netlify="true" netlify-honeypot="bot-field" data-story-form data-max-mb="${Number(config.forms.maxPhotoMb) || 5}" novalidate>
      <input type="hidden" name="form-name" value="${esc(formName)}">
      <p class="visually-hidden" aria-hidden="true"><label>Leave this empty <input name="bot-field" tabindex="-1" autocomplete="off"></label></p>
      <div class="field-row">
        <div class="field">
          <label for="sf-name">${esc(L.name)} <span class="req" aria-hidden="true">*</span></label>
          <input id="sf-name" name="name" type="text" autocomplete="name" required aria-describedby="sf-name-hint">
          <p class="hint" id="sf-name-hint">${esc(L.nameHint)}</p>
        </div>
        <div class="field">
          <label for="sf-email">${esc(L.email)} <span class="req" aria-hidden="true">*</span></label>
          <input id="sf-email" name="email" type="email" autocomplete="email" required aria-describedby="sf-email-hint">
          <p class="hint" id="sf-email-hint">${esc(L.emailHint)}</p>
        </div>
      </div>
      <div class="field-row">
        <div class="field">
          <label for="sf-location">${esc(L.location)}</label>
          <input id="sf-location" name="location" type="text" autocomplete="address-level2" aria-describedby="sf-location-hint">
          <p class="hint" id="sf-location-hint">${esc(L.locationHint)}</p>
        </div>
        <div class="field">
          <label for="sf-role">${esc(L.role)}</label>
          <select id="sf-role" name="role">${L.roleOptions.map((o) => `<option>${esc(o)}</option>`).join("")}</select>
        </div>
      </div>
      <div class="field">
        <label for="sf-title">${esc(L.title)} <span class="req" aria-hidden="true">*</span></label>
        <input id="sf-title" name="title" type="text" maxlength="120" required>
      </div>
      <div class="field">
        <label for="sf-story">${esc(L.story)} <span class="req" aria-hidden="true">*</span></label>
        <textarea id="sf-story" name="story" rows="9" required minlength="200" aria-describedby="sf-story-hint sf-story-count"></textarea>
        <p class="hint"><span id="sf-story-hint">${esc(L.storyHint)}</span> <span id="sf-story-count" class="word-count" aria-live="polite" data-word-count></span></p>
      </div>
      <div class="field">
        <label for="sf-photo">${esc(L.photo)}</label>
        <input id="sf-photo" name="photo" type="file" accept="image/jpeg,image/png" aria-describedby="sf-photo-hint">
        <p class="hint" id="sf-photo-hint">${esc(L.photoHint)}</p>
      </div>
      <div class="field field-check">
        <input id="sf-consent" name="consent_publish" type="checkbox" value="yes" required>
        <label for="sf-consent">${esc(L.consentPublish)} <span class="req" aria-hidden="true">*</span></label>
      </div>
      <div class="field field-check">
        <input id="sf-age" name="consent_age" type="checkbox" value="yes" required>
        <label for="sf-age">${esc(L.consentAge)} <span class="req" aria-hidden="true">*</span></label>
      </div>
      <p class="form-error" role="alert" data-form-error hidden></p>
      <button class="btn btn-primary btn-lg" type="submit" data-submit>${icon("send")} <span>${esc(L.submit)}</span></button>
    </form>
    <div class="form-success" data-form-success tabindex="-1" hidden>
      <span class="success-icon" aria-hidden="true">${icon("check")}</span>
      <p>${rich(F.success)}</p>
    </div>
  </div>
  <script type="application/json" id="form-messages">${JSON.stringify({ error: F.error }).replace(/</g, "\\u003c")}</script>`;

const stories = () => {
  if (!config.features.showStories) return "";
  return `
<section class="section" id="stories" aria-labelledby="stories-title">
  <div class="container">
    <header class="split-head">
      <div>
        ${eyebrow(S.eyebrow)}
        <h2 id="stories-title">${rich(S.title)}</h2>
      </div>
      <p class="lead">${rich(S.intro)}</p>
    </header>
    ${posts.length ? `<ul class="story-grid" role="list">${posts.map(storyCard).join("")}</ul>` : ""}
    ${storyForm()}
  </div>
</section>`;
};

const storyPage = (p) => {
  const others = posts.filter((o) => o !== p).slice(0, 3);
  return `
<article class="article">
  <div class="container container-narrow">
    <a class="text-link back-link" href="/#stories">${icon("arrow", "icon icon-flip")} ${esc(S.backLabel)}</a>
    <p class="eyebrow">${esc(S.eyebrow)}</p>
    <h1 class="article-title">${rich(p.title)}</h1>
    <p class="story-byline story-byline--lg"><span class="story-avatar" aria-hidden="true">${esc(plain(p.author).trim().charAt(0) || "P")}</span>
      <span><strong>${rich(p.author)}</strong>${p.role ? ` &middot; ${rich(p.role)}` : ""}${p.date ? `<br><time datetime="${esc(p.date)}">${fmtDate(p.date)}</time>` : ""}</span></p>
    ${p.image ? `<img class="article-image" src="${esc(p.image)}" alt="${esc(p.imageAlt || "")}">` : ""}
    <div class="article-body">${paras(p.body || p.excerpt)}</div>
    <aside class="article-cta">
      <h2>${esc(F.title)}</h2>
      <p>${rich(S.intro)}</p>
      <div class="btn-row"><a class="btn btn-primary" href="/#share-story">${icon("send")} ${esc(F.title)}</a><a class="btn btn-outline" href="/#toolkit">${esc(c.hero.primaryCta)}</a></div>
    </aside>
    ${others.length ? `<h2 class="more-title">${esc(S.moreTitle)}</h2><ul class="story-grid story-grid--compact" role="list">${others.map(storyCard).join("")}</ul>` : ""}
  </div>
</article>`;
};

const thanksPage = () => `
<section class="section">
  <div class="container container-narrow thanks">
    <span class="success-icon" aria-hidden="true">${icon("check")}</span>
    <h1>Thank you!</h1>
    <p class="lead">${rich(F.success)}</p>
    <div class="btn-row btn-row--center"><a class="btn btn-primary" href="/#toolkit">${esc(c.hero.primaryCta)}</a><a class="btn btn-outline" href="/">Back to Parents4PASS</a></div>
  </div>
</section>`;

// ---------- data for copy buttons ----------
const copyData = {};
c.emails.items.forEach((e) => (copyData[e.id] = `Subject: ${fill(e.subject)}\n\n${fill(e.body)}`));
c.social.items.forEach((s) => (copyData[s.id] = fill(s.text)));
copyData["share-default"] = fill(c.closing.shareText);

// ---------- analytics ----------
const gaId = config.ga4MeasurementId;
const gaEnabled = gaId && !/X{3,}/.test(gaId);
const gaSnippet = gaEnabled
  ? `<script async src="https://www.googletagmanager.com/gtag/js?id=${esc(gaId)}"></script>
  <script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${esc(gaId)}');</script>`
  : `<!-- GA4 disabled: set ga4MeasurementId in src/config.json -->`;

// ---------- page shell ----------
const seo = config.seo;
const ogImage = seo.ogImage.startsWith("http") ? seo.ogImage : siteUrl + seo.ogImage;

const shell = ({ title, description, path = "/", type = "website", body, noindex = false, extraJson = "" }) => `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <link rel="canonical" href="${esc(siteUrl + path)}">
  ${noindex ? '<meta name="robots" content="noindex">' : ""}
  <meta name="theme-color" content="#0b1f3a">

  <meta property="og:type" content="${type}">
  <meta property="og:site_name" content="Parents4PASS">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:url" content="${esc(siteUrl + path)}">
  <meta property="og:image" content="${esc(ogImage)}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="Parents4PASS: free school safety tools for parents">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(title)}">
  <meta name="twitter:description" content="${esc(description)}">
  <meta name="twitter:image" content="${esc(ogImage)}">

  <link rel="icon" href="/assets/img/favicon.svg" type="image/svg+xml">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="/styles/tokens.css">
  <link rel="stylesheet" href="/styles/main.css">
  ${gaSnippet}
</head>
<body>
${header()}
<main id="main">
${body}
</main>
${footer()}
<div class="toast" role="status" aria-live="polite" data-toast></div>
${extraJson}
<script src="/js/main.js" defer></script>
</body>
</html>
`;

const json = (id, data) => `<script type="application/json" id="${id}">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`;

// Home page
BASE = "";
const html = shell({
  title: seo.title,
  description: seo.description,
  body: [hero(), trust(), why(), about(), puzzle(), getStarted(), toolkit(), emails(), social(), talking(), stories(), faqs(), webinar(), closing()].join("\n"),
  extraJson: json("copy-data", copyData) + "\n" + json("share-data", { url: siteUrl + "/", text: fill(c.closing.shareText), title: "Parents4PASS" }),
});

// Story pages (only for stories hosted here, not ones that link elsewhere) and the form's thank-you page
BASE = "/";
const localPosts = config.features.showStories ? posts.filter((p) => !p.externalUrl && p.slug) : [];
const pages = localPosts.map((p) => ({
  path: `/stories/${p.slug}/`,
  html: shell({ title: `${plain(p.title)} | Parents4PASS`, description: plain(p.excerpt), path: `/stories/${p.slug}/`, type: "article", body: storyPage(p) }),
}));
pages.push({ path: "/thanks/", html: shell({ title: "Thank you | Parents4PASS", description: seo.description, path: "/thanks/", body: thanksPage(), noindex: true }) });

// ---------- write ----------
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
for (const dir of ["styles", "js", "assets"]) {
  if (existsSync(join(src, dir))) cpSync(join(src, dir), join(out, dir), { recursive: true });
}
writeFileSync(join(out, "index.html"), html);
for (const pg of pages) {
  mkdirSync(join(out, pg.path), { recursive: true });
  writeFileSync(join(out, pg.path, "index.html"), pg.html);
}
writeFileSync(join(out, "robots.txt"), `User-agent: *\nAllow: /\nSitemap: ${siteUrl}/sitemap.xml\n`);
const urls = ["/", ...localPosts.map((p) => `/stories/${p.slug}/`)];
writeFileSync(
  join(out, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((u) => `<url><loc>${esc(siteUrl + u)}</loc></url>`).join("")}</urlset>\n`
);

const placeholders = (html.match(/class="ph[ "-]/g) || []).length;
console.log(`✓ Built dist/index.html + ${localPosts.length} story page(s)  (${placeholders} placeholder flags to review, GA4 ${gaEnabled ? "on" : "off"}, webinar ${config.features.showWebinar ? "shown" : "hidden"})`);
