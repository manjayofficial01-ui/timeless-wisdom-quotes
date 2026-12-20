import { useEffect, useState } from 'react';
import { Languages } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { OTHER_LANGUAGE_KEY, languageOptions, resolveLanguage, type LanguageOption } from '../lib/languages';
import { translationId } from '../lib/repo';
import { translateText } from '../lib/translate';
import type { TranslationRecord } from '../types';
import { Dialog } from './Dialog';
import { useToast } from './Toast';

interface TranslationControlProps {
  quoteId: string;
  text: string;
}

/** Portable translation UX: remembered language, free-text language, and cached results. */
export function TranslationControl({ quoteId, text }: TranslationControlProps) {
  const { prefs, updatePrefs, translations, saveTranslationEntry } = useApp();
  const toast = useToast();
  const [visible, setVisible] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [selection, setSelection] = useState(prefs.translationLanguageKey ?? 'auto');
  const [customName, setCustomName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const preferredKey = prefs.translationLanguageKey;
  const cached = preferredKey ? translations[translationId(quoteId, preferredKey)] : undefined;
  const options = languageOptions(preferredKey, prefs.translationLanguageName);

  useEffect(() => {
    setVisible(false);
    setError(null);
    setSelection(prefs.translationLanguageKey ?? 'auto');
  }, [quoteId, prefs.translationLanguageKey]);

  const runTranslation = async (language: LanguageOption) => {
    setBusy(true);
    setError(null);
    try {
      const result = await translateText({ text, sourceLanguage: 'en', target: language });
      const record: TranslationRecord = {
        id: translationId(quoteId, language.key),
        quoteId,
        languageKey: language.key,
        languageName: language.name,
        text: result.text,
        provider: result.provider,
        createdAt: new Date().toISOString()
      };
      await saveTranslationEntry(record);
      await updatePrefs({
        translationLanguageKey: language.key,
        translationLanguageName: language.name
      });
      setPickerOpen(false);
      setVisible(true);
      toast.push(`Translated into ${language.name}.`);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Translation unavailable';
      setError(message);
      toast.push('Translation unavailable right now.');
    } finally {
      setBusy(false);
    }
  };

  const onTranslate = async () => {
    if (cached) {
      setVisible((current) => !current);
      return;
    }
    if (preferredKey && prefs.translationLanguageName) {
      const language = resolveLanguage(preferredKey, prefs.translationLanguageName);
      if (language) {
        await runTranslation(language);
        return;
      }
    }
    setPickerOpen(true);
  };

  const confirmPicker = async () => {
    const language = resolveLanguage(selection, customName);
    if (!language) {
      setError('Enter a language name.');
      return;
    }
    await runTranslation(language);
  };

  const changeLanguage = () => {
    setSelection(preferredKey ?? 'auto');
    setCustomName('');
    setError(null);
    setPickerOpen(true);
  };

  return (
    <div className="translation-control">
      <div className="translation-row">
        <button
          className="btn"
          type="button"
          onClick={() => void onTranslate()}
          aria-label={
            cached ? (visible ? 'Hide translation' : 'Show translation') : 'Translate this quotation'
          }
        >
          <Languages className="icon" aria-hidden="true" />
          {cached ? (visible ? 'Hide translation' : 'Show translation') : 'Translate'}
        </button>
        {preferredKey ? (
          <button className="language-chip" type="button" onClick={changeLanguage}>
            {prefs.translationLanguageName ?? preferredKey}
          </button>
        ) : null}
      </div>

      {visible && cached ? (
        <div className="translation-box" role="region" aria-label={`Translation in ${cached.languageName}`}>
          <p className="translation-label">{cached.languageName}</p>
          <blockquote className="translation-text">{cached.text}</blockquote>
          <p className="translation-note">
            Machine translation from the displayed English text. Not editorially verified; the
            original quotation remains above.
          </p>
        </div>
      ) : null}

      {error && !pickerOpen ? (
        <p className="translation-error" role="status">
          {error}
        </p>
      ) : null}

      {pickerOpen ? (
        <Dialog
          title="Translate this quotation"
          description="Choose a language. Your choice is remembered and each translation is cached on this device."
          onClose={() => setPickerOpen(false)}
        >
          <div className="field">
            <label htmlFor="translation-language">Language to translate into</label>
            <select
              id="translation-language"
              value={selection}
              onChange={(event) => setSelection(event.target.value)}
            >
              {options.map((option) => (
                <option key={option.key} value={option.key}>
                  {option.name}
                </option>
              ))}
              <option value={OTHER_LANGUAGE_KEY}>Other language…</option>
            </select>
          </div>

          {selection === OTHER_LANGUAGE_KEY ? (
            <div className="field">
              <label htmlFor="custom-language">Language name</label>
              <input
                id="custom-language"
                type="text"
                value={customName}
                onChange={(event) => setCustomName(event.target.value)}
                placeholder="e.g. Kiswahili"
                autoComplete="off"
              />
            </div>
          ) : null}

          {error ? (
            <p className="translation-error" role="status">
              {error}
            </p>
          ) : null}

          <div className="dialog-foot">
            <button className="btn btn-outline" type="button" onClick={() => setPickerOpen(false)}>
              Cancel
            </button>
            <button className="btn btn-primary" type="button" disabled={busy} onClick={() => void confirmPicker()}>
              {busy ? 'Translating…' : 'Translate'}
            </button>
          </div>
        </Dialog>
      ) : null}
    </div>
  );
}
