import { createContext, useContext, useState } from 'react';
import { getT } from '@/i18n';

const LanguageContext = createContext(null);

export const LanguageProvider = ({ children }) => {
  const [lang, setLang] = useState(() => localStorage.getItem('aurea-lang') || 'en');

  const changeLanguage = (code) => {
    setLang(code);
    localStorage.setItem('aurea-lang', code);
  };

  const t = getT(lang);

  return (
    <LanguageContext.Provider value={{ lang, changeLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLang = () => useContext(LanguageContext);
