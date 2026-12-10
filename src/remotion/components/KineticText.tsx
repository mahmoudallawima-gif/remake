import React from 'react';
import { spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { bidiRuns } from '../../shared/bidi';
import { dirOf, normalizeWord } from '../../shared/timeline';

/** Word-by-word spring reveal with keyword colouring. Works for RTL & LTR. */
export const KineticText: React.FC<{
  text: string;
  startFrame: number;
  fontSize: number;
  fontFamily: string;
  color: string;
  keywordColor: string;
  keywords?: string[];
  weight?: number;
  stagger?: number;
  align?: 'center' | 'start';
  maxLines?: number;
}> = ({ text, startFrame, fontSize, fontFamily, color, keywordColor, keywords = [], weight = 800, stagger = 3, align = 'center' }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const kw = new Set(keywords.flatMap((k) => k.split(/\s+/)).map(normalizeWord));
  const words = text.split(/\s+/).filter(Boolean);
  const rtl = dirOf(text) === 'rtl';
  const gap = `0 ${fontSize * 0.26}px`;
  const renderWord = (w: string, i: number) => {
    const s = spring({ frame: frame - startFrame - i * stagger, fps, config: { damping: 15, stiffness: 170 } });
    const isKw = kw.has(normalizeWord(w));
    return (
      <span
        key={i}
        style={{
          display: 'inline-block',
          opacity: s,
          transform: `translateY(${(1 - s) * fontSize * 0.6}px) scale(${0.85 + 0.15 * s})`,
          color: isKw ? keywordColor : color,
          textShadow: '0 6px 24px rgba(0,0,0,0.45)',
        }}
      >
        {w}
      </span>
    );
  };
  return (
    <div
      style={{
        direction: dirOf(text),
        textAlign: align === 'center' ? 'center' : 'start',
        fontFamily,
        fontSize,
        fontWeight: weight,
        lineHeight: 1.15,
        color,
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: align === 'center' ? 'center' : 'flex-start',
        gap,
      }}
    >
      {bidiRuns(words, (w) => w, rtl).map((run, r) =>
        run.ltr ? (
          <span key={`r${r}`} style={{ display: 'inline-flex', direction: 'ltr', gap }}>
            {run.items.map(({ item, index }) => renderWord(item, index))}
          </span>
        ) : (
          run.items.map(({ item, index }) => renderWord(item, index))
        ),
      )}
    </div>
  );
};
