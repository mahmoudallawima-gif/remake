import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import multer from 'multer';
import type { Lang, Project } from '../shared/types';
import { EXPORT_FORMATS } from '../shared/formats';
import { config } from './config';
import { queueRender, runAnalysis, runRewrite } from './jobs';
import { probe } from './pipeline/ffmpeg';
import { whisperReady } from './pipeline/transcribe';
import { createProject, getProject, listProjects, projectDir, updateProject } from './store';

fs.mkdirSync(path.join(config.dataDir, 'projects'), { recursive: true });

const app = express();
app.use(express.json({ limit: '20mb' }));

// CORS for the Vite dev server and the headless renderer.
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Range');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  if (req.method === 'OPTIONS') return void res.sendStatus(204);
  next();
});

// Media: source videos, logos and renders (express.static supports Range requests).
app.use('/media', express.static(path.join(config.dataDir, 'projects'), { fallthrough: false }));
app.use('/sfx', express.static(path.join(config.publicDir, 'sfx')));

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => {
      const tmp = path.join(config.dataDir, 'tmp');
      fs.mkdirSync(tmp, { recursive: true });
      cb(null, tmp);
    },
  }),
  limits: { fileSize: 2 * 1024 * 1024 * 1024 },
});

const mustGet = (id: string): Project => {
  const p = getProject(id);
  if (!p) throw Object.assign(new Error('Project not found'), { status: 404 });
  return p;
};

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, ai: config.anthropic.enabled ? config.anthropic.model : null, whisper: { ready: whisperReady(), model: config.whisper.model }, formats: Object.values(EXPORT_FORMATS) });
});

app.get('/api/projects', (_req, res) => {
  res.json(listProjects().map((p) => ({ id: p.id, updatedAt: p.updatedAt, fileName: p.source?.fileName ?? null, topic: p.analysis?.topic ?? null })));
});

app.post('/api/projects', upload.single('video'), async (req, res, next) => {
  try {
    if (!req.file) throw Object.assign(new Error('No video uploaded (field "video").'), { status: 400 });
    const project = createProject();
    const dest = path.join(projectDir(project.id), 'source.mp4');
    fs.renameSync(req.file.path, dest);
    const meta = await probe(dest, req.file.originalname);
    const updated = updateProject(project.id, (p) => {
      p.source = meta;
      p.sourceUrl = `/media/${p.id}/source.mp4`;
    });
    res.json(updated);
  } catch (e) {
    next(e);
  }
});

app.get('/api/projects/:id', (req, res) => {
  res.json(mustGet(req.params.id));
});

/** Save edits from the studio (brand, captions, scenes, cuts, settings). */
const EDITABLE = ['captions', 'scenes', 'cuts', 'brand', 'captionSettings', 'animation', 'analysis'] as const;
app.put('/api/projects/:id', (req, res) => {
  mustGet(req.params.id);
  const body = req.body as Partial<Project>;
  const updated = updateProject(req.params.id, (p) => {
    for (const key of EDITABLE) if (body[key] !== undefined) (p as unknown as Record<string, unknown>)[key] = body[key];
  });
  res.json(updated);
});

app.post('/api/projects/:id/analyze', (req, res) => {
  const p = mustGet(req.params.id);
  if (p.jobs.analyze.status === 'running') return void res.status(409).json({ error: 'Analysis already running' });
  const language = (req.body?.language ?? 'auto') as Lang | 'auto';
  updateProject(p.id, (x) => (x.jobs.analyze = { status: 'running', step: 'Queued', progress: 0 }));
  const subtitles = typeof req.body?.subtitles === 'string' && req.body.subtitles.trim() ? (req.body.subtitles as string) : undefined;
  void runAnalysis(p.id, { language, subtitles });
  res.json({ ok: true });
});

app.post('/api/projects/:id/rewrite', (req, res) => {
  const p = mustGet(req.params.id);
  const mode = req.body?.mode === 'engaging' ? 'engaging' : 'correct';
  const translateTo = (['ar', 'en'].includes(req.body?.translateTo) ? req.body.translateTo : 'none') as Lang | 'none';
  updateProject(p.id, (x) => (x.jobs.rewrite = { status: 'running', step: 'Queued', progress: 0 }));
  void runRewrite(p.id, { mode, translateTo });
  res.json({ ok: true });
});

app.post('/api/projects/:id/logo', upload.single('logo'), (req, res) => {
  const p = mustGet(req.params.id);
  if (!req.file) return void res.status(400).json({ error: 'No logo uploaded' });
  const ext = path.extname(req.file.originalname).toLowerCase().replace(/[^.a-z]/g, '') || '.png';
  const name = `logo-${Date.now()}${ext}`;
  fs.renameSync(req.file.path, path.join(projectDir(p.id), name));
  const updated = updateProject(p.id, (x) => (x.brand.logoUrl = `/media/${p.id}/${name}`));
  res.json(updated);
});

app.post('/api/projects/:id/render', (req, res) => {
  const p = mustGet(req.params.id);
  const formats = (Array.isArray(req.body?.formats) ? req.body.formats : [req.body?.format ?? 'tiktok']).filter((f: string) => f in EXPORT_FORMATS);
  if (!formats.length) return void res.status(400).json({ error: 'Unknown format' });
  const ids = formats.map((f: keyof typeof EXPORT_FORMATS) => queueRender(p.id, f));
  res.json({ ok: true, renderIds: ids });
});

// Production: serve the built studio UI.
const webDist = path.join(config.rootDir, 'dist');
if (fs.existsSync(webDist)) {
  app.use(express.static(webDist));
  app.get(/^\/(?!api|media|sfx).*/, (_req, res) => res.sendFile(path.join(webDist, 'index.html')));
}

app.use((err: Error & { status?: number }, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  res.status(err.status ?? 500).json({ error: err.message });
});

app.listen(config.port, () => {
  console.log(`AI Video Remake Studio server → http://localhost:${config.port}`);
  console.log(`  AI analysis: ${config.anthropic.enabled ? config.anthropic.model : 'offline heuristic (set ANTHROPIC_API_KEY to enable Claude)'}`);
  console.log(`  Whisper: ${whisperReady() ? `ready (${config.whisper.model})` : 'not installed yet — run `npm run setup:whisper` (or it installs on first analysis)'}`);
});
