import React, { useState } from 'react';
import type { StepProps } from '../App';
import { api } from '../api';
import { Button, Progress, Section } from '../components/ui';
import { EXPORT_FORMATS } from '../../shared/formats';
import type { FormatId } from '../../shared/types';

export const ExportStep: React.FC<StepProps> = ({ project, replace }) => {
  const [selected, setSelected] = useState<FormatId[]>(['tiktok']);
  const [error, setError] = useState<string | null>(null);
  const toggle = (f: FormatId) => setSelected((s) => (s.includes(f) ? s.filter((x) => x !== f) : [...s, f]));
  const start = async () => {
    setError(null);
    try {
      await api.render(project.id, selected);
      replace(await api.get(project.id));
    } catch (e) {
      setError((e as Error).message);
    }
  };
  return (
    <>
      <Section title="Export formats" titleAr="صيغ التصدير" actions={<Button onClick={start} disabled={!selected.length}>Render {selected.length} video{selected.length === 1 ? '' : 's'}</Button>}>
        <div className="formats">
          {Object.values(EXPORT_FORMATS).map((f) => (
            <label key={f.id} className={`format ${selected.includes(f.id) ? 'on' : ''}`}>
              <input type="checkbox" checked={selected.includes(f.id)} onChange={() => toggle(f.id)} />
              <div className="frame" style={{ aspectRatio: `${f.width}/${f.height}` }} />
              <b>{f.label.split(' ').slice(0, -1).join(' ')}</b>
              <span className="muted">{f.width}×{f.height} · {f.fps}fps · H.264</span>
            </label>
          ))}
        </div>
        {error ? <p className="error">{error}</p> : null}
        <p className="muted">Renders run on this machine with Remotion + FFmpeg. TikTok, Reels and Shorts share the 1080×1920 master; each is rendered separately so you can tweak per platform.</p>
      </Section>
      <Section title="Renders" titleAr="الفيديوهات المصدّرة">
        {!project.renders.length ? <p className="muted">Nothing rendered yet.</p> : null}
        <div className="renders">
          {project.renders.map((r) => (
            <div key={r.id} className="render">
              <b>{EXPORT_FORMATS[r.format].label}</b>
              <span className="muted">{new Date(r.createdAt).toLocaleString()}</span>
              {r.status === 'running' ? <Progress value={r.progress} label={`${Math.round(r.progress * 100)}%`} /> : null}
              {r.status === 'error' ? <span className="error">{r.error}</span> : null}
              {r.status === 'done' ? (
                <>
                  <video src={r.url} controls className={r.format === 'youtube' ? 'h' : 'v'} />
                  <a className="btn btn-primary" href={r.url} download>Download MP4</a>
                </>
              ) : null}
            </div>
          ))}
        </div>
      </Section>
      {project.analysis ? (
        <Section title="Post copy" titleAr="نص المنشور">
          <textarea readOnly rows={4} dir="auto" value={`${project.analysis.titleSuggestions[0] ?? ''}\n\n${project.analysis.summary}\n\n${project.analysis.hashtags.join(' ')}`} />
        </Section>
      ) : null}
    </>
  );
};
