import { getSiteLocale, initializeLocaleControls, onSiteLocaleChange, type SiteLocale } from './locale.js';
import { mountShowcase } from './showcase.js';
import { PORTFOLIO_COPY, type PortfolioCopyKey } from './portfolio-copy.js';

/** Update copy in place so a language change preserves focus and existing controls. */
export function applyPortfolioLocale(locale: SiteLocale, root: ParentNode = document): void {
  const copy = PORTFOLIO_COPY[locale];
  root.querySelectorAll<HTMLElement>('[data-copy]').forEach((element) => {
    const key = element.dataset.copy as PortfolioCopyKey;
    if (Object.hasOwn(copy, key)) element.textContent = copy[key];
  });
  for (const attribute of ['aria-label', 'alt', 'content', 'title'] as const) {
    root.querySelectorAll<HTMLElement>(`[data-copy-${attribute}]`).forEach((element) => {
      const key = element.getAttribute(`data-copy-${attribute}`) as PortfolioCopyKey;
      if (Object.hasOwn(copy, key)) element.setAttribute(attribute, copy[key]);
    });
  }
}

if (document.body.hasAttribute('data-portfolio-page')) {
  document.querySelectorAll<HTMLElement>('[data-showcase]').forEach(mountShowcase);
  initializeLocaleControls();
  applyPortfolioLocale(getSiteLocale());
  onSiteLocaleChange((locale) => applyPortfolioLocale(locale));
}
