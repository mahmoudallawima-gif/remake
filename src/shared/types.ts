/**
 * Shared data model used by the server pipeline, the Remotion compositions
 * and the web studio. Everything that describes a "remake" lives here so the
 * three layers can never drift apart.
 */

export type Lang = 'ar' | 'en';

/** A single spoken word with timing in the SOURCE video timeline (ms). */
export interface Word {
  text: string;
  startMs: number;
  endMs: number;
  /** Highlight this word as a keyword (accent colour, bigger, pop). */
  emphasis?: boolean;
}

/** A caption segment (sentence) that can be corrected / rewritten while staying synced. */
export interface CaptionSegment {
  id: string;
  startMs: number;
  endMs: number;
  /** Original transcript text. */
  original: string;
  /** Corrected / rewritten text shown on screen. */
  text: string;
  /** Optional translation (shown as a second line). */
  translation?: string;
  /** Word timings for `text`, in source ms. Rebuilt whenever `text` changes. */
  words: Word[];
}

export type SceneKind =
  | 'hook'
  | 'title'
  | 'explain'
  | 'list'
  | 'question'
  | 'example'
  | 'quote'
  | 'stat'
  | 'cta';

export type SceneLayout = 'speaker-full' | 'speaker-split' | 'speaker-pip' | 'graphic-only';
export type ZoomMove = 'none' | 'in' | 'out' | 'punch' | 'pan';
export type TransitionKind = 'fade' | 'slide-up' | 'slide-left' | 'wipe' | 'zoom' | 'blur' | 'flash';
export type SfxKind = 'whoosh' | 'pop' | 'ding' | 'click' | 'rise';

export const ICON_NAMES = [
  'lightbulb',
  'book',
  'target',
  'chart',
  'check',
  'cross',
  'warning',
  'question',
  'star',
  'clock',
  'globe',
  'chat',
  'brain',
  'rocket',
  'heart',
  'pencil',
  'mic',
  'trophy',
] as const;
export type IconName = (typeof ICON_NAMES)[number];

/** A scene in the remake, expressed in SOURCE timeline ms (the renderer maps it). */
export interface Scene {
  id: string;
  kind: SceneKind;
  startMs: number;
  endMs: number;
  /** Big on-screen headline (short, punchy). */
  headline: string;
  /** Optional supporting line under the headline. */
  subline?: string;
  /** Items revealed progressively (lists, steps, examples). */
  bullets?: string[];
  /** Question / answer reveal. */
  question?: string;
  answer?: string;
  /** Words to colour-highlight when spoken. */
  keywords: string[];
  icon?: IconName;
  layout: SceneLayout;
  zoom: ZoomMove;
  transition: TransitionKind;
  sfx?: SfxKind | null;
}

/** A range of the source to drop (silence, filler, repetition). */
export interface Cut {
  startMs: number;
  endMs: number;
  reason: 'silence' | 'filler' | 'repetition' | 'off-topic' | 'manual';
  enabled: boolean;
}

export interface Analysis {
  topic: string;
  summary: string;
  language: Lang;
  audience: string;
  titleSuggestions: string[];
  hook: {
    /** On-screen hook text for the first 3 seconds. */
    text: string;
    /** Optional strongest moment in the source to tease at the very start. */
    teaserStartMs?: number;
    teaserEndMs?: number;
  };
  keySentences: string[];
  improvementNotes: string[];
  cta: { text: string; subtext?: string };
  hashtags: string[];
  /** Which engine produced this: Claude or the offline heuristic fallback. */
  engine: 'claude' | 'heuristic';
}

export type WatermarkPosition = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'top-center';

export interface Brand {
  templateId: string;
  name: string;
  handle: string;
  tagline: string;
  /** URL of the logo (served by the studio server) or empty. */
  logoUrl: string;
  colors: {
    background: string;
    backgroundAlt: string;
    primary: string;
    accent: string;
    text: string;
    mutedText: string;
    highlight: string;
    keyword: string;
  };
  fonts: {
    display: string;
    latin: string;
    arabic: string;
  };
  watermark: {
    enabled: boolean;
    position: WatermarkPosition;
    opacity: number;
  };
}

export type CaptionAnimation = 'karaoke' | 'pop' | 'bounce' | 'typewriter' | 'highlight-box';
export type CaptionPosition = 'lower-third' | 'center' | 'upper-third';

export interface CaptionSettings {
  enabled: boolean;
  animation: CaptionAnimation;
  position: CaptionPosition;
  wordsPerPage: number;
  fontSize: number;
  uppercaseLatin: boolean;
  showTranslation: boolean;
  /** Language the captions are shown in (source language unless translated). */
  language: Lang;
}

export interface AnimationSettings {
  /** 0..1 how energetic motion is. */
  intensity: number;
  zoomStrength: number;
  transitionFrames: number;
  sfxEnabled: boolean;
  sfxVolume: number;
  progressBar: boolean;
  backgroundMotion: boolean;
  removeSilences: boolean;
  minSilenceMs: number;
  /** Silence kept around speech so cuts don't feel clipped. */
  silencePaddingMs: number;
  hookDurationMs: number;
  ctaDurationMs: number;
}

export type FormatId = 'tiktok' | 'reels' | 'shorts' | 'youtube';

export interface ExportFormat {
  id: FormatId;
  label: string;
  width: number;
  height: number;
  fps: number;
}

export interface SourceMeta {
  fileName: string;
  durationMs: number;
  width: number;
  height: number;
  fps: number;
  hasAudio: boolean;
}

export type JobStatus = 'idle' | 'running' | 'done' | 'error';

export interface JobState {
  status: JobStatus;
  step: string;
  progress: number;
  error?: string;
}

export interface RenderOutput {
  id: string;
  format: FormatId;
  file: string;
  url: string;
  createdAt: string;
  status: JobStatus;
  progress: number;
  error?: string;
}

/** The whole persisted state of a remake project. */
export interface Project {
  id: string;
  createdAt: string;
  updatedAt: string;
  source: SourceMeta | null;
  /** Public URL of the source video served by the studio server. */
  sourceUrl: string;
  transcriptWords: Word[];
  silences: { startMs: number; endMs: number }[];
  analysis: Analysis | null;
  captions: CaptionSegment[];
  scenes: Scene[];
  cuts: Cut[];
  brand: Brand;
  captionSettings: CaptionSettings;
  animation: AnimationSettings;
  jobs: { analyze: JobState; rewrite: JobState };
  renders: RenderOutput[];
}

/** Props passed to the Remotion composition. A pure function of a Project. */
export interface RemakeProps {
  [key: string]: unknown;
  videoSrc: string;
  /** Base URL for sound effects (e.g. http://localhost:3333/sfx). */
  assetBase: string;
  sourceDurationMs: number;
  /** Source ranges that are kept, in playback order. */
  segments: { startMs: number; endMs: number }[];
  captions: CaptionSegment[];
  scenes: Scene[];
  analysis: Pick<Analysis, 'hook' | 'cta' | 'topic'> | null;
  brand: Brand;
  captionSettings: CaptionSettings;
  animation: AnimationSettings;
  /** Dimension hint so components can adapt to vertical vs horizontal. */
  orientation: 'vertical' | 'horizontal';
}
