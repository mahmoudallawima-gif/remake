import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { Project } from '../shared/types';
import { api, type Health } from './api';
import { PreviewPlayer } from './components/PreviewPlayer';
import { AnalysisStep } from './steps/AnalysisStep';
import { AnimationStep } from './steps/AnimationStep';
import { CaptionsStep } from './steps/CaptionsStep';
import { DesignStep } from './steps/DesignStep';
import { ExportStep } from './steps/ExportStep';
import { PreviewStep } from './steps/PreviewStep';
import { ScriptStep } from './steps/ScriptStep';
import { UploadStep } from './steps/UploadStep';

export interface StepProps {
  project: Project;
  update: (fn: (p: Project) => void) => void;
  replace: (p: Project) => void;
  health: Health | null;
  goTo: (step: number) => void;
}

const STEPS = [
  { title: 'Upload Video', ar: 'رفع الفيديو', C: UploadStep },
  { title: 'AI Video Analysis', ar: 'تحليل الفيديو', C: AnalysisStep },
  { title: 'Script Rewriting', ar: 'إعادة كتابة النص', C: ScriptStep },
  { title: 'Caption Generation', ar: 'الكابتشن والترجمة', C: CaptionsStep },
  { title: 'Visual Design', ar: 'الهوية البصرية', C: DesignStep },
  { title: 'Animation Settings', ar: 'إعدادات الحركة', C: AnimationStep },
  { title: 'Preview', ar: 'المعاينة', C: PreviewStep },
  { title: 'Render & Export', ar: 'التصدير', C: ExportStep },
] as const;

export const App: React.FC = () => {
  const [project, setProject] = useState<Project | null>(null);
  const [step, setStep] = useState(0);
  const [health, setHealth] = useState<Health | null>(null);
  const [saving, setSaving] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [recent, setRecent] = useState<{ id: string; fileName: string | null; topic: string | null }[]>([]);
  const saveTimer = useRef<number | null>(null);
  const latest = useRef<Project | null>(null);
  latest.current = project;

  useEffect(() => {
    api.health().then(setHealth).catch(() => setHealth(null));
    api.list().then(setRecent).catch(() => undefined);
    const id = new URLSearchParams(window.location.search).get('project');
    if (id) api.get(id).then((p) => { setProject(p); setStep(p.analysis ? 2 : 1); }).catch(() => undefined);
  }, []);

  const replace = useCallback((p: Project) => {
    setProject(p);
    const url = new URL(window.location.href);
    url.searchParams.set('project', p.id);
    window.history.replaceState(null, '', url);
  }, []);

  /** Local edit + debounced autosave. */
  const update = useCallback((fn: (p: Project) => void) => {
    setProject((prev) => {
      if (!prev) return prev;
      const next = structuredClone(prev);
      fn(next);
      return next;
    });
    if (saveTimer.current) window.clearTimeout(saveTimer.current);
    setSaving('saving');
    saveTimer.current = window.setTimeout(() => {
      if (!latest.current) return;
      api.save(latest.current).then(() => setSaving('saved')).catch(() => setSaving('error'));
    }, 700);
  }, []);

  // Poll while background jobs (analysis, rewrite, renders) are running.
  const busy = project && (project.jobs.analyze.status === 'running' || project.jobs.rewrite.status === 'running' || project.renders.some((r) => r.status === 'running'));
  useEffect(() => {
    if (!busy || !project) return;
    const t = window.setInterval(async () => {
      const fresh = await api.get(project.id).catch(() => null);
      if (!fresh) return;
      setProject((prev) => {
        if (!prev) return fresh;
        const finished =
          (prev.jobs.analyze.status === 'running' && fresh.jobs.analyze.status !== 'running') ||
          (prev.jobs.rewrite.status === 'running' && fresh.jobs.rewrite.status !== 'running');
        // A finished AI job owns the content; otherwise keep local edits and only refresh job state.
        return finished ? fresh : { ...prev, jobs: fresh.jobs, renders: fresh.renders };
      });
    }, 1500);
    return () => window.clearInterval(t);
  }, [busy, project?.id]);

  const Current = STEPS[step].C;
  const showSidePreview = project?.source && step >= 2 && step <= 5;

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="logo">▶</div>
          <div>
            <strong>AI Video Remake Studio</strong>
            <span className="ar">استوديو إعادة إنتاج الفيديو</span>
          </div>
        </div>
        <nav>
          {STEPS.map((s, i) => {
            const disabled = i > 0 && !project?.source;
            return (
              <button key={s.title} className={`step ${i === step ? 'active' : ''}`} disabled={disabled} onClick={() => setStep(i)}>
                <span className="num">{i + 1}</span>
                <span>
                  {s.title}
                  <small className="ar">{s.ar}</small>
                </span>
              </button>
            );
          })}
        </nav>
        <div className="status">
          <div>AI: {health?.ai ? <b>{health.ai}</b> : <i>offline heuristic</i>}</div>
          <div>Whisper: {health ? (health.whisper.ready ? `ready (${health.whisper.model})` : 'installs on first run') : 'server offline'}</div>
          {project ? <div>Save: {saving}</div> : null}
        </div>
        {recent.length ? (
          <div className="recent">
            <h4>Recent projects</h4>
            {recent.slice(0, 6).map((r) => (
              <a key={r.id} href={`?project=${r.id}`}>{r.topic ?? r.fileName ?? r.id}</a>
            ))}
          </div>
        ) : null}
      </aside>
      <main className="main">
        <header className="main-head">
          <h1>
            {STEPS[step].title} <span className="ar">{STEPS[step].ar}</span>
          </h1>
          <div className="nav-buttons">
            <button className="btn btn-ghost" disabled={step === 0} onClick={() => setStep(step - 1)}>← Back</button>
            <button className="btn btn-primary" disabled={step === STEPS.length - 1 || !project?.source} onClick={() => setStep(step + 1)}>Next →</button>
          </div>
        </header>
        <div className={`content ${showSidePreview ? 'with-preview' : ''}`}>
          <div className="step-body">
            {project || step === 0 ? (
              <Current project={project as Project} update={update} replace={replace} health={health} goTo={setStep} />
            ) : (
              <p>Upload a video to start.</p>
            )}
          </div>
          {showSidePreview && project ? (
            <div className="side-preview">
              <PreviewPlayer project={project} orientation="vertical" maxHeight={620} />
            </div>
          ) : null}
        </div>
      </main>
    </div>
  );
};
