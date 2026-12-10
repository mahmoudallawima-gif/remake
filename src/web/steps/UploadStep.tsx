import React, { useState } from 'react';
import type { StepProps } from '../App';
import { api } from '../api';
import { fmtMs, Progress, Section } from '../components/ui';

export const UploadStep: React.FC<StepProps> = ({ project, replace, goTo }) => {
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [drag, setDrag] = useState(false);

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setProgress(0);
    try {
      const p = await api.upload(file, setProgress);
      replace(p);
      goTo(1);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setProgress(null);
    }
  };

  return (
    <>
      <Section title="Upload your original video" titleAr="ارفع الفيديو الأصلي">
        <label
          className={`dropzone ${drag ? 'drag' : ''}`}
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); onFile(e.dataTransfer.files[0]); }}
        >
          <input type="file" accept="video/*" hidden onChange={(e) => onFile(e.target.files?.[0])} />
          <div className="drop-icon">⬆</div>
          <strong>Drop a video here or click to choose</strong>
          <span className="ar">اسحب الفيديو هنا أو اضغط للاختيار</span>
          <span className="hint">MP4, MOV, WebM · Arabic or English speech · up to 2 GB</span>
        </label>
        {progress != null ? <Progress value={progress} label={`Uploading ${Math.round(progress * 100)}%`} /> : null}
        {error ? <p className="error">{error}</p> : null}
      </Section>
      {project?.source ? (
        <Section title="Current video" titleAr="الفيديو الحالي">
          <div className="meta-grid">
            <div><span>File</span><b>{project.source.fileName}</b></div>
            <div><span>Duration</span><b>{fmtMs(project.source.durationMs)}</b></div>
            <div><span>Resolution</span><b>{project.source.width}×{project.source.height}</b></div>
            <div><span>FPS</span><b>{project.source.fps}</b></div>
            <div><span>Audio</span><b>{project.source.hasAudio ? 'Yes' : 'No'}</b></div>
          </div>
          <video className="source-video" src={project.sourceUrl} controls />
        </Section>
      ) : null}
    </>
  );
};
