import React, { useState, useEffect, useRef } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Bookmark as BookmarkIcon,
  Compass,
  Palette,
  Eye,
  Maximize2,
  Minimize2,
  BookOpen,
  BarChart2,
  Search
} from 'lucide-react';
import { QuranDataService } from '../database/quranDataService';
import { PageStatisticsPanel } from './PageStatisticsPanel';
import { WordDetailsModal } from './WordDetailsModal';
import { TajweedLegendModal } from './TajweedLegendModal';
import { NavigationModal } from './NavigationModal';
import { PageDetailsModal } from './PageDetailsModal';
import { DesktopSidebar } from './DesktopSidebar';
import { QuranPage } from './QuranPage';
import { MobileReaderBar, ReaderTip } from './MobileReaderBar';
import { useBackToClose } from '../services/backStack';
import { preloadPageFont } from '../services/mushafFont';
import { QuranPageData, QuranWordData, PageStatistics, Bookmark, AppSettings } from '../types/quran';

interface QuranReaderProps {
  currentPage: number;
  onPageChange: (newPage: number) => void;
  theme: 'light' | 'warm-paper' | 'dark' | 'emerald';
  showStatisticsSetting: boolean;
  onOpenSearch?: () => void;
  settings?: AppSettings;
  /** Full-page reading: the app hides its own bars too */
  onFullPageChange?: (full: boolean) => void;
}

export const QuranReader: React.FC<QuranReaderProps> = ({
  currentPage,
  onPageChange,
  theme,
  showStatisticsSetting,
  onOpenSearch,
  settings: propSettings,
  onFullPageChange,
}) => {
  const settings = propSettings || QuranDataService.getSettings();
  const [zoom, setZoom] = useState<number>(1);
  const [distractionFree, setDistractionFree] = useState<boolean>(false);
  const [isBookmarked, setIsBookmarked] = useState<boolean>(false);
  const [showStatisticsPanel, setShowStatisticsPanel] = useState<boolean>(false);
  const [selectedWord, setSelectedWord] = useState<QuranWordData | null>(null);
  const [isTajweedModalOpen, setIsTajweedModalOpen] = useState<boolean>(false);
  const [isNavModalOpen, setIsNavModalOpen] = useState<boolean>(false);
  const [navTab, setNavTab] = useState<'surahs' | 'page'>('surahs');
  const [isPageDetailsModalOpen, setIsPageDetailsModalOpen] = useState<boolean>(false);
  
  // Desktop Layout States: View Mode & Sidebar
  const [viewMode, setViewMode] = useState<'single' | 'dual'>(() => {
    try {
      const saved = localStorage.getItem('quran_view_mode');
      if (saved === 'dual' || saved === 'single') return saved;
      return typeof window !== 'undefined' && window.innerWidth >= 1200 ? 'dual' : 'single';
    } catch {
      return 'single';
    }
  });
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(false);
  const [detailsPageNumber, setDetailsPageNumber] = useState<number>(currentPage);

  // Determine Pair of Pages for Desktop Dual-Page Mode 
  // Page 1 is introductory cover. For pages 2-604:
  // Even pages (2, 4, 6...) are Right-Hand pages in Arabic RTL
  // Odd pages (3, 5, 7...) are Left-Hand pages in Arabic RTL
  const rightPageNumber = currentPage === 1 ? 1 : (currentPage % 2 === 0 ? currentPage : currentPage - 1);
  const leftPageNumber = currentPage === 1 ? null : (rightPageNumber + 1 <= 604 ? rightPageNumber + 1 : null);

  // Digital Quran state for Right and Left pages
  const [pageData, setPageData] = useState<QuranPageData | null>(null);
  const [leftPageData, setLeftPageData] = useState<QuranPageData | null>(null);
  const [statistics, setStatistics] = useState<PageStatistics | null>(null);
  const [leftStatistics, setLeftStatistics] = useState<PageStatistics | null>(null);
  const [modalStatistics, setModalStatistics] = useState<PageStatistics | null>(null);
  const [loadingPage, setLoadingPage] = useState<boolean>(true);
  
  // Sync statistics specifically for detailsPageNumber when PageDetailsModal is open
  useEffect(() => {
    if (isPageDetailsModalOpen && detailsPageNumber) {
      QuranDataService.getPageStatistics(detailsPageNumber).then((stats) => {
        setModalStatistics(stats);
      }).catch((err) => {
        console.error('Error fetching modal page stats:', err);
      });
    }
  }, [isPageDetailsModalOpen, detailsPageNumber]);

  const containerRef = useRef<HTMLDivElement>(null);
  const swipeOk = useRef<boolean>(false);

  useBackToClose(distractionFree, () => setDistractionFree(false));
  useEffect(() => {
    onFullPageChange?.(distractionFree);
    return () => onFullPageChange?.(false);
  }, [distractionFree]);

  // A new page starts from its first line
  useEffect(() => {
    window.scrollTo(0, 0);
    if (containerRef.current) containerRef.current.scrollLeft = 0;
  }, [currentPage]);

  const openNav = (tab: 'surahs' | 'page') => {
    setNavTab(tab);
    setIsNavModalOpen(true);
  };

  const touchStartX = useRef<number>(0);
  const touchStartY = useRef<number>(0);

  const activePageForSurah = viewMode === 'dual' ? rightPageNumber : currentPage;
  const surah = QuranDataService.getSurahForPage(activePageForSurah);
  const leftSurah = leftPageNumber ? QuranDataService.getSurahForPage(leftPageNumber) : null;
  const juz = QuranDataService.getJuzForPage(activePageForSurah);
  const leftJuz = leftPageNumber ? QuranDataService.getJuzForPage(leftPageNumber) : null;

  // Load Digital Page Data and Page Statistics whenever page or viewMode changes
  useEffect(() => {
    let isCancelled = false;
    setLoadingPage(true);

    setIsBookmarked(QuranDataService.isPageBookmarked(currentPage));
    QuranDataService.saveReadingProgress(currentPage);

    // 1. Fetch Primary / Right Page Data & Stats
    const activeRightPage = viewMode === 'dual' ? rightPageNumber : currentPage;
    QuranDataService.getPageData(activeRightPage)
      .then((data) => {
        if (!isCancelled) {
          setPageData(data);
          setLoadingPage(false);
        }
      })
      .catch((err) => {
        console.error('Error fetching right page data:', err);
        if (!isCancelled) setLoadingPage(false);
      });

    QuranDataService.getPageStatistics(activeRightPage)
      .then((stats) => {
        if (!isCancelled) {
          setStatistics(stats);
        }
      })
      .catch((err) => {
        console.error('Error fetching right page stats:', err);
      });

    // 2. If Dual Mode, fetch Left Page Data & Stats
    if (viewMode === 'dual' && leftPageNumber) {
      QuranDataService.getPageData(leftPageNumber)
        .then((data) => {
          if (!isCancelled) {
            setLeftPageData(data);
          }
        })
        .catch((err) => {
          console.error('Error fetching left page data:', err);
        });

      QuranDataService.getPageStatistics(leftPageNumber)
        .then((stats) => {
          if (!isCancelled) {
            setLeftStatistics(stats);
          }
        })
        .catch((err) => {
          console.error('Error fetching left page stats:', err);
        });
    } else {
      setLeftPageData(null);
      setLeftStatistics(null);
    }

    // Preload next and previous pages for instant transitions
    for (const p of [currentPage + 1, currentPage + 2, currentPage + 3, currentPage - 1, currentPage - 2]) {
      if (p >= 1 && p <= 604) {
        QuranDataService.getPageData(p).catch(() => {});
        preloadPageFont(p);
      }
    }

    return () => {
      isCancelled = true;
    };
  }, [currentPage, viewMode, rightPageNumber, leftPageNumber]);

  const goToNextPage = () => {
    if (viewMode === 'dual' && currentPage >= 2) {
      const next = rightPageNumber + 2;
      if (next <= 604) {
        onPageChange(next);
      }
    } else {
      if (currentPage < 604) {
        onPageChange(currentPage + 1);
      }
    }
  };

  const goToPrevPage = () => {
    if (viewMode === 'dual' && currentPage >= 2) {
      if (rightPageNumber <= 2) {
        onPageChange(1);
      } else {
        onPageChange(Math.max(2, rightPageNumber - 2));
      }
    } else {
      if (currentPage > 1) {
        onPageChange(currentPage - 1);
      }
    }
  };

  // Enhanced Desktop Keyboard Navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't intercept if user is typing in search or jump input
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      // In Arabic RTL: Left arrow = Next page, Right arrow = Previous page
      if (e.key === 'ArrowLeft' || e.key === 'PageDown') {
        goToNextPage();
      } else if (e.key === 'ArrowRight' || e.key === 'PageUp') {
        goToPrevPage();
      } else if (e.key === '1') {
        setViewMode('single');
        try { localStorage.setItem('quran_view_mode', 'single'); } catch {}
      } else if (e.key === '2') {
        setViewMode('dual');
        try { localStorage.setItem('quran_view_mode', 'dual'); } catch {}
      } else if (e.key.toLowerCase() === 'd') {
        setDetailsPageNumber(currentPage);
        setIsPageDetailsModalOpen(true);
      } else if (e.key.toLowerCase() === 't') {
        setIsTajweedModalOpen(true);
      } else if (e.key.toLowerCase() === 'b') {
        handleToggleBookmark();
      } else if (e.key.toLowerCase() === 'f' || (e.ctrlKey && e.key.toLowerCase() === 'k')) {
        e.preventDefault();
        onOpenSearch?.();
      } else if (e.key.toLowerCase() === 's') {
        setIsSidebarOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setDistractionFree(false);
        setZoom(1);
        setIsSidebarOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentPage, viewMode, rightPageNumber, leftPageNumber]);

  const handleToggleBookmark = () => {
    const newState = QuranDataService.toggleBookmark(currentPage);
    setIsBookmarked(newState);
  };

  const toggleViewMode = () => {
    const next = viewMode === 'single' ? 'dual' : 'single';
    setViewMode(next);
    try {
      localStorage.setItem('quran_view_mode', next);
    } catch {}
  };

  // Zoom controls
  const handleZoomIn = (e: React.MouseEvent) => {
    e.stopPropagation();
    setZoom((prev) => Math.min(prev + 0.15, 2.2));
  };

  const handleZoomOut = (e: React.MouseEvent) => {
    e.stopPropagation();
    setZoom((prev) => Math.max(prev - 0.15, 0.85));
  };

  const handleResetZoom = (e: React.MouseEvent) => {
    e.stopPropagation();
    setZoom(1);
  };

  // Swipe like turning a leaf of a mushaf: finger to the right = next page, to the left = previous page.
  // Not while the text is enlarged (sideways movement then pans) or pinched.
  const handleTouchStart = (e: React.TouchEvent) => {
    swipeOk.current = e.touches.length === 1 && zoom <= 1 && (window.visualViewport?.scale ?? 1) < 1.05;
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!swipeOk.current || e.touches.length > 0) return;
    swipeOk.current = false;
    const moveX = e.changedTouches[0].clientX - touchStartX.current;
    const moveY = e.changedTouches[0].clientY - touchStartY.current;
    if (Math.abs(moveX) > 50 && Math.abs(moveX) > Math.abs(moveY) * 1.5) {
      if (moveX > 0) goToNextPage();
      else goToPrevPage();
    }
  };

  // Word selection handler from the mushaf page
  const handleSelectWord = (word: QuranWordData) => {
    setSelectedWord(word);
  };

  // Theme styling classes
  const themeBgClasses = {
    light: 'bg-gray-100 text-gray-900',
    'warm-paper': 'bg-[#f4eedb] text-amber-950',
    dark: 'bg-gray-950 text-gray-100',
    emerald: 'bg-[#032219] text-emerald-100',
  }[theme];

  return (
    <div
      className={`min-h-screen flex flex-col select-none transition-colors duration-300 ${themeBgClasses} ${distractionFree ? '' : 'pb-nav md:pb-0'}`}
    >
      {!distractionFree && (
        <MobileReaderBar
          title={surah?.nameArabic || ''}
          juzNumber={juz?.number}
          page={currentPage}
          zoom={zoom}
          isBookmarked={isBookmarked}
          onOpenIndex={() => openNav('surahs')}
          onOpenPageJump={() => openNav('page')}
          onNext={goToNextPage}
          onPrev={goToPrevPage}
          onToggleBookmark={handleToggleBookmark}
          onZoom={(z) => setZoom(Math.min(2.25, Math.max(1, z)))}
          onFullPage={() => setDistractionFree(true)}
          onOpenDetails={() => {
            setDetailsPageNumber(currentPage);
            setIsPageDetailsModalOpen(true);
          }}
          onOpenTajweed={() => setIsTajweedModalOpen(true)}
        />
      )}
      {!distractionFree && <ReaderTip />}

      {/* Top Header Controls (Collapsible in distraction-free mode) */}
      {!distractionFree && (
        <header className="hidden md:block sticky top-0 z-30 bg-white/95 dark:bg-gray-900/95 border-b border-gray-200/80 dark:border-gray-800/80 backdrop-blur-md px-2 sm:px-3 py-1.5 sm:py-2 shadow-sm w-full max-w-full overflow-hidden">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-1 sm:gap-2">
            {/* Left: Surah & Juz Information */}
            <button
              onClick={() => openNav('surahs')}
              className="flex items-center gap-1.5 sm:gap-2 px-1.5 sm:px-2.5 py-1 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors text-right shrink min-w-0"
            >
              <Compass size={16} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
              <div className="min-w-0">
                <div className="font-bold font-quran text-gray-900 dark:text-gray-100 text-sm sm:text-base leading-none truncate">
                  {surah ? surah.nameArabic : 'سرورق / فہرست'}
                </div>
                <div className="text-[9px] sm:text-[10px] text-gray-500 dark:text-gray-400 font-sans truncate">
                  {juz ? `پارہ ${juz.number}` : ''} • ص {currentPage}
                </div>
              </div>
            </button>

            {/* Center: Quick Zoom & Distraction Free toggles */}
            <div className="flex items-center gap-0.5 sm:gap-1 bg-gray-100 dark:bg-gray-800/80 p-0.5 sm:p-1 rounded-xl shrink-0">
              <button
                onClick={handleZoomIn}
                className="p-1 sm:p-1.5 hover:bg-white dark:hover:bg-gray-700 rounded-lg text-gray-600 dark:text-gray-300 transition-colors"
                title="زوم بڑھائیں (Zoom In)"
              >
                <ZoomIn size={15} />
              </button>
              {zoom !== 1 && (
                <button
                  onClick={handleResetZoom}
                  className="px-1 py-0.5 text-[9px] font-bold text-emerald-700 dark:text-emerald-300 bg-white dark:bg-gray-700 rounded transition-colors font-sans"
                >
                  {Math.round(zoom * 100)}%
                </button>
              )}
              <button
                onClick={handleZoomOut}
                className="p-1 sm:p-1.5 hover:bg-white dark:hover:bg-gray-700 rounded-lg text-gray-600 dark:text-gray-300 transition-colors"
                title="زوم کم کریں (Zoom Out)"
              >
                <ZoomOut size={15} />
              </button>
            </div>

            {/* Right: Actions */}
            <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
              {/* Desktop Two-Page Spread Mode Toggle (Book View) */}
              <button
                onClick={toggleViewMode}
                className={`hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  viewMode === 'dual'
                    ? 'bg-emerald-100 dark:bg-emerald-900/60 text-emerald-900 dark:text-gold-200 border border-emerald-300 dark:border-emerald-700 shadow-sm font-bold'
                    : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
                }`}
                title={viewMode === 'dual' ? 'ایک صفحہ پر سوئچ کریں' : 'دو صفحات کتابی منظر پر سوئچ کریں'}
              >
                <BookOpen size={15} className="text-emerald-700 dark:text-gold-300" />
                <span>{viewMode === 'dual' ? '۲ صفحات' : '۱ صفحہ'}</span>
              </button>

              {/* Desktop Quick Browse Sidebar Toggle */}
              <button
                onClick={() => setIsSidebarOpen((prev) => !prev)}
                className={`hidden lg:flex p-2 rounded-xl transition-colors cursor-pointer ${
                  isSidebarOpen
                    ? 'bg-emerald-100 dark:bg-emerald-900 text-emerald-900 dark:text-gold-200'
                    : 'text-gray-500 hover:text-gray-800 dark:hover:text-gray-200'
                }`}
                title="فہرست و نیویگیشن سائیڈ بار کھولیں / بند کریں"
              >
                <Compass size={18} />
              </button>

              {/* Quran Universal Search */}
              {onOpenSearch && (
                <button
                  onClick={onOpenSearch}
                  className="p-1.5 sm:p-2 text-amber-700 dark:text-gold-300 hover:bg-amber-50 dark:hover:bg-amber-950/50 rounded-xl transition-colors cursor-pointer"
                  title="قرآنی تلاش"
                >
                  <Search size={16} />
                </button>
              )}

              {/* Page Analysis Details (Tablet/Desktop) */}
              <button
                onClick={() => {
                  setDetailsPageNumber(currentPage);
                  setIsPageDetailsModalOpen(true);
                }}
                className="hidden sm:flex p-2 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 rounded-xl transition-colors"
                title="صفحہ کی تفصیلات"
              >
                <BarChart2 size={17} />
              </button>

              {/* Bookmark Toggle */}
              <button
                onClick={handleToggleBookmark}
                className={`p-1.5 sm:p-2 rounded-xl transition-colors ${
                  isBookmarked
                    ? 'text-rose-600 bg-rose-50 dark:bg-rose-950/50'
                    : 'text-gray-500 hover:text-gray-800 dark:hover:text-gray-200'
                }`}
                title={isBookmarked ? 'بک مارک ختم کریں' : 'بک مارک محفوظ کریں'}
              >
                <BookmarkIcon size={16} fill={isBookmarked ? 'currentColor' : 'none'} />
              </button>

              {/* Fullscreen / Distraction Free */}
              <button
                onClick={() => setDistractionFree(true)}
                className="p-1.5 sm:p-2 text-gray-500 hover:text-gray-800 dark:hover:text-gray-200 rounded-xl transition-colors"
                title="پورا صفحہ دیکھیں"
              >
                <Maximize2 size={16} />
              </button>
            </div>
          </div>
        </header>
      )}

      {/* Main Quran Reading Canvas Area */}
      <main
        ref={containerRef}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className={`flex-1 flex flex-col justify-center p-1 sm:p-3 md:p-4 overflow-y-hidden relative w-full max-w-full ${
          zoom > 1 ? 'items-start overflow-x-auto' : 'items-center overflow-x-hidden'
        }`}
      >
        {/* Floating Distraction-Free Exit Button */}
        {distractionFree && (
          <button
            onClick={() => setDistractionFree(false)}
            className="fixed bottom-safe md:bottom-auto md:top-4 right-4 z-40 h-11 px-4 flex items-center gap-2 text-sm font-semibold bg-black/70 hover:bg-black/80 text-white rounded-full transition-all shadow-lg animate-fade-in"
            title="کنٹرولز دکھائیں"
          >
            <Minimize2 size={18} />
            <span>واپس</span>
          </button>
        )}

        {/* Floating Page Number indicator in Distraction-free */}
        {distractionFree && (
          <div className="fixed bottom-safe md:bottom-auto md:top-4 left-4 z-40 h-11 flex items-center px-4 bg-black/70 text-white text-sm font-bold rounded-full backdrop-blur-md pointer-events-none font-sans">
            صفحہ {currentPage}
          </div>
        )}

        {/* Quran Reading Container with Zoom */}
        <div
          className="mx-auto shrink-0"
          style={{ width: `${zoom * 100}%`, maxWidth: (viewMode === 'dual' ? 1580 : 780) * zoom }}
        >
          {loadingPage ? (
            <div className="flex flex-col items-center justify-center min-h-[500px] p-8 text-gray-400 animate-pulse">
              <BookOpen size={36} className="text-emerald-600 dark:text-emerald-400 mb-3 animate-bounce" />
              <div className="text-sm font-bold text-gray-600 dark:text-gray-300">
                صفحہ {currentPage} لوڈ ہو رہا ہے...
              </div>
              <div className="text-xs text-gray-400 mt-1 font-sans">
                مصحف المدینہ النبویہ
              </div>
            </div>
          ) : pageData?.isQuranText ? (
            /* Madinah Mushaf, 15 lines */
            viewMode === 'dual' && leftPageNumber && leftPageData?.isQuranText ? (
              /* Desktop Two-Page Book Spread (Right Page + Open Spine + Left Page) */
              <div
                className="w-full flex flex-col lg:flex-row items-center lg:items-stretch justify-center gap-4 lg:gap-6"
                dir="rtl"
              >
                {/* Right Page (Earlier Page in RTL, e.g. Page 2) */}
                <div className="w-full lg:flex-1 flex flex-col" style={{ maxWidth: 600 * zoom }}>
                  <QuranPage
                    pageData={pageData}
                    pageNumber={rightPageNumber}
                    surah={surah}
                    juz={juz}
                    onSelectWord={handleSelectWord}
                    selectedWordId={selectedWord?.id}
                    onOpenPageDetails={() => {
                      setDetailsPageNumber(rightPageNumber);
                      setIsPageDetailsModalOpen(true);
                    }}
                    showThematicColors={settings.showThematicColors ?? true}
                    showTajweedColors={settings.showTajweedColors ?? true}
                    showMarginalVocabulary={settings.showMarginalVocabulary ?? true}
                    isDualMode={true}
                    zoom={zoom}
                  />
                </div>

                {/* Islamic Open Spine Center Crease Divider */}
                {leftPageNumber && (
                  <div className="hidden lg:flex flex-col items-center justify-center self-stretch py-6 select-none opacity-40">
                    <div className="w-0.5 h-full bg-gradient-to-b from-transparent via-gold-500 to-transparent"></div>
                  </div>
                )}

                {/* Left Page (Next Page in RTL, e.g. Page 3) */}
                {leftPageNumber && (
                  <div className="w-full lg:flex-1 flex flex-col" style={{ maxWidth: 600 * zoom }}>
                    <QuranPage
                      pageData={leftPageData}
                      pageNumber={leftPageNumber}
                      surah={leftSurah}
                      juz={leftJuz}
                      onSelectWord={handleSelectWord}
                      selectedWordId={selectedWord?.id}
                      onOpenPageDetails={() => {
                        setDetailsPageNumber(leftPageNumber);
                        setIsPageDetailsModalOpen(true);
                      }}
                      showThematicColors={settings.showThematicColors ?? true}
                      showTajweedColors={settings.showTajweedColors ?? true}
                      showMarginalVocabulary={settings.showMarginalVocabulary ?? true}
                      isDualMode={true}
                    zoom={zoom}
                    />
                  </div>
                )}
              </div>
            ) : (
              /* Single Page Mode (Mobile, Tablet, or User Chosen Single View) */
              <QuranPage
                pageData={pageData}
                pageNumber={currentPage}
                surah={surah}
                juz={juz}
                onSelectWord={handleSelectWord}
                selectedWordId={selectedWord?.id}
                onOpenPageDetails={() => {
                  setDetailsPageNumber(currentPage);
                  setIsPageDetailsModalOpen(true);
                }}
                showThematicColors={settings.showThematicColors ?? true}
                showTajweedColors={settings.showTajweedColors ?? true}
                showMarginalVocabulary={settings.showMarginalVocabulary ?? true}
                isDualMode={false}
                zoom={zoom}
                bare={distractionFree}
              />
            )
          ) : (
            <div className="p-12 text-center text-sm text-gray-500">صفحہ {currentPage} لوڈ نہیں ہو سکا۔</div>
          )}
        </div>
      </main>

      {/* Page Statistics Drawer */}
      {!distractionFree && (showStatisticsSetting || showStatisticsPanel) && statistics && (
        <div className="md:sticky md:bottom-0 z-30">
          <PageStatisticsPanel
            statistics={statistics}
            isOpen={showStatisticsPanel}
            onToggle={() => setShowStatisticsPanel((prev) => !prev)}
            pageNumber={currentPage}
          />
        </div>
      )}

      {/* Word Details Modal Popup */}
      <WordDetailsModal
        word={selectedWord}
        onClose={() => setSelectedWord(null)}
        onJumpToOccurrence={(page) => onPageChange(page)}
      />

      {/* Full Page Details Modal (Zabar, Zer, Pesh, Heavy Letters, Qalqalah, etc.) */}
      <PageDetailsModal
        isOpen={isPageDetailsModalOpen}
        onClose={() => setIsPageDetailsModalOpen(false)}
        statistics={
          modalStatistics?.pageNumber === detailsPageNumber
            ? modalStatistics
            : (detailsPageNumber === rightPageNumber ? statistics : (detailsPageNumber === leftPageNumber ? leftStatistics : (statistics || modalStatistics)))
        }
        pageNumber={detailsPageNumber}
        surah={QuranDataService.getSurahForPage(detailsPageNumber)}
        juz={QuranDataService.getJuzForPage(detailsPageNumber)}
      />

      {/* Tajweed Legend Modal */}
      <TajweedLegendModal
        isOpen={isTajweedModalOpen}
        onClose={() => setIsTajweedModalOpen(false)}
      />

      {/* Navigation Modal (Surahs, Paras, Page Jump) */}
      <NavigationModal
        isOpen={isNavModalOpen}
        onClose={() => setIsNavModalOpen(false)}
        onSelectPage={(p) => onPageChange(p)}
        initialTab={navTab}
        currentPage={currentPage}
      />

      {/* Desktop Quick Browse Sidebar (Surahs, Paras, Bookmarks) */}
      <DesktopSidebar
        isOpen={isSidebarOpen}
        onToggle={() => setIsSidebarOpen((prev) => !prev)}
        currentPage={currentPage}
        onSelectPage={(p) => {
          onPageChange(p);
          if (typeof window !== 'undefined' && window.innerWidth < 1280) {
            setIsSidebarOpen(false);
          }
        }}
        bookmarks={QuranDataService.getBookmarks()}
      />
    </div>
  );
};
