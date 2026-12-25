import React, { useEffect, useState } from 'react';
import {
  BarChart2, Bookmark, ChevronDown, ChevronLeft, ChevronRight, Hash, Maximize2, Minus, MoreVertical, Palette, Plus, X,
} from 'lucide-react';
import { useModal } from '../services/backStack';

interface MobileReaderBarProps {
  title: string;
  juzNumber?: number;
  page: number;
  zoom: number;
  isBookmarked: boolean;
  onOpenIndex: () => void;
  onOpenPageJump: () => void;
  onNext: () => void;
  onPrev: () => void;
  onToggleBookmark: () => void;
  onZoom: (zoom: number) => void;
  onFullPage: () => void;
  onOpenDetails: () => void;
  onOpenTajweed: () => void;
}

const icon = 'w-11 h-11 shrink-0 flex items-center justify-center rounded-xl active:bg-gray-200 dark:active:bg-gray-700';

/** Reader controls for phones: every target is at least 44px. */
export const MobileReaderBar: React.FC<MobileReaderBarProps> = (p) => {
  const [menu, setMenu] = useState(false);
  const close = () => setMenu(false);
  useModal(menu, close);

  const item = (Icon: React.ElementType, label: string, run: () => void) => (
    <button
      onClick={() => {
        close();
        run();
      }}
      className="w-full min-h-[52px] px-4 flex items-center gap-3 rounded-xl text-sm font-semibold text-gray-800 dark:text-gray-100 active:bg-gray-100 dark:active:bg-gray-800"
    >
      <Icon size={20} className="text-emerald-700 dark:text-emerald-400 shrink-0" />
      <span>{label}</span>
    </button>
  );

  return (
    <>
      <header
        className="md:hidden sticky top-0 z-30 bg-white/95 dark:bg-gray-900/95 text-gray-800 dark:text-gray-100 border-b border-gray-200 dark:border-gray-800 backdrop-blur-md shadow-sm pt-safe"
        dir="rtl"
      >
        <div className="flex items-center px-1 h-[52px]">
          <button
            onClick={p.onOpenIndex}
            aria-label={`${p.title}، فہرست کھولیں`}
            className="flex-1 min-w-0 h-11 px-2 flex items-center gap-1 rounded-xl text-right active:bg-gray-200 dark:active:bg-gray-700"
          >
            <span className="min-w-0">
              <span className="block font-quran font-bold text-base leading-5 truncate">{p.title}</span>
              <span className="block text-xs leading-4 text-gray-600 dark:text-gray-300 truncate">پارہ {p.juzNumber}</span>
            </span>
            <ChevronDown size={16} className="shrink-0 text-emerald-700 dark:text-emerald-400" />
          </button>

          <div className="flex items-center shrink-0 rounded-xl bg-gray-100 dark:bg-gray-800">
            <button onClick={p.onPrev} disabled={p.page <= 1} aria-label="پچھلا صفحہ" className={`${icon} disabled:opacity-30`}>
              <ChevronRight size={22} />
            </button>
            <button
              onClick={p.onOpenPageJump}
              aria-label={`صفحہ ${p.page}، دوسرے صفحے پر جائیں`}
              className="h-11 min-w-[44px] px-1 text-base font-bold tabular-nums underline decoration-dotted underline-offset-4"
            >
              {p.page}
            </button>
            <button onClick={p.onNext} disabled={p.page >= 604} aria-label="اگلا صفحہ" className={`${icon} disabled:opacity-30`}>
              <ChevronLeft size={22} />
            </button>
          </div>

          <button
            onClick={p.onToggleBookmark}
            aria-pressed={p.isBookmarked}
            aria-label={p.isBookmarked ? 'بک مارک ختم کریں' : 'بک مارک محفوظ کریں'}
            className={`${icon} ${p.isBookmarked ? 'text-rose-600' : ''}`}
          >
            <Bookmark size={21} fill={p.isBookmarked ? 'currentColor' : 'none'} />
          </button>
          <button onClick={() => setMenu(true)} aria-label="مزید اختیارات" className={icon}>
            <MoreVertical size={21} />
          </button>
        </div>
      </header>

      {menu && (
        <div
          className="md:hidden m-sheet fixed inset-0 z-50 flex items-end bg-black/60 animate-fade-in"
          dir="rtl"
          onClick={(e) => e.target === e.currentTarget && close()}
        >
          <div role="dialog" aria-label="مزید اختیارات" className="m-panel w-full bg-white dark:bg-gray-900 overflow-y-auto">
            <div className="p-3 pb-5">
              <div className="flex items-center justify-between pr-2">
                <h3 className="font-bold text-base text-gray-900 dark:text-gray-100">صفحہ {p.page}</h3>
                <button onClick={close} aria-label="بند کریں" className="m-close text-gray-600 dark:text-gray-300">
                  <X size={20} />
                </button>
              </div>

              <div className="flex items-center justify-between px-4 min-h-[60px] text-sm font-semibold text-gray-800 dark:text-gray-100">
                <span>لکھائی کا سائز</span>
                <div className="flex items-center gap-1 rounded-xl bg-gray-100 dark:bg-gray-800">
                  <button onClick={() => p.onZoom(p.zoom - 0.25)} disabled={p.zoom <= 1} aria-label="چھوٹا کریں" className={`${icon} disabled:opacity-30`}>
                    <Minus size={20} />
                  </button>
                  <button onClick={() => p.onZoom(1)} aria-label="اصل سائز" className="h-11 min-w-[56px] tabular-nums">
                    {Math.round(p.zoom * 100)}%
                  </button>
                  <button onClick={() => p.onZoom(p.zoom + 0.25)} disabled={p.zoom >= 2.25} aria-label="بڑا کریں" className={`${icon} disabled:opacity-30`}>
                    <Plus size={20} />
                  </button>
                </div>
              </div>
              {item(Maximize2, 'صرف قرآن کا صفحہ دیکھیں', p.onFullPage)}
              {item(Hash, 'صفحہ نمبر پر جائیں', p.onOpenPageJump)}
              {item(BarChart2, 'صفحے کی تفصیلات اور گنتی', p.onOpenDetails)}
              {item(Palette, 'رنگوں اور تجوید کی گائیڈ', p.onOpenTajweed)}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

const TIP = 'quran_reader_tip_seen';

/** Shown once: how to use the page. */
export const ReaderTip: React.FC = () => {
  const [show, setShow] = useState(false);
  useEffect(() => {
    try {
      setShow(localStorage.getItem(TIP) !== '1');
    } catch {}
  }, []);
  if (!show) return null;
  return (
    <div className="md:hidden fixed inset-x-3 bottom-24 z-40" dir="rtl">
      <div role="status" className="p-4 rounded-2xl bg-emerald-900 text-white shadow-xl border border-emerald-700">
        <ul className="text-sm leading-7 list-disc pr-5">
          <li>کسی بھی لفظ کو دبائیں، اس کا ترجمہ اور تفصیل کھل جائے گی۔</li>
          <li>اگلے صفحے کے لیے انگلی دائیں طرف پھیریں، جیسے مصحف کا ورق پلٹتے ہیں۔</li>
        </ul>
        <button
          onClick={() => {
            setShow(false);
            try {
              localStorage.setItem(TIP, '1');
            } catch {}
          }}
          className="mt-3 w-full h-11 rounded-xl bg-gold-200 text-emerald-950 text-sm font-bold"
        >
          ٹھیک ہے
        </button>
      </div>
    </div>
  );
};
