import { brandFromTemplate, ALLAWI_ENGLISH, DEFAULT_ANIMATION, DEFAULT_CAPTION_SETTINGS } from '../shared/templates';
import { retimeWords } from '../shared/timeline';
import type { CaptionSegment, RemakeProps, Scene } from '../shared/types';

/**
 * Demo props: an Allawi English micro-lesson with no source video, so the
 * Studio shows the full design system (graphic-only scenes, captions, hook, CTA).
 */
const lines: [string, number, number][] = [
  ['Stop saying I am agree.', 0, 2200],
  ['The correct sentence is I agree.', 2300, 4800],
  ['Agree is already a verb, so we do not need am.', 4900, 8400],
  ['Here are three ways to sound natural.', 8500, 11000],
  ['I totally agree. Exactly. You are right.', 11100, 15000],
];

const captions: CaptionSegment[] = lines.map(([text, startMs, endMs], i) => ({
  id: `c${i + 1}`,
  startMs,
  endMs,
  original: text,
  text,
  words: retimeWords(text, { startMs, endMs }, [], ['agree', 'verb', 'natural', 'correct']),
}));

const scenes: Scene[] = [
  { id: 's1', kind: 'question', startMs: 0, endMs: 4800, headline: 'I am agree ❌ or I agree ✅?', question: 'Which one is correct?', answer: 'I agree', keywords: ['agree'], icon: 'question', layout: 'graphic-only', zoom: 'punch', transition: 'zoom', sfx: 'pop' },
  { id: 's2', kind: 'explain', startMs: 4800, endMs: 8400, headline: '"Agree" is already a verb', subline: 'No need for am / is / are', keywords: ['verb'], icon: 'lightbulb', layout: 'graphic-only', zoom: 'in', transition: 'slide-up', sfx: 'whoosh' },
  { id: 's3', kind: 'list', startMs: 8400, endMs: 15000, headline: '3 natural ways to agree', bullets: ['I totally agree.', 'Exactly!', "You're right."], keywords: ['natural'], icon: 'chat', layout: 'graphic-only', zoom: 'none', transition: 'wipe', sfx: 'whoosh' },
];

export const demoProps: RemakeProps = {
  videoSrc: '',
  assetBase: '',
  sourceDurationMs: 15000,
  segments: [],
  captions,
  scenes,
  analysis: {
    topic: 'Common mistake: "I am agree"',
    hook: { text: '90% of learners say this WRONG' },
    cta: { text: 'Follow for a new lesson every day', subtext: 'Save this for later' },
  },
  brand: brandFromTemplate(ALLAWI_ENGLISH),
  captionSettings: { ...DEFAULT_CAPTION_SETTINGS, language: 'en' },
  animation: DEFAULT_ANIMATION,
  orientation: 'vertical',
};
