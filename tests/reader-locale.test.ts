import { beforeEach, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';

beforeEach(() => {
  vi.resetModules(); localStorage.clear();
  Object.defineProperty(navigator, 'languages', { configurable: true, value: ['ja-JP'] });
  const html = readFileSync('reader.html', 'utf8');
  document.documentElement.innerHTML = html.replace(/^[\s\S]*?<html[^>]*>|<\/html>[\s\S]*$/g, '');
});

it('changes Reader status language without replacing source, target, output, progress or export state', async () => {
  const { ReaderView } = await import('../src/reader-view.js');
  const { setSiteLocale } = await import('../src/locale.js');
  const view = new ReaderView(); view.initialize();
  view.urlInput.value = 'https://example.com/a'; view.targetSelect.value = 'zh-Hans';
  const paragraph = document.createElement('p'); paragraph.textContent = 'Existing text';
  document.getElementById('reader-output')!.append(paragraph);
  view.setStatus('status.translating', { completed: 2, total: 5 });
  view.setProgress(2);
  view.copyButton.disabled = false;
  expect(document.getElementById('reader-status')!.textContent).toContain('翻訳中 2/5');
  setSiteLocale('ko');
  expect(document.getElementById('reader-status')!.textContent).toContain('번역 중 2/5');
  expect(view.urlInput.value).toBe('https://example.com/a');
  expect(view.targetSelect.value).toBe('zh-Hans');
  expect(document.getElementById('reader-output')!.firstChild).toBe(paragraph);
  expect(view.copyButton.disabled).toBe(false);
  expect(view.localeSelect.value).toBe('ko');
});

it('changes support page language in place while retaining an opened FAQ and focused element', async () => {
  document.documentElement.innerHTML = readFileSync('faq.html', 'utf8').replace(/^[\s\S]*?<html[^>]*>|<\/html>[\s\S]*$/g, '');
  await import('../src/pages.js');
  const details = document.querySelectorAll('details')[1]!;
  details.open = true; details.querySelector('summary')!.focus();
  const active = document.activeElement;
  const { setSiteLocale } = await import('../src/locale.js'); setSiteLocale('ko');
  expect(document.querySelectorAll('details')[1]).toBe(details);
  expect(details.open).toBe(true);
  expect(document.activeElement).toBe(active);
  expect(document.querySelector('h1')!.textContent).toBe('자주 묻는 질문');
  expect(document.title).toContain('OneStep Studio');
});

it('localizes privacy metadata and explains interface-only preference storage', async () => {
  document.documentElement.innerHTML = readFileSync('privacy.html', 'utf8').replace(/^[\s\S]*?<html[^>]*>|<\/html>[\s\S]*$/g, '');
  await import('../src/pages.js');
  expect(document.getElementById('page-content')!.textContent).toContain('localStorage');
  const { setSiteLocale } = await import('../src/locale.js'); setSiteLocale('ko');
  expect(document.querySelector('h1')!.textContent).toBe('개인정보 처리방침');
  expect(document.querySelector('meta[name="description"]')!.getAttribute('content')).toContain('2026-10-18');
  expect(document.querySelector('a[href="toeic/privacy/"]')).not.toBeNull();
});
