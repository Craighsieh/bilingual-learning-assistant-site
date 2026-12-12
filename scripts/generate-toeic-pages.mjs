import { readFile, writeFile, mkdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import qrcode from 'qrcode-generator';
import { toeicStaticText } from '../dist/toeic/static-copy.js';

const origin = 'https://craighsieh.github.io/bilingual-learning-assistant-site/';
const escape = (value) => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const copy = (key) => escape(toeicStaticText('zh-TW', key));
// Only leaf nodes carry a text binding: labels must keep their inputs and selects mounted.
const text = (key, tag = 'span', attributes = '') => `<${tag} data-toeic-static="${key}"${attributes ? ` ${attributes}` : ''}>${copy(key)}</${tag}>`;
const attribute = (key, name) => `${name}="${copy(key)}" data-toeic-static-${name}="${key}"`;
const formKey = (id, field) => `form.${id}.${field}`;

export function appDownload(config) {
  if (config.status === 'preparing') return null;
  if (config.status !== 'available' || config.verified !== true || typeof config.downloadUrl !== 'string') throw new Error('App 下載連結必須先經確認');
  const url = new URL(config.downloadUrl);
  if (url.protocol !== 'https:' || url.username || url.password || url.port || url.hash || !(
    (url.hostname === 'apps.apple.com' && /\/id\d+\/?$/.test(url.pathname)) ||
    (url.hostname === 'testflight.apple.com' && /^\/j\/[A-Za-z0-9]+\/?$/.test(url.pathname))
  )) throw new Error('只接受已確認的 App Store 或公開 TestFlight HTTPS 連結');
  return url.href;
}

function page({ kind, route, content, script = false, hero = '' }) {
  const base = route === 'toeic/' ? '../' : '../../';
  const root = route === 'toeic/' ? './' : '../';
  const scriptFile = script === 'feedback' ? 'toeic-feedback.js' : 'toeic.js';
  const pageKind = kind === 'practice' || kind === 'feedback' || kind === 'catalog' ? kind : 'static';
  const main = `<main id="toeic-root" class="toeic-shell toeic-main">${content}</main>`;
  // Decorative art sits outside the mounted tool root and never participates in locale updates.
  const bodyContent = kind === 'app' ? `<div class="studio-app-layout">${hero}${main}</div>` : `${hero}${main}`;
  return `<!doctype html>
<html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${text(`title.${kind}`, 'title')}
<meta name="description" ${attribute(`description.${kind}`, 'content')}><link rel="canonical" href="${origin}${route}"><link rel="icon" type="image/png" href="${base}assets/toeic-prepstation-icon.png?v=98570bf3"><link rel="stylesheet" href="${base}styles.css"><link rel="stylesheet" href="${base}toeic.css"><link rel="stylesheet" href="${base}studio-theme.css"></head>
<body class="toeic-page" data-toeic-page="${pageKind}" data-toeic-root="${root}">${text('skip', 'a', 'class="toeic-skip" href="#toeic-root"')}
<header class="toeic-header studio-site-header"><nav class="toeic-shell" ${attribute('nav.label', 'aria-label')}>
<a class="toeic-brand" href="${root}app/"><img src="${base}assets/toeic-prepstation-icon.png?v=98570bf3" width="40" height="40" alt=""><strong>PrepStation: TOEIC 900</strong></a>
<div class="toeic-nav">${text('nav.catalog', 'a', `href="${root}"`)}${text('nav.app', 'a', `href="${root}app/"`)}${text('nav.feedback', 'a', `href="${root}feedback/"`)}${text('nav.privacy', 'a', `href="${root}privacy/"`)}</div>
<label class="toeic-locale">${text('locale.label')}<select data-site-locale ${attribute('locale.label', 'aria-label')}><option value="auto">${copy('locale.auto')}</option><option value="zh-TW">繁體中文</option><option value="ja">日本語</option><option value="ko">한국어</option></select></label>
</nav></header>
${bodyContent}
<footer class="toeic-footer studio-site-footer"><div class="toeic-shell">${text('footer.copyright')}${text('footer.disclaimer', 'p')}<a class="studio-publisher" href="${base}index.html#projects"><img src="${base}assets/studio/onestep-studio-icon.svg" width="28" height="28" alt=""><span>OneStep Studio</span></a>${text('footer.privacy', 'a', `href="${root}privacy/"`)}${text('nav.feedback', 'a', `href="${root}feedback/"`)}</div></footer>
<script type="module" src="${base}dist/toeic-static.js"></script>
${script ? `<script type="module" src="${base}dist/${scriptFile}"></script>` : ''}</body></html>\n`;
}

function appIcon(base, className, size) {
  return `<img class="${className}" src="${base}assets/toeic-prepstation-icon.png?v=98570bf3" width="${size}" height="${size}" ${attribute('icon.alt', 'alt')}>`;
}

function catalogHero() {
  return `<section class="toeic-hero"><div class="toeic-shell studio-catalog-hero"><div class="studio-catalog-copy">
<div class="toeic-app-identity">${appIcon('../', '', 64)}<span>PrepStation: TOEIC 900<br><strong>PrepStation 多益900衝刺</strong></span></div>
${text('hero.eyebrow', 'p', 'class="eyebrow"')}${text('hero.title', 'h1')}
<p class="toeic-lead">${text('hero.offering')}${text('hero.count', 'strong')}<br>${text('hero.explanations')}<br>${text('hero.pace')}</p>
<div class="toeic-trust">${text('hero.noAccount')}${text('hero.noExtension')}${text('hero.reviewLanguage')}</div>
${text('hero.start', 'a', 'class="study-button primary" href="practice/?form=prac01"')}${text('hero.app', 'a', 'class="study-button" href="app/"')}
<div class="hero-stats"><span><strong>1</strong>${text('hero.practice')}</span><span><strong>2</strong>${text('hero.mocks')}</span><span><strong>7</strong>${text('hero.parts')}</span></div>
</div><div class="studio-catalog-art" aria-hidden="true"><img class="studio-app-icon-art" src="../assets/toeic-prepstation-icon.png?v=98570bf3" width="640" height="640" alt="" decoding="async"></div></div></section>`;
}

function appScene() {
  return '<div class="studio-app-scene" aria-hidden="true"><img class="studio-app-icon-art" src="../../assets/toeic-prepstation-icon.png?v=98570bf3" width="640" height="640" alt="" decoding="async"></div>';
}

function catalogFallback(catalog) {
  return `${text('catalog.note', 'p', 'class="study-note"')}<div class="form-grid">${catalog.forms.map((form) => `<article class="form-card">${text(formKey(form.id, 'title'), 'h2')}${text(formKey(form.id, 'description'), 'p')}${text('catalog.count', 'p')}${text('catalog.explanations', 'p')}${text('catalog.start', 'a', `class="study-button primary" href="practice/?form=${escape(form.id)}"`)}</article>`).join('')}</div>`;
}

function downloadBlock(download) {
  if (!download) return text('app.preparing', 'p', 'class="app-launch-status" role="status"');
  return `<div class="app-download">${text(download.includes('testflight.apple.com') ? 'app.testflight' : 'app.download', 'a', `class="study-button primary" href="${escape(download)}" rel="noopener noreferrer"`)}<div class="download-qr"><img src="download-qr.svg" width="184" height="184" ${attribute('app.qrAlt', 'alt')}>${text('app.qrHelp', 'p')}</div></div>`;
}

function appContent(download) {
  return `<article class="app-intro">${appIcon('../../', 'app-main-icon', 104)}${text('app.eyebrow', 'p', 'class="eyebrow"')}<h1>PrepStation 多益900衝刺</h1><p class="app-english">PrepStation: TOEIC 900</p>
${text('app.lead', 'p', 'class="toeic-lead"')}${text('app.intro', 'p')}${downloadBlock(download)}
<div class="app-facts"><section>${text('app.webTitle', 'strong')}${text('app.webBody', 'p')}</section><section>${text('app.appTitle', 'strong')}${text('app.appBody', 'p')}</section><section>${text('app.progressTitle', 'strong')}${text('app.progressBody', 'p')}</section></div>
${text('app.languageNote', 'p', 'class="study-note"')}${text('app.continue', 'a', 'class="study-button primary" href="../"')}${text('app.storeNote', 'p', 'class="study-note"')}</article>`;
}

function feedbackContent(catalog) {
  const categories = ['answer', 'explanation', 'audio', 'image', 'wording', 'other'];
  return `<article class="toeic-prose">${text('feedback.eyebrow', 'p', 'class="eyebrow"')}${text('feedback.title', 'h1')}${text('feedback.lead', 'p', 'class="toeic-lead"')}${text('feedback.intro', 'p')}
<aside id="feedback-privacy" class="feedback-notice">${text('feedback.anonymous', 'strong')}${text('feedback.delivery', 'p')}<p>${text('feedback.privacy')}${text('feedback.policy', 'a', 'href="https://formspree.io/legal/privacy-policy/" target="_blank" rel="noopener noreferrer"')}</p></aside>
<form id="feedback-form" class="feedback-form" data-content-version="${escape(catalog.contentVersion)}" aria-describedby="feedback-privacy"><div class="feedback-fields">
<label for="feedback-form-id">${text('feedback.formLabel')}<select id="feedback-form-id" required>${text('feedback.formPlaceholder', 'option', 'value=""')}${catalog.forms.map(form => text(formKey(form.id, 'title'), 'option', `value="${escape(form.id)}"`)).join('')}</select></label>
<label for="feedback-question">${text('feedback.questionLabel')}<input id="feedback-question" type="number" min="1" max="200" step="1" inputmode="numeric" aria-describedby="feedback-question-help">${text('feedback.questionHelp', 'span', 'id="feedback-question-help" class="study-note"')}</label></div>
<label for="feedback-category">${text('feedback.categoryLabel')}<select id="feedback-category" required>${text('feedback.categoryPlaceholder', 'option', 'value=""')}${categories.map(category => text(`feedback.category.${category}`, 'option', `value="${category}"`)).join('')}</select></label>
<label for="feedback-description">${text('feedback.descriptionLabel')}<textarea id="feedback-description" rows="6" required maxlength="1000" aria-describedby="feedback-description-help"></textarea>${text('feedback.descriptionHelp', 'span', 'id="feedback-description-help" class="study-note"')}</label>
<input id="feedback-website" class="feedback-honey" type="text" name="_gotcha" autocomplete="off" tabindex="-1" aria-hidden="true"><p id="feedback-error" class="study-error" role="alert" tabindex="-1" hidden></p><p id="feedback-status" class="feedback-status" role="status" aria-live="polite" aria-atomic="true"></p>
<button class="study-button primary" type="submit" disabled>${copy('feedback.submit')}</button><button id="feedback-another" class="study-button" type="button" hidden>${copy('feedback.another')}</button>
${text('feedback.submitNote', 'p', 'class="study-note"')}</form><noscript>${text('feedback.noScript', 'p')}</noscript>${text('app.continue', 'a', 'class="study-button" href="../"')}</article>`;
}

function privacyContent() {
  const sections = ['saved', 'locale', 'noUpload', 'clear', 'recovery', 'feedback'];
  return `<article class="toeic-prose">${text('privacy.eyebrow', 'p', 'class="eyebrow"')}${text('privacy.title', 'h1')}
${sections.map(section => text(`privacy.${section}Title`, 'h2') + text(`privacy.${section}Body`, 'p')).join('')}
<p>${text('privacy.thirdPartyBody')}${text('feedback.policy', 'a', 'href="https://formspree.io/legal/privacy-policy/" target="_blank" rel="noopener noreferrer"')}</p>${text('privacy.feedbackDraftBody', 'p')}
${text('privacy.productsTitle', 'h2')}${text('privacy.productsBody', 'p')}${text('nav.catalog', 'a', 'class="study-button primary" href="../"')}</article>`;
}

export async function generateToeicPages(site = process.cwd()) {
  const config = JSON.parse(await readFile(path.join(site, 'config/toeic-app.json'), 'utf8'));
  const download = appDownload(config);
  const catalog = JSON.parse(await readFile(path.join(site, 'assets/toeic/catalog.json'), 'utf8'));
  for (const dir of ['toeic', 'toeic/practice', 'toeic/app', 'toeic/privacy', 'toeic/feedback']) await mkdir(path.join(site, dir), { recursive: true });
  await writeFile(path.join(site, 'toeic/index.html'), page({ kind: 'catalog', route: 'toeic/', hero: catalogHero(), content: catalogFallback(catalog), script: true }));
  await writeFile(path.join(site, 'toeic/practice/index.html'), page({ kind: 'practice', route: 'toeic/practice/', content: text('practice.preparing', 'h1') + text('practice.loading', 'p', 'role="status"'), script: true }));
  await writeFile(path.join(site, 'toeic/app/index.html'), page({ kind: 'app', route: 'toeic/app/', hero: appScene(), content: appContent(download) }));
  const qrPath = path.join(site, 'toeic/app/download-qr.svg');
  if (download) { const qr = qrcode(0, 'M'); qr.addData(download); qr.make(); await writeFile(qrPath, qr.createSvgTag({ cellSize: 5, margin: 20, scalable: true })); }
  else await rm(qrPath, { force: true });
  await writeFile(path.join(site, 'toeic/feedback/index.html'), page({ kind: 'feedback', route: 'toeic/feedback/', content: feedbackContent(catalog), script: 'feedback' }));
  await writeFile(path.join(site, 'toeic/privacy/index.html'), page({ kind: 'privacy', route: 'toeic/privacy/', content: privacyContent() }));
  return { pages: 5, downloadStatus: download ? 'available' : 'preparing' };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) console.log(JSON.stringify(await generateToeicPages()));
