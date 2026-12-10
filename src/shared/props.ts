import { computeKeepSegments } from './timeline';
import type { Project, RemakeProps } from './types';

/** Single source of truth: Project → composition props (used by Player AND renderer). */
export const projectToProps = (project: Project, opts: { baseUrl: string; orientation: 'vertical' | 'horizontal' }): RemakeProps => {
  const durationMs = project.source?.durationMs ?? 0;
  const segments = project.source ? computeKeepSegments(durationMs, project.silences, project.cuts, project.animation) : [];
  const abs = (u: string) => (u && u.startsWith('/') ? `${opts.baseUrl}${u}` : u);
  return {
    videoSrc: abs(project.sourceUrl),
    assetBase: `${opts.baseUrl}/sfx`,
    sourceDurationMs: durationMs,
    segments,
    captions: project.captions,
    scenes: project.scenes,
    analysis: project.analysis ? { hook: project.analysis.hook, cta: project.analysis.cta, topic: project.analysis.topic } : null,
    brand: { ...project.brand, logoUrl: abs(project.brand.logoUrl) },
    captionSettings: project.captionSettings,
    animation: project.animation,
    orientation: opts.orientation,
  };
};
