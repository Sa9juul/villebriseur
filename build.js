// Bygger Villebriseur-siderne.
//
//   node build.js
//
// Læser produkter.json, skabelonerne i src/ og billederne i images/, og skriver
// index.html + én produktside pr. produkt (produkt-<id>.html) i denne mappe.
// Stilark og scripts bygges ind i hver side. Billederne hentes fra images/,
// så de kan caches og hentes efterhånden (lazy) – vigtigt på mobil.
//
// Produktbilleder: læg dem i images/produkter/<id>/. De vises i filnavnsorden
// (01.jpg, 02.jpg, ...). Kortbilledet (forsiden og "relaterede produkter") er
// kort.jpg, hvis den findes – ellers det første billede. .jpg, .jpeg, .png og
// .webp virker.
//
// Relaterede produkter: som standard de andre produkter. Et produkt kan i
// produkter.json have "relaterede": [{ "id": "...", "billede": "images/..." }]
// for at vælge præcis hvilke kort (og hvilke billeder) der vises.
//
// Udsolgte størrelser: "udsolgt": ["36", "42"] eller "all" på produktet (alle farver),
// eller på en farve i "farver" (gælder kun den farve). De vises overstreget, og
// kunden kan skrive sin e-mail for at få besked, når størrelsen er tilbage.
// Tilmeldingerne sendes til NOTIFY_ENDPOINT (fx en Formspree-formular). Uden
// endpoint står størrelsen bare som udsolgt, uden formular.
const NOTIFY_ENDPOINT = 'https://formspree.io/f/meakobpn';

const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const SRC = path.join(ROOT, 'src');
const MIME = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' };

const products = JSON.parse(fs.readFileSync(path.join(ROOT, 'produkter.json'), 'utf8'));
const css = fs.readFileSync(path.join(SRC, 'styles.css'), 'utf8');

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const pageFor = (p) => `produkt-${p.id}.html`;

const isImage = (f) => MIME[path.extname(f).toLowerCase()];
const isCardFile = (f) => /^kort\./i.test(f);
const productDir = (p) => path.join(ROOT, 'images', 'produkter', p.id);

// Galleribilleder (uden kort.*), i filnavnsorden
function imagesFor(p) {
  const dir = productDir(p);
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir)
    .filter((f) => isImage(f) && !isCardFile(f))
    .sort((a, b) => a.localeCompare(b, 'da', { numeric: true }))
    .map((f, i) => ({
      src: `images/produkter/${p.id}/${f}`,
      alt: (p.billedtekster && p.billedtekster[i]) || `${p.navn}, image ${i + 1}`,
    }));
}

// Farver med egne billeder: en farve i produkter.json kan have "mappe" (en mappe i
// images/produkter/) og "billedtekster". Første farve bruger produktets egen mappe.
// Giver null, hvis ingen farve har sin egen mappe.
function colorVariants(p) {
  if (!p.farver.some((c) => c.mappe)) return null;
  return p.farver.map((c, i) => ({
    navn: c.navn,
    imgs: c.mappe
      ? imagesFor({ id: c.mappe, navn: `${p.navn}, ${c.navn}`, billedtekster: c.billedtekster })
      : (i === 0 ? imagesFor(p) : []),
  })).filter((v) => v.imgs.length);
}

function cardImageFor(p) {
  const dir = productDir(p);
  const kort = fs.existsSync(dir) && fs.readdirSync(dir).find((f) => isImage(f) && isCardFile(f));
  if (kort) return { src: `images/produkter/${p.id}/${kort}`, alt: p.korttekst || p.navn };
  return imagesFor(p)[0];
}

function card(p, override) {
  const img = override && override.billede
    ? { src: override.billede, alt: override.tekst || p.navn }
    : cardImageFor(p);
  const name = (override && override.navn) || p.navn;
  const pic = img
    ? `<img src="${img.src}" alt="${esc(img.alt)}" loading="lazy" decoding="async">`
    : `<span class="img-placeholder" aria-hidden="true"></span>`;
  return `    <a href="${pageFor(p)}" class="product-card">
      ${pic}
      <span class="meta"><span>${esc(name)}</span><span class="price">${esc(p.pris)} DKK</span></span>
    </a>`;
}

const footer = `  <a href="index.html" class="footer-logo"><img src="images/logo.png" alt="Villebriseur" width="320" height="18"></a>
  <div class="footer-groups">
    <details class="footer-group">
      <summary>Brand<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></summary>
      <div class="footer-group-links">
        <a href="#">Brand</a>
        <a href="#">Production</a>
        <a href="#">Instagram</a>
      </div>
    </details>
    <details class="footer-group">
      <summary>Customer service<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></summary>
      <div class="footer-group-links">
        <a href="#">Contact</a>
        <a href="#">FAQ</a>
        <a href="#">Shipping</a>
        <a href="#">Returns</a>
        <a href="stockists.html">Stockists</a>
      </div>
    </details>
    <details class="footer-group">
      <summary>Legal<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></summary>
      <div class="footer-group-links">
        <a href="#">Privacy Policy</a>
        <a href="#">Terms &amp; Conditions</a>
      </div>
    </details>
  </div>
  <form class="newsletter" onsubmit="event.preventDefault(); const i = this.querySelector('input'); i.value = ''; i.placeholder = 'Thank you';">
    <label for="nl-email" class="footer-heading">Join our mailing list</label>
    <div class="newsletter-row">
      <input id="nl-email" type="email" required placeholder="Your email">
      <button type="submit">Subscribe</button>
    </div>
  </form>
  <span class="footer-currency">DKK</span>
  <a href="partner.html" class="footer-partner">Partner login</a>`;

// Menuen (åbnes fra header-knappen) – samme på alle sider
const menu = `<dialog class="menu" id="site-menu" aria-label="Menu">
  <div class="menu-head">
    <a href="index.html" class="logo"><img src="images/logo.png" alt="Villebriseur" width="320" height="18"></a>
    <button class="icon-btn menu-close" data-menu-close aria-label="Close menu"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button>
  </div>
  <nav class="menu-nav caps" aria-label="Main menu">
    <a href="index.html">Home</a>
    <a href="#">New in</a>
    <a href="shop.html">Shop all</a>
    <p class="menu-label">Shoes</p>
${products.map((p) => `    <a href="${pageFor(p)}">${esc(p.navn)}</a>`).join('\n')}
    <p class="menu-label">Explore</p>
    <a href="the-brand.html">The brand</a>
    <a href="icons.html">Icons</a>
    <a href="bridal.html">Something blue</a>
    <p class="menu-label">Villebriseur</p>
    <a href="#">About Villebriseur</a>
    <a href="#">Packaging</a>
    <a href="#">Search</a>
    <a href="#">Contact</a>
    <p class="menu-label">Account</p>
    <a href="account.html">Sign in</a>
    <a href="partner.html">Partner login</a>
  </nav>
</dialog>`;

// Indlejrer stilark og scripts fra src/ i siden. Billeder bliver liggende i images/.
function inline(html) {
  html = html.replace('<link rel="stylesheet" href="styles.css">', () => `<style>\n${css}</style>`);
  html = html.replace(/<script src="([\w-]+\.js)"><\/script>/g, (m, file) =>
    `<script>\n${fs.readFileSync(path.join(SRC, file), 'utf8')}</script>`);
  // Tjek at alle billeder findes, så en stavefejl ikke giver et tomt billede
  for (const m of html.matchAll(/(?:src|srcset)="(images\/[^"]+)"/g)) {
    if (!fs.existsSync(path.join(ROOT, m[1]))) throw new Error(`Mangler billede: ${m[1]}`);
  }
  return html;
}

// Forhåndsvisning, når et link deles (iMessage, WhatsApp, Instagram, Facebook ...).
// SITE_URL skal rettes, hvis siden flytter til sit eget domæne. Produktsider viser
// produktets første billede; alle andre sider viser images/deling.jpg (1200 x 630).
const SITE_URL = 'https://sa9juul.github.io/villebriseur/';
const SITE_TEXT = 'Sculptural heels, sandals and boots.';
function shareTags(name, html, share) {
  const title = html.match(/<title>([\s\S]*?)<\/title>/)[1]; // allerede escaped
  const image = (share && share.image) || 'images/deling.jpg';
  if (!fs.existsSync(path.join(ROOT, image))) throw new Error(`Mangler billede: ${image}`);
  const text = esc((share && share.text) || SITE_TEXT);
  const url = SITE_URL + (name === 'index.html' ? '' : name);
  const wide = !(share && share.image);
  return [
    `<meta name="description" content="${text}">`,
    '<meta property="og:type" content="website">',
    '<meta property="og:site_name" content="Villebriseur">',
    `<meta property="og:title" content="${title}">`,
    `<meta property="og:description" content="${text}">`,
    `<meta property="og:url" content="${url}">`,
    `<meta property="og:image" content="${SITE_URL}${image}">`,
    ...(wide ? ['<meta property="og:image:width" content="1200">', '<meta property="og:image:height" content="630">'] : []),
    `<meta name="twitter:card" content="${wide ? 'summary_large_image' : 'summary'}">`,
  ].join('\n');
}

function write(name, html, share) {
  html = html.replace('</title>', () => `</title>\n${shareTags(name, html, share)}`);
  const out = inline(html);
  fs.writeFileSync(path.join(ROOT, name), out);
  console.log(`${name.padEnd(28)} ${Math.round(out.length / 1024)} KB`);
}

// Forside
const indexTpl = fs.readFileSync(path.join(SRC, 'index.html'), 'utf8');
write('index.html', indexTpl
  .replace('<!--PRODUKTER-->', () => products.map((p) => card(p)).join('\n'))
  .replace('<!--MENU-->', () => menu)
  .replace('<!--FOOTER-->', () => footer));

// Fjern gamle produktsider, så slettede produkter ikke hænger ved
for (const f of fs.readdirSync(ROOT)) {
  if (/^produkt-.+\.html$/.test(f)) fs.unlinkSync(path.join(ROOT, f));
}

// Produktsider
const productTpl = fs.readFileSync(path.join(SRC, 'produkt.html'), 'utf8');
for (const p of products) {
  const imgs = imagesFor(p);
  if (!imgs.length) console.warn(`  ! Ingen billeder i images/produkter/${p.id}/`);
  // Med farvevarianter får hvert billede data-color, og kun første farves billeder vises
  const variants = colorVariants(p);
  const galleryImgs = variants
    ? variants.flatMap((v, vi) => v.imgs.map((im) => ({ ...im, color: v.navn, hide: vi > 0 })))
    : imgs;
  const gallery = galleryImgs.map((im, i) => `    <img src="${im.src}" alt="${esc(im.alt)}"${im.color ? ` data-color="${esc(im.color)}"` : ''}${im.hide ? ' hidden' : ''}${i === 0 ? ' fetchpriority="high"' : ' loading="lazy" decoding="async"'}>`).join('\n');
  const colors = p.farver.map((c, i) =>
    `        <button class="swatch" data-color="${esc(c.navn)}" aria-pressed="${i === 0}" aria-label="${esc(c.navn)}"><span style="background:${esc(c.hex)}"></span></button>`
  ).join('\n');
  // Udsolgte størrelser pr. farve
  const SIZES = ['36', '37', '38', '39', '40', '41', '42'];
  const sizeList = (v) => (v === 'all' ? SIZES : (v || []).map(String));
  const soldOut = Object.fromEntries(p.farver.map((c) => [c.navn, sizeList(c.udsolgt || p.udsolgt)]));
  const byId = Object.fromEntries(products.map((o) => [o.id, o]));
  const related = (p.relaterede
    ? p.relaterede.map((r) => {
        if (!byId[r.id]) throw new Error(`Ukendt produkt "${r.id}" i relaterede for ${p.id}`);
        return card(byId[r.id], r);
      })
    : products.filter((o) => o.id !== p.id).slice(0, 4).map((o) => card(o))
  ).join('\n');

  write(pageFor(p), productTpl
    .replace(/\{\{NAVN\}\}/g, () => esc(p.navn))
    .replace('{{PRIS}}', () => esc(p.pris))
    .replace('{{TYPE}}', () => esc(p.type || ''))
    .replace('{{BESKRIVELSE}}', () => esc(p.beskrivelse || '[A short description of the style.]'))
    .replace('{{FOERSTE_FARVE}}', () => esc(p.farver[0].navn))
    .replace('<!--GALLERI-->', () => gallery)
    .replace('{{ANTAL_BILLEDER}}', () => String(imgs.length))
    .replace('<!--FARVER-->', () => colors)
    .replace('{{UDSOLGT}}', () => esc(JSON.stringify(soldOut)))
    .replace('{{NOTIFY_ENDPOINT}}', () => esc(NOTIFY_ENDPOINT))
    .replace('<!--RELATEREDE-->', () => related)
    .replace('<!--MENU-->', () => menu)
    .replace('<!--FOOTER-->', () => footer),
    { image: imgs[0] && imgs[0].src, text: p.beskrivelse || `${p.type || p.navn} by Villebriseur.` });
}

// Shop-side: alle produkter i et gitter
function shopCard(p) {
  // Kortbilledet, og det første andet billede af produktet, som toner frem ved hover
  const first = cardImageFor(p);
  const second = imagesFor(p).find((im) => !first || im.src !== first.src);
  const imgs = [first, second].filter(Boolean)
    .map((im) => `<img src="${im.src}" alt="${esc(im.alt)}">`).join('');
  const pic = imgs
    ? `<span class="shop-card-track${second ? ' has-second' : ''}">${imgs}</span>`
    : `<span class="img-placeholder" aria-hidden="true"></span>`;
  // Farver med egne billeder: kortet skifter billeder, når man filtrerer på farven
  const variants = colorVariants(p);
  const vData = variants
    ? ` data-variants="${esc(JSON.stringify(Object.fromEntries(variants.slice(1).map((v) => [v.navn, v.imgs.slice(0, 2).map((im) => im.src)]))))}"`
    : '';
  return `    <a href="${pageFor(p)}" class="shop-card" data-colors="${esc(p.farver.map((c) => c.navn).join('|'))}"${vData}>
      <span class="shop-card-img">${pic}</span>
      <span class="shop-card-label">New arrival</span>
      <span class="shop-card-name">${esc(p.navn)}</span>
      ${p.type ? `<span class="shop-card-type">${esc(p.type)}</span>` : ''}
      <span class="shop-card-price">${esc(p.pris)} DKK</span>
    </a>`;
}
// Produktoversigter: shop.html (alle styles, også bridal) og bridal.html (kun de
// hvide styles). Et produkt kommer på Bridal med "kollektion": "bridal" i produkter.json.
const isBridal = (p) => p.kollektion === 'bridal';
  const shopTpl = fs.readFileSync(path.join(SRC, 'shop.html'), 'utf8');
  // Farvefilter: én knap pr. farve blandt produkterne (kun hvis der er mere end én)
  function colorFilter(list) {
    const seen = new Map();
    for (const p of list) for (const c of p.farver) if (!seen.has(c.navn)) seen.set(c.navn, c.hex);
    if (seen.size < 2) return '';
    const btns = [...seen].map(([name, hex]) =>
      `    <button class="filter-btn" aria-pressed="false" data-filter="${esc(name)}"><span class="filter-dot" style="background:${esc(hex)}"></span>${esc(name)}</button>`);
    // Lille fold-ud i venstre side: "Colour" + valgt farve; listen åbnes ved klik
    return `  <details class="filter">
    <summary class="filter-toggle">Filter<span class="filter-current"></span><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></summary>
    <div class="filter-panel" role="group" aria-label="Filter by colour">
    <button class="filter-btn" aria-pressed="true" data-filter="">All</button>
${btns.join('\n')}
    </div>
  </details>`;
  }
// section: 'bridal' eller 'icons' markerer Explore og undersiden i menuen
function overview(file, title, list, section) {
  let html = shopTpl
    .replace('<h1 class="shop-title">Shop all</h1>', () => `<h1 class="shop-title">${esc(title)}</h1>`)
    .replace('{{ANTAL}} styles', () => list.length ? `${list.length} style${list.length === 1 ? '' : 's'}` : 'Coming soon')
    .replace('<!--SHOPKORT-->', () => list.length
      ? list.map(shopCard).join('\n')
      : '    <p class="shop-empty">[Our bridal styles are coming soon.]</p>')
    .replace('<!--FILTER-->', () => colorFilter(list))
    .replace('<!--MENU-->', () => menu)
    .replace('<!--FOOTER-->', () => footer);
  if (section) {
    html = html
      .replace(/<title>Shop – /, () => `<title>${esc(title)} – `)
      .replace('<a href="shop.html" aria-current="page">Shop</a>', '<a href="shop.html">Shop</a>')
      .replace('class="nav-drop-btn" aria-haspopup="true"', 'class="nav-drop-btn" aria-haspopup="true" aria-current="page"')
      .replace(`<a href="${file}">`, `<a href="${file}" aria-current="page">`);
  }
  write(file, html);
}
// Shop all: alle styles. Icons: alle undtagen bridal. Something blue: kun bridal.
overview('shop.html', 'Shop all', products, null);
overview('icons.html', 'Icons', products.filter((p) => !isBridal(p)), 'icons');
overview('bridal.html', 'Something blue', products.filter(isBridal), 'bridal');

// Konto-sider: Account (kunder, B2C) og Partner login (forhandlere, B2B), bygget
// fra src/konto.html. Kun design indtil videre – login kobles på i Shopify senere.
const field = (label, input) => `      <label class="auth-field"><span>${label}</span>${input}</label>`;
const signIn = (heading) => `    <form class="auth-box" data-auth novalidate>
      <h2 class="auth-heading">${heading}</h2>
${field('Email', '<input type="email" name="email" autocomplete="email" required>')}
${field('Password', '<input type="password" name="password" autocomplete="current-password" required>')}
      <a class="auth-link" href="#">Forgot your password?</a>
      <button class="cta" type="submit">Sign in</button>
      <p class="auth-msg" role="status"></p>
    </form>`;
const kontoPages = [
  {
    file: 'account.html',
    title: 'Account',
    body: `  <div class="page-intro">
    <h1 class="page-title">Account</h1>
  </div>
  <div class="auth-grid">
${signIn('Sign in')}
    <form class="auth-box" data-auth novalidate>
      <h2 class="auth-heading">Create account</h2>
      <p class="auth-text">Save your details, follow your orders and be the first to hear about new styles.</p>
      <div class="auth-row">
${field('First name', '<input type="text" name="first_name" autocomplete="given-name" required>')}
${field('Last name', '<input type="text" name="last_name" autocomplete="family-name" required>')}
      </div>
${field('Email', '<input type="email" name="email" autocomplete="email" required>')}
${field('Password', '<input type="password" name="password" autocomplete="new-password" required>')}
      <button class="cta" type="submit">Create account</button>
      <p class="auth-msg" role="status"></p>
    </form>
  </div>
  <p class="auth-switch">Are you a retailer? <a href="partner.html">Partner login</a></p>`,
  },
  {
    file: 'partner.html',
    title: 'Partner login',
    body: `  <div class="page-intro">
    <h1 class="page-title">Partner login</h1>
    <p class="page-text">For retailers and stockists of Villebriseur.</p>
  </div>
  <div class="auth-grid">
${signIn('Partner sign in')}
    <form class="auth-box" data-apply data-endpoint="${esc(NOTIFY_ENDPOINT)}" novalidate>
      <h2 class="auth-heading">Become a partner</h2>
      <p class="auth-text">Interested in carrying Villebriseur? Tell us about your store and we'll be in touch.</p>
${field('Company *', '<input type="text" name="company" autocomplete="organization" required>')}
${field('Contact person *', '<input type="text" name="name" autocomplete="name" required>')}
      <div class="auth-row">
${field('Email *', '<input type="email" name="email" autocomplete="email" required>')}
${field('Phone', '<input type="tel" name="phone" autocomplete="tel">')}
      </div>
      <div class="auth-row">
${field('Country *', '<input type="text" name="country" autocomplete="country-name" required>')}
${field('Website or Instagram', '<input type="text" name="website">')}
      </div>
${field('Message', '<textarea name="message" rows="4"></textarea>')}
      <button class="cta" type="submit">Send application</button>
      <p class="auth-msg" role="status"></p>
    </form>
  </div>
  <p class="auth-switch">Shopping for yourself? <a href="account.html">Customer login</a></p>`,
  },
  // Forhandlerliste. Ligger i footeren under Customer service.
  {
    file: 'stockists.html',
    title: 'Stockists',
    body: `  <div class="page-intro">
    <h1 class="page-title">Stockists</h1>
    <p class="page-text">[List of stores that carry Villebriseur: name, address, city and country.]</p>
  </div>
  <p class="auth-switch">Would you like to carry Villebriseur? <a href="partner.html">Become a partner</a></p>`,
  },
];
const kontoTpl = fs.readFileSync(path.join(SRC, 'konto.html'), 'utf8');
for (const pg of kontoPages) {
  let html = kontoTpl
    .replace(/\{\{TITEL\}\}/g, () => esc(pg.title))
    .replace('<!--INDHOLD-->', () => pg.body)
    .replace('<!--MENU-->', () => menu)
    .replace('<!--FOOTER-->', () => footer);
  if (pg.file === 'account.html') html = html.replace('<a href="account.html" class="hide-mobile">', '<a href="account.html" class="hide-mobile" aria-current="page">');
  write(pg.file, html);
}

// Explore-undersider: én side pr. emne, bygget fra src/side.html
const explorePages = [
  { file: 'the-brand.html', title: 'The brand', text: '[The story behind Villebriseur.]' },
];
const pageTpl = fs.readFileSync(path.join(SRC, 'side.html'), 'utf8');
for (const pg of explorePages) {
  write(pg.file, pageTpl
    .replace(/\{\{TITEL\}\}/g, () => esc(pg.title))
    .replace('{{TEKST}}', () => esc(pg.text))
    .replace(`<a href="${pg.file}">`, () => `<a href="${pg.file}" aria-current="page">`)
    .replace('<!--MENU-->', () => menu)
    .replace('<!--FOOTER-->', () => footer));
}
