import React from 'react';
import type { StepProps } from '../App';
import { fmtMs, Section, Select, Slider, Toggle } from '../components/ui';
import { retimeWords } from '../../shared/timeline';
import type { CaptionAnimation, CaptionPosition } from '../../shared/types';

export const CaptionsStep: React.FC<StepProps> = ({ project, update }) => {
  const cs = project.captionSettings;
  const set = (fn: (c: typeof cs) => void) => update((p) => fn(p.captionSettings));
  return (
    <>
      <Section title="Caption style" titleAr="نمط الكابتشن">
        <div className="grid-2">
          <Toggle label="Show captions" checked={cs.enabled} onChange={(v) => set((c) => { c.enabled = v; })} />
          <Toggle label="Show translation line" checked={cs.showTranslation} onChange={(v) => set((c) => { c.showTranslation = v; })} />
          <Select<CaptionAnimation>
            label="Animation"
            value={cs.animation}
            onChange={(v) => set((c) => { c.animation = v; })}
            options={[
              { value: 'karaoke', label: 'Karaoke highlight (word as spoken)' },
              { value: 'highlight-box', label: 'Highlight box' },
              { value: 'pop', label: 'Pop in' },
              { value: 'bounce', label: 'Bounce' },
              { value: 'typewriter', label: 'Typewriter' },
            ]}
          />
          <Select<CaptionPosition>
            label="Position (phone-safe)"
            value={cs.position}
            onChange={(v) => set((c) => { c.position = v; })}
            options={[{ value: 'lower-third', label: 'Lower third' }, { value: 'center', label: 'Center' }, { value: 'upper-third', label: 'Upper third' }]}
          />
          <Slider label="Words per caption" value={cs.wordsPerPage} min={1} max={8} onChange={(v) => set((c) => { c.wordsPerPage = v; })} />
          <Slider label="Font size" value={cs.fontSize} min={40} max={100} onChange={(v) => set((c) => { c.fontSize = v; })} />
          <Toggle label="UPPERCASE English words" checked={cs.uppercaseLatin} onChange={(v) => set((c) => { c.uppercaseLatin = v; })} />
        </div>
      </Section>
      <Section title="Captions & keywords" titleAr="النصوص والكلمات المهمة">
        <p className="muted">Edit any line (timing re-syncs automatically). Click a word to toggle keyword colour.</p>
        <div className="caption-list">
          {project.captions.map((c, i) => (
            <div className="caption-row" key={c.id}>
              <span className="muted time">{fmtMs(c.startMs)}</span>
              <div className="caption-edit">
                <input
                  dir="auto"
                  value={c.text}
                  onChange={(e) => update((p) => {
                    const seg = p.captions[i];
                    seg.text = e.target.value;
                    seg.words = retimeWords(e.target.value, seg, seg.words, seg.words.filter((w) => w.emphasis).map((w) => w.text));
                  })}
                />
                <div className="words" dir="auto">
                  {c.words.map((w, k) => (
                    <button key={k} className={`word ${w.emphasis ? 'on' : ''}`} onClick={() => update((p) => { p.captions[i].words[k].emphasis = !w.emphasis; })}>
                      {w.text}
                    </button>
                  ))}
                </div>
                {cs.showTranslation ? (
                  <input dir="auto" placeholder="Translation" value={c.translation ?? ''} onChange={(e) => update((p) => { p.captions[i].translation = e.target.value; })} />
                ) : null}
              </div>
            </div>
          ))}
        </div>
      </Section>
    </>
  );
};
