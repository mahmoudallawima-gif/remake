import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { bidiRuns } from '../../shared/bidi';
import { dirOf, isArabic } from '../../shared/timeline';
import type { Brand, CaptionSettings, SceneLayout, Word } from '../../shared/types';
import { fontStack } from '../fonts';
import type { PlannedCaption } from '../plan';

interface Page {
  words: Word[];
  startMs: number;
  endMs: number;
  caption: PlannedCaption;
}

/** Split each caption into short "pages" of N words: what fits a phone screen. */
const toPages = (captions: PlannedCaption[], perPage: number): Page[] => {
  const pages: Page[] = [];
  for (const c of captions) {
    for (let i = 0; i < c.words.length; i += perPage) {
      const words = c.words.slice(i, i + perPage);
      pages.push({ words, startMs: words[0].startMs, endMs: words[words.length - 1].endMs, caption: c });
    }
  }
  // Each page stays until the next one starts (max 1.2s hold) to avoid flicker.
  for (let i = 0; i < pages.length; i++) {
    const next = pages[i + 1];
    pages[i].endMs = next ? Math.min(next.startMs, pages[i].endMs + 1200) : pages[i].endMs + 800;
  }
  return pages;
};

export const Captions: React.FC<{
  captions: PlannedCaption[];
  settings: CaptionSettings;
  brand: Brand;
  layout: SceneLayout;
  hideBeforeMs?: number;
  hideAfterMs: number;
}> = ({ captions, settings, brand, layout, hideAfterMs }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const ms = (frame / fps) * 1000;
  const pages = React.useMemo(() => toPages(captions, Math.max(1, settings.wordsPerPage)), [captions, settings.wordsPerPage]);
  if (!settings.enabled || ms >= hideAfterMs) return null;
  const page = pages.find((p) => ms >= p.startMs && ms < p.endMs);
  if (!page) return null;

  const vertical = height > width;
  const scale = width / 1080;
  const fontSize = settings.fontSize * scale * (vertical ? 1 : 0.8);
  const family = fontStack(brand.fonts.latin, brand.fonts.arabic);
  const pageText = page.words.map((w) => w.text).join(' ');
  const direction = dirOf(pageText);

  // Mobile-safe placement: keep clear of platform UI (TikTok/Reels bottom bar & right rail).
  let top: number;
  if (settings.position === 'center') top = height * 0.48;
  else if (settings.position === 'upper-third') top = height * 0.22;
  else if (!vertical) top = height * 0.87;
  else top = height * (layout === 'speaker-split' ? 0.81 : layout === 'graphic-only' || layout === 'speaker-pip' ? 0.74 : 0.7);

  const pageFrame = frame - Math.round((page.startMs / 1000) * fps);
  const enter = spring({ frame: pageFrame, fps, config: { damping: 16, stiffness: 220 } });

  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <div
        style={{
          position: 'absolute',
          top,
          left: vertical ? width * 0.07 : width * 0.12,
          right: vertical ? width * 0.13 : width * 0.12,
          transform: `translateY(-50%) scale(${0.92 + 0.08 * enter})`,
          opacity: enter,
          direction,
          textAlign: 'center',
          fontFamily: family,
          lineHeight: 1.25,
        }}
      >
        <div style={{ display: 'inline-flex', flexWrap: 'wrap', justifyContent: 'center', gap: `${fontSize * 0.12}px ${fontSize * 0.28}px` }}>
          {bidiRuns(page.words, (w) => w.text, direction === 'rtl').map((run, r) => {
            const nodes = run.items.map(({ item, index }) => (
              <CaptionWord key={index} word={item} ms={ms} fps={fps} frame={frame} fontSize={fontSize} settings={settings} brand={brand} index={index} />
            ));
            return run.ltr ? (
              <span key={`r${r}`} style={{ display: 'inline-flex', direction: 'ltr', gap: `0 ${fontSize * 0.28}px` }}>{nodes}</span>
            ) : (
              nodes
            );
          })}
        </div>
        {settings.showTranslation && page.caption.translation ? (
          <div
            style={{
              marginTop: fontSize * 0.3,
              fontSize: fontSize * 0.52,
              fontWeight: 600,
              color: brand.colors.mutedText,
              direction: dirOf(page.caption.translation),
              textShadow: '0 3px 12px rgba(0,0,0,0.6)',
            }}
          >
            {page.caption.translation}
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};

const CaptionWord: React.FC<{
  word: Word;
  ms: number;
  fps: number;
  frame: number;
  fontSize: number;
  settings: CaptionSettings;
  brand: Brand;
  index: number;
}> = ({ word, ms, fps, frame, fontSize, settings, brand }) => {
  const active = ms >= word.startMs && ms < Math.max(word.endMs, word.startMs + 120);
  const spoken = ms >= word.startMs;
  const wordFrame = frame - Math.round((word.startMs / 1000) * fps);
  const pop = spring({ frame: wordFrame, fps, config: { damping: 12, stiffness: 260 } });
  const arabic = isArabic(word.text);
  const text = settings.uppercaseLatin && !arabic ? word.text.toUpperCase() : word.text;
  const color = word.emphasis ? brand.colors.keyword : brand.colors.text;
  const base: React.CSSProperties = {
    display: 'inline-block',
    fontSize: fontSize * (word.emphasis ? 1.12 : 1),
    fontWeight: 900,
    color,
    textShadow: '0 4px 0 rgba(0,0,0,0.35), 0 6px 18px rgba(0,0,0,0.55)',
    WebkitTextStroke: `${fontSize * 0.02}px rgba(0,0,0,0.35)`,
    position: 'relative',
    padding: `0 ${fontSize * 0.08}px`,
  };

  switch (settings.animation) {
    case 'typewriter':
      if (!spoken) return <span style={{ ...base, opacity: 0 }}>{text}</span>;
      return <span style={{ ...base, opacity: interpolate(wordFrame, [0, 3], [0, 1], { extrapolateRight: 'clamp' }) }}>{text}</span>;
    case 'pop':
      return (
        <span style={{ ...base, opacity: spoken ? 1 : 0.0, transform: `scale(${spoken ? 0.6 + 0.4 * pop : 0.6})` }}>{text}</span>
      );
    case 'bounce':
      return (
        <span
          style={{
            ...base,
            opacity: spoken ? 1 : 0.45,
            color: active ? brand.colors.highlight : color,
            transform: `translateY(${active ? -fontSize * 0.12 * Math.sin(Math.min(1, pop) * Math.PI) : 0}px) scale(${active ? 1.08 : 1})`,
          }}
        >
          {text}
        </span>
      );
    case 'highlight-box':
      return (
        <span style={{ ...base, color: active ? '#fff' : color, opacity: spoken ? 1 : 0.55 }}>
          {active ? (
            <span
              style={{
                position: 'absolute',
                inset: `${-fontSize * 0.04}px ${-fontSize * 0.02}px`,
                background: brand.colors.highlight,
                borderRadius: fontSize * 0.16,
                transform: `scale(${0.85 + 0.15 * pop})`,
                zIndex: -1,
              }}
            />
          ) : null}
          {text}
        </span>
      );
    case 'karaoke':
    default:
      return (
        <span
          style={{
            ...base,
            color: active ? brand.colors.highlight : spoken ? color : `${brand.colors.text}88`,
            transform: `scale(${active ? 1 + 0.1 * pop : 1})`,
            textShadow: active
              ? `0 0 ${fontSize * 0.35}px ${brand.colors.highlight}88, 0 6px 18px rgba(0,0,0,0.6)`
              : base.textShadow,
          }}
        >
          {text}
        </span>
      );
  }
};
