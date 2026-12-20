import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { categoryNames } from '../lib/catalog';
import { OTHER_LANGUAGE_KEY, languageOptions, resolveLanguage } from '../lib/languages';
import { Dialog } from '../components/Dialog';
import { useToast } from '../components/Toast';
import type { Preferences } from '../types';

export function Settings() {
  const { catalog, prefs, updatePrefs, exportData, erase } = useApp();
  const toast = useToast();
  const [confirmErase, setConfirmErase] = useState(false);
  const [erasePhrase, setErasePhrase] = useState('');
  const [languageSelection, setLanguageSelection] = useState(prefs.translationLanguageKey ?? 'auto');
  const [customLanguage, setCustomLanguage] = useState('');

  const set = (patch: Partial<Preferences>) => void updatePrefs(patch);

  const togglePreferred = (id: string) => {
    const exists = prefs.preferredCategoryIds.includes(id);
    set({
      preferredCategoryIds: exists
        ? prefs.preferredCategoryIds.filter((item) => item !== id)
        : [...prefs.preferredCategoryIds, id]
    });
  };

  const commitLanguage = (key: string, name: string) => {
    set({ translationLanguageKey: key, translationLanguageName: name });
    toast.push(`Default translation language: ${name}.`);
  };

  const onLanguageChange = (value: string) => {
    setLanguageSelection(value);
    if (value === OTHER_LANGUAGE_KEY) return;
    const language = resolveLanguage(value, '');
    if (language) commitLanguage(language.key, language.name);
  };

  const exportAll = async () => {
    const bundle = await exportData();
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `timeless-wisdom-quotes-data-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast.push('Your data was exported.');
  };

  return (
    <div className="page">
      <div className="page-head">
        <p className="eyebrow">Settings</p>
        <h1>Reading preferences</h1>
        <p>
          Timeless Wisdom Quotes works without an account and without personal data. These choices are stored on
          this device only.
        </p>
      </div>

      <section className="panel" aria-labelledby="appearance-heading">
        <h2 id="appearance-heading">Appearance</h2>
        <fieldset className="field" style={{ border: 0, padding: 0 }}>
          <legend className="field-hint" style={{ marginBottom: 8 }}>
            Theme
          </legend>
          {(['auto', 'light', 'dark'] as const).map((value) => (
            <label className="checkbox-row" key={value}>
              <input
                type="radio"
                name="appearance"
                value={value}
                checked={prefs.appearance === value}
                onChange={() => set({ appearance: value })}
              />
              <span>{value === 'auto' ? 'Automatic (follow this device)' : value === 'light' ? 'Light' : 'Dark'}</span>
            </label>
          ))}
        </fieldset>

        <fieldset className="field" style={{ border: 0, padding: 0 }}>
          <legend className="field-hint" style={{ marginBottom: 8 }}>
            Quotation text size
          </legend>
          {(['small', 'default', 'large'] as const).map((value) => (
            <label className="checkbox-row" key={value}>
              <input
                type="radio"
                name="textSize"
                value={value}
                checked={prefs.textSize === value}
                onChange={() => set({ textSize: value })}
              />
              <span>{value === 'default' ? 'Default' : value === 'small' ? 'Small' : 'Large'}</span>
            </label>
          ))}
        </fieldset>

        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={prefs.imageFree}
            onChange={(event) => set({ imageFree: event.target.checked })}
          />
          <span>
            <strong>Image-free reading</strong>
            <br />
            <span className="field-hint">Hide the artwork and keep only the words.</span>
          </span>
        </label>

        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={prefs.reduceMotion}
            onChange={(event) => set({ reduceMotion: event.target.checked })}
          />
          <span>
            <strong>Reduce motion</strong>
            <br />
            <span className="field-hint">Remove transitions. Your system setting is also respected.</span>
          </span>
        </label>
      </section>

      <section className="panel" aria-labelledby="preferred-heading">
        <h2 id="preferred-heading">Preferred themes</h2>
        <p className="field-hint">
          These gently bias discovery. Your active filters on the Discover screen are separate and
          temporary.
        </p>
        <div className="chip-group" role="group" aria-label="Preferred themes">
          {catalog.categories.map((category) => (
            <button
              key={category.id}
              type="button"
              className="chip"
              aria-pressed={prefs.preferredCategoryIds.includes(category.id)}
              onClick={() => togglePreferred(category.id)}
            >
              {category.name}
            </button>
          ))}
        </div>
        {prefs.preferredCategoryIds.length > 0 ? (
          <p className="field-hint" style={{ marginTop: 12 }}>
            Currently favouring {categoryNames(catalog, prefs.preferredCategoryIds).join(', ')}.
          </p>
        ) : null}
      </section>

      <section className="panel" aria-labelledby="privacy-heading">
        <h2 id="privacy-heading">Privacy and data</h2>
        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={prefs.rememberMood}
            onChange={(event) => set({ rememberMood: event.target.checked })}
          />
          <span>
            <strong>Remember my mood choice for this browser session</strong>
            <br />
            <span className="field-hint">
              Off by default. A mood is a content preference, never a mental-health assessment.
            </span>
          </span>
        </label>

        <div className="field">
          <label htmlFor="language">Default translation language</label>
          <select
            id="language"
            value={languageSelection}
            onChange={(event) => onLanguageChange(event.target.value)}
          >
            {languageOptions(prefs.translationLanguageKey, prefs.translationLanguageName).map(
              (option) => (
                <option key={option.key} value={option.key}>
                  {option.name}
                </option>
              )
            )}
            <option value={OTHER_LANGUAGE_KEY}>Other language…</option>
          </select>
          {languageSelection === OTHER_LANGUAGE_KEY ? (
            <div className="row" style={{ marginTop: 8 }}>
              <input
                aria-label="Custom translation language name"
                type="text"
                value={customLanguage}
                onChange={(event) => setCustomLanguage(event.target.value)}
                placeholder="e.g. Kiswahili"
              />
              <button
                className="btn btn-outline"
                type="button"
                disabled={!customLanguage.trim()}
                onClick={() => {
                  const language = resolveLanguage(OTHER_LANGUAGE_KEY, customLanguage);
                  if (language) commitLanguage(language.key, language.name);
                }}
              >
                Use this language
              </button>
            </div>
          ) : null}
          <p className="field-hint">
            Translations are machine-assisted and cached on this device. They are clearly labelled
            and never replace the original, verified quotation.
          </p>
        </div>

        <div className="row">
          <button className="btn btn-outline" type="button" onClick={exportAll}>
            <Download className="icon" aria-hidden="true" />
            Export my data
          </button>
          <button className="btn" type="button" onClick={() => setConfirmErase(true)}>
            <Trash2 className="icon" aria-hidden="true" />
            Erase local data
          </button>
        </div>
        <p className="field-hint" style={{ marginTop: 12 }}>
          Clearing browser site data also removes your guest history. There is no server copy.
        </p>
      </section>

      <section className="panel">
        <h2>Cloud sync</h2>
        <p className="field-hint">
          Optional sign-in and cross-device sync are not configured in this local build. Learn more
          on the <Link to="/login">sign-in page</Link>.
        </p>
      </section>

      {confirmErase ? (
        <Dialog
          title="Erase all local data?"
          description="This permanently removes your discovery history, favorites, notes and preferences from this browser. It cannot be undone."
          onClose={() => {
            setConfirmErase(false);
            setErasePhrase('');
          }}
        >
          <div className="field">
            <label htmlFor="erase-confirm">Type ERASE to confirm</label>
            <input
              id="erase-confirm"
              type="text"
              value={erasePhrase}
              onChange={(event) => setErasePhrase(event.target.value)}
              placeholder="ERASE"
              autoComplete="off"
            />
          </div>
          <div className="dialog-foot">
            <button className="btn" type="button" onClick={() => setConfirmErase(false)}>
              Cancel
            </button>
            <button
              className="btn btn-primary"
              type="button"
              disabled={erasePhrase.trim() !== 'ERASE'}
              onClick={() => void erase()}
            >
              Erase everything
            </button>
          </div>
        </Dialog>
      ) : null}
    </div>
  );
}
