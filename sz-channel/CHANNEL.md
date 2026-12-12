# Channel: history Shorts (working name)

## Setup
- Date: 2026-12-12   OS: Linux cloud container (Claude Code on the web; not an officially supported system for the pack)   Claude plan: not asked yet   Budget mode: full quality (default, to confirm)
- Experience: some experience (inferred from the earlier Shorts in this repository; to confirm)
- Start: straight to step 1 (the user asked for a history video; sz-niche not run, CHANNEL.md is minimal)
- GPU (test render): none. ANGLE Vulkan SwiftShader (software renderer on 4 CPU cores)   seconds per frame (test scene): 0.134 at s=1
- Engine speed here (demo shot, measured 2026-12-12): 4.4 s per frame at s=1 (preview), 10 s at s=1.5, 22 s at s=1 with light motion blur (mb=4, mbmax=8). A 60 s film at s=1 is about 2.2 hours. The pack's final setting (s=2&mb=6&mbmax=32&sh=.7) did not finish one frame in 6 minutes: out of reach without a graphics chip.
- Engine: installed (pack 1.2.0), smoke stills pass the look check (qc/smoke); demo shot rendered at preview quality s=1 (qc/demo/demo.mp4, 139 frames, 5.4 s per frame), not at the pack's final quality
- Connector test: ElevenLabs voice list answered (free call)
- Chrome: tools/chrome-cloud.sh wraps the container's Chromium (no sandbox as root, SwiftShader). Use `export CHROME_PATH="$PWD/tools/chrome-cloud.sh"` before every render.
- Caption font: Montserrat (OFL), downloaded by install-engine.mjs --font
- Voice: ElevenLabs connector (connected in this session; full, with images and transcription)
- Images (look targets): route to choose at Step 1 of the picture (A by hand in Nano Banana, B Gemini API key, C ElevenLabs images)
- Music/SFX: no Epidemic connector in this session; manual fallback (YouTube Audio Library + CC0), not recommended by the pack
- Auto-upload: no
- Guide for Claude: segment-zero-style_for-claude.md (on demand only)
- Accepted warnings: Linux; software renderer (slow final renders); Remotion not installed (the engine draws the post layer itself)
- Repository note: this GitHub repository is public, so engine/, look_pack/, tools/ and the guide are git-ignored (the pack's licence forbids sharing). A new cloud session needs the pack zip uploaded again and `sz-setup` rerun (about 3 minutes).

## Niche and audience
History: true stories with a strange deliberate act and a mechanism behind it. Audience and region: to fill in (sz-niche was skipped).

## Format promise and tagline
## Narrator (voice name, id from the voice list, model, 240 wpm)
## Look (palette, look card, approved look target path)
## Character style bible (path: brand/characters.md)
## Captions (font, size, position)
Montserrat, the engine's defaults (1–2 words, caption band 62–76 % of the height).
## Signature (watermark, end card text, end-card sound file the user owns)
## Upload slot (day/time + time zone)
## Decisions (dated)
- 2026-12-12: the Segment Zero pack is the skill followed. The five reference Shorts the user uploaded are in its look. The two smaller skills (3d-cutout-shorts, ricksclips-short-style) describe a flat-card look and are kept only as reading.
