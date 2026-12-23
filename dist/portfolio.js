import { getSiteLocale, initializeLocaleControls, onSiteLocaleChange } from './locale.js';
import { mountShowcase } from './showcase.js';
import { PORTFOLIO_COPY } from './portfolio-copy.js';
/** Update copy in place so a language change preserves focus and existing controls. */
export function applyPortfolioLocale(locale, root = document) {
    const copy = PORTFOLIO_COPY[locale];
    root.querySelectorAll('[data-copy]').forEach((element) => {
        const key = element.dataset.copy;
        if (Object.hasOwn(copy, key))
            element.textContent = copy[key];
    });
    for (const attribute of ['aria-label', 'alt', 'content', 'title']) {
        root.querySelectorAll(`[data-copy-${attribute}]`).forEach((element) => {
            const key = element.getAttribute(`data-copy-${attribute}`);
            if (Object.hasOwn(copy, key))
                element.setAttribute(attribute, copy[key]);
        });
    }
}
if (document.body.hasAttribute('data-portfolio-page')) {
    document.querySelectorAll('[data-showcase]').forEach(mountShowcase);
    initializeLocaleControls();
    applyPortfolioLocale(getSiteLocale());
    onSiteLocaleChange((locale) => applyPortfolioLocale(locale));
}
