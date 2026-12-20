/**
 * Translation language options.
 *
 * The list is carried over from Dose of Quotes so the rebuilt app keeps the
 * same "any language" reach, including a free-text option for languages not
 * listed here. "Auto" resolves to the first non-English browser preference.
 */

export interface LanguageOption {
  key: string;
  name: string;
  code: string;
}

export const OTHER_LANGUAGE_KEY = '__other';

export const LANGUAGES: LanguageOption[] = [
  { key: 'en', name: 'English', code: 'en' },
  { key: 'ne', name: 'नेपाली Nepali', code: 'ne' },
  { key: 'hi', name: 'हिन्दी Hindi', code: 'hi' },
  { key: 'bn', name: 'বাংলা Bengali', code: 'bn' },
  { key: 'ur', name: 'اردو Urdu', code: 'ur' },
  { key: 'ta', name: 'தமிழ் Tamil', code: 'ta' },
  { key: 'mr', name: 'मराठी Marathi', code: 'mr' },
  { key: 'pa', name: 'ਪੰਜਾਬੀ Punjabi', code: 'pa' },
  { key: 'gu', name: 'ગુજરાતી Gujarati', code: 'gu' },
  { key: 'te', name: 'తెలుగు Telugu', code: 'te' },
  { key: 'ml', name: 'മലയാളം Malayalam', code: 'ml' },
  { key: 'newari', name: 'नेपाल भाषा Newari', code: 'new' },
  { key: 'es', name: 'Español Spanish', code: 'es' },
  { key: 'fr', name: 'Français French', code: 'fr' },
  { key: 'de', name: 'Deutsch German', code: 'de' },
  { key: 'pt', name: 'Português Portuguese', code: 'pt' },
  { key: 'it', name: 'Italiano Italian', code: 'it' },
  { key: 'nl', name: 'Nederlands Dutch', code: 'nl' },
  { key: 'ru', name: 'Русский Russian', code: 'ru' },
  { key: 'pl', name: 'Polski Polish', code: 'pl' },
  { key: 'ar', name: 'العربية Arabic', code: 'ar' },
  { key: 'fa', name: 'فارسی Persian', code: 'fa' },
  { key: 'tr', name: 'Türkçe Turkish', code: 'tr' },
  { key: 'he', name: 'עברית Hebrew', code: 'he' },
  { key: 'zh', name: '中文 Chinese', code: 'zh-CN' },
  { key: 'ja', name: '日本語 Japanese', code: 'ja' },
  { key: 'ko', name: '한국어 Korean', code: 'ko' },
  { key: 'th', name: 'ไทย Thai', code: 'th' },
  { key: 'vi', name: 'Tiếng Việt Vietnamese', code: 'vi' },
  { key: 'id', name: 'Bahasa Indonesia', code: 'id' },
  { key: 'el', name: 'Ελληνικά Greek', code: 'el' },
  { key: 'sw', name: 'Kiswahili Swahili', code: 'sw' },
  { key: 'am', name: 'አማርኛ Amharic', code: 'am' }
];

function displayName(code: string): string {
  try {
    return new Intl.DisplayNames([code], { type: 'language' }).of(code) || code;
  } catch {
    return code;
  }
}

/** First non-English browser preference, with English as a last resort. */
export function autoLanguage(): LanguageOption {
  const raw = typeof navigator === 'undefined'
    ? ['en']
    : navigator.languages?.length
      ? navigator.languages
      : [navigator.language || 'en'];

  const code = raw.find((item) => !item.toLowerCase().startsWith('en')) ?? raw[0] ?? 'en';
  return { key: `auto:${code}`, name: `Auto — ${displayName(code)}`, code };
}

/** Built-in options, with the reader's remembered choice pinned first. */
export function languageOptions(
  preferredKey: string | null,
  preferredName: string | null
): LanguageOption[] {
  const options: LanguageOption[] = [];
  if (preferredKey && preferredName) {
    options.push({ key: preferredKey, name: `${preferredName} — yours`, code: preferredKey });
  }
  options.push(autoLanguage());
  for (const option of LANGUAGES) {
    if (option.key === preferredKey) continue;
    options.push(option);
  }
  return options;
}

/** Resolve a picker value into the language sent to the translation provider. */
export function resolveLanguage(
  selection: string,
  customName: string
): LanguageOption | null {
  if (selection === OTHER_LANGUAGE_KEY) {
    const name = customName.trim();
    if (!name) return null;
    return { key: `n:${name.toLowerCase()}`, name, code: name };
  }
  if (selection === 'auto') return autoLanguage();
  if (selection.startsWith('auto:')) {
    const code = selection.slice(5);
    return { key: selection, name: `Auto — ${displayName(code)}`, code };
  }

  const found = LANGUAGES.find((option) => option.key === selection);
  if (found) return found;

  // A remembered free-text language is stored as n:<name>.
  if (selection.startsWith('n:')) {
    const name = selection.slice(2);
    return { key: selection, name, code: name };
  }
  return null;
}
