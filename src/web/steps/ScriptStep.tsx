import React, { useState } from 'react';
import type { StepProps } from '../App';
import { api } from '../api';
import { Button, fmtMs, Progress, Section, Select } from '../components/ui';
import { ICON_NAMES, type Scene } from '../../shared/types';

const KINDS: Scene['kind'][] = ['hook', 'title', 'explain', 'list', 'question', 'example', 'quote', 'stat', 'cta'];
const LAYOUTS: Scene['layout'][] = ['speaker-full', 'speaker-split', 'speaker-pip', 'graphic-only'];

export const ScriptStep: React.FC<StepProps> = ({ project, update, replace }) => {
  const [mode, setMode] = useState<'correct' | 'engaging'>('correct');
  const [translateTo, setTranslateTo] = useState<'none' | 'ar' | 'en'>('none');
  const job = project.jobs.rewrite;

  const run = async () => {
    await api.rewrite(project.id, mode, translateTo);
    replace(await api.get(project.id));
  };

  const setScene = (i: number, fn: (s: Scene) => void) => update((p) => fn(p.scenes[i]));

  return (
    <>
      <Section title="Rewrite the script with AI" titleAr="إعادة صياغة النص" actions={<Button onClick={run} disabled={job.status === 'running' || !project.captions.length}>Run</Button>}>
        <p className="muted">Fix spelling & grammar, or make the wording more engaging while keeping the educational meaning. Timing stays synced to the voice.</p>
        <div className="row">
          <Select label="Mode" value={mode} onChange={setMode} options={[{ value: 'correct', label: 'Correct errors only' }, { value: 'engaging', label: 'Engaging rewrite (same meaning)' }]} />
          <Select label="Add translation" value={translateTo} onChange={setTranslateTo} options={[{ value: 'none', label: 'None' }, { value: 'ar', label: '→ العربية' }, { value: 'en', label: '→ English' }]} />
        </div>
        {job.status === 'running' ? <Progress value={job.progress} label={job.step} /> : null}
        {job.status === 'error' ? <p className="error">{job.error}</p> : null}
      </Section>

      <Section title={`Scenes (${project.scenes.length})`} titleAr="المشاهد">
        <div className="scene-list">
          {project.scenes.map((s, i) => (
            <div className="scene" key={s.id}>
              <div className="scene-head">
                <b>#{i + 1}</b>
                <span className="muted">{fmtMs(s.startMs)} → {fmtMs(s.endMs)}</span>
                <select value={s.kind} onChange={(e) => setScene(i, (x) => { x.kind = e.target.value as Scene['kind']; })}>{KINDS.map((k) => <option key={k}>{k}</option>)}</select>
                <select value={s.layout} onChange={(e) => setScene(i, (x) => { x.layout = e.target.value as Scene['layout']; })}>{LAYOUTS.map((k) => <option key={k}>{k}</option>)}</select>
                <select value={s.icon ?? ''} onChange={(e) => setScene(i, (x) => { x.icon = (e.target.value || undefined) as Scene['icon']; })}>
                  <option value="">no icon</option>
                  {ICON_NAMES.map((k) => <option key={k}>{k}</option>)}
                </select>
              </div>
              <input dir="auto" className="big-input" value={s.headline} placeholder="Headline" onChange={(e) => setScene(i, (x) => { x.headline = e.target.value; })} />
              <input dir="auto" value={s.subline ?? ''} placeholder="Sub-line (optional)" onChange={(e) => setScene(i, (x) => { x.subline = e.target.value || undefined; })} />
              {s.kind === 'list' || s.bullets?.length ? (
                <textarea dir="auto" rows={3} value={(s.bullets ?? []).join('\n')} placeholder="One bullet per line (revealed progressively)" onChange={(e) => setScene(i, (x) => { x.bullets = e.target.value.split('\n').filter((b, k, arr) => b || k < arr.length - 1); })} />
              ) : null}
              {s.kind === 'question' || s.question ? (
                <div className="row">
                  <input dir="auto" value={s.question ?? ''} placeholder="Question" onChange={(e) => setScene(i, (x) => { x.question = e.target.value; })} />
                  <input dir="auto" value={s.answer ?? ''} placeholder="Answer (revealed after a beat)" onChange={(e) => setScene(i, (x) => { x.answer = e.target.value; })} />
                </div>
              ) : null}
              <input dir="auto" value={s.keywords.join(', ')} placeholder="Keywords to highlight (comma separated)" onChange={(e) => setScene(i, (x) => { x.keywords = e.target.value.split(',').map((k) => k.trim()).filter(Boolean); })} />
            </div>
          ))}
        </div>
      </Section>
    </>
  );
};
