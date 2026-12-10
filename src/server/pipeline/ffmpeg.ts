import { spawn } from 'node:child_process';
import type { SourceMeta } from '../../shared/types';

const run = (cmd: string, args: string[]): Promise<{ stdout: string; stderr: string }> =>
  new Promise((resolve, reject) => {
    const p = spawn(cmd, args);
    let stdout = '';
    let stderr = '';
    p.stdout.on('data', (d) => (stdout += d));
    p.stderr.on('data', (d) => (stderr += d));
    p.on('error', (e) => reject(new Error(`${cmd} failed to start: ${e.message}. Is FFmpeg installed and on PATH?`)));
    p.on('close', (code) => (code === 0 ? resolve({ stdout, stderr }) : reject(new Error(`${cmd} exited with ${code}: ${stderr.slice(-800)}`))));
  });

export const probe = async (file: string, fileName: string): Promise<SourceMeta> => {
  const { stdout } = await run('ffprobe', ['-v', 'error', '-print_format', 'json', '-show_streams', '-show_format', file]);
  const info = JSON.parse(stdout) as {
    streams: { codec_type: string; width?: number; height?: number; avg_frame_rate?: string; tags?: { rotate?: string }; side_data_list?: { rotation?: number }[] }[];
    format: { duration?: string };
  };
  const video = info.streams.find((s) => s.codec_type === 'video');
  if (!video) throw new Error('The uploaded file has no video stream.');
  const [n, d] = (video.avg_frame_rate ?? '30/1').split('/').map(Number);
  const rotation = Math.abs(Number(video.tags?.rotate ?? video.side_data_list?.[0]?.rotation ?? 0));
  const rotated = rotation === 90 || rotation === 270;
  return {
    fileName,
    durationMs: Math.round(Number(info.format.duration ?? 0) * 1000),
    width: rotated ? video.height ?? 0 : video.width ?? 0,
    height: rotated ? video.width ?? 0 : video.height ?? 0,
    fps: d ? Math.round((n / d) * 100) / 100 : 30,
    hasAudio: info.streams.some((s) => s.codec_type === 'audio'),
  };
};

/** 16 kHz mono WAV: what whisper.cpp expects. */
export const extractAudio = async (input: string, output: string) => {
  await run('ffmpeg', ['-y', '-i', input, '-vn', '-ac', '1', '-ar', '16000', '-c:a', 'pcm_s16le', output]);
};

/** Find silent ranges with FFmpeg's silencedetect filter. */
export const detectSilences = async (input: string, noiseDb = -35, minSec = 0.35) => {
  const { stderr } = await run('ffmpeg', ['-i', input, '-af', `silencedetect=noise=${noiseDb}dB:d=${minSec}`, '-f', 'null', '-']);
  const silences: { startMs: number; endMs: number }[] = [];
  let start: number | null = null;
  for (const line of stderr.split('\n')) {
    const s = line.match(/silence_start: (-?[\d.]+)/);
    if (s) start = Math.max(0, Number(s[1]));
    const e = line.match(/silence_end: ([\d.]+)/);
    if (e && start != null) {
      silences.push({ startMs: Math.round(start * 1000), endMs: Math.round(Number(e[1]) * 1000) });
      start = null;
    }
  }
  return silences;
};

/** Grab a frame as JPEG (used as a visual reference for the AI analysis). */
export const extractFrame = async (input: string, atMs: number, output: string) => {
  await run('ffmpeg', ['-y', '-ss', (atMs / 1000).toFixed(2), '-i', input, '-frames:v', '1', '-vf', 'scale=512:-2', '-q:v', '4', output]);
};
