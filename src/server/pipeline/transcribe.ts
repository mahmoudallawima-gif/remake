import fs from 'node:fs';
import path from 'node:path';
import { downloadWhisperModel, installWhisperCpp, toCaptions, transcribe } from '@remotion/install-whisper-cpp';
import type { Word } from '../../shared/types';
import { config } from '../config';

export const ensureWhisper = async (onLog?: (m: string) => void) => {
  const { dir, version, model } = config.whisper;
  onLog?.(`Installing whisper.cpp ${version} into ${dir} (first run only)…`);
  await installWhisperCpp({ to: dir, version, printOutput: true });
  onLog?.(`Downloading Whisper model "${model}" (first run only)…`);
  await downloadWhisperModel({ model, folder: dir, printOutput: true });
};

export const whisperReady = () => {
  const { dir, model } = config.whisper;
  return fs.existsSync(dir) && fs.existsSync(path.join(dir, `ggml-${model}.bin`));
};

/**
 * Speech-to-text with word-level timestamps via whisper.cpp (runs locally,
 * supports Arabic and English, no API key required).
 */
export const transcribeWords = async (wavPath: string, language: 'ar' | 'en' | 'auto', onProgress?: (p: number) => void): Promise<{ words: Word[]; language: string }> => {
  if (!whisperReady()) await ensureWhisper();
  const { dir, version, model } = config.whisper;
  const out = await transcribe({
    inputPath: wavPath,
    whisperPath: dir,
    whisperCppVersion: version,
    model,
    modelFolder: dir,
    tokenLevelTimestamps: true,
    splitOnWord: true,
    language: language === 'auto' ? null : language,
    onProgress,
  });
  const { captions } = toCaptions({ whisperCppOutput: out });
  const words: Word[] = captions
    .map((c) => ({ text: c.text.trim(), startMs: Math.round(c.startMs), endMs: Math.round(c.endMs) }))
    .filter((w) => w.text && !/^\[.*\]$/.test(w.text));
  return { words, language: out.result.language };
};
