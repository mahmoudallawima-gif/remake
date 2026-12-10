import React from 'react';
import type { StepProps } from '../App';
import { Section, Select, Slider, Toggle } from '../components/ui';
import type { AnimationSettings, Scene } from '../../shared/types';

const TRANSITIONS: Scene['transition'][] = ['fade', 'slide-up', 'slide-left', 'wipe', 'zoom', 'blur', 'flash'];
const ZOOMS: Scene['zoom'][] = ['none', 'in', 'out', 'punch', 'pan'];

export const AnimationStep: React.FC<StepProps> = ({ project, update }) => {
  const a = project.animation;
  const set = (fn: (x: AnimationSettings) => void) => update((p) => fn(p.animation));
  const sec = (v: number) => `${(v / 1000).toFixed(1)}s`;
  return (
    <>
      <Section title="Motion" titleAr="الحركة">
        <div className="grid-2">
          <Slider label="Energy / intensity" value={a.intensity} min={0} max={1} step={0.05} onChange={(v) => set((x) => { x.intensity = v; })} />
          <Slider label="Zoom strength" value={a.zoomStrength} min={0} max={0.35} step={0.01} onChange={(v) => set((x) => { x.zoomStrength = v; })} />
          <Slider label="Transition length (frames)" value={a.transitionFrames} min={4} max={30} onChange={(v) => set((x) => { x.transitionFrames = v; })} />
          <Toggle label="Animated background" checked={a.backgroundMotion} onChange={(v) => set((x) => { x.backgroundMotion = v; })} />
          <Toggle label="Retention progress bar" checked={a.progressBar} onChange={(v) => set((x) => { x.progressBar = v; })} />
        </div>
      </Section>
      <Section title="Pacing" titleAr="الإيقاع وحذف الصمت">
        <div className="grid-2">
          <Toggle label="Remove silences" checked={a.removeSilences} onChange={(v) => set((x) => { x.removeSilences = v; })} />
          <Slider label="Cut pauses longer than" value={a.minSilenceMs} min={200} max={1500} step={50} format={sec} onChange={(v) => set((x) => { x.minSilenceMs = v; })} />
          <Slider label="Breathing room around speech" value={a.silencePaddingMs} min={0} max={400} step={10} format={(v) => `${v}ms`} onChange={(v) => set((x) => { x.silencePaddingMs = v; })} />
          <Slider label="Hook duration" value={a.hookDurationMs} min={1500} max={5000} step={100} format={sec} onChange={(v) => set((x) => { x.hookDurationMs = v; })} />
          <Slider label="End card (CTA) duration" value={a.ctaDurationMs} min={1500} max={6000} step={100} format={sec} onChange={(v) => set((x) => { x.ctaDurationMs = v; })} />
        </div>
      </Section>
      <Section title="Sound effects" titleAr="المؤثرات الصوتية">
        <div className="grid-2">
          <Toggle label="Subtle SFX on scene changes" checked={a.sfxEnabled} onChange={(v) => set((x) => { x.sfxEnabled = v; })} />
          <Slider label="SFX volume" value={a.sfxVolume} min={0} max={1} step={0.05} onChange={(v) => set((x) => { x.sfxVolume = v; })} />
        </div>
      </Section>
      <Section title="Per-scene motion" titleAr="حركة كل مشهد">
        <table className="table">
          <thead><tr><th>#</th><th>Headline</th><th>Transition</th><th>Zoom</th><th>SFX</th></tr></thead>
          <tbody>
            {project.scenes.map((s, i) => (
              <tr key={s.id}>
                <td>{i + 1}</td>
                <td dir="auto">{s.headline}</td>
                <td><select value={s.transition} onChange={(e) => update((p) => { p.scenes[i].transition = e.target.value as Scene['transition']; })}>{TRANSITIONS.map((t) => <option key={t}>{t}</option>)}</select></td>
                <td><select value={s.zoom} onChange={(e) => update((p) => { p.scenes[i].zoom = e.target.value as Scene['zoom']; })}>{ZOOMS.map((t) => <option key={t}>{t}</option>)}</select></td>
                <td>
                  <select value={s.sfx ?? ''} onChange={(e) => update((p) => { p.scenes[i].sfx = (e.target.value || null) as Scene['sfx']; })}>
                    <option value="">none</option>
                    {['whoosh', 'pop', 'ding', 'click', 'rise'].map((t) => <option key={t}>{t}</option>)}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <Select label="Apply one transition to all scenes" value={'' as string} options={[{ value: '', label: '—' }, ...TRANSITIONS.map((t) => ({ value: t, label: t }))]} onChange={(v) => v && update((p) => p.scenes.forEach((s) => { s.transition = v as Scene['transition']; }))} />
      </Section>
    </>
  );
};
