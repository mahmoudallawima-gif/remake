import React from 'react';
import type { StepProps } from '../App';
import { api } from '../api';
import { ColorInput, Field, Section, Select, Slider, Toggle } from '../components/ui';
import { applyTemplate, FONT_CHOICES, TEMPLATES } from '../../shared/templates';
import type { Brand, WatermarkPosition } from '../../shared/types';

const COLOR_LABELS: Record<keyof Brand['colors'], string> = {
  background: 'Background',
  backgroundAlt: 'Background 2',
  primary: 'Primary',
  accent: 'Accent',
  text: 'Text',
  mutedText: 'Muted text',
  highlight: 'Spoken-word highlight',
  keyword: 'Keyword colour',
};

export const DesignStep: React.FC<StepProps> = ({ project, update, replace }) => {
  const b = project.brand;
  const set = (fn: (x: Brand) => void) => update((p) => fn(p.brand));
  return (
    <>
      <Section title="Templates" titleAr="القوالب الجاهزة">
        <div className="templates">
          {TEMPLATES.map((t) => (
            <button
              key={t.id}
              className={`template ${b.templateId === t.id ? 'active' : ''}`}
              onClick={() => update((p) => {
                const logo = p.brand.logoUrl;
                Object.assign(p, applyTemplate(t, p));
                p.brand.logoUrl = logo;
              })}
              style={{ background: `linear-gradient(150deg, ${t.brand.colors.background}, ${t.brand.colors.backgroundAlt})`, color: t.brand.colors.text }}
            >
              <span className="swatches">
                {[t.brand.colors.primary, t.brand.colors.accent, t.brand.colors.keyword].map((c, k) => <i key={k} style={{ background: c }} />)}
              </span>
              <strong style={{ color: t.brand.colors.accent }}>{t.name}</strong>
              <span className="ar">{t.nameAr}</span>
              <small>{t.description}</small>
            </button>
          ))}
        </div>
      </Section>
      <Section title="Brand" titleAr="الاسم التجاري والشعار">
        <div className="grid-2">
          <Field label="Brand name"><input value={b.name} onChange={(e) => set((x) => { x.name = e.target.value; })} /></Field>
          <Field label="Handle"><input value={b.handle} onChange={(e) => set((x) => { x.handle = e.target.value; })} /></Field>
          <Field label="Tagline"><input dir="auto" value={b.tagline} onChange={(e) => set((x) => { x.tagline = e.target.value; })} /></Field>
          <Field label="Logo (PNG/JPG/SVG)">
            <input type="file" accept="image/*" onChange={async (e) => { const f = e.target.files?.[0]; if (f) replace(await api.uploadLogo(project.id, f)); }} />
          </Field>
        </div>
        {b.logoUrl ? <img className="logo-preview" src={b.logoUrl} alt="logo" /> : null}
      </Section>
      <Section title="Colours" titleAr="الألوان">
        <div className="colors">
          {(Object.keys(COLOR_LABELS) as (keyof Brand['colors'])[]).map((k) => (
            <ColorInput key={k} label={COLOR_LABELS[k]} value={b.colors[k]} onChange={(v) => set((x) => { x.colors[k] = v; })} />
          ))}
        </div>
      </Section>
      <Section title="Fonts" titleAr="الخطوط">
        <div className="grid-3">
          <Select label="Display / titles" value={b.fonts.display} options={FONT_CHOICES.display} onChange={(v) => set((x) => { x.fonts.display = v; })} />
          <Select label="English text" value={b.fonts.latin} options={FONT_CHOICES.latin} onChange={(v) => set((x) => { x.fonts.latin = v; })} />
          <Select label="Arabic text الخط العربي" value={b.fonts.arabic} options={FONT_CHOICES.arabic} onChange={(v) => set((x) => { x.fonts.arabic = v; })} />
        </div>
      </Section>
      <Section title="Watermark" titleAr="العلامة المائية">
        <div className="grid-3">
          <Toggle label="Show watermark" checked={b.watermark.enabled} onChange={(v) => set((x) => { x.watermark.enabled = v; })} />
          <Select<WatermarkPosition>
            label="Position"
            value={b.watermark.position}
            options={['top-left', 'top-center', 'top-right', 'bottom-left', 'bottom-right']}
            onChange={(v) => set((x) => { x.watermark.position = v; })}
          />
          <Slider label="Opacity" value={b.watermark.opacity} min={0.2} max={1} step={0.05} onChange={(v) => set((x) => { x.watermark.opacity = v; })} />
        </div>
      </Section>
    </>
  );
};
