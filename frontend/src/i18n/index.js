import en from './en';
import es from './es';

const translations = { en, es };

export const getT = (lang) => (key) => translations[lang]?.[key] || translations.en[key] || key;

export const languages = [
  { code:'en', label:'English', flag:'🇺🇸' },
  { code:'es', label:'Español', flag:'🇪🇸' },
];

export default translations;
