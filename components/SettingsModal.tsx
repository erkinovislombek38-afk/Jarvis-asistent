import React, { useState, useEffect } from 'react';
import i18n, { t, setLocale, getLocale, availableLocales } from '../services/i18n';

interface ApiKeyEntry {
  id: string;
  label?: string;
  key: string;
  createdAt: string;
}

interface Props {
  open: boolean;
  onClose: () => void;
  onChange?: () => void; // notify parent something changed
}

const STORAGE_KEY = 'jarviz_api_keys_v1';
const ACTIVE_KEY = 'jarviz_active_key_id_v1';

function loadKeys(): ApiKeyEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as ApiKeyEntry[];
  } catch (e) {
    console.error('Failed to load API keys', e);
    return [];
  }
}

function saveKeys(keys: ApiKeyEntry[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(keys));
  } catch (e) {
    console.error('Failed to save API keys', e);
  }
}

export default function SettingsModal({ open, onClose, onChange }: Props) {
  const [keys, setKeys] = useState<ApiKeyEntry[]>([]);
  const [label, setLabel] = useState('');
  const [value, setValue] = useState('');
  const [activeId, setActiveId] = useState<string | null>(null);
  const [autoRotateOn429, setAutoRotateOn429] = useState(false);
  const [locale, setLocaleState] = useState(getLocale());

  useEffect(() => {
    setKeys(loadKeys());
    const a = localStorage.getItem(ACTIVE_KEY);
    setActiveId(a);
    const auto = localStorage.getItem('jarviz_auto_rotate_429');
    setAutoRotateOn429(auto === '1');
  }, [open]);

  useEffect(() => {
    saveKeys(keys);
    if (onChange) onChange();
  }, [keys]);

  function addKey() {
    if (!value.trim()) return;
    const e: ApiKeyEntry = { id: Date.now().toString(36), label: label || 'key', key: value.trim(), createdAt: new Date().toISOString() };
    const n = [...keys, e];
    setKeys(n);
    setLabel('');
    setValue('');
    setActiveId(e.id);
    localStorage.setItem(ACTIVE_KEY, e.id);
  }

  function removeKey(id: string) {
    const n = keys.filter(k => k.id !== id);
    setKeys(n);
    if (activeId === id) {
      const next = n[0]?.id ?? null;
      setActiveId(next);
      if (next) localStorage.setItem(ACTIVE_KEY, next); else localStorage.removeItem(ACTIVE_KEY);
    }
  }

  function setActive(id: string) {
    setActiveId(id);
    localStorage.setItem(ACTIVE_KEY, id);
  }

  function rotateNow() {
    if (keys.length <= 1) return;
    const idx = keys.findIndex(k => k.id === activeId);
    const next = keys[(idx + 1) % keys.length];
    setActive(next.id);
  }

  function toggleAutoRotate() {
    const v = !autoRotateOn429;
    setAutoRotateOn429(v);
    localStorage.setItem('jarviz_auto_rotate_429', v ? '1' : '0');
  }

  function changeLocale(l: string) {
    setLocale(l as any);
    setLocaleState(l as any);
    // cause parent to re-render if needed
    if (onChange) onChange();
  }

  if (!open) return null;

  // Link to Google AI Studio API keys page (Gemini / AI Studio)
  const googleKeyUrl = 'https://aistudio.google.com/app/u/0/api-keys';

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="w-full max-w-3xl p-6 rounded-2xl transform-gpu will-change-transform bg-gradient-to-br from-neutral-900/80 to-slate-900/70 ring-1 ring-white/5 shadow-2xl border border-white/5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-2xl font-semibold text-cyan-300">{t('settings_title')}</h3>
            <p className="text-sm text-slate-400 mt-1">{t('settings_description')}</p>
          </div>
          <div className="flex items-center gap-3">
            <a href={googleKeyUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 px-3 py-2 bg-gradient-to-r from-blue-600 to-cyan-500 text-white rounded shadow hover:scale-105 transition-transform">
              {t('open_google')}
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 3h7v7m0 0L10 21l-7-7 11-11z"/></svg>
            </a>
            <button onClick={onClose} className="text-slate-300 hover:text-white">{t('close')}</button>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-12 gap-6">
          <div className="col-span-7 bg-gradient-to-br from-white/3 to-white/2 rounded-xl p-4 ring-1 ring-white/6">
            <label className="block text-sm text-slate-300">{t('label')}</label>
            <input value={label} onChange={e => setLabel(e.target.value)} className="w-full mt-2 p-3 rounded-md bg-black/40 text-white placeholder:text-slate-400 outline-none ring-1 ring-white/6" placeholder="e.g. 'Personal key'" />

            <label className="block text-sm text-slate-300 mt-4">{t('api_key')}</label>
            <input value={value} onChange={e => setValue(e.target.value)} className="w-full mt-2 p-3 rounded-md bg-black/40 text-white placeholder:text-slate-400 outline-none ring-1 ring-white/6" placeholder="Paste your API key here" />

            <div className="mt-4 flex items-center gap-3">
              <button onClick={addKey} className="px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-white rounded-md shadow-md transform-gpu hover:-translate-y-0.5 transition">{t('add_key')}</button>
              <button onClick={() => { setLabel(''); setValue(''); }} className="px-3 py-2 border rounded-md text-slate-300">{t('clear')}</button>
            </div>

            <div className="mt-6">
              <h4 className="text-sm text-slate-300">Saved Keys</h4>
              {keys.length === 0 && <p className="text-sm text-slate-500 mt-2">No keys saved yet.</p>}
              <ul className="mt-3 space-y-2 max-h-48 overflow-auto">
                {keys.map(k => (
                  <li key={k.id} className="flex items-start justify-between gap-2 bg-white/3 p-3 rounded-lg ring-1 ring-white/5">
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-white truncate">{k.label || <em className="text-slate-400">(no label)</em>}</div>
                      <div className="text-xs text-slate-300 font-mono truncate max-w-xs">{k.key}</div>
                      <div className="text-[11px] text-slate-500 mt-1">{new Date(k.createdAt).toLocaleString()}</div>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <button onClick={() => setActive(k.id)} className={`px-2 py-1 rounded text-xs ${activeId === k.id ? 'bg-emerald-500 text-white' : 'border text-slate-200'}`}>Active</button>
                      <button onClick={() => removeKey(k.id)} className="px-2 py-1 rounded text-xs border text-rose-400">Remove</button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="col-span-5 p-4 rounded-xl bg-gradient-to-br from-slate-900/60 to-black/30 ring-1 ring-white/6 flex flex-col justify-between">
            <div>
              <h4 className="text-sm text-slate-300">{t('rotation_title')}</h4>
              <label className="mt-4 flex items-start gap-3">
                <input type="checkbox" checked={autoRotateOn429} onChange={toggleAutoRotate} className="mt-1" />
                <div>
                  <div className="text-sm text-slate-200">{t('auto_rotate')}</div>
                  <div className="text-xs text-slate-400 mt-1">{t('rotation_title') === 'Rotation & Behavior' ? 'If the API returns quota limit (HTTP 429), the app can automatically switch to the next saved key.' : ''}</div>
                </div>
              </label>

              <div className="mt-6">
                <button onClick={rotateNow} className="w-full px-4 py-3 bg-amber-500 rounded-md text-sm font-semibold shadow hover:scale-105 transition">{t('rotate_now')}</button>
                <div className="text-xs text-slate-400 mt-2">Active key id: <span className="font-mono text-xs text-white">{activeId ?? 'none'}</span></div>
              </div>
            </div>

            <div className="mt-6 text-xs text-slate-400">
              <div className="mb-2">Quick tips</div>
              <ul className="list-disc list-inside space-y-1">
                <li>Keep at least two keys so rotation is effective.</li>
                <li>Use descriptive labels so you know which key is which.</li>
                <li>For production, use OS keychain (Keytar) instead of localStorage.</li>
              </ul>
            </div>
            <div className="mt-4">
              <label className="text-xs text-slate-300">{t('language_label')}</label>
              <select value={locale} onChange={e => changeLocale(e.target.value)} className="w-full mt-2 p-2 rounded-md bg-black/30 text-white">
                {availableLocales().map(l => (<option key={l} value={l}>{l.toUpperCase()}</option>))}
              </select>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
