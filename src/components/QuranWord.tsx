import React from 'react';
import { QuranWordData } from '../types/quran';

interface QuranWordProps {
  word: QuranWordData;
  onSelectWord: (word: QuranWordData) => void;
  isSelected?: boolean;
  themeBackground?: string;
  /** Plain Unicode text is shown only if the page font could not be loaded */
  useGlyph?: boolean;
}

const EASTERN_ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

export function toArabicNumerals(num: number | string): string {
  const nStr = String(num).replace(/[^0-9]/g, '');
  if (!nStr) return String(num).replace(/[۝\s]/g, '').trim();
  return nStr.split('').map(d => EASTERN_ARABIC_DIGITS[parseInt(d, 10)] ?? d).join('');
}

/**
 * One word of the Madinah Mushaf, drawn with its own glyph from the page font.
 * Clicking it opens the full word details.
 */
export const QuranWord: React.FC<QuranWordProps> = React.memo(({
  word,
  onSelectWord,
  isSelected = false,
  themeBackground,
  useGlyph = true,
}) => {
  const background = themeBackground ? ({ '--subject': themeBackground } as React.CSSProperties) : undefined;
  const tint = themeBackground ? 'is-tinted' : '';

  if (word.isAyahMarker) {
    return (
      <span className={`mushaf-ayah ${tint}`} style={background} role="img" aria-label={`آية ${toArabicNumerals(word.ayah)}`}>
        {useGlyph && word.glyph ? word.glyph : `۝${toArabicNumerals(word.ayah)}`}
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onSelectWord(word);
      }}
      style={background}
      className={`mushaf-word ${tint} ${isSelected ? 'is-selected' : ''}`}
      aria-label={word.text}
    >
      {useGlyph && word.glyph ? word.glyph : word.text}
    </button>
  );
});

QuranWord.displayName = 'QuranWord';
