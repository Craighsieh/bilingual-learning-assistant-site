import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const readPage = (path: string): Document => new DOMParser().parseFromString(readFileSync(path, 'utf8'), 'text/html');
const base = 'https://onestepstudio.app/';

describe('OneStep Studio marketing pages', () => {
  it.each([
    ['blendlex/index.html', 'blendlex/', '順口寫'],
    ['toeic900/index.html', 'toeic900/', '多益900衝刺'],
    ['toeic900/quiz/index.html', 'toeic900/quiz/', '陷阱快測'],
    ['toeic900/support/index.html', 'toeic900/support/', '客服'],
    ['toeic900/privacy/index.html', 'toeic900/privacy/', '隱私權政策'],
    ['blendlex/support/index.html', 'blendlex/support/', '支援'],
    ['terragrid/index.html', 'terragrid/', '拓域 TerraGrid'],
    ['terragrid/support/index.html', 'terragrid/support/', '支援'],
    ['terragrid/privacy/index.html', 'terragrid/privacy/', '隱私權政策'],
    ['biztower/support/index.html', 'biztower/support/', '客服與支援'],
    ['biztower/privacy/index.html', 'biztower/privacy/', '隱私權政策'],
    ['netprism/support/index.html', 'netprism/support/', '客服與支援'],
    ['netprism/privacy/index.html', 'netprism/privacy/', '隱私權政策'],
  ])('%s is canonical, styled and returns to the studio', (path, slug, name) => {
    const page = readPage(path);
    expect(page.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(base + slug);
    expect(page.title).toContain(name);
    expect(page.querySelector('link[rel="stylesheet"]')?.getAttribute('href')).toMatch(/onestep\.css$/);
    expect(page.querySelector('footer a.brand')).not.toBeNull();
    expect(readFileSync('sitemap.xml', 'utf8')).toContain(base + slug);
  });

  it('tells free TOEIC practice users that progress from the old address does not carry over', () => {
    expect(readPage('toeic/index.html').querySelector('.study-note')?.textContent).toContain('onestepstudio.app');
  });

  it('keeps the WSET PrepStation App Store support and privacy pages', () => {
    for (const path of ['wset/index.html', 'wset/privacy/index.html']) expect(readFileSync(path, 'utf8')).toMatch(/WSET/);
  });

  it('keeps the TOEIC pages honest about ETS and official scores', () => {
    for (const path of ['toeic900/index.html', 'toeic900/quiz/index.html']) {
      const text = readPage(path).body.textContent ?? '';
      expect(text, path).toContain('ETS');
      expect(text, path).toMatch(/原創/);
    }
    expect(readPage('toeic900/quiz/index.html').body.textContent).toContain('不換算成多益分數');
  });

  it('gives the App Store support and privacy pages a contact address in every store language', () => {
    for (const path of ['toeic900/support/index.html', 'toeic900/privacy/index.html']) {
      const page = readPage(path);
      expect(page.querySelector('a[href^="mailto:onesteplearning.support@gmail.com"]'), path).not.toBeNull();
      for (const lang of ['zh-Hant', 'en', 'ja', 'ko']) expect(page.querySelector(`section[lang="${lang}"]`), `${path} ${lang}`).not.toBeNull();
    }
    const landing = readPage('toeic900/index.html');
    expect(landing.querySelector('a[href="support/"]')).not.toBeNull();
    expect(landing.querySelector('a[href="privacy/"]')).not.toBeNull();
  });

  it('ships five quiz questions whose answers point at a real option', () => {
    const script = readPage('toeic900/quiz/index.html').querySelector('script:not([type])')?.textContent ?? '';
    const answers = [...script.matchAll(/answer: (\d)/g)].map((m) => Number(m[1]));
    const optionLists = [...script.matchAll(/options: \[([^\]]+)\]/g)].map((m) => m[1].split("', '").length);
    expect(answers).toHaveLength(5);
    answers.forEach((answer, i) => expect(answer).toBeLessThan(optionLists[i]));
  });
  it('gives TerraGrid public support and privacy pages in Chinese and English for App Store and Garmin review', () => {
    for (const path of ['terragrid/support/index.html', 'terragrid/privacy/index.html']) {
      const page = readPage(path);
      expect(page.querySelector('a[href^="mailto:support@onestepstudio.app"]'), path).not.toBeNull();
      for (const lang of ['zh-Hant', 'en']) expect(page.querySelector(`section[lang="${lang}"]`), `${path} ${lang}`).not.toBeNull();
      expect(page.querySelector('form, input, script:not([type="application/ld+json"])'), path).toBeNull();
    }
    const privacy = readPage('terragrid/privacy/index.html').body.textContent ?? '';
    for (const term of ['Zero Raw GPS Storage', 'HealthKit & Third-Party Fitness Data Commitments', 'Non-Medical Disclaimer', 'Data Storage & Security', 'In-App Account Deletion & Disconnection', 'ap-northeast-1', 'Supabase Vault', 'APNs', '2026-12-15', '個人與設定', '刪除帳號與個人資料', '200–500 公尺', 'AI／機器學習模型', 'machine-learning model', '不提供任何醫療建議']) {
      expect(privacy, term).toContain(term);
    }
    expect(readPage('terragrid/support/index.html').querySelector('#delete-account')?.textContent).toContain('刪除帳號與個人資料');
  });

  it('does not offer a TerraGrid App Store download before it is listed', () => {
    for (const path of ['index.html', 'terragrid/index.html', 'terragrid/support/index.html', 'terragrid/privacy/index.html']) {
      expect(readFileSync(path, 'utf8'), path).not.toMatch(/apps\.apple\.com|testflight\.apple\.com/);
    }
    const landing = readPage('terragrid/index.html');
    expect(landing.body.textContent).toContain('TestFlight 封測中');
    expect(landing.querySelector('a[href="support/"]')).not.toBeNull();
    expect(landing.querySelector('a[href="privacy/"]')).not.toBeNull();
  });

  it('gives BizTower public support and privacy pages in three languages, without scripts or a store link before it is listed', () => {
    for (const [path, other] of [['biztower/support/index.html', '../privacy/'], ['biztower/privacy/index.html', '../support/']]) {
      const page = readPage(path);
      expect(page.querySelector('a[href^="mailto:support@onestepstudio.app"]'), path).not.toBeNull();
      expect(page.querySelector(`nav a[href="${other}"]`), path).not.toBeNull();
      for (const lang of ['zh-Hant', 'en', 'zh-Hans']) expect(page.querySelector(`section[lang="${lang}"]`), `${path} ${lang}`).not.toBeNull();
      expect(page.querySelector('form, input, iframe, script'), path).toBeNull();
      expect(readFileSync(path, 'utf8'), path).not.toMatch(/apps\.apple\.com|testflight\.apple\.com/);
    }
    const privacy = readPage('biztower/privacy/index.html').body.textContent ?? '';
    for (const term of ['2026-12-26', '不需要帳號，沒有伺服器', 'has no accounts and no server', '每次啟動時', 'each time it starts', '每次启动时', '已滿 13 歲', '13 or older', '已满 13 岁', 'GitHub Pages']) {
      expect(privacy, term).toContain(term);
    }
  });

  it.each(['support', 'privacy'])('serves the five NetPrism App languages on %s', (name) => {
    const path = 'netprism/' + name + '/index.html';
    const page = readPage(path);
    const other = name === 'support' ? '../privacy/' : '../support/';
    expect(page.querySelector('nav a[href="' + other + '"]')).not.toBeNull();
    expect(page.querySelector('link[rel="icon"]')?.getAttribute('href')).toBe('../../assets/products/netprism-icon.png');
    expect(readFileSync('assets/products/netprism-icon.png').readUInt32BE(0)).toBe(0x89504e47);
    expect(page.querySelector('link[href="../netprism.css"]')).not.toBeNull();
    const css = readFileSync('netprism/netprism.css', 'utf8');
    expect(css).toContain('scroll-padding-block-start: 5rem');
    expect(css).toContain('scroll-padding-block-start: 7rem');
    expect(page.querySelector('form, input, iframe, script')).toBeNull();
    expect(readFileSync(path, 'utf8')).not.toMatch(/apps\.apple\.com|testflight\.apple\.com/);
    const locales = { 'zh-tw': 'zh-Hant', en: 'en', 'zh-cn': 'zh-Hans', ja: 'ja', ko: 'ko' };
    for (const [id, lang] of Object.entries(locales)) {
      const section = page.getElementById(id);
      expect(section?.lang, id).toBe(lang);
      expect(page.querySelector('.lang-nav a[href="#' + id + '"]')?.getAttribute('lang')).toBe(lang);
      expect(section?.querySelector('a[href="mailto:support@onestepstudio.app?subject=NetPrism"]')).toBeTruthy();
      if (name === 'support') expect(section?.querySelector('a[href="../privacy/#' + id + '"]')).toBeTruthy();
    }
  });
});
