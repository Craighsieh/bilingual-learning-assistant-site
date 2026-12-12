import { mkdtemp, mkdir, readFile, rm, copyFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { generateToeicPages } from '../scripts/generate-toeic-pages.mjs';
import { initializeToeicStatic, localizeToeicStatic } from '../src/toeic-static';
import { setSiteLocale } from '../src/locale';

const temporarySites: string[] = [];
let unsubscribe: (() => void) | undefined;
afterEach(async () => {
  unsubscribe?.(); unsubscribe = undefined; setSiteLocale('zh-TW');
  await Promise.all(temporarySites.splice(0).map(site => rm(site, { recursive: true, force: true })));
  document.body.replaceChildren(); document.body.className = '';
});

async function generatedSite(): Promise<string> {
  const site = await mkdtemp(path.join(tmpdir(), 'craigtec-static-test-'));
  temporarySites.push(site);
  await mkdir(path.join(site, 'config'), { recursive: true });
  await mkdir(path.join(site, 'assets/toeic'), { recursive: true });
  await copyFile('config/toeic-app.json', path.join(site, 'config/toeic-app.json'));
  await copyFile('assets/toeic/catalog.json', path.join(site, 'assets/toeic/catalog.json'));
  await generateToeicPages(site);
  return site;
}

describe('TOEIC static page language shell', () => {
  it('keeps existing routes with a studio return and a separate static-language entrypoint', async () => {
    const site = await generatedSite();
    for (const route of ['toeic/', 'toeic/practice/', 'toeic/app/', 'toeic/privacy/', 'toeic/feedback/']) {
      const html = await readFile(path.join(site, route, 'index.html'), 'utf8');
      const doc = new DOMParser().parseFromString(html, 'text/html');
      expect(doc.querySelector('.toeic-brand')?.textContent).toBe('PrepStation: TOEIC 900');
      expect(doc.querySelector('footer .studio-publisher')?.textContent).toContain('OneStep Studio');
      expect(doc.querySelector('[data-site-locale]')).not.toBeNull();
      expect([...doc.querySelectorAll<HTMLOptionElement>('[data-site-locale] option')].map(option => option.value)).toEqual(['auto', 'zh-TW', 'ja', 'ko']);
      expect([...doc.scripts].some(script => script.src.endsWith('/dist/toeic-static.js'))).toBe(true);
      if (route === 'toeic/app/' || route === 'toeic/privacy/') expect([...doc.scripts].some(script => script.src.endsWith('/dist/toeic.js'))).toBe(false);
    }
    const app = await readFile(path.join(site, 'toeic/app/index.html'), 'utf8');
    expect(app).toContain('準備上架');
    expect(app).toContain('網站：三套免費');
    expect(app).toContain('模考 3～15');
    expect(app).not.toContain('download-qr.svg');
    const privacy = await readFile(path.join(site, 'toeic/privacy/index.html'), 'utf8');
    expect(privacy).toContain('localStorage');
  });

  it('switches feedback labels and metadata without replacing fields, values or delivery state', async () => {
    const site = await generatedSite();
    const doc = new DOMParser().parseFromString(await readFile(path.join(site, 'toeic/feedback/index.html'), 'utf8'), 'text/html');
    document.head.innerHTML = doc.head.innerHTML;
    document.body.innerHTML = doc.body.innerHTML;
    const form = document.getElementById('feedback-form') as HTMLFormElement;
    const formChoice = document.getElementById('feedback-form-id') as HTMLSelectElement;
    const category = document.getElementById('feedback-category') as HTMLSelectElement;
    const description = document.getElementById('feedback-description') as HTMLTextAreaElement;
    const question = document.getElementById('feedback-question') as HTMLInputElement;
    const option = formChoice.options[3]!;
    formChoice.value = 'mock02'; category.value = 'audio'; question.value = '101';
    description.value = 'Keep this original text 原文 <keep>';
    description.focus(); description.setSelectionRange(2, 5);
    const status = document.getElementById('feedback-status')!;
    const error = document.getElementById('feedback-error')!;
    const submit = form.querySelector<HTMLButtonElement>('button[type=submit]')!;
    status.textContent = 'DYNAMIC_STATUS'; error.textContent = 'DYNAMIC_ERROR'; submit.textContent = 'DYNAMIC_BUTTON';
    form.setAttribute('aria-busy', 'true'); submit.disabled = true;
    unsubscribe = initializeToeicStatic();
    setSiteLocale('ja');
    expect(document.querySelector('h1')?.textContent).toBe('問題をよりわかりやすくするために');
    expect(document.title).toBe('TOEIC 問題へのフィードバック｜OneStep Studio');
    expect(document.querySelector('meta[name=description]')?.getAttribute('content')).toContain('設問');
    expect(document.getElementById('feedback-form')).toBe(form);
    expect(document.getElementById('feedback-description')).toBe(description);
    expect(formChoice.options[3]).toBe(option);
    expect(formChoice.value).toBe('mock02'); expect(category.value).toBe('audio'); expect(question.value).toBe('101');
    expect(description.value).toBe('Keep this original text 原文 <keep>');
    expect(document.activeElement).toBe(description); expect(description.selectionStart).toBe(2); expect(description.selectionEnd).toBe(5);
    expect(status.textContent).toBe('DYNAMIC_STATUS'); expect(error.textContent).toBe('DYNAMIC_ERROR'); expect(submit.textContent).toBe('DYNAMIC_BUTTON');
    expect(submit.disabled).toBe(true); expect(form.getAttribute('aria-busy')).toBe('true');
    setSiteLocale('ko');
    expect(document.querySelector('h1')?.textContent).toBe('더 명확한 문제를 함께 만들어요');
    expect(formChoice.value).toBe('mock02'); expect(description.value).toBe('Keep this original text 原文 <keep>');
    expect([...category.options].map(item => item.value)).toEqual(['', 'answer', 'explanation', 'audio', 'image', 'wording', 'other']);
  });

  it('localizes App and privacy content while keeping truthful launch and storage contracts', async () => {
    const site = await generatedSite();
    const app = new DOMParser().parseFromString(await readFile(path.join(site, 'toeic/app/index.html'), 'utf8'), 'text/html');
    localizeToeicStatic(app, 'ja');
    expect(app.querySelector('.app-launch-status')?.textContent).toContain('公開準備中');
    expect(app.querySelector('.app-facts')?.textContent).toContain('模擬テスト 3～15');
    expect(app.querySelector('.app-facts')?.textContent).toContain('プラン');
    expect(app.querySelector('[data-toeic-static="app.languageNote"]')?.textContent).toContain('解説は繁体字中国語');
    expect(app.querySelector('a[href*="apps.apple.com"], a[href*="testflight.apple.com"]')).toBeNull();
    const privacy = new DOMParser().parseFromString(await readFile(path.join(site, 'toeic/privacy/index.html'), 'utf8'), 'text/html');
    localizeToeicStatic(privacy, 'ko');
    expect(privacy.querySelector('[data-toeic-static="privacy.localeBody"]')?.textContent).toContain('localStorage');
    expect(privacy.querySelector('[data-toeic-static="privacy.localeBody"]')?.textContent).toContain('언어만 저장');
    expect(privacy.querySelector('[data-toeic-static="privacy.feedbackDraftBody"]')?.textContent).toContain('별도로 저장하지 않습니다');
    expect(privacy.querySelector('[data-toeic-static="privacy.productsBody"]')?.textContent).toContain('동기화하지 않습니다');
  });
});
