import React from 'react';
import { AbsoluteFill, Audio, Easing, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { dirOf, msToFrames } from '../../shared/timeline';
import type { AnimationSettings, Brand, SfxKind } from '../../shared/types';
import { fontStack, loadFontFamily } from '../fonts';
import type { RenderPlan } from '../plan';
import { Icon } from './Icon';
import { KineticText } from './KineticText';

/** First-3-seconds hook: bold kinetic statement, punch-in, accent bar. */
export const HookIntro: React.FC<{ plan: RenderPlan; brand: Brand }> = ({ plan, brand }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  if (!plan.hook) return null;
  const end = msToFrames(plan.hook.endMs, fps);
  if (frame >= end) return null;
  const S = width / 1080;
  const vertical = height > width;
  const out = interpolate(frame, [end - 8, end], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const bar = spring({ frame, fps, config: { damping: 18, stiffness: 120 } });
  const body = fontStack(brand.fonts.latin, brand.fonts.arabic);
  const rtl = dirOf(plan.hook.text) === 'rtl';
  const font = rtl ? body : `${loadFontFamily(brand.fonts.display)}, ${body}`;
  const len = plan.hook.text.length;
  const size = (vertical ? 104 : 84) * S * (len > 60 ? 0.62 : len > 36 ? 0.78 : 1);
  return (
    <AbsoluteFill style={{ opacity: out, pointerEvents: 'none' }}>
      <AbsoluteFill style={{ background: `linear-gradient(180deg, ${brand.colors.background}e6 0%, ${brand.colors.background}55 45%, transparent 70%)` }} />
      <div style={{ position: 'absolute', top: vertical ? height * 0.12 : height * 0.1, left: width * 0.06, right: width * 0.06, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 26 * S }}>
        <div
          style={{
            fontFamily: body,
            fontWeight: 800,
            fontSize: (rtl ? 40 : 30) * S,
            letterSpacing: (rtl ? 0 : 6) * S,
            color: brand.colors.background,
            background: brand.colors.accent,
            padding: `${8 * S}px ${22 * S}px`,
            borderRadius: 999,
            transform: `scale(${bar})`,
          }}
        >
          {rtl ? 'انتبه لهذا' : 'WAIT FOR IT'}
        </div>
        <KineticText text={plan.hook.text} startFrame={-8} stagger={2} fontSize={size} fontFamily={font} color={brand.colors.text} keywordColor={brand.colors.keyword} weight={900} />
        <div style={{ height: 8 * S, width: `${60 * bar}%`, background: brand.colors.accent, borderRadius: 8 * S }} />
      </div>
    </AbsoluteFill>
  );
};

/** End card: logo, handle, follow / save / share prompts. */
export const CtaOutro: React.FC<{ plan: RenderPlan; brand: Brand }> = ({ plan, brand }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const start = msToFrames(plan.cta.startMs, fps);
  const local = frame - start;
  if (local < 0) return null;
  const S = width / 1080;
  const vertical = height > width;
  const display = loadFontFamily(brand.fonts.display);
  const body = fontStack(brand.fonts.latin, brand.fonts.arabic);
  const s = (d: number) => spring({ frame: local - d, fps, config: { damping: 14, stiffness: 140 } });
  const fadeIn = interpolate(local, [0, 10], [0, 1], { extrapolateRight: 'clamp' });
  const rtl = dirOf(plan.cta.text) === 'rtl';
  const actions: { icon: 'heart' | 'star' | 'chat'; label: string }[] = rtl
    ? [{ icon: 'heart', label: 'أعجبني' }, { icon: 'star', label: 'احفظ' }, { icon: 'chat', label: 'علّق' }]
    : [{ icon: 'heart', label: 'Like' }, { icon: 'star', label: 'Save' }, { icon: 'chat', label: 'Comment' }];
  return (
    <AbsoluteFill style={{ opacity: fadeIn, alignItems: 'center', justifyContent: 'center', gap: 40 * S, flexDirection: 'column', padding: 80 * S }}>
      <div
        style={{
          width: (vertical ? 300 : 220) * S,
          height: (vertical ? 300 : 220) * S,
          borderRadius: '50%',
          border: `${5 * S}px solid ${brand.colors.accent}`,
          display: 'grid',
          placeItems: 'center',
          transform: `scale(${s(0)})`,
          background: `${brand.colors.backgroundAlt}`,
          boxShadow: `0 0 ${90 * S}px ${brand.colors.accent}55`,
          overflow: 'hidden',
        }}
      >
        {brand.logoUrl ? (
          <Img src={brand.logoUrl} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        ) : (
          <span style={{ fontFamily: display, fontSize: (vertical ? 170 : 120) * S, color: brand.colors.text, fontWeight: 700 }}>
            {brand.name.trim().charAt(0) || 'A'}
          </span>
        )}
      </div>
      <div style={{ fontFamily: display, fontSize: 92 * S, letterSpacing: 10 * S, color: brand.colors.text, fontWeight: 700, opacity: s(6), textAlign: 'center' }}>{brand.name}</div>
      {brand.tagline ? (
        <div style={{ fontFamily: body, fontSize: 32 * S, letterSpacing: 6 * S, color: brand.colors.accent, fontWeight: 700, opacity: s(10) }}>{brand.tagline}</div>
      ) : null}
      <div style={{ fontFamily: body, fontSize: 58 * S, fontWeight: 800, color: brand.colors.text, textAlign: 'center', direction: rtl ? 'rtl' : 'ltr', opacity: s(14), transform: `translateY(${(1 - s(14)) * 40 * S}px)` }}>
        {plan.cta.text}
      </div>
      {plan.cta.subtext ? (
        <div style={{ fontFamily: body, fontSize: 38 * S, color: brand.colors.mutedText, fontWeight: 600, textAlign: 'center', direction: dirOf(plan.cta.subtext), opacity: s(18) }}>{plan.cta.subtext}</div>
      ) : null}
      <div style={{ display: 'flex', gap: 30 * S, marginTop: 10 * S, direction: rtl ? 'rtl' : 'ltr' }}>
        {actions.map((a, i) => (
          <div key={a.label} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 * S, transform: `scale(${s(22 + i * 5)})` }}>
            <div style={{ width: 110 * S, height: 110 * S, borderRadius: 30 * S, background: `${brand.colors.accent}22`, border: `${3 * S}px solid ${brand.colors.accent}`, display: 'grid', placeItems: 'center' }}>
              <Icon name={a.icon} size={60 * S} color={brand.colors.accent} strokeWidth={2} />
            </div>
            <span style={{ fontFamily: body, color: brand.colors.text, fontSize: 30 * S, fontWeight: 700 }}>{a.label}</span>
          </div>
        ))}
      </div>
      <div
        style={{
          marginTop: 20 * S,
          fontFamily: body,
          fontSize: 46 * S,
          fontWeight: 800,
          color: brand.colors.background,
          background: brand.colors.accent,
          padding: `${16 * S}px ${40 * S}px`,
          borderRadius: 999,
          transform: `scale(${s(36) * (1 + 0.04 * Math.sin(local / 5))})`,
        }}
      >
        {brand.handle}
      </div>
    </AbsoluteFill>
  );
};

export const Watermark: React.FC<{ brand: Brand }> = ({ brand }) => {
  const { width, height } = useVideoConfig();
  if (!brand.watermark.enabled) return null;
  const S = width / 1080;
  const vertical = height > width;
  const m = 40 * S;
  // Keep clear of platform UI: TikTok/Reels put buttons on the right & bottom.
  const pos: React.CSSProperties = {
    'top-left': { top: m + (vertical ? 60 * S : 0), left: m },
    'top-right': { top: m + (vertical ? 60 * S : 0), right: m },
    'top-center': { top: m + (vertical ? 60 * S : 0), left: 0, right: 0, justifyContent: 'center' },
    'bottom-left': { bottom: vertical ? height * 0.16 : m, left: m },
    'bottom-right': { bottom: vertical ? height * 0.16 : m, right: m + (vertical ? 110 * S : 0) },
  }[brand.watermark.position];
  return (
    <div style={{ position: 'absolute', display: 'flex', alignItems: 'center', gap: 12 * S, opacity: brand.watermark.opacity, ...pos }}>
      {brand.logoUrl ? (
        <Img src={brand.logoUrl} style={{ width: 64 * S, height: 64 * S, borderRadius: '50%', objectFit: 'cover', border: `${2 * S}px solid ${brand.colors.accent}` }} />
      ) : (
        <div style={{ width: 60 * S, height: 60 * S, borderRadius: '50%', border: `${2 * S}px solid ${brand.colors.accent}`, display: 'grid', placeItems: 'center', fontFamily: loadFontFamily(brand.fonts.display), color: brand.colors.text, fontSize: 34 * S, fontWeight: 700, background: `${brand.colors.background}aa` }}>
          {brand.name.trim().charAt(0)}
        </div>
      )}
      <div style={{ fontFamily: fontStack(brand.fonts.latin, brand.fonts.arabic), color: brand.colors.text, fontSize: 28 * S, fontWeight: 700, textShadow: '0 2px 10px rgba(0,0,0,0.6)' }}>{brand.handle}</div>
    </div>
  );
};

export const ProgressBar: React.FC<{ brand: Brand; endMs: number }> = ({ brand, endMs }) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const p = Math.min(1, (frame / fps) * 1000 / Math.max(1, endMs));
  const S = width / 1080;
  return (
    <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 10 * S, background: `${brand.colors.text}22` }}>
      <div style={{ width: `${p * 100}%`, height: '100%', background: brand.colors.accent, boxShadow: `0 0 ${16 * S}px ${brand.colors.accent}` }} />
    </div>
  );
};

/** Short white/accent flash on hard cuts between scenes. */
export const SceneFlashes: React.FC<{ plan: RenderPlan; brand: Brand; animation: AnimationSettings }> = ({ plan, brand, animation }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const flash = plan.scenes.find((s) => s.transition === 'flash' && frame >= msToFrames(s.outStartMs, fps) && frame < msToFrames(s.outStartMs, fps) + 8);
  if (!flash) return null;
  const local = frame - msToFrames(flash.outStartMs, fps);
  const o = interpolate(local, [0, 2, 8], [0, 0.55 * animation.intensity + 0.15, 0], { extrapolateRight: 'clamp', easing: Easing.out(Easing.quad) });
  return <AbsoluteFill style={{ background: `radial-gradient(circle, #ffffff 0%, ${brand.colors.accent} 70%)`, opacity: o, mixBlendMode: 'screen' }} />;
};

const sfxSrc = (assetBase: string, kind: SfxKind) => (assetBase ? `${assetBase}/${kind}.wav` : staticFile(`sfx/${kind}.wav`));

/** Subtle sound design: one effect per scene change, hook riser and CTA ding. */
export const SfxTrack: React.FC<{ plan: RenderPlan; animation: AnimationSettings; assetBase: string }> = ({ plan, animation, assetBase }) => {
  const { fps } = useVideoConfig();
  if (!animation.sfxEnabled || animation.sfxVolume <= 0) return null;
  const cues: { frame: number; kind: SfxKind }[] = [];
  if (plan.hook) cues.push({ frame: 0, kind: 'rise' });
  plan.scenes.forEach((s, i) => {
    if (i === 0 || !s.sfx) return;
    cues.push({ frame: msToFrames(s.outStartMs, fps), kind: s.sfx });
  });
  cues.push({ frame: msToFrames(plan.cta.startMs, fps), kind: 'ding' });
  // Never stack effects closer than 1.2s: subtle, not noisy.
  const spaced = cues.filter((c, i, arr) => i === 0 || c.frame - arr[i - 1].frame > fps * 1.2);
  return (
    <>
      {spaced.map((c, i) => (
        <Sequence key={i} from={Math.max(0, c.frame - 2)} durationInFrames={fps * 2} layout="none">
          <Audio src={sfxSrc(assetBase, c.kind)} volume={animation.sfxVolume} />
        </Sequence>
      ))}
    </>
  );
};
