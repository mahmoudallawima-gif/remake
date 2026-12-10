import 'dotenv/config';
import path from 'node:path';
import type { WhisperModel } from '@remotion/install-whisper-cpp';

const root = process.cwd();

export const config = {
  port: Number(process.env.PORT ?? 3333),
  /** Public base URL the renderer's headless browser uses to fetch media. */
  publicUrl: process.env.PUBLIC_URL ?? `http://localhost:${process.env.PORT ?? 3333}`,
  rootDir: root,
  dataDir: path.resolve(root, process.env.DATA_DIR ?? 'data'),
  publicDir: path.resolve(root, 'public'),
  anthropic: {
    enabled: Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN),
    model: process.env.ANTHROPIC_MODEL ?? 'claude-opus-5-5',
    effort: (process.env.ANTHROPIC_EFFORT ?? 'high') as 'low' | 'medium' | 'high' | 'xhigh' | 'max',
  },
  whisper: {
    dir: path.resolve(root, process.env.WHISPER_DIR ?? 'whisper.cpp'),
    version: process.env.WHISPER_VERSION ?? '1.7.6',
    model: (process.env.WHISPER_MODEL ?? 'medium') as WhisperModel,
  },
  /** Optional custom Chromium for rendering (e.g. in containers). */
  browserExecutable: process.env.REMOTION_BROWSER_EXECUTABLE || null,
  renderConcurrency: process.env.RENDER_CONCURRENCY ? Number(process.env.RENDER_CONCURRENCY) : null,
};
