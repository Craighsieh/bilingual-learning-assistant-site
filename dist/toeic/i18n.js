import { getSiteLocale, onSiteLocaleChange } from '../locale.js';
import { studyCopy } from './copy.js';
import { StudyError } from './errors.js';
const bindings = new WeakMap();
export function studyText(source, values = {}) {
    const locale = getSiteLocale();
    const template = locale === 'zh-TW' ? source : studyCopy[source]?.[locale === 'ja' ? 0 : 1] ?? source;
    return template.replace(/\{(\w+)\}/g, (_, name) => String(values[name] ?? `{${name}}`));
}
function bind(node, attribute, source) {
    let entries = bindings.get(node);
    if (!entries) {
        entries = new Map();
        bindings.set(node, entries);
    }
    const value = typeof source === 'function' ? source : () => studyText(source);
    entries.set(attribute, value);
    node.dataset.studyBound = '';
    if (attribute === 'text')
        node.textContent = value();
    else
        node.setAttribute(attribute, value());
}
export function setStudyText(node, source) { bind(node, 'text', source); }
export function setStudyAttribute(node, attribute, source) { bind(node, attribute, source); }
/** A composite button must not retain a text binding that could replace its children. */
export function clearStudyText(node) { bindings.get(node)?.delete('text'); }
export function refreshStudyBindings(root = document) {
    // Weak keys let normal question navigation discard old bindings without retaining exam DOM.
    root.querySelectorAll('[data-study-bound]').forEach(node => {
        bindings.get(node)?.forEach((value, attribute) => {
            if (attribute === 'text')
                node.textContent = value();
            else
                node.setAttribute(attribute, value());
        });
    });
}
onSiteLocaleChange(() => refreshStudyBindings());
export function studyFormTitle(id) {
    return studyText(id.startsWith('prac') ? '練習 {number}' : '模考 {number}', { number: Number(id.slice(-2)) });
}
export function studyErrorText(error) {
    if (error instanceof Error && (error instanceof StudyError || studyCopy[error.message]))
        return studyText(error.message);
    return studyText('暫時無法完成操作，請檢查連線或儲存空間後重試。');
}
