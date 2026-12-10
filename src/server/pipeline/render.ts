import path from 'node:path';
import { bundle } from '@remotion/bundler';
import { renderMedia, selectComposition } from '@remotion/renderer';
import { compositionIdFor, EXPORT_FORMATS } from '../../shared/formats';
import type { FormatId, RemakeProps } from '../../shared/types';
import { config } from '../config';

let bundlePromise: Promise<string> | null = null;

/** Bundle the Remotion project once per server process (and reuse). */
export const getBundle = () =>
  (bundlePromise ??= bundle({
    entryPoint: path.join(config.rootDir, 'src/remotion/index.ts'),
    publicDir: config.publicDir,
    onProgress: (p) => p % 25 === 0 && console.log(`[render] bundling ${p}%`),
  }).catch((e) => {
    bundlePromise = null;
    throw e;
  }));

export const renderRemake = async (opts: {
  props: RemakeProps;
  format: FormatId;
  outputPath: string;
  onProgress: (p: number) => void;
}) => {
  const serveUrl = await getBundle();
  const fmt = EXPORT_FORMATS[opts.format];
  const composition = await selectComposition({
    serveUrl,
    id: compositionIdFor(opts.format),
    inputProps: opts.props,
    browserExecutable: config.browserExecutable,
  });
  await renderMedia({
    serveUrl,
    composition: { ...composition, width: fmt.width, height: fmt.height },
    inputProps: opts.props,
    codec: 'h264',
    // Platform-friendly output: H.264 + AAC, yuv420p, fast-start for streaming.
    pixelFormat: 'yuv420p',
    crf: 18,
    audioBitrate: '192k',
    outputLocation: opts.outputPath,
    browserExecutable: config.browserExecutable,
    concurrency: config.renderConcurrency,
    onProgress: ({ progress }) => opts.onProgress(progress),
  });
};
