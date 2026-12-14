import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const readPage = (path: string): Document => new DOMParser().parseFromString(readFileSync(path, 'utf8'), 'text/html');
const base = 'https://craighsieh.github.io/bilingual-learning-assistant-site/';

describe('OneStep Studio marketing pages', () => {
  it.each([
    ['blendlex/index.html', 'blendlex/', '順口寫'],
    ['toeic900/index.html', 'toeic900/', '多益900衝刺'],
    ['toeic900/quiz/index.html', 'toeic900/quiz/', '陷阱快測'],
    ['toeic900/support/index.html', 'toeic900/support/', '客服'],
    ['toeic900/privacy/index.html', 'toeic900/privacy/', '隱私權政策'],
  ])('%s is canonical, styled and returns to the studio', (path, slug, name) => {
    const page = readPage(path);
    expect(page.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(base + slug);
    expect(page.title).toContain(name);
    expect(page.querySelector('link[rel="stylesheet"]')?.getAttribute('href')).toMatch(/onestep\.css$/);
    expect(page.querySelector('footer a.brand')).not.toBeNull();
    expect(readFileSync('sitemap.xml', 'utf8')).toContain(base + slug);
  });

  it('leaves WSET PrepStation off the studio homepage but keeps its App Store support and privacy pages', () => {
    const home = readPage('index.html');
    expect(home.querySelector('a[href^="wset"]')).toBeNull();
    expect(home.body.textContent).not.toMatch(/WSET/i);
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
});
