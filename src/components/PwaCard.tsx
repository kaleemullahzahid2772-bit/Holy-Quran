import React, { useEffect } from 'react';
import { Download, Smartphone, CheckCircle2 } from 'lucide-react';
import { downloadMushaf, installApp, refreshSavedPages, stopDownload, TOTAL, usePwa } from '../services/pwa';

/** Settings card: install the app and keep the whole mushaf on the device. */
export const PwaCard: React.FC = () => {
  const pwa = usePwa();

  useEffect(() => {
    refreshSavedPages();
  }, []);

  if (!pwa.supported) return null;
  const saved = pwa.savedPages ?? 0;
  const complete = saved === TOTAL;

  return (
    <div className="bg-white dark:bg-gray-900 p-5 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 space-y-4">
      <h3 className="font-bold text-sm text-gray-900 dark:text-gray-100 flex items-center gap-2">
        <Smartphone size={16} className="text-emerald-600" />
        <span>ایپ انسٹال اور آف لائن استعمال</span>
      </h3>

      <div className="text-xs text-gray-700 dark:text-gray-300 leading-relaxed">
        {pwa.installed ? (
          <span className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300 font-semibold">
            <CheckCircle2 size={15} /> ایپ انسٹال ہے
          </span>
        ) : pwa.canInstall ? (
          <button
            onClick={installApp}
            className="w-full min-h-[44px] py-2.5 px-4 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold transition-colors"
          >
            ایپ انسٹال کریں
          </button>
        ) : pwa.isIos ? (
          <p>آئی فون پر: Safari میں شیئر کا بٹن دبائیں، پھر Add to Home Screen چنیں۔</p>
        ) : (
          <p>براؤزر کے مینو میں Install app یا Add to Home screen چنیں۔</p>
        )}
      </div>

      <div className="pt-3 border-t border-gray-100 dark:border-gray-800 space-y-2.5">
        <div className="text-xs font-semibold text-gray-800 dark:text-gray-200">پورا قرآن اس آلے میں محفوظ کریں</div>
        <p className="text-[11px] text-gray-500 dark:text-gray-400 leading-relaxed">
          تقریباً 85 MB۔ اس کے بعد تمام ۶۰۴ صفحات انٹرنیٹ کے بغیر کھلیں گے۔ لفظی ترجمہ آف لائن صرف ان الفاظ کا ملے گا جن کی آیت پہلے دیکھی ہو یا جو ایپ کی لغت میں ہوں۔
        </p>

        {pwa.savedPages !== null && (
          <div>
            <div
              className="h-2 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={TOTAL}
              aria-valuenow={saved}
              aria-label="محفوظ صفحات"
            >
              <div className="h-full bg-emerald-600 transition-all" style={{ width: `${(saved / TOTAL) * 100}%` }} />
            </div>
            <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
              {TOTAL} میں سے {saved} صفحات محفوظ
            </div>
          </div>
        )}

        {pwa.error && <p role="alert" className="text-[11px] text-red-700 dark:text-red-300">{pwa.error}</p>}

        {complete ? (
          <span className="flex items-center gap-1.5 text-xs text-emerald-700 dark:text-emerald-300 font-semibold">
            <CheckCircle2 size={15} /> پورا قرآن محفوظ ہے
          </span>
        ) : (
          <button
            onClick={pwa.downloading ? stopDownload : downloadMushaf}
            className="w-full min-h-[44px] py-2.5 px-4 bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 text-emerald-800 dark:text-emerald-300 rounded-xl text-xs font-bold flex items-center justify-between transition-colors"
          >
            <span>{pwa.downloading ? 'روکیں' : saved > 0 ? 'باقی صفحات محفوظ کریں' : 'محفوظ کریں'}</span>
            <Download size={16} />
          </button>
        )}
      </div>
    </div>
  );
};
