import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { PORTFOLIO_COPY } from '../dist/portfolio-copy.js';

const site = fileURLToPath(new URL('../', import.meta.url));
const copy = PORTFOLIO_COPY['zh-TW'];
const publicBase = 'https://craighsieh.github.io/bilingual-learning-assistant-site/';
const storeUrl = 'https://chromewebstore.google.com/detail/fknpamogppkmlmjpmaomoalbpekjpboc';
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
const value = (key) => {
  if (!(key in copy)) throw new Error(`Missing portfolio copy: ${key}`);
  return escapeHtml(copy[key]);
};
const text = (key, tag = 'span', attributes = '') => `<${tag} data-copy="${key}"${attributes ? ` ${attributes}` : ''}>${value(key)}</${tag}>`;
const arrow = '<span class="ui-arrow" aria-hidden="true"></span>';
const link = (key, href, className = 'portfolio-text-link', extra = '') => `<a class="${className}" href="${href}" ${extra}>${text(key)}${arrow}</a>`;
const studioIcon = (base, size = 40) => `<img src="${base}assets/studio/onestep-studio-icon.svg" width="${size}" height="${size}" alt="">`;
const productIcons = { dualcue: 'studio/dualcue-character.png', toeic: 'toeic-prepstation-icon.png?v=a690cb64', craigquant: 'studio/craigquant-character.png' };
const icon = (base, product, size = 64) => `<img src="${base}assets/${productIcons[product]}" width="${size}" height="${size}" alt="${value(`product.${product}.iconAlt`)}" data-copy-alt="product.${product}.iconAlt">`;

const publisher = base => `<a class="studio-publisher" href="${base}index.html">${studioIcon(base, 28)}<span>OneStep Studio</span></a>`;

function brand(base, product) {
  return product === 'home'
    ? `<a class="portfolio-brand" href="${base}index.html" aria-label="OneStep Studio">${studioIcon(base)}<strong>OneStep <span>Studio</span></strong></a>`
    : `<a class="portfolio-brand" href="./">${icon(base, product, 40)}${text(`product.${product}.name`, 'strong')}</a>`;
}

function header(base, page) {
  const isHome = page === 'home';
  const links = isHome ? link('nav.projects', '#projects') + link('nav.about', '#about')
    : page === 'dualcue' ? link('nav.features', '#features') + link('nav.reader', `${base}reader.html#reader`) + link('nav.guides', '#guides') + link('footer.support', `${base}faq.html`)
    : link('nav.status', '#status') + link('nav.direction', '#direction');
  return `<a class="portfolio-skip" href="#main" data-copy="nav.skip">${value('nav.skip')}</a>
    <header class="portfolio-header"><nav class="portfolio-nav portfolio-shell ${isHome ? '' : 'portfolio-product-nav'}" aria-label="${value('nav.aria')}" data-copy-aria-label="nav.aria">
      ${isHome ? `<div class="portfolio-nav-links">${links}</div>${brand(base, page)}` : `${brand(base, page)}<div class="portfolio-nav-links">${links}</div>`}
      <label class="portfolio-locale"><span class="ui-globe" aria-hidden="true"></span><span class="portfolio-sr-only" data-copy="locale.label">${value('locale.label')}</span><select data-site-locale aria-label="${value('locale.label')}" data-copy-aria-label="locale.label"><option value="auto" data-copy="locale.auto">${value('locale.auto')}</option><option value="zh-TW">繁體中文</option><option value="ja">日本語</option><option value="ko">한국어</option></select></label>
    </nav></header>`;
}

function footer(base, page) {
  const links = page === 'craigquant' ? link('nav.status', '#status') + link('nav.direction', '#direction')
    : page === 'dualcue' ? link('nav.reader', `${base}reader.html#reader`) + link('footer.support', `${base}faq.html`) + link('footer.privacy', `${base}privacy.html`)
    : link('footer.support', `${base}faq.html`) + link('footer.privacy', `${base}privacy.html`) + link('footer.toeicPrivacy', `${base}toeic/privacy/`) + `<a href="https://github.com/Craighsieh" target="_blank" rel="noopener noreferrer">GitHub ${arrow}</a>`;
  return `<footer class="portfolio-footer"><div class="portfolio-shell"><div class="portfolio-footer-top"><div>${brand(base, page)}${text(page === 'home' ? 'footer.description' : `product.${page}.platform`, 'p')}</div><div class="portfolio-footer-links">${links}</div></div><div class="portfolio-footer-bottom"><span>© 2026 OneStep Studio</span>${page === 'home' ? '<span>ONESTEP STUDIO</span>' : publisher(base)}</div></div></footer>`;
}

function page(pageName, content) {
  const base = pageName === 'home' ? '' : '../';
  const prefix = pageName;
  return `<!doctype html>
<html lang="zh-Hant">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <title data-copy="${prefix}.metaTitle">${value(`${prefix}.metaTitle`)}</title>
    <meta name="description" content="${value(`${prefix}.metaDescription`)}" data-copy-content="${prefix}.metaDescription">
    <meta property="og:type" content="website">
    <meta property="og:title" content="${value(`${prefix}.metaTitle`)}" data-copy-content="${prefix}.metaTitle">
    <meta property="og:description" content="${value(`${prefix}.metaDescription`)}" data-copy-content="${prefix}.metaDescription">
    <link rel="canonical" href="${publicBase}${pageName === 'home' ? '' : `${pageName}/`}">
    <link rel="icon" href="${base}assets/${pageName === 'home' ? 'studio/onestep-studio-icon.svg' : productIcons[pageName]}" type="${pageName === 'home' ? 'image/svg+xml' : 'image/png'}">
    <link rel="stylesheet" href="${base}studio-theme.css">
    <link rel="stylesheet" href="${base}portfolio.css">
  </head>
  <body data-portfolio-page="${pageName}">
    ${header(base, pageName)}
    <main id="main">${content}</main>
    ${footer(base, pageName)}
    <script type="module" src="${base}dist/portfolio.js"></script>
  </body>
</html>
`;
}

const productRoutes = { dualcue: 'dualcue/', toeic: 'toeic/app/', craigquant: 'craigquant/' };
const character = (base, product, className = '', size = 480) => `<img class="${className}" src="${base}assets/studio/${product}-character.png" width="${size}" height="${size}" alt="" decoding="async">`;
function showcase() {
  const products = ['dualcue', 'toeic', 'craigquant'];
  return `<div data-showcase>
    <div class="showcase-tabs" data-product-tabs aria-label="${value('showcase.label')}" data-copy-aria-label="showcase.label">
      ${products.map(product => `<button id="tab-${product}" type="button" data-product-tab="${product}" aria-controls="panel-${product}">${character('', product, '', 96)}<span>${text(`product.${product}.name`, 'strong')}${text(`product.${product}.status`, 'small')}</span></button>`).join('')}
    </div>
    <div class="showcase-stage"><canvas data-stage-canvas aria-hidden="true" hidden></canvas>
    ${products.map(product => `<article id="panel-${product}" class="showcase-panel portfolio-product-${product}" data-product-panel="${product}" aria-labelledby="tab-${product}">
      <div class="showcase-top"><div class="showcase-copy"><div class="showcase-identity">${icon('', product, 64)}${text(`product.${product}.name`, 'h2')}</div>
        ${text(`product.${product}.status`, 'p', 'class="portfolio-status"')}
        ${text(`product.${product}.tagline`, 'h3', 'class="showcase-title"')}
        ${text(`product.${product}.description`, 'p', 'class="showcase-description"')}
        <div class="portfolio-actions">${link(`product.${product}.details`, productRoutes[product], 'portfolio-button portfolio-button-mint')}${product === 'craigquant' ? '' : link(product === 'dualcue' ? 'tools.readerAction' : 'home.startPractice', product === 'dualcue' ? 'reader.html#reader' : 'toeic/', 'portfolio-button portfolio-button-outline')}</div>
      </div>
      ${product === 'dualcue' ? '<img class="showcase-art" src="assets/studio/dualcue-stage.png" width="540" height="540" alt="" decoding="async">' : character('', product, 'showcase-art', 540)}</div>
      <div class="showcase-flow"><div class="showcase-flow-heading">${text('showcase.input')}${text('showcase.output')}</div>
      ${[1, 2, 3].map(row => `<div class="showcase-flow-row"><p ${product === 'dualcue' ? 'lang="en"' : ''}>${text(`showcase.${product}.input${row}`)}</p><span class="showcase-flow-connection" aria-hidden="true"></span><p>${text(`showcase.${product}.output${row}`)}</p></div>`).join('')}
      ${text('showcase.demo', 'p', 'class="showcase-demo-label"')}</div>
    </article>`).join('')}

    </div></div>`;
}

function guides(base, id) {
  return `<section class="portfolio-guides portfolio-shell" id="${id}"><div>${text('guides.title', 'h2')}${text('guides.intro', 'p')}</div><div class="portfolio-guide-links"><a class="exam-nav" href="${base}toefl-translation/" data-i18n="nav.exams">${text('guides.toefl')}${arrow}</a>${link('guides.ielts', `${base}ielts-translation/`)}${link('guides.toeic', `${base}toeic-translation/`)}</div></section>`;
}

function homeContent() {
  return `<section class="studio-hero"><div class="portfolio-shell"><div class="studio-hero-copy"><h1>${text('home.titleLead')}${text('home.titleEnd')}</h1>${text('home.intro', 'p', 'class="portfolio-intro"')}<div class="portfolio-actions">${link('home.viewProjects', '#projects', 'portfolio-button portfolio-button-primary')}</div></div></div><img class="studio-family" src="assets/studio/hero-family.png" width="2172" height="724" alt="" fetchpriority="high"></section>
    <section class="portfolio-work portfolio-shell" id="projects"><h2 class="portfolio-sr-only" data-copy="home.projectsTitle">${value('home.projectsTitle')}</h2>${showcase()}</section>
    <section class="portfolio-section portfolio-tools"><div class="portfolio-shell"><div class="portfolio-section-heading">${text('tools.eyebrow', 'p', 'class="portfolio-eyebrow"')}${text('tools.title', 'h2')}</div><div class="portfolio-tool-grid"><article class="portfolio-tool"><span class="portfolio-tool-number" aria-hidden="true">01</span>${text('tools.readerTitle', 'h3')}${text('tools.readerDescription', 'p')}${link('tools.readerAction', 'reader.html#reader')}</article><article class="portfolio-tool"><span class="portfolio-tool-number" aria-hidden="true">02</span>${text('tools.practiceTitle', 'h3')}${text('tools.practiceDescription', 'p')}${link('tools.practiceAction', 'toeic/')}<div>${link('tools.feedbackAction', 'toeic/feedback/', 'portfolio-quiet-link')}</div></article></div></div></section>
    ${guides('', 'exams')}
    <section class="portfolio-section portfolio-about" id="about"><div class="portfolio-shell"><div class="portfolio-about-layout"><div>${text('about.eyebrow', 'p', 'class="portfolio-eyebrow"')}${text('about.title', 'h2')}</div><div>${text('about.body', 'p')}${text('about.collaboration', 'p')}${link('about.github', 'https://github.com/Craighsieh', 'portfolio-text-link', 'target="_blank" rel="noopener noreferrer"')}</div></div><ul class="portfolio-team" aria-label="${value('about.teamLabel')}" data-copy-aria-label="about.teamLabel">${['lead', 'engineer', 'planning', 'design'].map((role) => `<li>${text(`about.team.${role}.role`, 'h3')}${text(`about.team.${role}.body`, 'p')}</li>`).join('')}</ul></div></section>`;
}

function dualcueContent() {
  return `<section class="portfolio-hero portfolio-product-hero portfolio-shell"><div class="portfolio-hero-copy"><div class="portfolio-product-intro-icon">${icon('../', 'dualcue', 56)}${text('product.dualcue.status', 'span', 'class="portfolio-status"')}</div>${text('dualcue.eyebrow', 'p', 'class="portfolio-eyebrow"')}${text('dualcue.title', 'h1')}${text('dualcue.intro', 'p', 'class="portfolio-intro"')}<div class="portfolio-actions">${link('dualcue.install', storeUrl, 'portfolio-button portfolio-button-primary', 'target="_blank" rel="noopener noreferrer"')}${link('tools.readerAction', '../reader.html#reader', 'portfolio-button portfolio-button-secondary')}</div>${text('dualcue.requirements', 'p', 'class="portfolio-fine-print"')}</div><div class="portfolio-product-visual">${character('../', 'dualcue', 'portfolio-detail-character')}<figure class="portfolio-reading-specimen"><figcaption>${text('dualcue.previewLabel')}<span aria-hidden="true">Aa / 文</span></figcaption>${text('dualcue.previewOriginal', 'blockquote', 'lang="en"')}${text('dualcue.previewTranslation', 'p', 'class="portfolio-specimen-translation"')}${text('dualcue.previewNote', 'p', 'class="portfolio-specimen-note"')}</figure></div></section>
    <section class="portfolio-section portfolio-features" id="features"><div class="portfolio-shell"><div class="portfolio-section-heading">${text('dualcue.featuresEyebrow', 'p', 'class="portfolio-eyebrow"')}${text('dualcue.featuresTitle', 'h2')}</div><div class="portfolio-feature-grid">${['web', 'caption', 'keep'].map((feature, index) => `<article><span class="portfolio-tool-number" aria-hidden="true">0${index + 1}</span>${text(`dualcue.${feature}Title`, 'h3')}${text(`dualcue.${feature}Body`, 'p')}</article>`).join('')}</div></div></section>
    <section class="portfolio-section portfolio-shell"><div class="portfolio-section-heading">${text('dualcue.workflowEyebrow', 'p', 'class="portfolio-eyebrow"')}${text('dualcue.workflowTitle', 'h2')}</div><ol class="portfolio-workflow">${[1, 2, 3].map((step) => `<li><span class="portfolio-step-number" aria-hidden="true">0${step}</span><div>${text(`dualcue.step${step}Title`, 'h3')}${text(`dualcue.step${step}Body`, 'p')}</div></li>`).join('')}</ol></section>
    ${guides('../', 'guides')}
    <section class="portfolio-section portfolio-privacy"><div class="portfolio-shell portfolio-about-layout"><div>${text('dualcue.privacyTitle', 'h2')}</div><div>${text('dualcue.privacyBody', 'p')}<div class="portfolio-inline-links">${link('dualcue.privacyLink', '../privacy.html')}${link('dualcue.supportLink', '../faq.html')}</div>${text('dualcue.boundary', 'p', 'class="portfolio-fine-print"')}</div></div></section>
    <section class="portfolio-section portfolio-shell portfolio-final-cta">${text('dualcue.lastTitle', 'h2')}${text('dualcue.lastBody', 'p')}${link('tools.readerAction', '../reader.html#reader', 'portfolio-button portfolio-button-primary')}</section>`;
}

function craigquantContent() {
  return `<section class="portfolio-hero portfolio-product-hero portfolio-shell"><div class="portfolio-hero-copy"><div class="portfolio-product-intro-icon">${icon('../', 'craigquant', 56)}${text('product.craigquant.status', 'span', 'class="portfolio-status portfolio-status-preparing"')}</div>${text('craigquant.eyebrow', 'p', 'class="portfolio-eyebrow"')}${text('craigquant.title', 'h1')}${text('craigquant.intro', 'p', 'class="portfolio-intro"')}<div class="portfolio-actions">${link('craigquant.viewDirection', '#direction', 'portfolio-button portfolio-button-primary')}</div></div><div class="portfolio-product-visual">${character('../', 'craigquant', 'portfolio-detail-character')}<aside class="portfolio-research-note" id="status">${text('craigquant.statusTitle', 'h2')}${text('craigquant.statusBody', 'p')}</aside></div></section>
    <section class="portfolio-section portfolio-features" id="direction"><div class="portfolio-shell"><div class="portfolio-section-heading">${text('craigquant.directionEyebrow', 'p', 'class="portfolio-eyebrow"')}${text('craigquant.directionTitle', 'h2')}</div><div class="portfolio-feature-grid">${['observe', 'strategy', 'review'].map((feature, index) => `<article><span class="portfolio-tool-number" aria-hidden="true">0${index + 1}</span>${text(`craigquant.${feature}Title`, 'h3')}${text(`craigquant.${feature}Body`, 'p')}</article>`).join('')}</div></div></section>`;
}

await mkdir(path.join(site, 'dualcue'), { recursive: true });
await mkdir(path.join(site, 'craigquant'), { recursive: true });
// index.html is now the hand-written OneStep Studio homepage (see onestep.css); do not regenerate it here.
await writeFile(path.join(site, 'dualcue/index.html'), page('dualcue', dualcueContent()));
await writeFile(path.join(site, 'craigquant/index.html'), page('craigquant', craigquantContent()));
