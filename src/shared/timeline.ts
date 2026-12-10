import type { AnimationSettings, CaptionSegment, Cut, Word } from './types';

export interface Range {
  startMs: number;
  endMs: number;
}

const ARABIC_RE = /[؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿]/;

export const isArabic = (text: string) => ARABIC_RE.test(text);
export const dirOf = (text: string): 'rtl' | 'ltr' => (isArabic(text) ? 'rtl' : 'ltr');

/** Merge overlapping / touching ranges, sorted by start. */
export const mergeRanges = (ranges: Range[]): Range[] => {
  const sorted = [...ranges].filter((r) => r.endMs > r.startMs).sort((a, b) => a.startMs - b.startMs);
  const out: Range[] = [];
  for (const r of sorted) {
    const last = out[out.length - 1];
    if (last && r.startMs <= last.endMs) {
      last.endMs = Math.max(last.endMs, r.endMs);
    } else {
      out.push({ ...r });
    }
  }
  return out;
};

/**
 * Compute which parts of the source survive: the whole video minus enabled cuts
 * and (optionally) long silences. Silences are shrunk by `silencePaddingMs` on
 * each side so speech never feels clipped.
 */
export const computeKeepSegments = (
  durationMs: number,
  silences: Range[],
  cuts: Cut[],
  animation: Pick<AnimationSettings, 'removeSilences' | 'minSilenceMs' | 'silencePaddingMs'>,
): Range[] => {
  const removals: Range[] = cuts.filter((c) => c.enabled).map((c) => ({ startMs: c.startMs, endMs: c.endMs }));
  if (animation.removeSilences) {
    for (const s of silences) {
      if (s.endMs - s.startMs < animation.minSilenceMs) continue;
      const startMs = s.startMs <= 0 ? 0 : s.startMs + animation.silencePaddingMs;
      const endMs = s.endMs >= durationMs ? durationMs : s.endMs - animation.silencePaddingMs;
      if (endMs - startMs > 80) removals.push({ startMs, endMs });
    }
  }
  const merged = mergeRanges(removals.map((r) => ({ startMs: Math.max(0, r.startMs), endMs: Math.min(durationMs, r.endMs) })));
  const keep: Range[] = [];
  let cursor = 0;
  for (const r of merged) {
    if (r.startMs > cursor) keep.push({ startMs: cursor, endMs: r.startMs });
    cursor = Math.max(cursor, r.endMs);
  }
  if (cursor < durationMs) keep.push({ startMs: cursor, endMs: durationMs });
  // Drop micro fragments (< 150ms) that would only produce a flicker.
  return keep.filter((k) => k.endMs - k.startMs >= 150);
};

export const totalDuration = (segments: Range[]) => segments.reduce((acc, s) => acc + (s.endMs - s.startMs), 0);

/**
 * Map a source timestamp to the edited (output) timeline.
 * Returns null when the timestamp falls inside a removed part.
 */
export const sourceToOutput = (segments: Range[], ms: number): number | null => {
  let acc = 0;
  for (const s of segments) {
    if (ms < s.startMs) return null;
    if (ms <= s.endMs) return acc + (ms - s.startMs);
    acc += s.endMs - s.startMs;
  }
  return null;
};

/** Like sourceToOutput but snaps removed timestamps to the next kept moment. */
export const sourceToOutputClamped = (segments: Range[], ms: number): number => {
  let acc = 0;
  for (const s of segments) {
    if (ms < s.startMs) return acc;
    if (ms <= s.endMs) return acc + (ms - s.startMs);
    acc += s.endMs - s.startMs;
  }
  return acc;
};

/** Map an output timestamp back to the source timeline. */
export const outputToSource = (segments: Range[], outMs: number): number => {
  let acc = 0;
  for (const s of segments) {
    const len = s.endMs - s.startMs;
    if (outMs <= acc + len) return s.startMs + (outMs - acc);
    acc += len;
  }
  const last = segments[segments.length - 1];
  return last ? last.endMs : 0;
};

/** Map a source range into the output timeline (null if fully removed). */
export const mapRange = (segments: Range[], r: Range): Range | null => {
  const startMs = sourceToOutputClamped(segments, r.startMs);
  const endMs = sourceToOutputClamped(segments, r.endMs);
  if (endMs - startMs < 1) return null;
  return { startMs, endMs };
};

/**
 * Distribute timings across the words of a (possibly rewritten) sentence.
 * If the text still matches the original word count we keep the original
 * timings exactly; otherwise we spread the segment duration proportionally to
 * word length, which keeps captions in sync with the sentence boundaries.
 */
export const retimeWords = (text: string, segment: Range, originalWords: Word[], keywords: string[] = []): Word[] => {
  const tokens = text.split(/\s+/).filter(Boolean);
  const kw = new Set(keywords.map(normalizeWord));
  if (tokens.length === originalWords.length && tokens.length > 0) {
    return tokens.map((t, i) => ({
      text: t,
      startMs: originalWords[i].startMs,
      endMs: originalWords[i].endMs,
      emphasis: kw.has(normalizeWord(t)) || originalWords[i].emphasis,
    }));
  }
  const weights = tokens.map((t) => Math.max(2, t.length) + 1);
  const total = weights.reduce((a, b) => a + b, 0) || 1;
  const dur = segment.endMs - segment.startMs;
  let cursor = segment.startMs;
  return tokens.map((t, i) => {
    const len = (weights[i] / total) * dur;
    const w: Word = { text: t, startMs: Math.round(cursor), endMs: Math.round(cursor + len), emphasis: kw.has(normalizeWord(t)) };
    cursor += len;
    return w;
  });
};

export const normalizeWord = (w: string) =>
  w
    .toLowerCase()
    .replace(/[ً-ٰٟ]/g, '') // Arabic diacritics
    .replace(/[^\p{L}\p{N}']/gu, '');

/** Mark emphasis on caption words that match scene keywords. */
export const applyKeywords = (captions: CaptionSegment[], keywords: string[]): CaptionSegment[] => {
  const kw = new Set(keywords.map(normalizeWord).filter(Boolean));
  return captions.map((c) => ({
    ...c,
    words: c.words.map((w) => ({ ...w, emphasis: w.emphasis || kw.has(normalizeWord(w.text)) })),
  }));
};

/**
 * Group transcript words into sentence-like caption segments using punctuation
 * and pauses, capped by length so on-screen captions stay readable on phones.
 */
export const segmentWords = (words: Word[], maxWords = 14, pauseMs = 650): CaptionSegment[] => {
  const segments: CaptionSegment[] = [];
  let current: Word[] = [];
  const flush = () => {
    if (!current.length) return;
    const text = current.map((w) => w.text).join(' ');
    segments.push({
      id: `c${segments.length + 1}`,
      startMs: current[0].startMs,
      endMs: current[current.length - 1].endMs,
      original: text,
      text,
      words: current.map((w) => ({ ...w })),
    });
    current = [];
  };
  words.forEach((w, i) => {
    current.push(w);
    const next = words[i + 1];
    const endsSentence = /[.!?؟。]$/.test(w.text);
    const longPause = next ? next.startMs - w.endMs > pauseMs : true;
    const tooLong = current.length >= maxWords && /[,،;:]$/.test(w.text);
    if (endsSentence || longPause || tooLong || current.length >= maxWords + 6) flush();
  });
  flush();
  return segments;
};

export const msToFrames = (ms: number, fps: number) => Math.round((ms / 1000) * fps);
export const framesToMs = (f: number, fps: number) => (f / fps) * 1000;
