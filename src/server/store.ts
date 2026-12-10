import fs from 'node:fs';
import path from 'node:path';
import { nanoid } from 'nanoid';
import { ALLAWI_ENGLISH, brandFromTemplate, DEFAULT_ANIMATION, DEFAULT_CAPTION_SETTINGS } from '../shared/templates';
import type { Project } from '../shared/types';
import { config } from './config';

export const projectDir = (id: string) => path.join(config.dataDir, 'projects', id);
const projectFile = (id: string) => path.join(projectDir(id), 'project.json');

const idle = { status: 'idle' as const, step: '', progress: 0 };

export const createProject = (): Project => {
  const now = new Date().toISOString();
  const p: Project = {
    id: nanoid(10),
    createdAt: now,
    updatedAt: now,
    source: null,
    sourceUrl: '',
    transcriptWords: [],
    silences: [],
    analysis: null,
    captions: [],
    scenes: [],
    cuts: [],
    brand: brandFromTemplate(ALLAWI_ENGLISH),
    captionSettings: { ...DEFAULT_CAPTION_SETTINGS },
    animation: { ...DEFAULT_ANIMATION },
    jobs: { analyze: { ...idle }, rewrite: { ...idle } },
    renders: [],
  };
  fs.mkdirSync(projectDir(p.id), { recursive: true });
  saveProject(p);
  return p;
};

/** In-memory cache so frequent progress updates don't hammer the disk. */
const cache = new Map<string, Project>();

export const getProject = (id: string): Project | null => {
  if (!/^[\w-]+$/.test(id)) return null;
  const hit = cache.get(id);
  if (hit) return hit;
  const file = projectFile(id);
  if (!fs.existsSync(file)) return null;
  const p = JSON.parse(fs.readFileSync(file, 'utf8')) as Project;
  cache.set(id, p);
  return p;
};

export const saveProject = (p: Project) => {
  p.updatedAt = new Date().toISOString();
  cache.set(p.id, p);
  const file = projectFile(p.id);
  fs.writeFileSync(`${file}.tmp`, JSON.stringify(p, null, 2));
  fs.renameSync(`${file}.tmp`, file);
};

export const updateProject = (id: string, fn: (p: Project) => void) => {
  const p = getProject(id);
  if (!p) throw new Error(`Project ${id} not found`);
  fn(p);
  saveProject(p);
  return p;
};

export const listProjects = (): Project[] => {
  const dir = path.join(config.dataDir, 'projects');
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .map((id) => getProject(id))
    .filter((p): p is Project => Boolean(p))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
};
