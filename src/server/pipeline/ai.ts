import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import type { z } from 'zod';
import { config } from '../config';

let client: Anthropic | null = null;
const getClient = () => (client ??= new Anthropic());

/**
 * One structured-output call to Claude. Uses the server-side refusal fallback
 * (beta) so a safety-classifier false positive on an ordinary lesson does not
 * break the pipeline.
 */
export const askClaude = async <T extends z.ZodType>(opts: {
  system: string;
  content: Anthropic.Beta.BetaContentBlockParam[];
  schema: T;
  maxTokens?: number;
}): Promise<z.infer<T>> => {
  const stream = getClient().beta.messages.stream({
    model: config.anthropic.model,
    max_tokens: opts.maxTokens ?? 32000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    thinking: { type: 'adaptive' },
    output_config: { effort: config.anthropic.effort, format: betaZodOutputFormat(opts.schema) },
    system: opts.system,
    messages: [{ role: 'user', content: opts.content }],
  });
  const msg = await stream.finalMessage();
  if (msg.stop_reason === 'refusal') throw new Error('Claude declined this request (refusal). Try the offline analysis or edit the transcript.');
  if (msg.stop_reason === 'max_tokens') throw new Error('Claude response was cut off (max_tokens). Try a shorter video.');
  const text = msg.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('');
  return opts.schema.parse(JSON.parse(text));
};
