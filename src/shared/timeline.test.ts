import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeKeepSegments, outputToSource, retimeWords, segmentWords, sourceToOutput, totalDuration } from './timeline';

const anim = { removeSilences: true, minSilenceMs: 400, silencePaddingMs: 100 };

test('computeKeepSegments removes long silences and enabled cuts', () => {
  const keep = computeKeepSegments(
    10_000,
    [{ startMs: 2000, endMs: 3000 }, { startMs: 5000, endMs: 5200 }],
    [{ startMs: 7000, endMs: 8000, reason: 'filler', enabled: true }, { startMs: 9000, endMs: 9500, reason: 'manual', enabled: false }],
    anim,
  );
  assert.deepEqual(keep, [
    { startMs: 0, endMs: 2100 },
    { startMs: 2900, endMs: 7000 },
    { startMs: 8000, endMs: 10_000 },
  ]);
  assert.equal(totalDuration(keep), 2100 + 4100 + 2000);
});

test('source/output mapping round-trips', () => {
  const segs = [{ startMs: 0, endMs: 1000 }, { startMs: 2000, endMs: 3000 }];
  assert.equal(sourceToOutput(segs, 2500), 1500);
  assert.equal(sourceToOutput(segs, 1500), null);
  assert.equal(outputToSource(segs, 1500), 2500);
});

test('retimeWords keeps original timings when word count matches', () => {
  const orig = [
    { text: 'helo', startMs: 0, endMs: 300 },
    { text: 'world', startMs: 300, endMs: 700 },
  ];
  const w = retimeWords('Hello world!', { startMs: 0, endMs: 700 }, orig, ['world']);
  assert.equal(w[0].startMs, 0);
  assert.equal(w[1].endMs, 700);
  assert.equal(w[1].emphasis, true);
});

test('retimeWords spreads time when rewriting changes word count', () => {
  const w = retimeWords('a much longer sentence', { startMs: 1000, endMs: 2000 }, [{ text: 'short', startMs: 1000, endMs: 2000 }]);
  assert.equal(w.length, 4);
  assert.equal(w[0].startMs, 1000);
  assert.ok(Math.abs(w[3].endMs - 2000) <= 1);
});

test('segmentWords splits on punctuation and pauses', () => {
  const words = [
    { text: 'Hi.', startMs: 0, endMs: 200 },
    { text: 'How', startMs: 250, endMs: 400 },
    { text: 'are', startMs: 400, endMs: 500 },
    { text: 'you', startMs: 1500, endMs: 1700 },
  ];
  const segs = segmentWords(words);
  assert.equal(segs.length, 3);
  assert.equal(segs[1].text, 'How are');
});

import { parseSubtitles } from './subtitles';

test('parseSubtitles reads SRT cues into timed words', () => {
  const words = parseSubtitles('1\n00:00:01,000 --> 00:00:02,000\nHello there\n\n2\n00:00:02,500 --> 00:00:03,000\n<i>مرحبا</i>\n');
  assert.equal(words.length, 3);
  assert.equal(words[0].startMs, 1000);
  assert.equal(words[2].text, 'مرحبا');
  assert.equal(words[2].endMs, 3000);
});
