import React from 'react';
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { dirOf, msToFrames } from '../../shared/timeline';
import type { AnimationSettings, Brand, TransitionKind } from '../../shared/types';
import { fontStack, loadFontFamily } from '../fonts';
import { graphicsRegion } from '../layout';
import type { PlannedScene } from '../plan';
import { Icon } from './Icon';
import { KineticText } from './KineticText';

/** Enter / exit styles for the graphic layer, driven by the scene's transition. */
const transitionStyle = (kind: TransitionKind, t: number, W: number): React.CSSProperties => {
  // t: 0 (hidden) .. 1 (fully in)
  const inv = 1 - t;
  switch (kind) {
    case 'slide-up':
      return { opacity: t, transform: `translateY(${inv * W * 0.25}px)` };
    case 'slide-left':
      return { opacity: t, transform: `translateX(${inv * W * 0.4}px)` };
    case 'wipe':
      return { clipPath: `inset(0 ${inv * 100}% 0 0)` };
    case 'zoom':
      return { opacity: t, transform: `scale(${0.6 + 0.4 * t})` };
    case 'blur':
      return { opacity: t, filter: `blur(${inv * 24}px)` };
    case 'flash':
    case 'fade':
    default:
      return { opacity: t };
  }
};

export const SceneGraphics: React.FC<{ scene: PlannedScene; brand: Brand; animation: AnimationSettings }> = ({ scene, brand, animation }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const start = msToFrames(scene.outStartMs, fps);
  const end = msToFrames(scene.outEndMs, fps);
  const tf = animation.transitionFrames;
  const local = frame - start;
  const tIn = interpolate(local, [0, tf], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  const tOut = interpolate(frame, [end - tf * 0.6, end], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const t = Math.min(tIn, tOut);

  const vertical = height > width;
  const S = width / 1080;
  const region = graphicsRegion(scene.layout, width, height);
  const display = loadFontFamily(brand.fonts.display);
  const body = fontStack(brand.fonts.latin, brand.fonts.arabic);
  const headlineIsArabic = dirOf(scene.headline) === 'rtl';
  const headlineFont = headlineIsArabic ? body : `${display}, ${body}`;
  const onPanel = scene.layout === 'speaker-full';
  const sceneDur = Math.max(1, end - start);
  const headlineSize = (vertical ? 86 : 70) * S * (scene.headline.length > 40 ? 0.72 : scene.headline.length > 24 ? 0.86 : 1);

  const iconPop = spring({ frame: local - 4, fps, config: { damping: 10, stiffness: 160 } });

  // Progressive reveal of bullets across the scene.
  const bullets = scene.bullets ?? [];
  const revealAt = (i: number) => Math.round(tf + ((sceneDur - tf * 2) * i) / Math.max(1, bullets.length));

  // Question → answer reveal after ~55% of the scene.
  const answerFrame = Math.round(sceneDur * 0.55);
  const answerIn = spring({ frame: local - answerFrame, fps, config: { damping: 14, stiffness: 150 } });

  const statMatch = scene.kind === 'stat' ? scene.headline.match(/(\d+(?:[.,]\d+)?)/) : null;

  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <div
        style={{
          position: 'absolute',
          left: region.x,
          top: region.y,
          width: region.w,
          minHeight: region.h,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: onPanel ? 'flex-start' : 'center',
          gap: 28 * S,
          ...transitionStyle(scene.transition, t, width),
        }}
      >
        {onPanel ? null : <PanelBackdrop brand={brand} S={S} />}
        {scene.icon ? (
          <div
            style={{
              width: 150 * S,
              height: 150 * S,
              borderRadius: '50%',
              display: 'grid',
              placeItems: 'center',
              background: `${brand.colors.accent}22`,
              border: `${3 * S}px solid ${brand.colors.accent}`,
              transform: `scale(${iconPop}) rotate(${(1 - iconPop) * -25}deg)`,
              boxShadow: `0 0 ${60 * S}px ${brand.colors.accent}55`,
            }}
          >
            <Icon name={scene.icon} size={92 * S} color={brand.colors.accent} progress={Math.min(1, local / 20)} />
          </div>
        ) : null}

        {statMatch ? (
          <StatCounter value={statMatch[1]} text={scene.headline} local={local} brand={brand} font={headlineFont} size={headlineSize * 1.6} />
        ) : scene.kind === 'quote' ? (
          <div style={{ position: 'relative', padding: `0 ${40 * S}px` }}>
            <div style={{ position: 'absolute', top: -90 * S, left: 0, fontSize: 220 * S, color: brand.colors.accent, fontFamily: display, opacity: 0.5 * t }}>“</div>
            <KineticText text={scene.headline} startFrame={start + 2} fontSize={headlineSize * 0.9} fontFamily={headlineFont} color={brand.colors.text} keywordColor={brand.colors.keyword} keywords={scene.keywords} weight={700} />
          </div>
        ) : (
          <HeadlineBlock onPanel={onPanel} brand={brand} S={S}>
            <KineticText text={scene.headline} startFrame={start + 2} fontSize={headlineSize} fontFamily={headlineFont} color={brand.colors.text} keywordColor={brand.colors.keyword} keywords={scene.keywords} />
          </HeadlineBlock>
        )}

        {scene.subline ? (
          <div style={{ fontFamily: body, fontSize: 40 * S, color: brand.colors.mutedText, fontWeight: 600, textAlign: 'center', direction: dirOf(scene.subline), opacity: interpolate(local, [10, 22], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) }}>
            {scene.subline}
          </div>
        ) : null}

        {bullets.length ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 * S, width: '100%' }}>
            {bullets.map((b, i) => {
              const s = spring({ frame: local - revealAt(i), fps, config: { damping: 16, stiffness: 160 } });
              const rtl = dirOf(b) === 'rtl';
              return (
                <div
                  key={i}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 20 * S,
                    direction: rtl ? 'rtl' : 'ltr',
                    opacity: s,
                    transform: `translateX(${(1 - s) * (rtl ? 1 : -1) * 80 * S}px)`,
                    background: `${brand.colors.backgroundAlt}cc`,
                    border: `${2 * S}px solid ${brand.colors.accent}55`,
                    borderRadius: 22 * S,
                    padding: `${18 * S}px ${26 * S}px`,
                    fontFamily: body,
                    fontSize: (vertical ? 44 : 36) * S,
                    fontWeight: 700,
                    color: brand.colors.text,
                  }}
                >
                  <span style={{ minWidth: 54 * S, height: 54 * S, borderRadius: '50%', background: brand.colors.accent, color: brand.colors.background, display: 'grid', placeItems: 'center', fontWeight: 900, fontSize: 30 * S }}>
                    {i + 1}
                  </span>
                  <span>{b}</span>
                </div>
              );
            })}
          </div>
        ) : null}

        {scene.question || scene.answer ? (
          <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 18 * S }}>
            {scene.question ? (
              <div style={{ fontFamily: body, fontSize: 46 * S, fontWeight: 800, color: brand.colors.text, textAlign: 'center', direction: dirOf(scene.question) }}>
                {scene.question}
              </div>
            ) : null}
            {scene.answer ? (
              <div
                style={{
                  alignSelf: 'center',
                  fontFamily: body,
                  fontSize: 50 * S,
                  fontWeight: 900,
                  color: brand.colors.background,
                  background: brand.colors.accent,
                  borderRadius: 24 * S,
                  padding: `${16 * S}px ${34 * S}px`,
                  direction: dirOf(scene.answer),
                  opacity: answerIn,
                  transform: `scale(${0.7 + 0.3 * answerIn}) rotate(${(1 - answerIn) * -4}deg)`,
                  boxShadow: `0 ${16 * S}px ${50 * S}px ${brand.colors.accent}66`,
                }}
              >
                {scene.answer}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};

const PanelBackdrop: React.FC<{ brand: Brand; S: number }> = ({ brand, S }) => (
  <div
    style={{
      position: 'absolute',
      inset: -36 * S,
      borderRadius: 44 * S,
      background: `linear-gradient(160deg, ${brand.colors.backgroundAlt}ee, ${brand.colors.background}dd)`,
      border: `${2 * S}px solid ${brand.colors.accent}44`,
      boxShadow: `0 ${30 * S}px ${90 * S}px rgba(0,0,0,0.35)`,
      zIndex: -1,
    }}
  />
);

const HeadlineBlock: React.FC<{ onPanel: boolean; brand: Brand; S: number; children: React.ReactNode }> = ({ onPanel, brand, S, children }) =>
  onPanel ? (
    <div
      style={{
        background: `${brand.colors.background}d9`,
        borderRadius: 30 * S,
        padding: `${22 * S}px ${34 * S}px`,
        borderBottom: `${6 * S}px solid ${brand.colors.accent}`,
        boxShadow: `0 ${20 * S}px ${60 * S}px rgba(0,0,0,0.4)`,
      }}
    >
      {children}
    </div>
  ) : (
    <>{children}</>
  );

const StatCounter: React.FC<{ value: string; text: string; local: number; brand: Brand; font: string; size: number }> = ({ value, text, local, brand, font, size }) => {
  const target = parseFloat(value.replace(',', '.'));
  const p = interpolate(local, [4, 34], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  const current = Number.isInteger(target) ? Math.round(target * p).toString() : (target * p).toFixed(1);
  const rest = text.replace(value, '').trim();
  return (
    <div style={{ textAlign: 'center', fontFamily: font }}>
      <div style={{ fontSize: size, fontWeight: 900, color: brand.colors.keyword, lineHeight: 1 }}>{current}</div>
      {rest ? <div style={{ fontSize: size * 0.32, fontWeight: 800, color: brand.colors.text, direction: dirOf(rest) }}>{rest}</div> : null}
    </div>
  );
};
