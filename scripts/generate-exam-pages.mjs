import fs from 'node:fs';
import path from 'node:path';
import { examCopy } from '../dist/exam-copy.js';

const siteOrigin = 'https://craighsieh.github.io/bilingual-learning-assistant-site';
const examNames = { toefl: 'TOEFL', ielts: 'IELTS', toeic: 'TOEIC' };

function escapeHtml(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function renderExamPage(slug) {
  const copy = examCopy['zh-TW'][slug];
  const relatedLinks = Object.keys(examNames)
    .filter((relatedSlug) => relatedSlug !== slug)
    .map((relatedSlug) => `<a href="../${relatedSlug}-translation/">${examNames[relatedSlug]}</a>`)
    .join('');
  const sections = copy.sections
    .map(([heading, body]) => `<section class="exam-study-section"><h2>${escapeHtml(heading)}</h2><p>${escapeHtml(body)}</p></section>`)
    .join('\n      ');

  return `<!doctype html>
<html lang="zh-Hant">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <meta name="description" content="${escapeHtml(copy.intro)}">
    <title>${escapeHtml(copy.title)}｜OneStep Studio · DualCue</title>
    <link rel="canonical" href="${siteOrigin}/${slug}-translation/">
    <link rel="icon" href="../assets/studio/dualcue-character.png" type="image/png">
    <link rel="stylesheet" href="../styles.css">
    <link rel="stylesheet" href="../studio-theme.css">
  </head>
  <body data-page="${slug}">
    <header class="studio-site-header"><nav class="shell studio-nav" aria-label="主要導覽" data-i18n-aria="nav.primary"><a class="brand studio-brand" href="../dualcue/"><img src="../assets/studio/dualcue-character.png" width="38" height="38" alt=""><span>DualCue</span></a><a href="../reader.html#reader" data-i18n="nav.reader">雙語閱讀器</a><a class="exam-nav" href="../dualcue/#guides" data-i18n="nav.exams">考試學習</a><a href="../faq.html" data-i18n="nav.faq">常見問題</a><label class="locale-picker"><span class="sr-only">Language</span><select id="ui-locale" data-site-locale aria-label="介面語言"><option value="auto">自動</option><option value="zh-TW">繁體中文</option><option value="ja">日本語</option><option value="ko">한국어</option></select></label></nav></header>
    <main class="page studio-exam-page"><div class="studio-exam-illustration" aria-hidden="true"><img src="../assets/studio/dualcue-character.png" width="640" height="640" alt="" decoding="async"></div><article id="page-content">
      <p class="eyebrow">${examNames[slug]} STUDY WITH DUALCUE</p>
      <h1>${escapeHtml(copy.title)}</h1>
      <p class="exam-intro">${escapeHtml(copy.intro)}</p>
      ${sections}
      <p class="exam-disclaimer">${escapeHtml(copy.disclaimer)}</p>${slug === 'toeic' ? '\n      <p><a class="button primary" href="../toeic/">免費 TOEIC 練習與模考 · 600 題</a></p>' : ''}
      <a class="button primary exam-cta" href="../reader.html#reader">${escapeHtml(copy.cta)}</a>
    </article></main>
    <footer class="studio-site-footer"><div class="shell"><span>© 2026 OneStep Studio · DualCue</span><div>${relatedLinks}<a href="https://chromewebstore.google.com/detail/fknpamogppkmlmjpmaomoalbpekjpboc">Chrome Web Store</a><a class="studio-publisher" href="../index.html"><img src="../assets/studio/onestep-studio-icon.svg" width="28" height="28" alt=""><span>OneStep Studio</span></a></div></div></footer>
    <script type="module" src="../dist/pages.js"></script>
  </body>
</html>
`;
}

for (const slug of Object.keys(examNames)) {
  const directory = path.resolve(`${slug}-translation`);
  fs.mkdirSync(directory, { recursive: true });
  fs.writeFileSync(path.join(directory, 'index.html'), renderExamPage(slug));
}

process.stdout.write('Generated crawlable TOEFL, IELTS and TOEIC landing pages.\n');
