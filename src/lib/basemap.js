import { useEffect, useState } from 'react';

const KEY = 'trip-2026-chiangmai-basemap';

export function readBasemapChoice() {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'dark' || saved === 'light' || saved === 'system') return saved;
  } catch {
    /* private mode */
  }
  return 'system';
}

export function writeBasemapChoice(choice) {
  localStorage.setItem(KEY, choice);
}

export function systemPrefersDark() {
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export function effectiveDark(choice = readBasemapChoice()) {
  if (choice === 'dark') return true;
  if (choice === 'light') return false;
  return systemPrefersDark();
}

export const LIGHT_TILES = {
  url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  options: {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    maxZoom: 19,
  },
};

/**
 * CARTO dark_all now returns an “API key required” tile.
 * Esri World Dark Gray Base is a keyless dark raster with street names.
 */
export const DARK_TILES = {
  url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
  options: {
    attribution: '&copy; <a href="https://www.esri.com/">Esri</a>, HERE, Garmin, &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    maxZoom: 16,
  },
};

export function tilesFor(dark) {
  return dark ? DARK_TILES : LIGHT_TILES;
}

export function useBasemap() {
  const [choice, setChoice] = useState(readBasemapChoice);
  const [systemDark, setSystemDark] = useState(systemPrefersDark);
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => setSystemDark(media.matches);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);
  const dark = choice === 'system' ? systemDark : choice === 'dark';
  function toggle() {
    const next = dark ? 'light' : 'dark';
    writeBasemapChoice(next);
    setChoice(next);
  }
  return { dark, choice, toggle };
}
