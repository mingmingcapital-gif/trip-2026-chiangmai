import { createContext, useContext, useEffect, useState } from 'react';
import { readBasemapChoice, systemPrefersDark, writeBasemapChoice } from './lib/basemap.js';

function useBasemap() {
  const [choice, setChoice] = useState(readBasemapChoice);
  const [systemDark, setSystemDark] = useState(systemPrefersDark);
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => setSystemDark(media.matches);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);
  const dark = choice === 'system' ? systemDark : choice === 'dark';
  function choose(next) {
    writeBasemapChoice(next);
    setChoice(next);
  }
  function toggle() {
    choose(dark ? 'light' : 'dark');
  }
  return { dark, choice, toggle, choose };
}

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const theme = useBasemap();
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const theme = useContext(ThemeContext);
  if (!theme) throw new Error('ThemeProvider 尚未掛上');
  return theme;
}
