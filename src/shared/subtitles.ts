import { retimeWords } from './timeline';
import type { Word } from './types';

const toMs = (t: string) => {
  const m = t.trim().match(/(?:(\d+):)?(\d+):(\d+)[.,](\d+)/);
  if (!m) return NaN;
  const [, h, mi, s, frac] = m;
  return ((Number(h ?? 0) * 60 + Number(mi)) * 60 + Number(s)) * 1000 + Number(frac.padEnd(3, '0').slice(0, 3));
};

/**
 * Parse SRT or WebVTT into timed words. Word timing inside a cue is spread
 * proportionally, which is accurate enough for karaoke captions.
 */
export const parseSubtitles = (text: string): Word[] => {
  const words: Word[] = [];
  const blocks = text.replace(/\r/g, '').split(/\n\s*\n/);
  for (const block of blocks) {
    const lines = block.split('\n').filter(Boolean);
    const timeIdx = lines.findIndex((l) => l.includes('-->'));
    if (timeIdx < 0) continue;
    const [a, b] = lines[timeIdx].split('-->');
    const startMs = toMs(a);
    const endMs = toMs(b.split(' ').filter(Boolean)[0] ?? '');
    if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) continue;
    const cueText = lines
      .slice(timeIdx + 1)
      .join(' ')
      .replace(/<[^>]+>/g, '')
      .trim();
    if (!cueText) continue;
    words.push(...retimeWords(cueText, { startMs, endMs }, []));
  }
  return words;
};
