import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import type { Brand } from '../../shared/types';

/** Slow-moving branded backdrop: gradient, soft orbs, fine grid and vignette. */
export const Background: React.FC<{ brand: Brand; motion: boolean }> = ({ brand, motion }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const t = motion ? frame / 30 : 0;
  const { background, backgroundAlt, accent, primary } = brand.colors;
  const orb = (cx: number, cy: number, r: number, color: string, speed: number, phase: number) => (
    <div
      style={{
        position: 'absolute',
        left: cx * width + Math.sin(t * speed + phase) * width * 0.06 - r,
        top: cy * height + Math.cos(t * speed * 0.8 + phase) * height * 0.04 - r,
        width: r * 2,
        height: r * 2,
        borderRadius: '50%',
        background: `radial-gradient(circle, ${color}55 0%, ${color}00 70%)`,
        filter: 'blur(8px)',
      }}
    />
  );
  const gridOpacity = interpolate(Math.sin(t * 0.5), [-1, 1], [0.04, 0.08]);
  return (
    <AbsoluteFill style={{ background: `linear-gradient(160deg, ${background} 0%, ${backgroundAlt} 100%)`, overflow: 'hidden' }}>
      {orb(0.15, 0.2, width * 0.55, primary, 0.35, 0)}
      {orb(0.85, 0.75, width * 0.5, accent, 0.28, 2)}
      {orb(0.6, 0.35, width * 0.3, accent, 0.4, 4)}
      <AbsoluteFill
        style={{
          opacity: gridOpacity,
          backgroundImage: `linear-gradient(${brand.colors.text} 1px, transparent 1px), linear-gradient(90deg, ${brand.colors.text} 1px, transparent 1px)`,
          backgroundSize: `${width / 12}px ${width / 12}px`,
          backgroundPosition: `0 ${(t * 12) % (width / 12)}px`,
        }}
      />
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,0.45) 100%)' }} />
    </AbsoluteFill>
  );
};
