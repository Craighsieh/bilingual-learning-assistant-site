import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const readPage = (path: string): Document => new DOMParser().parseFromString(readFileSync(path, 'utf8'), 'text/html');
const base = 'https://craighsieh.github.io/bilingual-learning-assistant-site/';

describe('OneStep Studio marketing pages', () => {
  it.each([
    ['blendlex/index.html', 'blendlex/', '順口寫'],
    ['toeic900/index.html', 'toeic900/', '多益900衝刺'],
    ['toeic900/quiz/index.html', 'toeic900/quiz/', '陷阱快測'],
  ])('%s is canonical, styled and returns to the studio', (path, slug, name) => {
    const page = readPage(path);
    expect(page.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(base + slug);
    expect(page.title).toContain(name);
    expect(page.querySelector('link[rel="stylesheet"]')?.getAttribute('href')).toMatch(/onestep\.css$/);
    expect(page.querySelector('footer a.brand')).not.toBeNull();
    expect(readFileSync('sitemap.xml', 'utf8')).toContain(base + slug);
  });

  it('keeps the TOEIC pages honest about ETS and official scores', () => {
    for (const path of ['toeic900/index.html', 'toeic900/quiz/index.html']) {
      const text = readPage(path).body.textContent ?? '';
      expect(text, path).toContain('ETS');
      expect(text, path).toMatch(/原創/);
    }
    expect(readPage('toeic900/quiz/index.html').body.textContent).toContain('不換算成多益分數');
  });

  it('ships five quiz questions whose answers point at a real option', () => {
    const script = readPage('toeic900/quiz/index.html').querySelector('script:not([type])')?.textContent ?? '';
    const answers = [...script.matchAll(/answer: (\d)/g)].map((m) => Number(m[1]));
    const optionLists = [...script.matchAll(/options: \[([^\]]+)\]/g)].map((m) => m[1].split("', '").length);
    expect(answers).toHaveLength(5);
    answers.forEach((answer, i) => expect(answer).toBeLessThan(optionLists[i]));
  });
});
