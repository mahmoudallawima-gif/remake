import React, { useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import type { RemakeProps } from '../shared/types';
import { Background } from './components/Background';
import { Captions } from './components/Captions';
import { CtaOutro, HookIntro, ProgressBar, SceneFlashes, SfxTrack, Watermark } from './components/Overlays';
import { SceneGraphics } from './components/SceneGraphics';
import { VideoLayer } from './components/VideoLayer';
import { buildPlan } from './plan';

/**
 * The remake composition. Layer order (bottom → top):
 * background → speaker video (layout-morphing, zooming) → scene graphics →
 * hook intro → captions → flashes → watermark / progress → CTA end card.
 */
export const Remake: React.FC<RemakeProps> = (props) => {
  const plan = useMemo(() => buildPlan(props), [props]);
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const ms = (frame / fps) * 1000;
  const { brand, animation, captionSettings } = props;
  const scene = plan.scenes.find((s) => ms >= s.outStartMs && ms < s.outEndMs);
  const inHook = plan.hook && ms < plan.hook.endMs;
  const inCta = ms >= plan.cta.startMs;

  return (
    <AbsoluteFill style={{ backgroundColor: brand.colors.background }}>
      <Background brand={brand} motion={animation.backgroundMotion} />
      <VideoLayer src={props.videoSrc} plan={plan} animation={animation} brand={brand} />
      {scene && !inHook && !inCta ? <SceneGraphics key={scene.id} scene={scene} brand={brand} animation={animation} /> : null}
      <HookIntro plan={plan} brand={brand} />
      <Captions captions={plan.captions} settings={captionSettings} brand={brand} layout={inCta ? 'graphic-only' : scene?.layout ?? 'speaker-full'} hideAfterMs={plan.cta.startMs} />
      <SceneFlashes plan={plan} brand={brand} animation={animation} />
      {!inCta ? <Watermark brand={brand} /> : null}
      {animation.progressBar && !inCta ? <ProgressBar brand={brand} endMs={plan.contentEndMs} /> : null}
      <CtaOutro plan={plan} brand={brand} />
      <SfxTrack plan={plan} animation={animation} assetBase={props.assetBase} />
    </AbsoluteFill>
  );
};
