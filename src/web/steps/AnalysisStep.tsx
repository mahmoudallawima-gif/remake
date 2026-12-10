import React, { useState } from 'react';
import type { StepProps } from '../App';
import { api } from '../api';
import { Button, Field, fmtMs, Progress, Section, Select, Toggle } from '../components/ui';
import { computeKeepSegments, totalDuration } from '../../shared/timeline';

export const AnalysisStep: React.FC<StepProps> = ({ project, update, replace, health }) => {
  const [language, setLanguage] = useState<'auto' | 'ar' | 'en'>('auto');
  const [subtitles, setSubtitles] = useState<{ name: string; text: string } | null>(null);
  const job = project.jobs.analyze;
  const a = project.analysis;

  const start = async () => {
    await api.analyze(project.id, language, subtitles?.text);
    replace(await api.get(project.id));
  };

  const keep = project.source ? computeKeepSegments(project.source.durationMs, project.silences, project.cuts, project.animation) : [];
  const saved = project.source ? project.source.durationMs - totalDuration(keep) : 0;

  return (
    <>
      <Section
        title="Analyse the original video"
        titleAr="تحليل الفيديو الأصلي"
        actions={
          <Button onClick={start} disabled={job.status === 'running'}>
            {a ? 'Re-run analysis' : 'Start AI analysis'}
          </Button>
        }
      >
        <p className="muted">
          FFmpeg extracts the audio and finds silences, Whisper transcribes every word with timestamps, then{' '}
          {health?.ai ? <b>Claude ({health.ai})</b> : <b>the offline analyser</b>} designs the remake: topic, hook, key sentences, scenes, cuts and titles.
        </p>
        <div className="row">
          <Select label="Spoken language" value={language} onChange={setLanguage} options={[{ value: 'auto', label: 'Auto-detect' }, { value: 'ar', label: 'العربية' }, { value: 'en', label: 'English' }]} />
          <Field label="Optional: import existing subtitles (.srt / .vtt) instead of Whisper">
            <input type="file" accept=".srt,.vtt,text/vtt" onChange={async (e) => { const f = e.target.files?.[0]; setSubtitles(f ? { name: f.name, text: await f.text() } : null); }} />
          </Field>
        </div>
        {job.status === 'running' ? <Progress value={job.progress} label={job.step} /> : null}
        {job.status === 'error' ? <p className="error">{job.error}</p> : null}
      </Section>

      {a ? (
        <>
          <Section title="Overview" titleAr="نظرة عامة">
            <div className="meta-grid">
              <div><span>Topic</span><b>{a.topic}</b></div>
              <div><span>Language</span><b>{a.language === 'ar' ? 'العربية' : 'English'}</b></div>
              <div><span>Audience</span><b>{a.audience}</b></div>
              <div><span>Engine</span><b>{a.engine === 'claude' ? 'Claude' : 'Offline heuristic'}</b></div>
            </div>
            <p dir="auto">{a.summary}</p>
          </Section>
          <Section title="Hook (first 3 seconds)" titleAr="الخطّاف في أول 3 ثوانٍ">
            <input
              className="big-input"
              dir="auto"
              value={a.hook.text}
              onChange={(e) => update((p) => { p.analysis!.hook.text = e.target.value; })}
            />
            {a.hook.teaserStartMs != null ? (
              <Toggle
                label={`Flash-forward teaser from ${fmtMs(a.hook.teaserStartMs)} at the very start`}
                checked={a.hook.teaserEndMs != null}
                onChange={(v) => update((p) => {
                  if (v) p.analysis!.hook.teaserEndMs = (p.analysis!.hook.teaserStartMs ?? 0) + 3000;
                  else p.analysis!.hook.teaserEndMs = undefined;
                })}
              />
            ) : null}
          </Section>
          <Section title="Title suggestions" titleAr="عناوين مقترحة">
            <ul className="chips-list" dir="auto">
              {a.titleSuggestions.map((t) => (
                <li key={t} onClick={() => navigator.clipboard?.writeText(t)} title="Click to copy">{t}</li>
              ))}
            </ul>
            <p className="muted" dir="auto">{a.hashtags.join(' ')}</p>
          </Section>
          <Section title="Key sentences" titleAr="أهم الجمل">
            <ol dir="auto">{a.keySentences.map((s) => <li key={s}>{s}</li>)}</ol>
          </Section>
          <Section title={`Cuts — removes ${fmtMs(saved)} of silence & filler`} titleAr="الأجزاء المحذوفة">
            <Toggle label="Remove silences automatically" checked={project.animation.removeSilences} onChange={(v) => update((p) => { p.animation.removeSilences = v; })} />
            <table className="table">
              <thead><tr><th /><th>From</th><th>To</th><th>Reason</th><th>Text</th></tr></thead>
              <tbody>
                {project.cuts.map((c, i) => (
                  <tr key={i}>
                    <td><input type="checkbox" checked={c.enabled} onChange={(e) => update((p) => { p.cuts[i].enabled = e.target.checked; })} /></td>
                    <td>{fmtMs(c.startMs)}</td>
                    <td>{fmtMs(c.endMs)}</td>
                    <td>{c.reason}</td>
                    <td dir="auto" className="muted">{project.captions.find((x) => x.startMs === c.startMs)?.text ?? ''}</td>
                  </tr>
                ))}
                {!project.cuts.length ? <tr><td colSpan={5} className="muted">No content cuts suggested — only silences will be removed.</td></tr> : null}
              </tbody>
            </table>
          </Section>
          <Section title="Improvement notes" titleAr="ملاحظات للتحسين">
            <ul dir="auto">{a.improvementNotes.map((n) => <li key={n}>{n}</li>)}</ul>
          </Section>
        </>
      ) : null}
    </>
  );
};
