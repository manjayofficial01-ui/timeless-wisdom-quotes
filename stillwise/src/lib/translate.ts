import type { LanguageOption } from './languages';

/**
 * Machine translation provider.
 *
 * Default: MyMemory's public GET endpoint, which supports CORS and does not
 * require a key for low-volume use. A deployment can point
 * VITE_TRANSLATION_API_URL at a compatible endpoint or its own proxy.
 *
 * Translation output is displayed as machine-assisted and is never treated as
 * an editorially verified quotation or a canonical language variant.
 */

const DEFAULT_ENDPOINT = 'https://api.mymemory.translated.net/get';

export interface TranslationResult {
  text: string;
  provider: string;
  matched: boolean;
}

function decodeEntities(value: string): string {
  const area = document.createElement('textarea');
  area.innerHTML = value;
  return area.value;
}

function clean(text: string): string {
  return decodeEntities(text)
    .trim()
    .replace(/^["““”"]+|["““”"]+$/g, '')
    .replace(/^```|```$/g, '')
    .trim();
}

export async function translateText(options: {
  text: string;
  sourceLanguage: string;
  target: LanguageOption;
  signal?: AbortSignal;
}): Promise<TranslationResult> {
  const endpoint = (import.meta.env.VITE_TRANSLATION_API_URL as string | undefined) || DEFAULT_ENDPOINT;
  const url = new URL(endpoint, window.location.origin);
  url.searchParams.set('q', options.text);
  url.searchParams.set('langpair', `${options.sourceLanguage}|${options.target.code}`);

  const response = await fetch(url.toString(), {
    signal: options.signal,
    headers: { Accept: 'application/json' }
  });
  if (!response.ok) throw new Error(`Translation service returned ${response.status}`);

  const data = (await response.json()) as {
    responseData?: { translatedText?: string; match?: number };
    responseStatus?: number;
    quotaFinished?: boolean;
    responseDetails?: string;
  };

  const text = clean(data.responseData?.translatedText ?? '');
  if (data.quotaFinished) throw new Error('Translation quota exhausted');
  if (data.responseStatus && data.responseStatus !== 200) {
    throw new Error(data.responseDetails || 'Translation service rejected the request');
  }
  if (!text || text.startsWith('{') || text.toLowerCase() === options.text.toLowerCase()) {
    throw new Error('Translation service returned no usable text');
  }

  const matched = typeof data.responseData?.match === 'number'
    ? data.responseData.match >= 1
    : false;

  return {
    text,
    provider: 'MyMemory public translation memory',
    matched
  };
}
