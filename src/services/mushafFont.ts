/**
 * Loads the King Fahd Complex (QPC V2) Madinah Mushaf fonts.
 * Every page has its own font in which each word is a single calligraphic glyph.
 */
import { useEffect, useState } from 'react';

const base = (import.meta as any).env?.BASE_URL || './';
const loads = new Map<string, Promise<boolean>>();
const ready = new Set<string>();

export const pageFontFamily = (page: number) => `QPC2-P${String(page).padStart(3, '0')}`;
export const BASMALA_FONT = 'QPC2-Basmala';

function load(family: string, file: string): Promise<boolean> {
  let pending = loads.get(family);
  if (!pending) {
    const face = new FontFace(family, `url("${new URL(`${base}fonts/madinah/${file}`, document.baseURI).href}") format("woff2")`);
    pending = face
      .load()
      .then((f) => {
        document.fonts.add(f);
        ready.add(family);
        return true;
      })
      .catch((e) => {
        console.error(`Mushaf font ${family} failed to load`, e);
        loads.delete(family); // allow a retry on the next visit
        return false;
      });
    loads.set(family, pending);
  }
  return pending;
}

export function preloadPageFont(page: number) {
  if (page >= 1 && page <= 604) load(pageFontFamily(page), `p${String(page).padStart(3, '0')}.woff2`);
}

export type FontState = 'loading' | 'ready' | 'failed';

export function useMushafFont(page: number): FontState {
  const family = pageFontFamily(page);
  const [result, setResult] = useState<{ family: string; ok: boolean } | null>(null);

  useEffect(() => {
    let live = true;
    Promise.all([
      load(family, `p${String(page).padStart(3, '0')}.woff2`),
      load(BASMALA_FONT, 'basmala.woff2'),
    ]).then(([ok]) => live && setResult({ family, ok }));
    return () => {
      live = false;
    };
  }, [family, page]);

  if (ready.has(family) && ready.has(BASMALA_FONT)) return 'ready';
  if (result?.family === family) return result.ok ? 'ready' : 'failed';
  return 'loading';
}
