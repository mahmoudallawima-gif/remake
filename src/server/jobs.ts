import fs from 'node:fs';
import path from 'node:path';
import { nanoid } from 'nanoid';
import { projectToProps } from '../shared/props';
import { parseSubtitles } from '../shared/subtitles';
import { segmentWords } from '../shared/timeline';
import type { FormatId, Lang } from '../shared/types';
import { config } from './config';
import { analyze, detectLang, rewriteCaptions } from './pipeline/analyze';
import { detectSilences, extractAudio, extractFrame } from './pipeline/ffmpeg';
import { renderRemake } from './pipeline/render';
import { transcribeWords } from './pipeline/transcribe';
import { getProject, projectDir, updateProject } from './store';

const setJob = (id: string, job: 'analyze' | 'rewrite', step: string, progress: number) =>
  updateProject(id, (p) => {
    p.jobs[job] = { status: 'running', step, progress };
  });

/**
 * Full analysis pipeline:
 * FFmpeg audio + silence detection → Whisper word timestamps → caption
 * segmentation → key frames → Claude (or offline) creative analysis.
 */
export const runAnalysis = async (id: string, opts: { language: Lang | 'auto'; subtitles?: string }) => {
  const dir = projectDir(id);
  const src = path.join(dir, 'source.mp4');
  try {
    const project = getProject(id);
    if (!project?.source) throw new Error('Upload a video first.');
    setJob(id, 'analyze', 'Extracting audio (FFmpeg)', 0.05);
    const wav = path.join(dir, 'audio.wav');
    await extractAudio(src, wav);

    setJob(id, 'analyze', 'Detecting silences', 0.12);
    const silences = await detectSilences(wav);

    let words;
    if (opts.subtitles) {
      setJob(id, 'analyze', 'Reading imported subtitles', 0.3);
      words = parseSubtitles(opts.subtitles);
    } else {
      setJob(id, 'analyze', 'Speech-to-text (Whisper, word timestamps)', 0.18);
      ({ words } = await transcribeWords(wav, opts.language, (p) => setJob(id, 'analyze', 'Speech-to-text (Whisper, word timestamps)', 0.18 + p * 0.5)));
    }
    if (!words.length) throw new Error('No speech was detected in this video.');

    const captions = segmentWords(words);
    const lang = opts.language === 'auto' ? detectLang(captions) : opts.language;

    setJob(id, 'analyze', 'Grabbing key frames', 0.7);
    const frames: string[] = [];
    const dur = project.source.durationMs;
    for (const [i, f] of [0.1, 0.4, 0.75].entries()) {
      const out = path.join(dir, `frame-${i}.jpg`);
      await extractFrame(src, dur * f, out).then(() => frames.push(out)).catch(() => undefined);
    }

    setJob(id, 'analyze', config.anthropic.enabled ? 'AI analysis with Claude' : 'Offline analysis (no API key)', 0.75);
    const result = await analyze(captions, frames, lang);

    updateProject(id, (p) => {
      p.transcriptWords = words;
      p.silences = silences;
      p.captions = result.captions;
      p.scenes = result.scenes;
      p.cuts = result.cuts;
      p.analysis = result.analysis;
      p.captionSettings.language = lang;
      if (lang === 'ar') p.captionSettings.uppercaseLatin = false;
      p.jobs.analyze = { status: 'done', step: 'Done', progress: 1 };
    });
  } catch (e) {
    console.error('[analyze]', e);
    updateProject(id, (p) => {
      p.jobs.analyze = { status: 'error', step: 'Failed', progress: 0, error: (e as Error).message };
    });
  }
};

export const runRewrite = async (id: string, opts: { mode: 'correct' | 'engaging'; translateTo: Lang | 'none' }) => {
  try {
    const project = getProject(id);
    if (!project?.captions.length) throw new Error('Run the analysis first.');
    setJob(id, 'rewrite', opts.mode === 'correct' ? 'Correcting captions' : 'Rewriting script', 0.3);
    const keywords = [...new Set(project.scenes.flatMap((s) => s.keywords))];
    const captions = await rewriteCaptions(project.captions, { ...opts, keywords });
    updateProject(id, (p) => {
      p.captions = captions;
      if (opts.translateTo !== 'none') p.captionSettings.showTranslation = true;
      p.jobs.rewrite = { status: 'done', step: 'Done', progress: 1 };
    });
  } catch (e) {
    console.error('[rewrite]', e);
    updateProject(id, (p) => {
      p.jobs.rewrite = { status: 'error', step: 'Failed', progress: 0, error: (e as Error).message };
    });
  }
};

/** Renders are queued one at a time: each render already uses all CPU cores. */
let renderQueue: Promise<void> = Promise.resolve();

export const queueRender = (id: string, format: FormatId) => {
  const renderId = nanoid(8);
  const file = `remake-${format}-${renderId}.mp4`;
  updateProject(id, (p) => {
    p.renders.unshift({ id: renderId, format, file, url: `/media/${id}/renders/${file}`, createdAt: new Date().toISOString(), status: 'running', progress: 0 });
  });
  const setRender = (patch: Partial<{ status: 'running' | 'done' | 'error'; progress: number; error: string }>) =>
    updateProject(id, (p) => {
      const r = p.renders.find((x) => x.id === renderId);
      if (r) Object.assign(r, patch);
    });

  renderQueue = renderQueue.then(async () => {
    try {
      const project = getProject(id);
      if (!project) throw new Error('Project not found');
      const outDir = path.join(projectDir(id), 'renders');
      fs.mkdirSync(outDir, { recursive: true });
      const props = projectToProps(project, { baseUrl: config.publicUrl, orientation: format === 'youtube' ? 'horizontal' : 'vertical' });
      let last = 0;
      await renderRemake({
        props,
        format,
        outputPath: path.join(outDir, file),
        onProgress: (progress) => {
          if (progress - last >= 0.02 || progress === 1) {
            last = progress;
            setRender({ progress });
          }
        },
      });
      setRender({ status: 'done', progress: 1 });
    } catch (e) {
      console.error('[render]', e);
      setRender({ status: 'error', error: (e as Error).message });
    }
  });
  return renderId;
};
