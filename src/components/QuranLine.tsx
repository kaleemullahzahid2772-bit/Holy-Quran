import React from 'react';
import { QuranLineData, QuranWordData } from '../types/quran';
import { QuranWord, toArabicNumerals } from './QuranWord';
import { THEMATIC_SUBJECTS } from '../data/quranThematicData';
import { BASMALA_FONT } from '../services/mushafFont';

interface QuranLineProps {
  line: QuranLineData;
  onSelectWord: (word: QuranWordData) => void;
  selectedWordId?: number;
  showThematicColors?: boolean;
  useGlyph?: boolean;
}

/** Widest normal line of the Madinah Mushaf, in em. Lines are never re-wrapped. */
const FULL_LINE_EM = 15.9;

export const QuranLine: React.FC<QuranLineProps> = React.memo(({
  line,
  onSelectWord,
  selectedWordId,
  showThematicColors = true,
  useGlyph = true,
}) => {
  if (line.isHeader && line.headerType === 'surah_title') {
    return (
      <div className="mushaf-line">
        <div className="mushaf-surah-banner">
          <span className="mushaf-surah-meta">{line.revelationType === 'Madani' ? 'مَدَنِيَّة' : 'مَكِّيَّة'}</span>
          <span className="mushaf-surah-name">سُورَةُ {line.surahName}</span>
          <span className="mushaf-surah-meta">آيَاتُهَا <span className="mushaf-num">{toArabicNumerals(line.totalAyahs || 0)}</span></span>
        </div>
      </div>
    );
  }

  if (line.isHeader && line.headerType === 'bismillah') {
    return (
      <div className="mushaf-line is-centered" role="img" aria-label="بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ">
        {useGlyph && line.glyph ? (
          <span className="mushaf-basmala" style={{ fontFamily: BASMALA_FONT }}>{line.glyph}</span>
        ) : (
          <span>بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ</span>
        )}
      </div>
    );
  }

  const words = line.words || [];
  const subjectOf = (w: QuranWordData) => w.subjectId || line.subjectId;
  const single = words.every((w) => subjectOf(w) === (words[0] && subjectOf(words[0])));
  const colorOf = (id?: string) =>
    showThematicColors && id ? THEMATIC_SUBJECTS[id as keyof typeof THEMATIC_SUBJECTS]?.colorLight : undefined;
  const lineColor = single && words[0] ? colorOf(subjectOf(words[0])) : undefined;

  const style: React.CSSProperties = {};
  if (lineColor) (style as any)['--subject'] = lineColor;
  // A handful of lines are set slightly wider than the measure
  if (useGlyph && line.width && line.width > FULL_LINE_EM) {
    style.fontSize = `${FULL_LINE_EM / line.width}em`;
    style.height = `calc(var(--mushaf-row) * ${line.width / FULL_LINE_EM})`;
  }

  return (
    <div
      className={`mushaf-line ${line.centered ? 'is-centered' : ''} ${lineColor || (showThematicColors && !single) ? 'has-theme' : ''}`}
      style={style}
    >
      {words.map((word) => (
        <QuranWord
          key={word.id}
          word={word}
          onSelectWord={onSelectWord}
          isSelected={word.id === selectedWordId}
          themeBackground={single ? undefined : colorOf(subjectOf(word))}
          useGlyph={useGlyph}
        />
      ))}
    </div>
  );
});

QuranLine.displayName = 'QuranLine';
