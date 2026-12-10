import type { FormatId, Lang, Project } from '../shared/types';

const json = async <T>(res: Response): Promise<T> => {
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((body as { error?: string }).error ?? `HTTP ${res.status}`);
  return body as T;
};

export interface Health {
  ok: boolean;
  ai: string | null;
  whisper: { ready: boolean; model: string };
}

export const api = {
  health: () => fetch('/api/health').then((r) => json<Health>(r)),
  list: () => fetch('/api/projects').then((r) => json<{ id: string; updatedAt: string; fileName: string | null; topic: string | null }[]>(r)),
  get: (id: string) => fetch(`/api/projects/${id}`).then((r) => json<Project>(r)),
  save: (p: Project) =>
    fetch(`/api/projects/${p.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ captions: p.captions, scenes: p.scenes, cuts: p.cuts, brand: p.brand, captionSettings: p.captionSettings, animation: p.animation, analysis: p.analysis }),
    }).then((r) => json<Project>(r)),
  upload: (file: File, onProgress: (p: number) => void) =>
    new Promise<Project>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      const form = new FormData();
      form.append('video', file);
      xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
      xhr.onload = () => {
        const body = JSON.parse(xhr.responseText || '{}');
        if (xhr.status >= 400) reject(new Error(body.error ?? `HTTP ${xhr.status}`));
        else resolve(body as Project);
      };
      xhr.onerror = () => reject(new Error('Upload failed'));
      xhr.open('POST', '/api/projects');
      xhr.send(form);
    }),
  uploadLogo: (id: string, file: File) => {
    const form = new FormData();
    form.append('logo', file);
    return fetch(`/api/projects/${id}/logo`, { method: 'POST', body: form }).then((r) => json<Project>(r));
  },
  analyze: (id: string, language: Lang | 'auto', subtitles?: string) =>
    fetch(`/api/projects/${id}/analyze`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ language, subtitles }) }).then((r) => json(r)),
  rewrite: (id: string, mode: 'correct' | 'engaging', translateTo: Lang | 'none') =>
    fetch(`/api/projects/${id}/rewrite`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mode, translateTo }) }).then((r) => json(r)),
  render: (id: string, formats: FormatId[]) =>
    fetch(`/api/projects/${id}/render`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ formats }) }).then((r) => json(r)),
};
