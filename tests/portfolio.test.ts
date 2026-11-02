import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { applyPortfolioLocale, readerRedirectTarget } from '../src/portfolio';

const readPage = (path: string): Document => new DOMParser().parseFromString(readFileSync(path, 'utf8'), 'text/html');

describe('OneStep Studio portfolio entry', () => {
  it('offers both real products and working local tools without JavaScript', () => {
    const home = readPage('index.html');
    expect(home.querySelector('h1')?.textContent).toContain('好奇心');
    expect(home.title).toContain('步步工作室');
    expect(home.querySelector('a[href="dualcue/"]')?.textContent).toContain('DualCue');
    expect(home.querySelector('a[href="toeic/app/"]')?.textContent).toContain('Toeic');
    expect(home.querySelector('a[href="reader.html#reader"]')).not.toBeNull();
    expect(home.querySelector('a[href="toeic/"]')).not.toBeNull();
    expect(home.querySelector('#exams')).not.toBeNull();
    expect(home.querySelector('#about')).not.toBeNull();
    expect(home.querySelector('a[href="https://github.com/Craighsieh"]')).not.toBeNull();
    expect(home.body.innerHTML).not.toContain('studio.html');
  });

  it('introduces the available Chrome product with an honest Reader requirement', () => {
    const product = readPage('dualcue/index.html');
    expect(product.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe('https://craighsieh.github.io/bilingual-learning-assistant-site/dualcue/');
    expect(product.querySelector('a[href="https://chromewebstore.google.com/detail/fknpamogppkmlmjpmaomoalbpekjpboc"]')).not.toBeNull();
    expect(product.querySelector('a[href="../reader.html#reader"]')).not.toBeNull();
    expect(product.body.textContent).toContain('桌面 Chrome');
    expect(product.body.textContent).toContain('相容的 DualCue 擴充功能');
    expect(product.body.textContent).not.toContain('雲端工作區');
    expect(product.body.innerHTML).not.toContain('studio.js');
    expect(product.body.innerHTML).not.toContain('studio.html');
  });

  it('introduces CraigQuant as a project in development without offering public access', () => {
    const home = readPage('index.html');
    const card = home.querySelector('.portfolio-product-craigquant');
    expect(card?.querySelector('[data-copy="product.craigquant.status"]')?.textContent).toBe('開發中');
    expect(card?.querySelector('a')?.getAttribute('href')).toBe('craigquant/');

    const product = readPage('craigquant/index.html');
    expect(product.querySelector('h1')?.textContent).toBe('CraigQuant');
    expect(product.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe('https://craighsieh.github.io/bilingual-learning-assistant-site/craigquant/');
    expect(readFileSync('sitemap.xml', 'utf8')).toContain('/craigquant/');
    expect(product.querySelector('main')?.textContent).toContain('Freeman');
    expect(product.querySelector('main')?.textContent).toContain('QuantDinger');
    expect(product.querySelector('main')?.textContent).toContain('尚未對外開放');
    expect([...product.querySelectorAll('main a')].map((anchor) => anchor.getAttribute('href'))).toEqual(['#direction']);

    const select = product.querySelector('select');
    const backLink = product.querySelector('main a');
    for (const [locale, status, unavailable] of [
      ['ja', '開発中', '一般公開していません'],
      ['ko', '개발 중', '외부에 공개하지 않습니다'],
      ['zh-TW', '開發中', '尚未對外開放'],
    ] as const) {
      applyPortfolioLocale(locale, product);
      expect(product.title).toContain('CraigQuant');
      expect(product.querySelector('[data-copy="product.craigquant.status"]')?.textContent).toBe(status);
      expect(product.querySelector('main')?.textContent).toContain(unavailable);
      expect(product.querySelector('select')).toBe(select);
      expect(product.querySelector('main a')).toBe(backLink);
    }
  });

  it('switches every page to Japanese and Korean without rebuilding focused controls', () => {
    for (const path of ['index.html', 'dualcue/index.html']) {
      const page = readPage(path);
      const select = page.querySelector('select');
      const firstLink = page.querySelector('a');
      applyPortfolioLocale('ja', page);
      expect(page.title).toContain('OneStep Studio');
      expect(page.querySelector('select')).toBe(select);
      expect(page.querySelector('a')).toBe(firstLink);
      expect(page.querySelector('select')?.getAttribute('aria-label')).toBe('サイトの言語');
      expect(page.querySelector('meta[name="description"]')?.getAttribute('content')).toContain('OneStep Studio');
      expect(page.querySelector('h1')?.textContent).toContain(path === 'index.html' ? '日々' : '英語');
      applyPortfolioLocale('ko', page);
      expect(page.querySelector('select')).toBe(select);
      expect(page.querySelector('select')?.getAttribute('aria-label')).toBe('사이트 언어');
      expect(page.querySelector('h1')?.textContent).toContain(path === 'index.html' ? '일상' : '영어');
      expect(page.querySelector('img[data-copy-alt="product.dualcue.iconAlt"]')?.getAttribute('alt')).toBe('DualCue 아이콘');
      applyPortfolioLocale('zh-TW', page);
      expect(page.querySelector('select')?.getAttribute('aria-label')).toBe('網站語言');
    }
  });

  it('keeps a focused language selector and selected value during in-place translation', () => {
    document.body.innerHTML = readPage('index.html').body.innerHTML;
    const select = document.querySelector('select')!;
    select.value = 'ja';
    select.focus();
    applyPortfolioLocale('ja');
    expect(document.activeElement).toBe(select);
    expect(select.value).toBe('ja');
    document.body.innerHTML = '';
  });

  it.each([
    ['https://craighsieh.github.io/bilingual-learning-assistant-site/#reader', 'https://craighsieh.github.io/bilingual-learning-assistant-site/reader.html#reader'],
    ['https://craighsieh.github.io/bilingual-learning-assistant-site/index.html?lang=ja&source=https%3A%2F%2Fexample.com%2F#reader', 'https://craighsieh.github.io/bilingual-learning-assistant-site/reader.html?lang=ja&source=https%3A%2F%2Fexample.com%2F#reader'],
    ['http://127.0.0.1:8080/index.html?lang=ko#reader', 'http://127.0.0.1:8080/reader.html?lang=ko#reader'],
  ])('keeps legacy Reader bookmarks on the same origin: %s', (source, target) => {
    expect(readerRedirectTarget(source)).toBe(target);
  });

  it('does not redirect works, guides, or about anchors', () => {
    for (const hash of ['', '#projects', '#exams', '#about']) {
      expect(readerRedirectTarget(`https://craighsieh.github.io/bilingual-learning-assistant-site/${hash}`)).toBeNull();
    }
  });
});
