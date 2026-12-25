import React, { useState, useMemo } from 'react';
import { BarChart2 } from 'lucide-react';
import { QuranPageData, QuranWordData, Surah, Juz } from '../types/quran';
import { QuranLine } from './QuranLine';
import { QuranMarginalPanel } from './QuranMarginalPanel';
import { QuranDataService } from '../database/quranDataService';
import { THEMATIC_SUBJECTS } from '../data/quranThematicData';
import { toArabicNumerals } from './QuranWord';
import { pageFontFamily, useMushafFont } from '../services/mushafFont';

interface QuranPageProps {
  pageData: QuranPageData;
  pageNumber: number;
  surah: Surah | null;
  juz: Juz | null;
  onSelectWord: (word: QuranWordData) => void;
  selectedWordId?: number;
  onOpenPageDetails?: () => void;
  showThematicColors?: boolean;
  showTajweedColors?: boolean;
  showMarginalVocabulary?: boolean;
  isDualMode?: boolean;
  /** Only the mushaf page itself */
  bare?: boolean;
  /** 1 = fits the screen; larger values widen the page */
  zoom?: number;
}

export const QuranPage: React.FC<QuranPageProps> = React.memo(({
  pageData,
  pageNumber,
  surah: propSurah,
  juz: propJuz,
  onSelectWord,
  selectedWordId,
  onOpenPageDetails,
  showThematicColors = true,
  showMarginalVocabulary = true,
  isDualMode = false,
  zoom = 1,
  bare = false,
}) => {
  const [isMobileVocabOpen, setIsMobileVocabOpen] = useState(false);
  const fontState = useMushafFont(pageData?.pageNumber ?? pageNumber);

  // Derive verified Surah and Juz for this exact page
  const resolvedSurah = useMemo(() => {
    // 1. Check if lines on this page explicitly declare a surah title or word surah
    if (pageData?.lines) {
      for (const line of pageData.lines) {
        if (line.isHeader && line.headerType === 'surah_title' && line.surahName) {
          const s = QuranDataService.getSurahForPage(pageNumber);
          if (s) return s;
        }
        for (const w of (line.words || [])) {
          if (w.surah) {
            const s = QuranDataService.getSurahForPage(pageNumber);
            if (s) return s;
          }
        }
      }
    }
    return propSurah || QuranDataService.getSurahForPage(pageNumber);
  }, [pageData, pageNumber, propSurah]);

  const resolvedJuz = useMemo(() => {
    return propJuz || QuranDataService.getJuzForPage(pageNumber);
  }, [pageNumber, propJuz]);

  // Page Thematic Data (subjects & vocabulary)
  const pageThematic = QuranDataService.getPageThematicData(pageNumber);
  const subjects = pageThematic?.subjects || [];
  const vocabulary = pageThematic?.vocabulary || [];

  // Convert page number to Eastern Arabic numerals (e.g. 3 -> ۳)
  const pageNumberArabic = toArabicNumerals(pageNumber);

  // In RTL Arabic books, odd pages are left-hand pages and even pages are right-hand pages
  const isOddPage = pageNumber % 2 !== 0;

  return (
    <div className="w-full flex justify-center items-start gap-3 lg:gap-5 mx-auto my-1 sm:my-2 px-0.5 sm:px-2">
      {/* On desktop single-page view, place vocabulary panel on the outer margin */}
      {!isDualMode && isOddPage && showMarginalVocabulary && vocabulary.length > 0 && (
        <div className="hidden xl:block order-1">
          <QuranMarginalPanel
            vocabulary={vocabulary}
            pageNumber={pageNumber}
          />
        </div>
      )}

      {/* Madinah Mushaf page */}
      <div style={{ maxWidth: (isDualMode ? 600 : 640) * zoom }}
        className={`w-full flex flex-col select-none animate-fade-in box-border order-2 min-w-0`}>
        <article className="mushaf-frame" dir="rtl" aria-label={`صفحہ ${pageNumber}`}>
          <div className="mushaf-frame-inner">
            <div className="mushaf-text">
              <div className="mushaf-running pb-1">
                <span>{resolvedJuz && <>الجُزْءُ <span className="mushaf-num">{toArabicNumerals(resolvedJuz.number)}</span></>}</span>
                <span>{resolvedSurah ? `سُورَةُ ${resolvedSurah.nameArabic}` : ''}</span>
              </div>

              <div
                className="mushaf-lines"
                style={{
                  fontFamily:
                    fontState === 'ready' ? pageFontFamily(pageData.pageNumber) : "'KFGQPC HAFS Uthmanic Script', serif",
                  visibility: fontState === 'loading' ? 'hidden' : 'visible',
                }}
              >
                {(pageData?.lines || []).map((line) => (
                  <QuranLine
                    key={line.lineNumber}
                    line={line}
                    onSelectWord={onSelectWord}
                    selectedWordId={selectedWordId}
                    showThematicColors={showThematicColors}
                    useGlyph={fontState !== 'failed'}
                  />
                ))}
              </div>

              <div className="mushaf-running justify-center pt-1" style={{ justifyContent: 'center' }}>
                <span className="mushaf-num">{pageNumberArabic}</span>
              </div>
            </div>
          </div>
        </article>

        {/* Subjects of this page and the details button, outside the mushaf text */}
        {!bare && <div className="flex items-center gap-2 mt-2 px-1" dir="rtl">
          <div className="flex-1 min-w-0">
            {showThematicColors && subjects.length > 0 && (
                <div className="w-full flex flex-col sm:flex-row items-stretch sm:items-center gap-1 sm:gap-2" dir="rtl">
                  {/* Ornate Emblem Badge */}
                  <div className="px-2 py-0.5 rounded-lg bg-gradient-to-r from-[#d4af37]/20 via-[#c59d43]/30 to-[#d4af37]/20 border border-[#c59d43]/60 flex items-center justify-center shrink-0 shadow-2xs">
                    <span className="font-mushaf font-bold text-[10px] sm:text-xs text-[#3b2a06] dark:text-gold-200 tracking-wider">
                      التَّفْصِيلُ المَوْضُوعِيُّ
                    </span>
                  </div>

                  {/* Thematic Subject Swatches */}
                  <div className="flex-1 flex flex-col gap-0.5">
                    {subjects.slice(0, 2).map((s, idx) => {
                      const theme = THEMATIC_SUBJECTS[s.subjectId];
                      return (
                        <div
                          key={idx}
                          style={{
                            backgroundColor: theme?.colorLight,
                            borderColor: theme?.colorBorderLight,
                          }}
                          className="flex items-center justify-between px-2 py-0.5 rounded border text-gray-900 dark:text-gray-100 shadow-2xs transition-colors dark:bg-opacity-25"
                        >
                          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                            <span
                              style={{ backgroundColor: theme?.badgeBg }}
                              className="w-3.5 h-3.5 rounded text-white font-sans text-[9px] font-bold flex items-center justify-center shadow-xs shrink-0"
                            >
                              {idx + 1}
                            </span>
                            <span className="font-mushaf font-bold text-[10px] sm:text-xs text-[#111827] truncate">
                              {s.titleArabic}
                            </span>
                            <span className="hidden lg:inline text-[9px] sm:text-[10px] text-gray-600 font-sans truncate">
                              ({s.titleUrdu})
                            </span>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <span className="px-1.5 py-0.2 rounded bg-white/80 text-[9px] sm:text-[10px] font-bold font-mushaf text-[#2b2b2b] border border-gold-400/30 whitespace-nowrap">
                              الآيات <span className="mushaf-num">{toArabicNumerals(s.fromAyah)}{s.fromAyah !== s.toAyah ? `–${toArabicNumerals(s.toAyah)}` : ''}</span>
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
            )}
          </div>
          {onOpenPageDetails && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenPageDetails();
                  }}
                  className="flex items-center gap-1 sm:gap-1.5 px-3 min-h-[44px] sm:min-h-0 sm:py-1 bg-gradient-to-r from-[#8f6a26] to-[#7d561e] hover:from-[#996d2a] hover:to-[#7d561e] text-white rounded-full text-[10px] font-bold shadow-xs transition-all hover:scale-105 active:scale-95 border border-gold-400/50 cursor-pointer"
                  title={`صفحہ ${pageNumber} کے اعداد و شمار اور موضوعات`}
                >
                  <BarChart2 size={11} className="text-gold-200" />
                  <span>تفصیلات</span>
                </button>
          )}
        </div>}

        {/* Mobile / Tablet Marginal Vocabulary Collapsible Sheet */}
        {!bare && showMarginalVocabulary && vocabulary.length > 0 && (
          <div className={isDualMode ? '' : 'xl:hidden'}>
          <QuranMarginalPanel
            vocabulary={vocabulary}
            pageNumber={pageNumber}
            isOpenMobile={isMobileVocabOpen}
            onToggleMobile={() => setIsMobileVocabOpen(prev => !prev)}
          />
          </div>
        )}
      </div>

      {/* On desktop single-page view, place vocabulary panel on the outer margin for even pages */}
      {!isDualMode && !isOddPage && showMarginalVocabulary && vocabulary.length > 0 && (
        <div className="hidden xl:block order-3">
          <QuranMarginalPanel
            vocabulary={vocabulary}
            pageNumber={pageNumber}
          />
        </div>
      )}
    </div>
  );
});

QuranPage.displayName = 'QuranPage';
