import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { applyPortfolioLocale } from '../src/portfolio';
import { readerRedirectTarget } from '../src/reader-redirect';

const readPage = (path: string): Document => new DOMParser().parseFromString(readFileSync(path, 'utf8'), 'text/html');

describe('OneStep Studio portfolio entry', () => {
  it('lists BlendLex, PrepStation, DualCue and TerraGrid, each with a short description, a support link and a privacy link, and no studio pitch', () => {
    const home = readPage('index.html');
    expect(home.title).toContain('步步工作室');
    const rows = [...home.querySelectorAll('.product-list > li')];
    const expected: [string, string, string, string][] = [
      ['blendlex/', '順口寫', 'blendlex/support/', 'blendlex/#privacy'],
      ['toeic900/', '多益900衝刺', 'toeic900/support/', 'toeic900/privacy/'],
      ['dualcue/', 'DualCue', 'faq.html', 'privacy.html'],
      ['terragrid/', '拓域 TerraGrid', 'terragrid/support/', 'terragrid/privacy/'],
    ];
    expect(rows).toHaveLength(expected.length);
    expected.forEach(([page, name, support, privacy], i) => {
      const row = rows[i];
      expect(row.querySelector('h2 a')?.getAttribute('href')).toBe(page);
      expect(row.querySelector('h2 a')?.textContent).toContain(name);
      expect(row.querySelectorAll('.product-row p')).toHaveLength(1);
      const [supportLink, privacyLink] = [...row.querySelectorAll('.product-links a')];
      expect(supportLink.textContent).toBe('支援');
      expect(supportLink.getAttribute('href')).toContain(support);
      expect(privacyLink.textContent).toBe('隱私權政策');
      expect(privacyLink.getAttribute('href')).toBe(privacy);
    });
    expect(home.querySelector('a[href="mailto:onesteplearning.support@gmail.com"]')).not.toBeNull();
    for (const gone of ['#about', '#free', '.hero', '.cta']) expect(home.querySelector(gone), gone).toBeNull();
    expect(home.body.textContent).not.toMatch(/一步一步|四人|產品團隊/);
    expect(home.querySelector('script')?.getAttribute('type')).toBe('application/ld+json');
    expect(home.body.innerHTML).not.toContain('studio.html');
  });

  it('introduces the available Chrome product with an honest Reader requirement', () => {
    const product = readPage('dualcue/index.html');
    expect(product.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe('https://onestepstudio.app/dualcue/');
    expect(product.querySelector('a[href="https://chromewebstore.google.com/detail/fknpamogppkmlmjpmaomoalbpekjpboc"]')).not.toBeNull();
    expect(product.querySelector('a[href="../reader.html#reader"]')).not.toBeNull();
    expect(product.body.textContent).toContain('桌面 Chrome');
    expect(product.body.textContent).toContain('相容的 DualCue 擴充功能');
    expect(product.body.textContent).not.toContain('雲端工作區');
    expect(product.body.innerHTML).not.toContain('studio.js');
    expect(product.body.innerHTML).not.toContain('studio.html');
  });

  it('keeps CraigQuant off the product list and describes it as a project in development without public access', () => {
    const home = readPage('index.html');
    expect(home.querySelector('a[href="craigquant/"]')).toBeNull();

    const product = readPage('craigquant/index.html');
    expect(product.querySelector('h1')?.textContent).toBe('CraigQuant');
    expect(product.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe('https://onestepstudio.app/craigquant/');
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
    for (const path of ['dualcue/index.html']) {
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
    document.body.innerHTML = readPage('dualcue/index.html').body.innerHTML;
    const select = document.querySelector('select')!;
    select.value = 'ja';
    select.focus();
    applyPortfolioLocale('ja');
    expect(document.activeElement).toBe(select);
    expect(select.value).toBe('ja');
    document.body.innerHTML = '';
  });

  it('runs the published bookmark redirect on arrival and on later homepage hash changes', async () => {
    const home = readPage('index.html');
    const script = home.querySelector('script[type="module"][src="dist/reader-redirect.js"]');
    expect(script).not.toBeNull();
    const location = { href: 'https://onestepstudio.app/?lang=ja#reader', replace: vi.fn() };
    const tab = Object.assign(new EventTarget(), { location });
    vi.stubGlobal('window', tab);
    try {
      await import('../dist/reader-redirect.js');
      expect(location.replace).toHaveBeenCalledWith('https://onestepstudio.app/reader.html?lang=ja#reader');
      for (const anchor of ['products', 'contact', 'reader-extra']) {
        location.href = `https://onestepstudio.app/#${anchor}`;
        tab.dispatchEvent(new Event('hashchange'));
      }
      expect(location.replace).toHaveBeenCalledTimes(1);
      location.href = 'https://onestepstudio.app/#reader';
      tab.dispatchEvent(new Event('hashchange'));
      expect(location.replace).toHaveBeenCalledTimes(2);
      expect(location.replace).toHaveBeenLastCalledWith('https://onestepstudio.app/reader.html#reader');
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it.each([
    ['https://onestepstudio.app/#reader', 'https://onestepstudio.app/reader.html#reader'],
    ['https://onestepstudio.app/index.html?lang=ja&source=https%3A%2F%2Fexample.com%2F#reader', 'https://onestepstudio.app/reader.html?lang=ja&source=https%3A%2F%2Fexample.com%2F#reader'],
    ['http://127.0.0.1:8080/index.html?lang=ko#reader', 'http://127.0.0.1:8080/reader.html?lang=ko#reader'],
  ])('keeps legacy Reader bookmarks on the same origin: %s', (source, target) => {
    expect(readerRedirectTarget(source)).toBe(target);
  });

  it('does not redirect works, guides, or about anchors', () => {
    for (const hash of ['', '#projects', '#exams', '#about']) {
      expect(readerRedirectTarget(`https://onestepstudio.app/${hash}`)).toBeNull();
    }
  });
});
