import React, { useState } from 'react';
import { X } from 'lucide-react';
import { applyUpdate, installApp, usePwa } from '../services/pwa';

const DISMISSED = 'quran_install_dismissed';

/** One small bar: a new version is ready, or the app can be installed (home screen only). */
export const PwaNotice: React.FC<{ showInstall: boolean }> = ({ showInstall }) => {
  const pwa = usePwa();
  const [later, setLater] = useState(false);
  const [dismissed, setDismissed] = useState(() => {
    try {
      return localStorage.getItem(DISMISSED) === '1';
    } catch {
      return false;
    }
  });

  const update = pwa.updateReady && !later;
  const install = !update && showInstall && pwa.canInstall && !pwa.installed && !dismissed;
  if (!update && !install) return null;

  const close = () => {
    if (update) return setLater(true);
    setDismissed(true);
    try {
      localStorage.setItem(DISMISSED, '1');
    } catch {}
  };

  return (
    <div className="fixed inset-x-3 bottom-24 md:bottom-6 z-40 flex justify-center pointer-events-none" dir="rtl">
      <div
        role="status"
        className="pointer-events-auto w-full max-w-md flex items-center gap-3 p-3 rounded-2xl bg-emerald-900 text-white shadow-xl border border-emerald-700"
      >
        <span className="flex-1 text-xs leading-relaxed">
          {update ? 'ایپ کا نیا ورژن تیار ہے۔' : 'قرآن کو موبائل یا کمپیوٹر پر ایپ کی طرح انسٹال کریں۔'}
        </span>
        <button
          onClick={update ? applyUpdate : installApp}
          className="shrink-0 px-3.5 py-2 rounded-xl bg-gold-200 text-emerald-950 text-xs font-bold hover:bg-gold-100"
        >
          {update ? 'اپڈیٹ کریں' : 'انسٹال کریں'}
        </button>
        <button onClick={close} aria-label="بند کریں" className="shrink-0 p-2 rounded-lg hover:bg-white/10">
          <X size={16} />
        </button>
      </div>
    </div>
  );
};
