/** Interface language only. Reader translation targets and study content stay independent. */
export type SiteLocale = 'zh-TW' | 'ja' | 'ko';
export type SiteLocalePreference = SiteLocale | 'auto';

const preferenceKey = 'craigtec-ui-locale-v1';
const names: Record<SiteLocale, string> = { 'zh-TW': '繁體中文', ja: '日本語', ko: '한국어' };
const autoNames: Record<SiteLocale, string> = { 'zh-TW': '自動', ja: '自動', ko: '자동' };
const labels: Record<SiteLocale, string> = { 'zh-TW': '介面語言', ja: '表示言語', ko: '화면 언어' };
const listeners = new Set<(locale: SiteLocale) => void>();
const initializedControls = new WeakSet<HTMLSelectElement>();
let preference: SiteLocalePreference | undefined;

function validLocale(value: unknown): value is SiteLocale {
  return value === 'zh-TW' || value === 'ja' || value === 'ko';
}

function browserLocale(): SiteLocale {
  const languages = navigator.languages?.length ? navigator.languages : [navigator.language];
  for (const language of languages) {
    if (/^zh(?:-|$)/i.test(language)) return 'zh-TW';
    if (/^ja(?:-|$)/i.test(language)) return 'ja';
    if (/^ko(?:-|$)/i.test(language)) return 'ko';
  }
  return 'zh-TW';
}

function getPreference(): SiteLocalePreference {
  if (preference !== undefined) return preference;
  try {
    const saved = localStorage.getItem(preferenceKey);
    preference = validLocale(saved) ? saved : 'auto';
  } catch { preference = 'auto'; }
  return preference;
}

export function getSiteLocale(): SiteLocale {
  const selected = getPreference();
  return selected === 'auto' ? browserLocale() : selected;
}

function updateControl(select: HTMLSelectElement, locale: SiteLocale): void {
  const options: Array<[SiteLocalePreference, string]> = [
    ['auto', `${autoNames[locale]} (${names[browserLocale()]})`],
    ['zh-TW', names['zh-TW']], ['ja', names.ja], ['ko', names.ko],
  ];
  // Keep the select itself mounted; changing interface language never changes form data.
  for (const [index, [value, label]] of options.entries()) {
    let option = select.options[index];
    if (!option) { option = document.createElement('option'); select.append(option); }
    option.value = value; option.textContent = label;
  }
  while (select.options.length > options.length) select.remove(select.options.length - 1);
  select.value = getPreference();
  select.setAttribute('aria-label', labels[locale]);
}

function updateDocument(locale: SiteLocale): void {
  document.documentElement.lang = locale === 'zh-TW' ? 'zh-Hant' : locale;
  document.querySelectorAll<HTMLSelectElement>('select[data-site-locale], select#ui-locale').forEach(select => updateControl(select, locale));
}

export function setSiteLocale(selected: SiteLocalePreference): void {
  if (selected !== 'auto' && !validLocale(selected)) return;
  const previous = getSiteLocale();
  preference = selected;
  try {
    if (selected === 'auto') localStorage.removeItem(preferenceKey);
    else localStorage.setItem(preferenceKey, selected);
  } catch { /* Blocked storage only makes this preference last for the current page. */ }
  const locale = getSiteLocale();
  updateDocument(locale);
  if (locale !== previous) listeners.forEach(listener => listener(locale));
}

export function onSiteLocaleChange(listener: (locale: SiteLocale) => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function initializeLocaleControls(root: ParentNode = document): void {
  const locale = getSiteLocale();
  updateDocument(locale);
  root.querySelectorAll<HTMLSelectElement>('select[data-site-locale], select#ui-locale').forEach(select => {
    updateControl(select, locale);
    if (initializedControls.has(select)) return;
    initializedControls.add(select);
    select.addEventListener('change', () => setSiteLocale(select.value as SiteLocalePreference));
  });
}
