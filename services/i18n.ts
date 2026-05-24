const STORAGE_LOCALE = 'jarviz_locale_v1';

type Locale = 'uz' | 'ru' | 'en';

const defaultLocale: Locale = (localStorage.getItem(STORAGE_LOCALE) as Locale) || 'uz';

const translations: Record<Locale, Record<string, string>> = {
  uz: {
    settings_title: 'API Keys & Sozlamalar',
    settings_description: "API kalitlarini qo'shing va aktiv kalitni tanlang. Limit tugasa kalitni almashtirish mumkin.",
    open_google: 'Open Google Cloud',
    close: 'Yopish',
    label: 'Label (majburiy emas)',
    api_key: 'API Kalit',
    add_key: "Qo'shish",
    clear: 'Tozalash',
    saved_keys: 'Saqlangan kalitlar',
    no_keys: 'Hozircha kalitlar saqlanmagan.',
    rotation_title: 'Almashtirish & Xulq',
    auto_rotate: '429 yuz bersa avtomatik almashtirish',
    rotate_now: 'Hozir almashtirish',
    backend_offline: "Backend offline — ba'zi funksiyalar o'chirilgan. Serverni `node server.js` bilan ishga tushuring",
    api_settings: 'API Sozlamalari',
    language_label: 'Til',
  },
  ru: {
    settings_title: 'API ключи и настройки',
    settings_description: 'Добавьте один или несколько API ключей и выберите активный. При превышении лимита можно переключить ключ.',
    open_google: 'Открыть Google Cloud',
    close: 'Закрыть',
    label: 'Метка (необязательно)',
    api_key: 'API ключ',
    add_key: 'Добавить',
    clear: 'Очистить',
    saved_keys: 'Сохраненные ключи',
    no_keys: 'Ключей пока нет.',
    rotation_title: 'Ротация и поведение',
    auto_rotate: 'Авто-переключение при 429',
    rotate_now: 'Поменять сейчас',
    backend_offline: 'Бэкенд офлайн — некоторые функции отключены. Запустите сервер: node server.js',
    api_settings: 'Настройки API',
    language_label: 'Язык',
  },
  en: {
    settings_title: 'API Keys & Settings',
    settings_description: 'Add one or more API keys and choose the active key. You can rotate keys if a quota limit happens.',
    open_google: 'Open Google Cloud',
    close: 'Close',
    label: 'Label (optional)',
    api_key: 'API Key',
    add_key: 'Add Key',
    clear: 'Clear',
    saved_keys: 'Saved Keys',
    no_keys: 'No keys saved yet.',
    rotation_title: 'Rotation & Behavior',
    auto_rotate: 'Auto-rotate on 429',
    rotate_now: 'Rotate now',
    backend_offline: 'Backend offline — some features are disabled. Start the server with `node server.js`',
    api_settings: 'API Settings',
    language_label: 'Language',
  }
};

let current: Locale = defaultLocale;

export function getLocale(): Locale { return current; }

export function setLocale(l: Locale) {
  current = l;
  try { localStorage.setItem(STORAGE_LOCALE, l); } catch (e) { /* ignore */ }
}

export function t(key: string): string {
  return (translations[current] && translations[current][key]) || translations['en'][key] || key;
}

export function availableLocales() { return ['uz','ru','en'] as Locale[] }

// initialize
setLocale(current);

export default { t, getLocale, setLocale, availableLocales };
