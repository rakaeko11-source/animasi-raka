# Audio director and ElevenLabs workflow

## Runtime
`src/audio/audio-director.js` provides a browser-side mixer for four channels:
- `dialogue`: character speech and narration
- `sfx`: footsteps, doors, impacts and other one-shot sounds
- `ambience`: looping environment beds
- `music`: background score

Tracks can be registered from a project URL with `addTrack({ name, url, channel, at, loop, volume })`, or from a user-selected audio file with `addFile(file, options)`. A timeline cue with `at` is triggered when playback crosses that second. `update(timeSeconds, { paused })` follows the scene timeline, including pause and rewind. Use `play(id)`, `stop(id)`, `setMasterVolume(value)`, `setChannelVolume(channel, value)`, and `setMood(mood)` for manual control. `exportManifest()` returns only persistent URL-backed tracks; local object URLs are temporary.

## Mobile browser behavior
The Audio Studio panel supports local audio-file preview, relative/absolute URL tracks, timeline cue seconds, looping, master volume, and stop. Tap **Aktifkan Audio** once after adding files: mobile browsers block autoplay until a user gesture. Tap **Putar** for manual preview.

Files selected from the phone are temporary and disappear on reload. For a durable project, put MP3 files in `assets/audio/` in the GitHub repository and register their relative URL, for example `./assets/audio/arka-dialog-01.mp3`.

## ElevenLabs production workflow
Use the connected ElevenLabs workspace to generate:
1. one stable voice identity per character; keep the same voice ID for all dialogue lines belonging to that character;
2. dialogue in Indonesian, one line per generation for easier editing and lip-sync timing;
3. separate sound effects for footsteps, doors, rain, thunder and other actions;
4. loopable ambience such as schoolyard birds or rain beds;
5. instrumental music cues for each scene mood.

Download the generated MP3 files from ElevenLabs and add them to `assets/audio/` in GitHub. Then register them in Audio Studio with the correct channel and timeline start time. The ElevenLabs API key is not embedded in the public browser project; generation happens in the connected ElevenLabs workspace and playback happens in Three.js.

## Limitations
This stage adds playback, channel mixing and timeline cue triggering. It does not yet generate assets from inside the Three.js page, automatically infer dialogue from a script, or implement phoneme-level lip-sync. File imports are session-only until uploaded into the repository. Browser audio playback must be unlocked by a user gesture.
