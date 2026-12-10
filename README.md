# AI Video Remake Studio

> استوديو ذكي لإعادة إنتاج الفيديوهات التعليمية وتحويلها إلى فيديوهات احترافية لـ TikTok وInstagram Reels وYouTube Shorts.

AI Video Remake Studio takes an existing video and **re-produces** it. It doesn't just add filters. It rebuilds the edit around the original voice: a new structure, kinetic typography, graphic scenes, karaoke captions, smart zooms, jump cuts, sound design, a 3-second hook and a CTA end card. The teaching content stays the same.

Built with **Remotion + React + TypeScript**, **FFmpeg**, **whisper.cpp** (speech-to-text with word timestamps, Arabic + English) and **Claude** (`claude-opus-5-5`) for content analysis and script rewriting.

## What it does

| Step | What happens |
| --- | --- |
| 1. Upload Video | Upload any MP4/MOV/WebM. FFprobe reads duration, size, fps and rotation. |
| 2. AI Video Analysis | FFmpeg extracts the audio and detects silences. Whisper transcribes every word with timestamps (or you import an `.srt`/`.vtt`). Claude reads the transcript and key frames and returns: topic, summary, audience, title ideas, hashtags, a **3-second hook**, an optional flash-forward teaser, key sentences, parts to cut (filler, repeated takes, off-topic), and a full **scene plan** with headline, bullets, question/answer, keywords, icon, layout, zoom, transition and SFX for each scene. |
| 3. Script Rewriting | Fixes grammar and spelling, or rewrites more engagingly with the same educational meaning, plus an optional AR⇄EN translation. Timing stays synced to the voice. Edit every scene's on-screen text. |
| 4. Caption Generation | Phone-safe captions with 5 animation styles (karaoke word highlight, highlight box, pop, bounce, typewriter), keyword colouring, an RTL-aware Arabic/English layout and an optional translation line. |
| 5. Visual Design | Templates (incl. a dedicated **Allawi English** navy & gold template), brand colours, Arabic + English fonts, logo upload, name/handle/tagline, watermark position and opacity. |
| 6. Animation Settings | Energy, zoom strength, transition length, silence removal threshold, hook and CTA length, SFX volume, plus per-scene transition, zoom and SFX. |
| 7. Preview | Live `@remotion/player` preview in 9:16 and 16:9, using the exact component that renders the MP4. |
| 8. Render & Export | TikTok / Reels / Shorts 1080×1920 and YouTube 1920×1080, H.264 + AAC, then download. |

### How the remake is built

- **Jump cuts and silence removal.** Silences and AI-suggested cuts are removed in the Remotion timeline, which plays only the kept source ranges back to back. Nothing is re-encoded twice, and cuts can be toggled at any time.
- **Hook first.** A bold kinetic statement covers the first ~3 s. Optionally the strongest sentence is flashed forward from later in the video.
- **Layouts that morph.** Scenes switch between `speaker-full`, `speaker-split`, `speaker-pip` and `graphic-only`. The speaker video animates between those boxes, and the audio never stops.
- **Smart zoom.** Each scene gets a zoom move (in, out, punch, pan), plus a subtle punch-in whenever a keyword is spoken.
- **Progressive reveal.** Bullets appear one by one, answers pop in after the question, and numbers count up.
- **Pattern interrupts.** The visual changes every few seconds, with flashes, wipes, a retention progress bar and subtle SFX (synthesised, license-free, in `public/sfx`).
- **CTA end card** with logo, tagline, like/save/comment prompts and the handle.

## Quick start

Requirements: **Node 20+**, **FFmpeg** on your PATH, and a C/C++ toolchain (`make`, `cmake`, a compiler) for whisper.cpp.

```bash
npm install
cp .env.example .env          # optional: add ANTHROPIC_API_KEY for Claude analysis
npm run setup:whisper         # one-time: builds whisper.cpp + downloads the model
npm run dev                   # API on :3333, studio UI on http://localhost:5173
```

Other scripts:

```bash
npm run studio      # Remotion Studio with the Allawi English demo composition
npm run build       # build the UI; `npm start` then serves UI + API on :3333
npm test            # unit tests for the timeline / subtitle logic
npm run typecheck
npm run sfx         # regenerate the sound-effect kit with FFmpeg
```

### Configuration (`.env`)

| Variable | Default | Notes |
| --- | --- | --- |
| `ANTHROPIC_API_KEY` | empty | Enables Claude analysis + rewriting. Without it, a built-in offline analyser is used so the studio still works end to end. |
| `ANTHROPIC_MODEL` | `claude-opus-5-5` | Any current Claude model. |
| `ANTHROPIC_EFFORT` | `high` | `low` … `max`. |
| `WHISPER_MODEL` | `medium` | `medium` or `large-v3-turbo` is recommended for Arabic. `base` is faster for English tests. |
| `PUBLIC_URL` | `http://localhost:3333` | URL the headless renderer uses to fetch media. |
| `REMOTION_BROWSER_EXECUTABLE` | empty | Custom Chromium for rendering (containers/CI). |

Claude calls use structured outputs, adaptive thinking and the server-side refusal fallback (`fallbacks: "default"`), so a false-positive safety decline is retried on a fallback model.

## Project structure

```
src/
  shared/        data model, templates, export formats, timeline maths, subtitle parser, bidi helper
  remotion/      compositions (RemakeVertical 1080×1920, RemakeHorizontal 1920×1080)
    plan.ts      pure function: project → exact output timeline (cuts, teaser, scenes, captions, CTA)
    components/  Background, VideoLayer, Captions, SceneGraphics, KineticText, Icon, Overlays (hook, CTA, watermark, progress, flashes, SFX)
  server/        Express API + pipeline
    pipeline/    ffmpeg.ts, transcribe.ts (whisper.cpp), analyze.ts (Claude + offline), ai.ts, render.ts (@remotion/renderer)
    jobs.ts      analysis / rewrite / render jobs with progress
  web/           React studio UI (8 steps) with live @remotion/player preview
public/sfx/      license-free synthesised sound effects
```

Everything the renderer needs is derived from one `Project` JSON (`data/projects/<id>/project.json`) by `projectToProps()`. Because of that, the preview and the final MP4 always match, and new components, templates or AI steps plug into one place.

### Extending

- **New template:** add an entry to `TEMPLATES` in `src/shared/templates.ts`.
- **New scene style:** add a `SceneKind`, handle it in `SceneGraphics.tsx`, and add it to the Claude schema in `analyze.ts`.
- **Another STT provider:** implement `transcribeWords()` in `pipeline/transcribe.ts` so it returns `Word[]`.
- **New export preset:** add it to `EXPORT_FORMATS` in `src/shared/formats.ts`.

## Licensing note

Remotion is free for individuals and small teams. Larger companies need a [Remotion company license](https://www.remotion.dev/license). whisper.cpp and the Whisper models are MIT-licensed. Fonts come from Google Fonts (OFL).
