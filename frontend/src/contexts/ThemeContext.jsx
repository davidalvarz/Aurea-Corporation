import { createContext, useContext, useEffect, useState } from 'react';

const ThemeContext = createContext(null);

export const ThemeProvider = ({ children }) => {
  const [theme, setThemeState] = useState(() => {
    const saved = localStorage.getItem('aurea-theme') || 'light';
    // Apply immediately on load
    document.documentElement.setAttribute('data-theme', saved);
    return saved;
  });

  const setTheme = (val) => {
    setThemeState(val);
    document.documentElement.setAttribute('data-theme', val);
    localStorage.setItem('aurea-theme', val);
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
