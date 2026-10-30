import { beforeEach, describe, expect, it, vi } from 'vitest';

beforeEach(() => {
  vi.resetModules();
  localStorage.clear();
  document.body.innerHTML = '<label><select id="ui-locale"></select></label><input id="retained" value="draft">';
  Object.defineProperty(navigator, 'languages', { configurable: true, value: ['en-US', 'ja-JP', 'ko-KR'] });
});

describe('site interface language', () => {
  it('detects the first supported browser language and preserves explicit choices across initialization', async () => {
    const locale = await import('../src/locale.js');
    locale.initializeLocaleControls();
    expect(locale.getSiteLocale()).toBe('ja');
    expect(document.documentElement.lang).toBe('ja');
    const select = document.querySelector<HTMLSelectElement>('select')!;
    expect([...select.options].map(option => option.value)).toEqual(['auto', 'zh-TW', 'ja', 'ko']);
    expect(select.selectedOptions[0]?.textContent).toContain('日本語');
    select.value = 'ko'; select.dispatchEvent(new Event('change'));
    expect(locale.getSiteLocale()).toBe('ko');
    expect(localStorage.getItem('craigtec-ui-locale-v1')).toBe('ko');
    expect(document.querySelector<HTMLInputElement>('#retained')!.value).toBe('draft');
    locale.initializeLocaleControls();
    expect(select.value).toBe('ko');
    locale.setSiteLocale('auto');
    expect(locale.getSiteLocale()).toBe('ja');
    expect(localStorage.getItem('craigtec-ui-locale-v1')).toBeNull();
  });

  it.each([['zh-CN', 'zh-TW', 'zh-Hant'], ['zh-HK', 'zh-TW', 'zh-Hant'], ['ko-KR', 'ko', 'ko'], ['fr-FR', 'zh-TW', 'zh-Hant']])('maps %s to %s', async (browser, expected, htmlLang) => {
    Object.defineProperty(navigator, 'languages', { configurable: true, value: [browser] });
    const locale = await import('../src/locale.js');
    locale.initializeLocaleControls();
    expect(locale.getSiteLocale()).toBe(expected);
    expect(document.documentElement.lang).toBe(htmlLang);
  });

  it('prefers a saved manual language to the browser and notifies once for duplicated control initialization', async () => {
    localStorage.setItem('craigtec-ui-locale-v1', 'zh-TW');
    const locale = await import('../src/locale.js');
    const listener = vi.fn(); locale.onSiteLocaleChange(listener);
    locale.initializeLocaleControls(); locale.initializeLocaleControls();
    expect(locale.getSiteLocale()).toBe('zh-TW');
    const select = document.querySelector<HTMLSelectElement>('select')!;
    select.value = 'ko'; select.dispatchEvent(new Event('change'));
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('uses memory when preference storage is denied and never changes input values', async () => {
    const read = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new DOMException('denied'); });
    const write = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new DOMException('denied'); });
    const remove = vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => { throw new DOMException('denied'); });
    const locale = await import('../src/locale.js'); locale.initializeLocaleControls();
    locale.setSiteLocale('ko'); expect(locale.getSiteLocale()).toBe('ko');
    locale.setSiteLocale('auto'); expect(locale.getSiteLocale()).toBe('ja');
    expect(document.querySelector<HTMLInputElement>('#retained')!.value).toBe('draft');
    read.mockRestore(); write.mockRestore(); remove.mockRestore();
  });
});

it('initializes the shared data attribute control without a Reader-specific id', async () => {
  document.body.innerHTML = '<select data-site-locale></select>';
  const locale = await import('../src/locale.js'); locale.initializeLocaleControls();
  const select = document.querySelector<HTMLSelectElement>('select')!;
  expect(select.options.length).toBe(4);
  select.value = 'ko'; select.dispatchEvent(new Event('change'));
  expect(locale.getSiteLocale()).toBe('ko');
  localStorage.setItem('craigtec-ui-locale-v1', 'ja');
  window.dispatchEvent(new StorageEvent('storage', { key: 'craigtec-ui-locale-v1', newValue: 'ja' }));
  expect(locale.getSiteLocale()).toBe('ko');
});
