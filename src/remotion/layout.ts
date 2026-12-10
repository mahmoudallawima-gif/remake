import type { SceneLayout } from '../shared/types';

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
  radius: number;
  opacity: number;
}

/** Where the speaker video sits for each layout. Graphics fill the rest. */
export const videoBox = (layout: SceneLayout, W: number, H: number): Box => {
  const vertical = H > W;
  switch (layout) {
    case 'speaker-full':
      return { x: 0, y: 0, w: W, h: H, radius: 0, opacity: 1 };
    case 'speaker-split':
      return vertical
        ? { x: W * 0.04, y: H * 0.035, w: W * 0.92, h: H * 0.44, radius: W * 0.05, opacity: 1 }
        : { x: W * 0.03, y: H * 0.06, w: W * 0.55, h: H * 0.88, radius: H * 0.05, opacity: 1 };
    case 'speaker-pip':
      return vertical
        ? { x: W * 0.58, y: H * 0.06, w: W * 0.36, h: W * 0.36 * 1.25, radius: W * 0.06, opacity: 1 }
        : { x: W * 0.74, y: H * 0.06, w: W * 0.22, h: W * 0.22 * 0.75, radius: H * 0.04, opacity: 1 };
    case 'graphic-only':
    default:
      return vertical
        ? { x: W * 0.3, y: H * 0.1, w: W * 0.4, h: W * 0.4, radius: W * 0.2, opacity: 0 }
        : { x: W * 0.4, y: H * 0.3, w: W * 0.2, h: W * 0.2, radius: W * 0.1, opacity: 0 };
  }
};

export const lerpBox = (a: Box, b: Box, t: number): Box => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
  w: a.w + (b.w - a.w) * t,
  h: a.h + (b.h - a.h) * t,
  radius: a.radius + (b.radius - a.radius) * t,
  opacity: a.opacity + (b.opacity - a.opacity) * t,
});

/** Region available for scene graphics given the layout. */
export const graphicsRegion = (layout: SceneLayout, W: number, H: number) => {
  const vertical = H > W;
  switch (layout) {
    case 'speaker-split':
      return vertical ? { x: W * 0.08, y: H * 0.51, w: W * 0.84, h: H * 0.2 } : { x: W * 0.61, y: H * 0.17, w: W * 0.35, h: H * 0.5 };
    case 'speaker-full':
      return vertical ? { x: W * 0.06, y: H * 0.1, w: W * 0.88, h: H * 0.22 } : { x: W * 0.05, y: H * 0.06, w: W * 0.6, h: H * 0.3 };
    case 'speaker-pip':
      return vertical ? { x: W * 0.06, y: H * 0.32, w: W * 0.88, h: H * 0.42 } : { x: W * 0.06, y: H * 0.1, w: W * 0.64, h: H * 0.62 };
    case 'graphic-only':
    default:
      return vertical ? { x: W * 0.07, y: H * 0.13, w: W * 0.86, h: H * 0.48 } : { x: W * 0.1, y: H * 0.1, w: W * 0.8, h: H * 0.6 };
  }
};
