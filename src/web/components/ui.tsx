import React from 'react';

export const Section: React.FC<{ title: string; titleAr?: string; children: React.ReactNode; actions?: React.ReactNode }> = ({ title, titleAr, children, actions }) => (
  <section className="card">
    <header className="card-head">
      <h3>
        {title} {titleAr ? <span className="ar">{titleAr}</span> : null}
      </h3>
      {actions}
    </header>
    {children}
  </section>
);

export const Field: React.FC<{ label: string; children: React.ReactNode; hint?: string }> = ({ label, children, hint }) => (
  <label className="field">
    <span className="field-label">{label}</span>
    {children}
    {hint ? <span className="hint">{hint}</span> : null}
  </label>
);

export const Button: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'ghost' | 'danger' }> = ({ variant = 'primary', className, ...rest }) => (
  <button {...rest} className={`btn btn-${variant} ${className ?? ''}`} />
);

export const Toggle: React.FC<{ checked: boolean; onChange: (v: boolean) => void; label: string }> = ({ checked, onChange, label }) => (
  <label className="toggle">
    <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    <span className="switch" />
    <span>{label}</span>
  </label>
);

export const Slider: React.FC<{ value: number; min: number; max: number; step?: number; onChange: (v: number) => void; label: string; format?: (v: number) => string }> = ({ value, min, max, step = 1, onChange, label, format }) => (
  <Field label={`${label}: ${format ? format(value) : value}`}>
    <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
  </Field>
);

export function Select<T extends string>({ value, options, onChange, label }: { value: T; options: readonly (T | { value: T; label: string })[]; onChange: (v: T) => void; label: string }) {
  return (
    <Field label={label}>
      <select value={value} onChange={(e) => onChange(e.target.value as T)}>
        {options.map((o) => {
          const v = typeof o === 'string' ? o : o.value;
          const l = typeof o === 'string' ? o : o.label;
          return (
            <option key={v} value={v}>
              {l}
            </option>
          );
        })}
      </select>
    </Field>
  );
}

export const ColorInput: React.FC<{ value: string; onChange: (v: string) => void; label: string }> = ({ value, onChange, label }) => (
  <label className="color-input">
    <input type="color" value={value} onChange={(e) => onChange(e.target.value)} />
    <span>{label}</span>
    <code>{value}</code>
  </label>
);

export const Progress: React.FC<{ value: number; label?: string }> = ({ value, label }) => (
  <div className="progress">
    <div className="progress-bar" style={{ width: `${Math.round(value * 100)}%` }} />
    {label ? <span>{label}</span> : null}
  </div>
);

export const fmtMs = (ms: number) => {
  const s = ms / 1000;
  return `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;
};
