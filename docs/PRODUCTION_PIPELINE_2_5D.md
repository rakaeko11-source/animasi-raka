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


## Repair audit — 2027-01-01

### Fixed in the current runtime
- High-level behavior states now reach the procedural gait callback instead of only changing a behavior label.
- The gait controller is updated through the character controller once per frame, avoiding the previous separate duplicate update path.
- Pause now freezes behavior handlers, procedural gait, and imported GLTF animation mixers.
- The 2.5D compositor labels its Play action as composition playback and explicitly states that it moves image layers, not articulated character joints.

### Still blocking the approved character-animation target
- The 2.5D compositor still moves flat image planes; it is a layout/camera tool, not the character animation solution.
- The puppet editor requires separate transparent body-part PNGs. The original Arka-and-friends reference is a group/upper-body sheet and does not contain the complete full-body parts needed for a finished puppet.
- The current procedural Arka in the main Three.js scene is a placeholder made from primitive meshes. It is not the approved final character model.
- The current gait has no world-space foot locking, knee/ankle IK, hand IK, or physically simulated active ragdoll.
- The current puppet walk is simplified pivot rotation, not production-quality locomotion.
- The main scene's visual appearance and frame rate have not been validated on the target Android phone.
- Audio scheduling infrastructure exists, but final dialogue, voices, sound effects, ambience, and music have not yet been generated and integrated as production assets.

### Acceptance gates before calling the earlier problems resolved
1. Produce and approve a full-body Arka source design that matches the canonical reference.
2. Create isolated transparent head, torso, upper/lower arms, hands, thighs, shins, and feet; inspect every crop and alpha edge.
3. Build the puppet hierarchy from those exact assets and test idle, walk, turn, wave, reach, and contact poses.
4. Verify feet stay planted during stance and body parts do not detach, overlap incorrectly, or change identity.
5. Integrate the approved puppet/pose system into the shot timeline; the character must move through the scene rather than merely slide as one image.
6. Test on the Android target and record actual playback/performance results.
7. Only then mark the image-slide problem resolved. A passing JavaScript test is not visual proof.


## Playable articulated humanoid proof

A separate mobile browser proof is available at `/studio-humanoid.html`.

- It uses the MIT-licensed `anima3d` package (ANIMA) with the existing Three.js 0.170 renderer. The package declares a Three.js peer dependency of >=0.150.
- The page builds a real skinned humanoid with a 19-bone skeleton and plays its generated idle/walk/run clips through an AnimationMixer. It also exposes a one-shot additive wave gesture and flat-ground FootIK.
- It includes a simple school-uniform color treatment and a tie accessory, but the generated mesh is low-poly and generic. It is NOT Arka's approved final design and must not replace the canonical character references.
- The package is loaded from esm.sh at runtime; the page therefore requires an internet connection. The project does not vendor or copy the library source.
- The MIT license is retained by the upstream package. Upstream: https://github.com/pariharshyamu/anima
- This page is an executable animation proof, not a complete film pipeline. It does not yet solve face identity, detailed cloth/hair, terrain-aware path navigation, hand IK, or active ragdoll.

### Verification gate
The inline JavaScript syntax is checked by `npm run check`, and project unit tests run with `npm test`. A successful CI run does not replace visual testing on the target Android phone; verify that the CDN module loads, the character renders, and each playback control produces visible motion.


## Anime 2.5D implementation increment — 2027-01-01

### Implemented in code
- `src/animation/anime-2.5d-pipeline.js` defines reusable asset contracts for human, animal, creature, plant, world, prop, vehicle and effect categories. It enforces stable IDs, safe source paths, draft/review/approved states, identity metadata, layered source parts, and shot camera/depth/parallax/audio metadata.
- Approval requires explicit identity and visual review flags. A source asset cannot become canonical merely because it was imported.
- `src/render/anime-cel-shading.js` adds a shared four-tone cel gradient and silhouette shell outlines for Three.js meshes. Physically transmissive materials are preserved instead of being flattened into toon materials.
- The main 3D scene, vehicle studio, and imported GLB/GLTF characters receive the anime cel treatment. The 2.5D compositor now accepts all eight visual categories, per-layer parallax, opacity, and simple ambient motion.
- 2.5D shot exports now include the normalized universal shot contract.

### Not yet achieved; do not claim completion
- The repository still contains no approved production artwork/model library for Arka, the supporting cast, animals, creatures, plants, locations, props or vehicles. The current 3D meshes and generated ambient objects remain prototypes.
- Cel shading and outlines improve rendering style but do not replace hand-authored anime designs, detailed textures, facial rigs, articulated cutout parts, or pose sequences.
- The compositor's float/sway/drift/pulse modes animate image layers, not anatomical joints. Walking, acting, hand contact and facial performance still require separated artwork or rigged assets.
- There is no proof yet of visual quality on the user's Android device; CI can verify initialization and runtime errors, not artistic quality or sustained frame rate.

### Next production stages
1. Create canonical model sheets and full-body turnaround references for each approved character/species and location.
2. Produce layered transparent artwork for 2.5D cutout animation, with pivots and occlusion masks; use rigged 3D only for shots that need full spatial rotation.
3. Build a real asset library with source, license, version, identity-lock metadata, preview, and approval status.
4. Upgrade character puppets with species-specific joint graphs, IK/contact constraints, face/eye/mouth layers, and pose libraries.
5. Create reusable plant, world, prop, creature and vehicle asset families with animator-friendly pivots and environment reactions.
6. Validate a short representative anime scene visually on Android before claiming production readiness.


## Universal cutout puppet expansion — 2027-01-01
- Puppet Studio now provides six pivot-graph profiles: humanoid, quadruped, avian, serpentine, insectoid, and plant/flora.
- Each profile has its own part-role list and simple motion presets. Rig exports retain the selected species profile.
- This supports manually separated transparent PNG parts; it does not segment a full character image, generate missing anatomy, or create deformation/IK automatically.
- A final shot validator now rejects missing, unapproved, or category-mismatched canonical assets.

- Humanoid Studio now also receives the same cel-shading and silhouette-outline treatment as the main scene and vehicle studio.


## Canonical source material recovered from the project Library — 2027-01-01

- Arka's approved identity reference is `Lembar Karakter Siswa OSIS.png`: 17-year-old student, straight black hair, white uniform, navy tie, OSIS emblem and black backpack. This is the locked visual identity; do not redesign it silently.
- Dimas, Salsa, Nayla and Rizky are represented in `Lembar Karakter Sahabat Arka di SMA.png`, but the project reference register marks the friends as concepts, not approved final designs.
- School campus, village and facility reference boards are available for environment continuity. Supporting school/village character boards remain concept references.
- `Misteri Gudang Tua di Sekolah` has a 12-panel storyboard and separated panel archive. It can serve as the first representative 2.5D proof scene, but the panels are not articulated character assets or final background plates.
- The asset manifest now records these source references and their approval states. The source files remain in the user's Library, not public repository paths; they must be copied into the project before the browser can load them.


## Cloud 3D integrations — cost-minimized implementation boundary

### Repository implementation status
- `src/integrations/cloud-3d-pipeline.js` declares adapters/contracts for MapAnything, Hunyuan3D, UniRig, Poly Haven and Blender MCP.
- The browser client can submit a bounded JSON job to a separately deployed HTTPS API, check `/health`, and poll `/api/3d/jobs/:id`.
- Provider secrets are intentionally not accepted or stored by this browser module. Large files must use backend-issued signed upload URLs; the browser job contract is metadata-only.
- Readiness reports providers as `not-verified`. A configured URL is not proof of a live connection.
- This repository does not yet contain a deployed API, GPU worker, Blender runtime, MCP server, provider credentials, or storage bucket. No external job can run until those are provisioned and tested.

### Target cloud topology
1. Static GitHub Pages editor remains free and does not host model weights.
2. A small HTTPS API handles authentication, job validation, queueing, signed uploads/downloads, and spend limits.
3. GPU workers scale to zero when idle. MapAnything and UniRig are worker jobs; Blender MCP runs alongside a temporary Blender worker. Destroy workers after export.
4. Hunyuan3D should initially use its hosted API only for selected assets; compare that per-generation cost with self-hosting before switching.
5. Poly Haven search/download is the no-GPU asset path. Keep asset ID, source URL, license and attribution metadata in the project.
6. Store outputs in object storage with lifecycle cleanup. Do not keep an always-on GPU or persistent network volume in the first phase.

### Provider role and constraints
- MapAnything reconstructs metric geometry from photos and camera/depth information; it is not a text-to-world generator. Use the Apache checkpoint for commercial projects; the alternative public checkpoint is CC-BY-NC 4.0.
- Hunyuan3D generates object meshes/textures from image or prompt. Generated assets still need topology, scale, UV and visual review.
- UniRig predicts skeleton and skinning weights. It does not guarantee correct contacts or production-ready deformation for every anatomy.
- Poly Haven provides CC0 environment assets/materials/HDRIs. Photoreal PBR assets may need toon conversion to match the anime style.
- MCP for Blender requires a running Blender instance, enabled add-on and reachable MCP process. It is a control plane, not a cloud GPU provider by itself.

### Backend API contract (not deployed yet)
- `GET /health` -> `{ "status": "ok" }`
- `POST /api/3d/jobs` -> `{ "job": { "id": "...", "status": "queued" } }`
- `GET /api/3d/jobs/:id` -> `{ "job": { "id": "...", "status": "queued|running|succeeded|failed", "result": {} } }`
- The API must authenticate the user, enforce per-user quotas, validate task/provider compatibility, apply request timeouts and maximum output sizes, and return signed asset URLs. The API must never forward arbitrary Blender Python from an untrusted browser request.

### Minimal-cost deployment policy
- No idle GPU. Set worker min instances to zero, concurrency to one initially, short idle timeout, hard execution timeout, per-job GPU budget, and a monthly spend cap/alerts.
- Keep generated assets only when explicitly approved; automatically expire temporary uploads and failed job artifacts.
- Start with Poly Haven and the hosted Hunyuan3D API. Enable MapAnything, UniRig and Blender MCP only when a real scene/model job justifies their GPU setup.
- Do not deploy MapAnything/UniRig weights or a Blender worker until the required GPU memory, cold-start time and model licensing have been checked against a small test job.

### Verification
Run `npm test` and `npm run check`. These tests verify the browser/backend contract only. They do not verify external provider connectivity, model inference, Blender MCP, GPU availability, or generated mesh quality.


### Indicative public prices checked 2027-01-01 (USD; not a quote)
- Poly Haven live API: **$0** for API access, no API key; assets are CC0. The live API asks for a project-specific User-Agent and visible "Powered by Poly Haven" credit. Actual bandwidth/storage on our side may still cost money.
- Tencent Hunyuan 3D 3.1 hosted API: **$0.32 per direct 3D file generation task**, **$0.224 white-model task**, or **$0.096 texture task** on the published pay-as-you-go schedule. Model, region, taxes and product changes can alter the final bill.
- Runpod Serverless Flex published starting tier: **$0.58/hour** (16 GB class), billed per second while the worker is running; a 10-minute run at that rate is about **$0.097**, and 30 minutes about **$0.29**. A 24 GB RTX 4090 class is listed at **$1.34/hour** (10 minutes about **$0.223**). These are compute-only examples, not proof either model fits the smallest tier.
- Modal lists L4 at **$0.000206/second** (about **$0.742/hour**), plus CPU, memory, volume and possible egress. This is an alternative price reference, not a selected provider.
- MapAnything and UniRig self-hosting cost is therefore variable GPU time + model storage + uploads/egress + CPU/RAM. No defensible per-job total exists until a representative input is benchmarked.
- Blender MCP has no separate cloud GPU price by itself; the temporary Blender worker and storage/network are billable infrastructure.
- Current deployed spend from this implementation: **$0**. No cloud account, endpoint, GPU worker, Hunyuan request, or persistent storage was provisioned by these commits. Future spend is not activated.

Price references: Tencent Cloud pay-as-you-go, Runpod Serverless pricing, Modal pricing and Poly Haven API pricing. Re-check provider dashboards before enabling paid jobs.
