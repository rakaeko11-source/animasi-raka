# Production Pipeline 2.5D (Hybrid)

## Status
Approved production direction: hybrid 2.5D. This document defines the target architecture; it does not claim the application has already been converted.

## Production responsibilities

1. ChatGPT creates and revises visual source assets: character reference sheets, location reference sheets, storyboard panels, and scene artwork.
2. A visual asset registry stores approved assets and their metadata. Character and location identity are immutable unless explicitly revised and approved.
3. Three.js composes each shot from layered 2D artwork and lightweight 3D elements. It owns camera movement, parallax, depth ordering, lighting overlays, particles, environmental motion, shot timing, and transitions.
4. Character motion is selected per shot:
   - 2D cutout/puppet layers for reusable body motion where suitable artwork exists.
   - Image-sequence or separately generated pose frames for expressive actions.
   - Optional rigged 3D/GLB assets only when a shot needs full spatial movement or complex interaction.
5. ElevenLabs supplies dialogue, voices, sound effects, ambience, and music. Three.js schedules playback.

## Asset identity and approval

- Character identity fields: face, hair, skin tone, body proportions, costume, accessories, palette, and approved reference images.
- Location identity fields: architecture, layout, major props, palette, lighting reference, and approved reference images.
- Every asset uses DRAFT -> REVIEW -> APPROVED status.
- Only APPROVED assets may be used as canonical references in production shots.
- Never silently regenerate or replace an approved character/location design.
- Shot-specific pose, expression, camera angle, and lighting may vary without changing canonical identity.

## Shot package

Each shot should have:
- shot ID and duration;
- storyboard/reference image;
- character IDs and approved reference asset IDs;
- location ID and approved location asset ID;
- camera framing and movement;
- layer/depth plan;
- character motion method and pose/expression cues;
- environmental motion and mood cues;
- dialogue/audio cues;
- continuity notes and acceptance checklist.

## Three.js runtime target

- Layered planes/sprites with explicit depth and parallax groups.
- Camera rig with pan, tilt, dolly, zoom, and controlled shake.
- 2.5D character puppet layers with pivot points and limited deformation.
- Optional 3D props/foreground elements for depth and occlusion.
- Environment controller for wind, rain, leaves, particles, lighting shifts, and background motion.
- Timeline-driven shot playback, transitions, and audio synchronization.
- Mobile performance profiles: low/medium/high with capped texture sizes, particle counts, pixel ratio, and shadow/effect quality.

## Quality gates

The first proof-of-pipeline is one short Arka scene. It passes only if:
1. Arka's approved face, hair, costume, proportions, and colors remain consistent across all shot assets.
2. Background layout and key visual details remain consistent.
3. Camera parallax creates convincing depth without visible layer gaps or incorrect occlusion.
4. Character movement does not visibly distort anatomy or detach body parts.
5. Dialogue, ambience, and effects start at their intended timeline positions.
6. The scene runs acceptably on the target Android device.

## Limitations and honest claims

- 2.5D can create cinematic depth and camera motion, but it is not equivalent to freely rotating a fully modeled 3D character.
- A single flat image cannot provide unrestricted natural body motion. Cutout puppetry, pose sequences, or optional rigged assets are needed.
- Image generation can drift from references. Canonical approved assets and review gates reduce but do not eliminate drift.
- Do not claim Pixar-level quality or perfect identity consistency without visual validation.
- Do not purchase external services before a representative test proves they are necessary.

## Migration order

1. Preserve the existing Three.js, editor, environment, and audio work as reusable modules.
2. Add visual asset registry and shot-package format.
3. Add layered 2.5D compositor and camera/parallax rig.
4. Add character cutout/puppet support.
5. Add shot timeline and audio cue integration.
6. Build and evaluate the Arka proof scene before migrating the whole project.

## Articulated 2D puppet editor\n\nA separate mobile-first editor is available at `/studio-puppet.html`. It accepts individual transparent PNG body-part images, provides per-part pivot points, parent-child transforms, manual placement and procedural idle/walk/wave motion. It is a 2D cutout puppet, not a 3D character. It does not segment a whole-character image automatically, generate missing limbs, or synthesize natural motion from a single flat image. Exported JSON stores rig metadata only; the source PNG files must be uploaded again with the same filenames before re-importing the rig.\n\n## First playable prototype

A mobile-first proof-of-pipeline page is available at `/studio-2d.html`.

1. Open the GitHub Pages site and append `studio-2d.html` to the address.
2. Upload a wide location/background image.
3. Upload transparent character PNG images; each image becomes a separate depth layer.
4. Select a layer and adjust X/Y/Z and scale.
5. Move the pointer/finger over the preview to test camera parallax.
6. Select a character layer and press Play to test a simple horizontal motion.
7. Export the shot settings as JSON. The JSON stores layout metadata only; image files must be uploaded again after reloading the page.

This prototype validates image-layer composition, basic camera parallax, mobile controls, and simple shot motion. It is not yet a full cutout puppet rig, pose-sequence editor, lip-sync editor, or final video exporter. Character movement currently translates a flat image plane; do not describe it as walking or full-body animation.
