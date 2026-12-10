import React from 'react';
import { AbsoluteFill, Easing, interpolate, OffthreadVideo, Sequence, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { msToFrames } from '../../shared/timeline';
import type { AnimationSettings, Brand } from '../../shared/types';
import { lerpBox, videoBox } from '../layout';
import type { PlannedScene, RenderPlan } from '../plan';

/**
 * Renders the kept source segments back-to-back (jump cuts), placed inside a
 * box that morphs between layouts, with smart zoom moves and punch-ins on
 * emphasised words.
 */
export const VideoLayer: React.FC<{
  src: string;
  plan: RenderPlan;
  animation: AnimationSettings;
  brand: Brand;
}> = ({ src, plan, animation, brand }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const ms = (frame / fps) * 1000;
  if (!src || !plan.playlist.length) return null;

  const idx = plan.scenes.findIndex((s) => ms >= s.outStartMs && ms < s.outEndMs);
  const scene: PlannedScene | undefined = plan.scenes[idx];
  const prev: PlannedScene | undefined = idx > 0 ? plan.scenes[idx - 1] : undefined;
  const inCta = ms >= plan.cta.startMs;

  // Layout morph between previous and current scene.
  const layout = inCta ? 'graphic-only' : scene?.layout ?? 'speaker-full';
  const target = videoBox(layout, width, height);
  let box = target;
  const startFrame = inCta ? msToFrames(plan.cta.startMs, fps) : scene ? msToFrames(scene.outStartMs, fps) : 0;
  const prevLayout = inCta ? plan.scenes[plan.scenes.length - 1]?.layout : prev?.layout;
  if (prevLayout) {
    const t = interpolate(frame - startFrame, [0, animation.transitionFrames], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.bezier(0.65, 0, 0.35, 1),
    });
    box = lerpBox(videoBox(prevLayout, width, height), target, t);
  }

  // Zoom move across the scene.
  let scale = 1;
  let tx = 0;
  if (scene && !inCta) {
    const p = interpolate(ms, [scene.outStartMs, scene.outEndMs], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
    const z = animation.zoomStrength;
    switch (scene.zoom) {
      case 'in':
        scale = 1 + z * Easing.inOut(Easing.quad)(p);
        break;
      case 'out':
        scale = 1 + z * (1 - Easing.inOut(Easing.quad)(p));
        break;
      case 'punch': {
        const s = spring({ frame: frame - startFrame, fps, config: { damping: 14, stiffness: 180 } });
        scale = 1 + z * 1.2 * s;
        break;
      }
      case 'pan':
        scale = 1 + z * 0.8;
        tx = interpolate(p, [0, 1], [-1, 1]) * width * z * 0.25;
        break;
      default:
        break;
    }
  }
  // Smart punch on emphasised words: quick, subtle, decaying.
  const lastEmph = plan.emphasisMs.filter((e) => e <= ms && ms - e < 450).pop();
  if (lastEmph != null && animation.intensity > 0.3) {
    const d = (ms - lastEmph) / 450;
    scale += 0.035 * animation.intensity * Math.sin(Math.PI * Math.min(1, d * 1.2)) * (1 - d);
  }

  return (
    <AbsoluteFill>
      <div
        style={{
          position: 'absolute',
          left: box.x,
          top: box.y,
          width: box.w,
          height: box.h,
          borderRadius: box.radius,
          overflow: 'hidden',
          opacity: box.opacity,
          boxShadow: box.radius > 0 ? `0 30px 80px rgba(0,0,0,0.45), 0 0 0 4px ${brand.colors.accent}55` : undefined,
          background: '#000',
        }}
      >
        <div style={{ width: '100%', height: '100%', transform: `translateX(${tx}px) scale(${scale})`, transformOrigin: '50% 40%' }}>
          {plan.playlist.map((item, i) => {
            const from = msToFrames(item.outStartMs, fps);
            const dur = Math.max(1, msToFrames(item.outStartMs + (item.src.endMs - item.src.startMs), fps) - from);
            return (
              <Sequence key={i} from={from} durationInFrames={dur} premountFor={fps}>
                <OffthreadVideo
                  src={src}
                  trimBefore={msToFrames(item.src.startMs, fps)}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  pauseWhenBuffering
                />
              </Sequence>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};
