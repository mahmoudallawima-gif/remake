import { ensureWhisper } from '../pipeline/transcribe';

await ensureWhisper((m) => console.log(m));
console.log('Whisper is ready.');
