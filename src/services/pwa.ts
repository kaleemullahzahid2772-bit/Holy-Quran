/** Installing the app, updating it, and saving the whole mushaf for offline reading. */
import { useSyncExternalStore } from 'react';

declare const __MUSHAF_CACHE__: string;

const base = (import.meta as any).env?.BASE_URL || './';
const isBuild = !!(import.meta as any).env?.PROD;
const url = (path: string) => new URL(`${base}${path}`, document.baseURI).href;
const TOTAL_PAGES = 604;

interface PwaState {
  supported: boolean;
  installed: boolean;
  canInstall: boolean;
  isIos: boolean;
  updateReady: boolean;
  /** Pages fully saved on this device; null until counted */
  savedPages: number | null;
  downloading: boolean;
  error: string;
}

const isIos =
  /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

let state: PwaState = {
  supported: isBuild && 'serviceWorker' in navigator && 'caches' in window,
  installed: window.matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone === true,
  canInstall: false,
  isIos,
  updateReady: false,
  savedPages: null,
  downloading: false,
  error: '',
};

const listeners = new Set<() => void>();
const set = (patch: Partial<PwaState>) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
};

export const usePwa = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state
  );

let installEvent: any = null;
let waiting: ServiceWorker | null = null;
let stopRequested = false;

export function startPwa() {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    installEvent = e;
    set({ canInstall: true });
  });
  window.addEventListener('appinstalled', () => {
    installEvent = null;
    set({ canInstall: false, installed: true });
  });
  if (!state.supported) return;

  const register = async () => {
    try {
      const reg = await navigator.serviceWorker.register(url('sw.js'), { updateViaCache: 'none' });
      const offer = (sw: ServiceWorker | null) => {
        if (sw && navigator.serviceWorker.controller) {
          waiting = sw;
          set({ updateReady: true });
        }
      };
      offer(reg.waiting);
      reg.addEventListener('updatefound', () => {
        const sw = reg.installing;
        sw?.addEventListener('statechange', () => sw.state === 'installed' && offer(sw));
      });
      // An installed app can stay open for days
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') reg.update().catch(() => {});
      });
    } catch (e) {
      console.warn('Service worker registration failed', e);
    }
  };
  if (document.readyState === 'complete') register();
  else window.addEventListener('load', register);
}

export async function installApp() {
  if (!installEvent) return;
  const event = installEvent;
  installEvent = null; // a prompt can be used only once
  set({ canInstall: false });
  await event.prompt();
}

export function applyUpdate() {
  if (!waiting) return;
  navigator.serviceWorker.addEventListener('controllerchange', () => window.location.reload(), { once: true });
  waiting.postMessage('SKIP_WAITING');
}

const filesOf = (page: number) => {
  const p = String(page).padStart(3, '0');
  return [url(`data/pages/page_${p}.json`), url(`fonts/madinah/p${p}.woff2`)];
};

async function missingPages(cache: Cache): Promise<number[]> {
  const saved = new Set((await cache.keys()).map((r) => r.url));
  const out: number[] = [];
  for (let p = 1; p <= TOTAL_PAGES; p++) if (!filesOf(p).every((f) => saved.has(f))) out.push(p);
  return out;
}

export async function refreshSavedPages() {
  if (!state.supported || state.downloading) return;
  try {
    const cache = await caches.open(__MUSHAF_CACHE__);
    set({ savedPages: TOTAL_PAGES - (await missingPages(cache)).length });
  } catch {
    set({ savedPages: 0 });
  }
}

/** Saves every page and its font. Safe to stop: it continues from where it was. */
export async function downloadMushaf() {
  if (state.downloading) return;
  stopRequested = false;
  set({ downloading: true, error: '' });
  try {
    navigator.storage?.persist?.().catch(() => {}); // ask the browser not to clear it
    const cache = await caches.open(__MUSHAF_CACHE__);
    const queue = await missingPages(cache);
    let saved = TOTAL_PAGES - queue.length;
    set({ savedPages: saved });

    const save = async (file: string) => {
      if (await cache.match(file)) return;
      const res = await fetch(file);
      if (!res.ok || (res.headers.get('content-type') || '').includes('text/html')) throw new Error(`${res.status} ${file}`);
      await cache.put(file, res);
    };
    const worker = async () => {
      while (queue.length && !stopRequested) {
        const page = queue.shift()!;
        try {
          await Promise.all(filesOf(page).map(save));
        } catch (e) {
          stopRequested = true;
          throw e;
        }
        set({ savedPages: ++saved });
      }
    };
    const results = await Promise.allSettled(Array.from({ length: 6 }, worker));
    const failed = results.find((r) => r.status === 'rejected') as PromiseRejectedResult | undefined;
    if (failed) throw failed.reason;
  } catch (e: any) {
    console.warn('Saving the mushaf stopped', e);
    set({
      error:
        e?.name === 'QuotaExceededError'
          ? 'آپ کے آلے میں جگہ کم ہے۔ کچھ جگہ خالی کر کے دوبارہ کوشش کریں۔'
          : 'ڈاؤن لوڈ رک گیا۔ انٹرنیٹ دیکھ کر دوبارہ دبائیں، یہ وہیں سے آگے بڑھے گا۔',
    });
  } finally {
    set({ downloading: false });
  }
}

export const stopDownload = () => {
  stopRequested = true;
};

export const TOTAL = TOTAL_PAGES;
