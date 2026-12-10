import React, { useState } from 'react';
import type { StepProps } from '../App';
import { PreviewPlayer } from '../components/PreviewPlayer';
import { fmtMs, Section } from '../components/ui';
import { buildPlan } from '../../remotion/plan';
import { projectToProps } from '../../shared/props';

export const PreviewStep: React.FC<StepProps> = ({ project, goTo }) => {
  const [orientation, setOrientation] = useState<'vertical' | 'horizontal'>('vertical');
  const plan = buildPlan(projectToProps(project, { baseUrl: '', orientation }));
  return (
    <Section
      title="Live preview"
      titleAr="معاينة مباشرة"
      actions={
        <div className="seg">
          <button className={orientation === 'vertical' ? 'on' : ''} onClick={() => setOrientation('vertical')}>9:16</button>
          <button className={orientation === 'horizontal' ? 'on' : ''} onClick={() => setOrientation('horizontal')}>16:9</button>
        </div>
      }
    >
      <div className="preview-layout">
        <PreviewPlayer project={project} orientation={orientation} maxHeight={orientation === 'vertical' ? 760 : 520} />
        <div className="preview-stats">
          <div><span>Original</span><b>{fmtMs(project.source?.durationMs ?? 0)}</b></div>
          <div><span>Remake</span><b>{fmtMs(plan.totalMs)}</b></div>
          <div><span>Scenes</span><b>{plan.scenes.length}</b></div>
          <div><span>Visual change every</span><b>{plan.scenes.length ? `${((plan.contentEndMs - plan.contentStartMs) / plan.scenes.length / 1000).toFixed(1)}s` : '—'}</b></div>
          <div><span>Hook</span><b dir="auto">{plan.hook?.text ?? '—'}</b></div>
          <button className="btn btn-primary" onClick={() => goTo(7)}>Render & Export →</button>
        </div>
      </div>
    </Section>
  );
};
