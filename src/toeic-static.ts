import { getSiteLocale, initializeLocaleControls, onSiteLocaleChange } from './locale.js';
import type { SiteLocale } from './locale.js';
import { isToeicStaticKey, toeicStaticText } from './toeic/static-copy.js';

/** Update only annotated text leaves and text attributes, never user-entered values or app state. */
export function localizeToeicStatic(root: ParentNode = document, locale: SiteLocale = getSiteLocale()): void {
  for (const node of root.querySelectorAll<HTMLElement>('[data-toeic-static]')) {
    const key = node.dataset.toeicStatic;
    if (key && isToeicStaticKey(key)) node.textContent = toeicStaticText(locale, key);
  }
  for (const attribute of ['alt', 'aria-label', 'content'] as const) {
    for (const node of root.querySelectorAll<HTMLElement>(`[data-toeic-static-${attribute}]`)) {
      const key = node.getAttribute(`data-toeic-static-${attribute}`);
      if (key && isToeicStaticKey(key)) node.setAttribute(attribute, toeicStaticText(locale, key));
    }
  }
}

export function initializeToeicStatic(root: ParentNode = document): () => void {
  initializeLocaleControls(root);
  localizeToeicStatic(root);
  return onSiteLocaleChange(() => localizeToeicStatic(root));
}

if (typeof document !== 'undefined' && document.body?.classList.contains('toeic-page')) initializeToeicStatic();
