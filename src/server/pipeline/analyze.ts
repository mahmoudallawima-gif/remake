import fs from 'node:fs';
import { z } from 'zod';
import { isArabic, normalizeWord, retimeWords } from '../../shared/timeline';
import { ICON_NAMES, type Analysis, type CaptionSegment, type Cut, type Lang, type Scene, type SceneKind } from '../../shared/types';
import { config } from '../config';
import { askClaude } from './ai';

const SCENE_KINDS = ['hook', 'title', 'explain', 'list', 'question', 'example', 'quote', 'stat', 'cta'] as const;
const LAYOUTS = ['speaker-full', 'speaker-split', 'speaker-pip', 'graphic-only'] as const;
const ZOOMS = ['none', 'in', 'out', 'punch', 'pan'] as const;
const TRANSITIONS = ['fade', 'slide-up', 'slide-left', 'wipe', 'zoom', 'blur', 'flash'] as const;
const SFX = ['whoosh', 'pop', 'ding', 'click', 'rise', 'none'] as const;

const AnalysisSchema = z.object({
  topic: z.string(),
  summary: z.string(),
  language: z.enum(['ar', 'en']),
  audience: z.string(),
  titleSuggestions: z.array(z.string()),
  hookText: z.string().describe('Max ~8 words. Shown huge on screen during the first 3 seconds.'),
  teaserCaptionId: z.string().describe('id of the single most intriguing caption to flash-forward at the start, or "" for none'),
  keySentences: z.array(z.string()),
  improvementNotes: z.array(z.string()),
  ctaText: z.string(),
  ctaSubtext: z.string(),
  hashtags: z.array(z.string()),
  cuts: z.array(
    z.object({
      captionId: z.string(),
      reason: z.enum(['filler', 'repetition', 'off-topic']),
    }),
  ),
  keywords: z.array(z.string()).describe('Important words (exact spelling from the transcript) to colour-highlight when spoken'),
  scenes: z.array(
    z.object({
      fromCaptionId: z.string(),
      toCaptionId: z.string(),
      kind: z.enum(SCENE_KINDS),
      headline: z.string(),
      subline: z.string(),
      bullets: z.array(z.string()),
      question: z.string(),
      answer: z.string(),
      keywords: z.array(z.string()),
      icon: z.enum(ICON_NAMES),
      layout: z.enum(LAYOUTS),
      zoom: z.enum(ZOOMS),
      transition: z.enum(TRANSITIONS),
      sfx: z.enum(SFX),
    }),
  ),
});

const SYSTEM = `You are a senior short-form video editor and educational content strategist (TikTok, Instagram Reels, YouTube Shorts).
You receive the timed transcript of an existing educational video (plus a few frames) and you design a complete creative RE-PRODUCTION of it
— not filters: new structure, on-screen graphics, kinetic text and pacing — that keeps every essential piece of information and the teaching intent.

Rules:
- Write all on-screen text (headline, bullets, question, answer, hook, CTA, titles) in the video's language. Arabic stays Arabic, English stays English.
- Hook: the first 3 seconds must stop the scroll (curiosity gap, bold claim, common mistake, or a question). Max ~8 words.
- Scenes cover the whole kept transcript in order, using caption ids. Change the visual every 2–6 seconds of speech; vary layouts, zooms and transitions so attention never drops, but keep it tasteful.
- Use 'graphic-only' for definitions, lists, rules and comparisons; 'speaker-split' when the speaker matters and graphics support; 'speaker-full' for emotional or personal moments; 'speaker-pip' for examples.
- Use 'question' scenes with question + answer for quizzes, 'list' with bullets for steps (bullets revealed progressively), 'stat' when a number is the point (put the number in the headline).
- Headlines: 2–7 words, punchy, never a full transcript sentence. Empty strings for unused optional fields.
- Cuts: only filler, repeated takes, false starts, or off-topic tangents. Never cut core information.
- Sound effects: 'none' on most scenes; at most one every few scenes.
- Title suggestions: 3–5 scroll-stopping titles. CTA: invite to follow / save / comment, matching the page tone.`;

export const analyzeWithClaude = async (captions: CaptionSegment[], framePaths: string[], lang: Lang): Promise<{ analysis: Analysis; scenes: Scene[]; cuts: Cut[]; captions: CaptionSegment[] }> => {
  const transcript = captions.map((c) => `[${c.id}] (${(c.startMs / 1000).toFixed(1)}s–${(c.endMs / 1000).toFixed(1)}s) ${c.text}`).join('\n');
  const images = framePaths
    .filter((p) => fs.existsSync(p))
    .map((p) => ({ type: 'image' as const, source: { type: 'base64' as const, media_type: 'image/jpeg' as const, data: fs.readFileSync(p).toString('base64') } }));
  const out = await askClaude({
    system: SYSTEM,
    schema: AnalysisSchema,
    content: [
      ...images,
      { type: 'text', text: `Detected language: ${lang}\n\n<transcript>\n${transcript}\n</transcript>\n\nDesign the remake.` },
    ],
  });
  return fromAiOutput(out, captions);
};

const fromAiOutput = (out: z.infer<typeof AnalysisSchema>, captions: CaptionSegment[]) => {
  const byId = new Map(captions.map((c, i) => [c.id, { c, i }]));
  const scenes: Scene[] = [];
  out.scenes.forEach((s, n) => {
    const a = byId.get(s.fromCaptionId);
    const b = byId.get(s.toCaptionId) ?? a;
    if (!a || !b) return;
    scenes.push({
      id: `s${n + 1}`,
      kind: s.kind,
      startMs: a.c.startMs,
      endMs: Math.max(b.c.endMs, a.c.endMs),
      headline: s.headline,
      subline: s.subline || undefined,
      bullets: s.bullets.length ? s.bullets : undefined,
      question: s.question || undefined,
      answer: s.answer || undefined,
      keywords: s.keywords,
      icon: s.icon,
      layout: s.layout,
      zoom: s.zoom,
      transition: s.transition,
      sfx: s.sfx === 'none' ? null : s.sfx,
    });
  });
  const cuts: Cut[] = out.cuts.flatMap((c) => {
    const hit = byId.get(c.captionId);
    return hit ? [{ startMs: hit.c.startMs, endMs: hit.c.endMs, reason: c.reason, enabled: true }] : [];
  });
  const teaser = byId.get(out.teaserCaptionId)?.c;
  const analysis: Analysis = {
    topic: out.topic,
    summary: out.summary,
    language: out.language,
    audience: out.audience,
    titleSuggestions: out.titleSuggestions,
    hook: { text: out.hookText, teaserStartMs: teaser?.startMs, teaserEndMs: teaser?.endMs },
    keySentences: out.keySentences,
    improvementNotes: out.improvementNotes,
    cta: { text: out.ctaText, subtext: out.ctaSubtext || undefined },
    hashtags: out.hashtags,
    engine: 'claude',
  };
  return { analysis, scenes, cuts, captions: markKeywords(captions, [...out.keywords, ...scenes.flatMap((s) => s.keywords)]) };
};

const markKeywords = (captions: CaptionSegment[], keywords: string[]) => {
  const kw = new Set(keywords.flatMap((k) => k.split(/\s+/)).map(normalizeWord).filter((w) => w.length > 1));
  return captions.map((c) => ({ ...c, words: c.words.map((w) => ({ ...w, emphasis: kw.has(normalizeWord(w.text)) })) }));
};

// ---------------------------------------------------------------------------
// Offline heuristic analysis — keeps the studio fully usable without an API key.
// ---------------------------------------------------------------------------

const STOP_EN = new Set('the a an and or but so to of in on at for with is are was were be been it this that these those you your i we they he she my our me us them as by from not do does did have has had will would can could should just very really like okay ok um uh'.split(' '));
const STOP_AR = new Set('في من على إلى عن مع هذا هذه ذلك تلك هو هي هم أنا نحن أنت انت كان كانت يكون ما ماذا لا لم لن قد و أو ثم يعني يا اللي الي التي الذي هل كل بعض'.split(' '));
const FILLERS = /^(um+|uh+|erm+|hmm+|like|you know|يعني|اه+|امم+)[.,!?،]*$/i;

export const analyzeHeuristic = (captions: CaptionSegment[], lang: Lang) => {
  const freq = new Map<string, number>();
  for (const c of captions)
    for (const w of c.words) {
      const n = normalizeWord(w.text);
      if (n.length < 4 || STOP_EN.has(n) || STOP_AR.has(n)) continue;
      freq.set(n, (freq.get(n) ?? 0) + 1);
    }
  const keywords = [...freq.entries()].sort((a, b) => b[1] - a[1] || b[0].length - a[0].length).slice(0, 12).map(([w]) => w);
  const kwSet = new Set(keywords);

  const cuts: Cut[] = captions
    .filter((c) => c.words.length > 0 && c.words.every((w) => FILLERS.test(w.text)))
    .map((c) => ({ startMs: c.startMs, endMs: c.endMs, reason: 'filler' as const, enabled: true }));
  // Repeated takes: identical consecutive sentences → drop the first.
  captions.forEach((c, i) => {
    const next = captions[i + 1];
    if (next && normalizeWord(c.text) === normalizeWord(next.text)) cuts.push({ startMs: c.startMs, endMs: c.endMs, reason: 'repetition', enabled: true });
  });

  const questionIdx = captions.findIndex((c) => /[?؟]/.test(c.text));
  const first = captions[0]?.text ?? '';
  const hookSrc = questionIdx >= 0 ? captions[questionIdx].text : first;
  const hookText = shorten(hookSrc, 8);

  const kinds: SceneKind[] = ['explain', 'example', 'explain', 'quote'];
  const layouts: Scene['layout'][] = ['speaker-split', 'graphic-only', 'speaker-full', 'speaker-pip'];
  const zooms: Scene['zoom'][] = ['in', 'punch', 'out', 'pan'];
  const transitions: Scene['transition'][] = ['slide-up', 'zoom', 'wipe', 'flash', 'blur', 'slide-left'];
  const icons: Scene['icon'][] = ['lightbulb', 'book', 'target', 'chat', 'brain', 'check', 'star'];

  const scenes: Scene[] = [];
  let group: CaptionSegment[] = [];
  const flush = () => {
    if (!group.length) return;
    const n = scenes.length;
    const text = group.map((g) => g.text).join(' ');
    const isQ = /[?؟]/.test(group[0].text) && group.length > 1;
    const sceneKw = group.flatMap((g) => g.words.map((w) => normalizeWord(w.text))).filter((w) => kwSet.has(w));
    scenes.push({
      id: `s${n + 1}`,
      kind: isQ ? 'question' : /\d/.test(text) ? 'stat' : kinds[n % kinds.length],
      startMs: group[0].startMs,
      endMs: group[group.length - 1].endMs,
      headline: shorten(isQ ? group[0].text : headlineFrom(text, sceneKw), 6),
      question: isQ ? group[0].text : undefined,
      answer: isQ ? shorten(group[1].text, 6) : undefined,
      keywords: [...new Set(sceneKw)].slice(0, 4),
      icon: isQ ? 'question' : icons[n % icons.length],
      layout: isQ ? 'graphic-only' : layouts[n % layouts.length],
      zoom: zooms[n % zooms.length],
      transition: transitions[n % transitions.length],
      sfx: n % 3 === 1 ? 'whoosh' : n % 3 === 2 ? 'pop' : null,
    });
    group = [];
  };
  const cutStarts = new Set(cuts.map((c) => c.startMs));
  for (const c of captions) {
    if (cutStarts.has(c.startMs)) continue; // fillers / repeated takes never become headlines
    group.push(c);
    const dur = group[group.length - 1].endMs - group[0].startMs;
    if (dur > 4500 || group.length >= 2) flush();
  }
  flush();

  const ar = lang === 'ar';
  const analysis: Analysis = {
    topic: shorten(first, 10),
    summary: captions.slice(0, 3).map((c) => c.text).join(' '),
    language: lang,
    audience: ar ? 'متعلمون على وسائل التواصل' : 'Learners on social media',
    titleSuggestions: [hookText, ar ? `لا ترتكب هذا الخطأ: ${shorten(first, 5)}` : `Stop making this mistake: ${shorten(first, 5)}`],
    hook: { text: hookText },
    keySentences: [...captions].sort((a, b) => score(b, kwSet) - score(a, kwSet)).slice(0, 5).map((c) => c.text),
    improvementNotes: [
      ar ? 'تم تشغيل التحليل المحلي. أضف ANTHROPIC_API_KEY لتحليل إبداعي أعمق.' : 'Offline heuristic analysis. Add ANTHROPIC_API_KEY for a deeper creative analysis.',
    ],
    cta: { text: ar ? 'تابعني لدرس جديد كل يوم' : 'Follow for a new lesson every day', subtext: ar ? 'احفظ الفيديو للمراجعة' : 'Save this for later' },
    hashtags: ar ? ['#تعلم_الانجليزية', '#تعليم'] : ['#learnenglish', '#education'],
    engine: 'heuristic',
  };
  return { analysis, scenes, cuts, captions: markKeywords(captions, keywords) };
};

const shorten = (text: string, maxWords: number) => {
  const words = text.replace(/\s+/g, ' ').trim().split(' ');
  return words.length <= maxWords ? text.trim() : `${words.slice(0, maxWords).join(' ')}…`;
};
const headlineFrom = (text: string, kws: string[]) => {
  const words = text.split(/\s+/);
  const idx = words.findIndex((w) => kws.includes(normalizeWord(w)));
  return idx > 2 ? words.slice(Math.max(0, idx - 2), idx + 4).join(' ') : text;
};
const score = (c: CaptionSegment, kw: Set<string>) => c.words.filter((w) => kw.has(normalizeWord(w.text))).length + c.words.length * 0.05;

export const detectLang = (captions: CaptionSegment[]): Lang => {
  const text = captions.map((c) => c.text).join(' ');
  const ar = [...text].filter((ch) => isArabic(ch)).length;
  return ar > text.length * 0.2 ? 'ar' : 'en';
};

export const analyze = async (captions: CaptionSegment[], framePaths: string[], lang: Lang) =>
  config.anthropic.enabled ? analyzeWithClaude(captions, framePaths, lang) : analyzeHeuristic(captions, lang);

// ---------------------------------------------------------------------------
// Script rewriting / grammar correction / translation (kept time-synced).
// ---------------------------------------------------------------------------

const RewriteSchema = z.object({
  captions: z.array(z.object({ id: z.string(), text: z.string(), translation: z.string() })),
});

export const rewriteCaptions = async (
  captions: CaptionSegment[],
  opts: { mode: 'correct' | 'engaging'; translateTo: Lang | 'none'; keywords: string[] },
): Promise<CaptionSegment[]> => {
  if (!config.anthropic.enabled) {
    // Offline: tidy spacing, capitalise sentence starts, strip fillers.
    return captions.map((c) => {
      const text = c.text
        .split(/\s+/)
        .filter((w) => !FILLERS.test(w))
        .join(' ')
        .replace(/\s+([,.!?،؟])/g, '$1')
        .replace(/^\p{Ll}/u, (m) => m.toUpperCase());
      return { ...c, text, words: retimeWords(text, c, c.words, opts.keywords) };
    });
  }
  const out = await askClaude({
    system: `You edit captions for educational short videos. For each caption, return its id and:
- text: ${opts.mode === 'correct' ? 'the same sentence with spelling, grammar and punctuation corrected. Keep the wording otherwise; keep the word count close to the original.' : 'a tighter, more engaging version of the same sentence that keeps the exact educational meaning and stays in the same language. Keep it about as long as the original or shorter, because it must fit the same spoken time.'}
- translation: ${opts.translateTo === 'none' ? 'an empty string' : `a natural ${opts.translateTo === 'ar' ? 'Modern Standard Arabic' : 'English'} translation`}.
Never invent facts. Do not merge or split captions. Keep teaching examples (e.g. the English phrases being taught) verbatim.`,
    schema: RewriteSchema,
    content: [{ type: 'text', text: JSON.stringify(captions.map((c) => ({ id: c.id, text: c.original }))) }],
  });
  const byId = new Map(out.captions.map((c) => [c.id, c]));
  return captions.map((c) => {
    const r = byId.get(c.id);
    if (!r) return c;
    const text = r.text.trim() || c.text;
    return { ...c, text, translation: r.translation || undefined, words: retimeWords(text, c, c.words, opts.keywords) };
  });
};
