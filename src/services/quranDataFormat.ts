/**
 * The page and word-index files are stored compactly (see public/data).
 * These functions turn them back into the full objects used by the app.
 */
import { QuranPageData, QuranWordData, WordOccurrenceResult } from '../types/quran';
import { SURAHS_DATA } from '../data/surahsData';

const RULES = ["ghunnah", "ham_wasl", "idgham_ghunnah", "idgham_mutajanisayn", "idgham_mutaqaribayn", "idgham_shafawi", "idgham_wo_ghunnah", "ikhafa", "ikhafa_shafawi", "iqlab", "laam_shamsiyah", "madda_necessary", "madda_normal", "madda_obligatory", "madda_permissible", "qalaqah", "slnt", "tafkhim", "tarqiq"];
const DIACRITICS = ["letters", "fatha", "kasra", "damma", "fathatan", "kasratan", "dammatan", "sukoon", "shaddah", "maddah", "standingFatha", "standingKasra", "invertedDamma", "heavyLetters", "qalqalah"] as const;

const surahName = (n: number) => SURAHS_DATA[n - 1].nameArabic;
const digits = new Intl.NumberFormat('ar-EG', { useGrouping: false });

function tajweedLabel(rules: string[]): string {
  if (rules.length === 0) return 'عام تلفظ (Normal)';
  const has = (r: string) => rules.includes(r);
  const labels: string[] = [];
  if (rules.some((r) => r.startsWith('madda_'))) labels.push('مد (Madd)');
  if (has('ghunnah')) labels.push('غنہ (Ghunnah)');
  if (has('qalaqah')) labels.push('قلقلہ (Qalqalah)');
  if (rules.some((r) => r.startsWith('idgham_'))) labels.push('ادغام (Idgham)');
  if (has('tafkhim')) labels.push('تفخیم / پر (Heavy Letter)');
  if (has('ikhafa') || has('ikhafa_shafawi')) labels.push('اخفاء (Ikhfa)');
  return labels.join(' + ') || 'تجوید';
}

export function expandPage(raw: any): QuranPageData {
  return {
    pageNumber: raw.p,
    isQuranText: true,
    lines: raw.l.map(({ n, h, w, ...line }: any) => ({
      ...line,
      lineNumber: n,
      isHeader: !!h,
      words: w.map((c: any[]): QuranWordData => {
        const [id, surah, ayah, position, subject, glyph, text, textClean, rules, counts] = c;
        const marker = text === undefined;
        const ruleNames = [...(rules || '')].map((ch) => RULES[parseInt(ch, 36)]);
        const [subjectId, subjectTitleArabic, subjectTitleUrdu] = raw.s[subject];
        const markerText = `۝${digits.format(ayah)}`;
        const word: any = {
          id, surah, surahName: surahName(surah), ayah, position,
          text: marker ? markerText : text,
          textClean: marker ? String(ayah) : textClean,
          characters: [],
          rules: ruleNames,
          tajweedSummary: marker ? 'علامة الآية' : tajweedLabel(ruleNames),
          diacritics: Object.fromEntries(DIACRITICS.map((k, i) => [k, parseInt(counts?.[i] || '0', 36)])),
          page: raw.p, line: n, glyph, subjectId, subjectTitleArabic, subjectTitleUrdu,
        };
        if (marker) {
          word.isAyahMarker = true;
          word.markerText = markerText;
        }
        return word;
      }),
    })),
  };
}

export function expandOccurrences(raw: Record<string, [string, number[]]>): Record<string, WordOccurrenceResult> {
  const out: Record<string, WordOccurrenceResult> = {};
  for (const [cleanWord, [sampleText, n]] of Object.entries(raw)) {
    const occurrences = [];
    for (let i = 0; i < n.length; i += 5) {
      occurrences.push({ surah: n[i], surahName: surahName(n[i]), ayah: n[i + 1], page: n[i + 2], line: n[i + 3], position: n[i + 4] });
    }
    out[cleanWord] = { cleanWord, sampleText, totalCount: occurrences.length, occurrences } as WordOccurrenceResult;
  }
  return out;
}
