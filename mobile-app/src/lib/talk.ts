import type { Article } from '@/data/types';
import type { Tone } from '@/components/content';

export const BOARD_TONE: Record<string, Tone> = { council: 'accent', tips: 'green', levels: 'blue', frugal: 'kowhai' };

/** Rough reading time from the prose length (about 400 Chinese characters a minute; tables are skimmed, not read). */
export function readingMinutes(a: Article, en = false) {
  // English: about 200 words a minute.
  if (en && (a.markdownEn || a.answerEn)) {
    const text = a.markdownEn ? a.markdownEn.split('\n').filter(l => !l.trim().startsWith('|')).join(' ') : [a.answerEn, ...(a.factsEn ?? []), ...(a.actionsEn ?? []), a.noteEn ?? ''].join(' ');
    return Math.max(1, Math.round(text.split(/\s+/).filter(Boolean).length / 200));
  }
  const text = a.markdown?.split('\n').filter(l => !l.trim().startsWith('|')).join('') ?? [a.answerZh, ...(a.factsZh ?? []), ...(a.actionsZh ?? []), a.noteZh ?? ''].join('');
  return Math.max(1, Math.round(text.length / 400));
}
