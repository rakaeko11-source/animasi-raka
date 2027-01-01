# Media production pipeline
## Integrated components
- HyperFrames: HTML composition renderer, executed in GitHub Actions with Node.js 22.19+.
- FFmpeg / FFprobe: installed on the Actions runner for encoding and audio normalization.
- Whisper.cpp: compiled on the runner for speech-to-text; tiny/base/small models selectable.
- Rhythm and transitions: `src/animation/rhythm-transition.js` calculates BPM grids, bar/downbeat markers, beat snapping, transition overlaps and shot timing. `studio-edit.html` exposes controls for mobile.

## Android workflow
1. Open `studio-edit.html` on GitHub Pages.
2. Set BPM, meter, transition style and shot durations. Enable Snap to beat if wanted.
3. Export the timeline JSON. Images/audio remain separate files.
4. Add an audio file to the repository under `media/` (for example `media/dialog.wav`). Only commit media you own or have permission to use.
5. Open GitHub Actions → **Render and transcribe video** → Run workflow.
6. Choose render, transcribe or both; set the repository-relative audio path and Whisper model.
7. Download MP4/SRT from the workflow artifact.

## Limits
- GitHub Pages hosts editor/composition files; it does not run FFmpeg or compile Whisper.
- HyperFrames and FFmpeg run on a temporary GitHub-hosted Linux runner; no permanent server is installed.
- Whisper model download/transcription consumes runner time; start with base.
- Included HyperFrames composition is a typographic render proof, not the final Arka film.
- Editor exports timing JSON; it does not yet turn arbitrary local uploads into a complete HyperFrames project automatically.
- A successful sample render does not prove final character-animation quality.

## Upstream
- HyperFrames (Apache-2.0): https://github.com/heygen-com/hyperframes
- FFmpeg: https://ffmpeg.org/
- Whisper.cpp: https://github.com/ggml-org/whisper.cpp
