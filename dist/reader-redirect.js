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
function redirectLegacyReader() {
    const target = readerRedirectTarget(window.location.href);
    if (target)
        window.location.replace(target);
}
redirectLegacyReader();
window.addEventListener('hashchange', redirectLegacyReader);
