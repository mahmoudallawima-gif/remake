import { mapRange, msToFrames, type Range } from '../shared/timeline';
import type { CaptionSegment, RemakeProps, Scene, Word } from '../shared/types';

export interface PlaylistItem {
  /** Source range played. */
  src: Range;
  /** Output position in ms. */
  outStartMs: number;
  isTeaser: boolean;
}

export interface PlannedScene extends Scene {
  outStartMs: number;
  outEndMs: number;
}

export interface PlannedCaption extends Omit<CaptionSegment, 'words'> {
  outStartMs: number;
  outEndMs: number;
  words: Word[]; // output timeline
}

export interface RenderPlan {
  playlist: PlaylistItem[];
  teaserMs: number;
  contentStartMs: number;
  contentEndMs: number;
  totalMs: number;
  hasTeaser: boolean;
  hook: { startMs: number; endMs: number; text: string } | null;
  cta: { startMs: number; endMs: number; text: string; subtext?: string };
  scenes: PlannedScene[];
  captions: PlannedCaption[];
  /** Output ms of emphasised words, used for smart punch-zooms & pops. */
  emphasisMs: number[];
}

const MIN_DURATION_MS = 4000;

/** Pure function: turns editable project props into an exact output timeline. */
export const buildPlan = (props: RemakeProps): RenderPlan => {
  const { analysis, animation, captions, scenes } = props;
  const hasVideo = Boolean(props.videoSrc) && props.segments.length > 0;
  // Without a source video (templates / Studio demo) the whole timeline is "kept".
  const segments = hasVideo ? props.segments : [{ startMs: 0, endMs: Math.max(MIN_DURATION_MS, props.sourceDurationMs) }];
  const teaser =
    hasVideo && analysis?.hook.teaserStartMs != null && analysis.hook.teaserEndMs != null
      ? { startMs: analysis.hook.teaserStartMs, endMs: Math.min(analysis.hook.teaserEndMs, analysis.hook.teaserStartMs + 4000) }
      : null;
  const teaserMs = teaser && teaser.endMs - teaser.startMs > 500 ? teaser.endMs - teaser.startMs : 0;

  const playlist: PlaylistItem[] = [];
  if (teaserMs && teaser) playlist.push({ src: teaser, outStartMs: 0, isTeaser: true });
  let cursor = teaserMs;
  for (const s of segments) {
    playlist.push({ src: s, outStartMs: cursor, isTeaser: false });
    cursor += s.endMs - s.startMs;
  }
  const contentStartMs = teaserMs;
  const contentEndMs = cursor;
  const ctaMs = animation.ctaDurationMs;
  const totalMs = contentEndMs + ctaMs;

  const offset = (r: Range | null) => (r ? { startMs: r.startMs + contentStartMs, endMs: r.endMs + contentStartMs } : null);

  // Scenes: map through kept segments (scenes fully inside a cut disappear).
  const planned: PlannedScene[] = [];
  for (const s of scenes) {
    const r = offset(mapRange(segments, s));
    if (r && r.endMs - r.startMs > 300) planned.push({ ...s, outStartMs: r.startMs, outEndMs: r.endMs });
  }
  planned.sort((a, b) => a.outStartMs - b.outStartMs);
  // Make scenes contiguous so the graphic layer never flashes empty.
  for (let i = 0; i < planned.length; i++) {
    const next = planned[i + 1];
    if (next) planned[i].outEndMs = next.outStartMs;
    else planned[i].outEndMs = contentEndMs;
  }
  if (planned.length) planned[0].outStartMs = Math.min(planned[0].outStartMs, contentStartMs);

  // Captions: map every word through the playlist (teaser words appear too).
  const plannedCaptions: PlannedCaption[] = [];
  for (const item of playlist) {
    for (const c of captions) {
      if (c.endMs <= item.src.startMs || c.startMs >= item.src.endMs) continue;
      const words = c.words
        .filter((w) => w.startMs >= item.src.startMs - 30 && w.startMs < item.src.endMs)
        .map((w) => ({
          ...w,
          startMs: item.outStartMs + Math.max(0, w.startMs - item.src.startMs),
          endMs: item.outStartMs + Math.min(item.src.endMs, w.endMs) - item.src.startMs,
        }));
      if (!words.length) continue;
      const prev = plannedCaptions[plannedCaptions.length - 1];
      if (prev && prev.id === c.id && !item.isTeaser) {
        prev.words.push(...words);
        prev.outEndMs = words[words.length - 1].endMs;
      } else {
        plannedCaptions.push({ ...c, words, outStartMs: words[0].startMs, outEndMs: words[words.length - 1].endMs });
      }
    }
  }
  plannedCaptions.sort((a, b) => a.outStartMs - b.outStartMs);

  const hookText = analysis?.hook.text?.trim();
  const hook = hookText ? { startMs: 0, endMs: Math.max(teaserMs, animation.hookDurationMs), text: hookText } : null;
  const emphasisMs = plannedCaptions.flatMap((c) => c.words.filter((w) => w.emphasis).map((w) => w.startMs));

  return {
    playlist,
    teaserMs,
    contentStartMs,
    contentEndMs,
    totalMs,
    hasTeaser: teaserMs > 0,
    hook,
    cta: {
      startMs: contentEndMs,
      endMs: totalMs,
      text: analysis?.cta.text || `Follow ${props.brand.handle} for more`,
      subtext: analysis?.cta.subtext,
    },
    scenes: planned,
    captions: plannedCaptions,
    emphasisMs,
  };
};

export const planDurationInFrames = (props: RemakeProps, fps: number) => Math.max(fps, msToFrames(buildPlan(props).totalMs, fps));
