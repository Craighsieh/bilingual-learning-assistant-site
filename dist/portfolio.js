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
/** Legacy bookmarks keep their query while moving to the reader on the same origin. */
export function readerRedirectTarget(rawUrl) {
    const current = new URL(rawUrl);
    if (current.hash !== '#reader')
        return null;
    const reader = new URL('reader.html', current);
    reader.search = current.search;
    reader.hash = 'reader';
    return reader.href;
}
if (document.body.hasAttribute('data-portfolio-page')) {
    const redirectLegacyReader = () => {
        if (document.body.dataset.portfolioPage !== 'home')
            return;
        const target = readerRedirectTarget(window.location.href);
        if (target)
            window.location.replace(target);
    };
    redirectLegacyReader();
    window.addEventListener('hashchange', redirectLegacyReader);
    document.querySelectorAll('[data-showcase]').forEach(mountShowcase);
    initializeLocaleControls();
    applyPortfolioLocale(getSiteLocale());
    onSiteLocaleChange((locale) => applyPortfolioLocale(locale));
}
