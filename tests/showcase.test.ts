import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { mountShowcase } from '../src/showcase';
import { applyPortfolioLocale } from '../src/portfolio';

const mount = () => {
  const page = new DOMParser().parseFromString(readFileSync('index.html', 'utf8'), 'text/html');
  document.body.innerHTML = page.body.innerHTML;
  return mountShowcase(document.querySelector<HTMLElement>('[data-showcase]')!);
};
afterEach(() => { document.body.innerHTML = ''; });

describe('product showcase', () => {
  it('defaults to DualCue and switches to an already mounted panel while preserving selection on translation', () => {
    const controller = mount();
    const tabs = [...document.querySelectorAll<HTMLButtonElement>('[data-product-tab]')];
    const panel = document.getElementById('panel-craigquant');
    expect(tabs.map(tab => tab.getAttribute('aria-selected'))).toEqual(['true', 'false', 'false']);
    expect(document.getElementById('panel-toeic')?.inert).toBe(true);
    tabs[2]!.click(); tabs[2]!.focus();
    expect(panel?.hidden).toBe(false);
    applyPortfolioLocale('ja');
    expect(document.getElementById('panel-craigquant')).toBe(panel);
    expect(tabs[2]!.getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(tabs[2]);
    expect(panel?.querySelector('[data-copy="product.craigquant.status"]')?.textContent).toBe('開発中');
    expect(document.querySelectorAll('[data-product-panel]:not([hidden])')).toHaveLength(1);
    controller.destroy();
  });
  it('supports wrapping arrow keys and Home/End with one tab stop', () => {
    const controller = mount();
    const tabs = [...document.querySelectorAll<HTMLButtonElement>('[data-product-tab]')];
    const press = (key: string) => document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
    tabs[0]!.focus(); press('ArrowLeft');
    expect(document.activeElement).toBe(tabs[2]);
    expect(tabs[2]!.getAttribute('aria-selected')).toBe('true');
    press('Home'); expect(document.activeElement).toBe(tabs[0]);
    press('End'); expect(document.activeElement).toBe(tabs[2]);
    press('ArrowRight'); expect(document.activeElement).toBe(tabs[0]);
    expect(tabs.filter(tab => tab.tabIndex === 0)).toHaveLength(1);
    controller.destroy();
  });
});
