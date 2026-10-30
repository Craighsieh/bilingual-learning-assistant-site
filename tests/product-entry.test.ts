import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { applyPortfolioLocale } from '../src/portfolio';
const page = (path: string) => new DOMParser().parseFromString(readFileSync(path, 'utf8'), 'text/html');
const studioIcon = 'assets/studio/craigtec-studio-icon-v2.svg';

describe('direct product entry', () => {
  it('shows the adopted Studio icon on its homepage', () => {
    const home = page('index.html');
    expect(home.querySelector('header .portfolio-brand img')?.getAttribute('src')).toBe(studioIcon);
    expect(home.querySelector('link[rel="icon"]')?.getAttribute('href')).toBe(studioIcon);
  });
  it('keeps every direct product entry inside its own navigation, with Studio secondary in the footer', () => {
    for (const [path, brand, destination] of [
      ['dualcue/index.html', 'DualCue', '/site/dualcue/'],
      ['toeic/app/index.html', 'TOEIC PrepStation', '/site/toeic/app/'],
      ['craigquant/index.html', 'CraigQuant', '/site/craigquant/'],
    ]) {
      const doc = page(path!);
      const base = new URL(path!, 'https://example.test/site/');
      const brandLink = doc.querySelector<HTMLAnchorElement>('header a.portfolio-brand, header a.toeic-brand')!;
      expect(brandLink.textContent, path).toContain(brand);
      expect(new URL(brandLink.getAttribute('href')!, base).pathname, path).toBe(destination);
      const studioPath = '/site/index.html';
      const primaryLinks = [...doc.querySelectorAll('header a, main a')].filter(a => a.getAttribute('href') !== '#main');
      expect(primaryLinks.filter(a => new URL(a.getAttribute('href')!, base).pathname === studioPath), path).toHaveLength(0);
      const publisher = doc.querySelector('footer a.studio-publisher');
      expect(publisher?.textContent, path).toContain('CraigTEC Studio');
      expect(publisher?.querySelector('img')?.getAttribute('src'), path).toContain(studioIcon);
    }
  });

  it('returns support and tool visitors to their product instead of the studio', () => {
    const dualcue = page('dualcue/index.html');
    expect(dualcue.querySelector('#guides a[href="../toefl-translation/"]')).not.toBeNull();
    for (const path of ['reader.html', 'faq.html', 'privacy.html', 'toefl-translation/index.html', 'ielts-translation/index.html', 'toeic-translation/index.html']) {
      const doc = page(path);
      const base = new URL(path, 'https://example.test/site/');
      const brand = doc.querySelector('header a.brand')!;
      expect(brand.textContent, path).toContain('DualCue');
      expect(new URL(brand.getAttribute('href')!, base).pathname, path).toBe('/site/dualcue/');
      expect(new URL(doc.querySelector('header a.exam-nav')!.getAttribute('href')!, base).href, path).toBe('https://example.test/site/dualcue/#guides');
      expect(doc.querySelector('footer a.studio-publisher img')?.getAttribute('src'), path).toContain(studioIcon);
    }
    for (const path of ['toeic/index.html', 'toeic/practice/index.html', 'toeic/feedback/index.html', 'toeic/privacy/index.html']) {
      const doc = page(path); const brand = doc.querySelector('header a.toeic-brand')!;
      expect(new URL(brand.getAttribute('href')!, new URL(path, 'https://example.test/site/')).pathname, path).toBe('/site/toeic/app/');
    }
  });
  it('preserves product branding and language controls through three in-place translations', () => {
    for (const path of ['dualcue/index.html', 'craigquant/index.html']) {
      const doc = page(path); const brand = doc.querySelector('header .portfolio-brand')!;
      const icon = brand.querySelector('img'); const select = doc.querySelector('select');
      for (const locale of ['ja', 'ko', 'zh-TW'] as const) {
        applyPortfolioLocale(locale, doc);
        expect(brand.querySelector('img')).toBe(icon);
        expect(doc.querySelector('select')).toBe(select);
        expect(new URL(brand.getAttribute('href')!, new URL(path, 'https://example.test/site/')).pathname).toContain(path.split('/')[0]);
      }
    }
  });

});
