# Production Pipeline 2.5D (Hybrid)

## Status
Approved production direction: hybrid 2.5D. This document defines the target architecture; it does not claim the application has already been converted.

## Primary visual direction — cinematic Pixar-inspired anime 2.5D

The target is an original cinematic animated look combining expressive anime design with the dimensional lighting, appealing shapes, readable acting, and polished staging associated with high-end family animation. “Pixar-inspired” is a quality/style direction, not a claim of Pixar production quality or an attempt to reproduce a specific film or character.

### Production priority
- 2.5D layered artwork and articulated cutout puppets are the default character method.
- Full anatomical topology, muscle simulation, detailed 3D facial topology, and universal full-body 3D rigging are not prerequisites for ordinary shots.
- The existing anatomical/GLB work is retained as an optional reference and specialist-shot path; it must not dictate the everyday production workflow.
- Face performance uses separate eye, brow, mouth, and expression layers or pose frames. Lip-sync uses authored mouth shapes/visemes; do not require a 3D oral cavity for 2.5D dialogue.
- Full-body movement must use articulated pivots, deformation/mesh-warp where available, or authored pose sequences. Sliding one complete character image is not accepted as walking or acting.
- Use 3D only when the shot needs perspective rotation, complex contact, strong foreshortening, or spatial interaction that the 2.5D puppet cannot credibly provide.

### Visual acceptance direction
- Consistent approved character identity and silhouette across shots.
- Expressive facial acting and clear readable poses.
- Anime-informed linework, controlled cel shading, soft cinematic lighting, atmospheric depth, and intentional color grading.
- Layered foreground/midground/background with correct occlusion and restrained parallax.
- Living environments whose motion supports the scene mood rather than moving randomly.
- Smooth timing, anticipation, follow-through, and contact-aware character motion.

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


## Humanoid 2.5D puppet motion increment

- `src/animation/puppet-humanoid-poses.js` provides a reusable additive pose sampler for idle/breathing, walk-in-place, run-in-place, jump, wave, and talk gestures.
- `studio-puppet.html` uses this sampler for humanoid parts and keeps the other species motion profiles separate.
- `test/puppet-humanoid-poses.test.js` checks preset coverage, finite transforms, distinct walk/run leg motion, jump lift, wave articulation, and talk gestures.
- The motion sampler drives authored 2D pivots only. It does not yet provide planted-foot IK, ground-contact solving, mesh deformation, root travel, facial visemes, or a visually approved Arka puppet.
- The new motion presets are an implementation increment, not proof of natural or production-quality acting. Visual review with correctly separated character artwork is still required.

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



## Cloud 3D integrations — free-only policy

### Non-negotiable cost rule
- Do not activate, call, configure, or recommend a paid API, subscription, credit pack, pay-as-you-go endpoint, or token/credit-based generation service.
- Do not create cloud resources that require a payment method, paid quota, trial credit, promotional credit, or later automatic billing.
- Do not store provider billing credentials or API secrets in the browser or repository.
- A service is eligible only when the relevant operation is genuinely free without purchased credits, a paid plan, or a payment-method-backed trial. Re-check its current terms before use.
- If a free GPU worker is not actually available under those conditions, do not run GPU workloads in the cloud. Keep the feature disabled rather than silently switching to a paid service.
- No spend is authorized. Current spend from this implementation remains $0.

### Free-only architecture
1. Keep the static GitHub Pages editor as the application shell.
2. Use Poly Haven's free public catalog and CC0 assets where appropriate. Keep asset ID, source URL and license metadata.
3. Use MapAnything, Hunyuan3D and UniRig only as open-source software/checkpoints on genuinely free compute. No hosted generation APIs, credit-based inference, or paid GPU workers.
4. Use Blender and Blender MCP only on an already available free Blender runtime. Do not provision a billable VM or cloud GPU.
5. A cloud API/worker may be enabled only if its ongoing operation is verified to be free, not merely advertised as a free trial. Otherwise use the browser editor for asset import and manual workflow, and leave GPU automation disabled.

### Provider role and constraints
- MapAnything reconstructs metric geometry from photos and camera/depth information; it is not a text-to-world generator. For commercial use, choose the Apache-2.0 checkpoint rather than the CC-BY-NC checkpoint.
- Hunyuan3D generates object meshes/textures from images or prompts. Only consider self-hosted open-source use on free compute; hosted paid API use is prohibited by project policy.
- UniRig predicts skeleton and skinning weights. It does not guarantee correct contacts or production-ready deformation for every anatomy. GPU execution is disabled unless genuinely free compute is available.
- Poly Haven provides CC0 environment assets/materials/HDRIs and a free public API. Respect API usage guidance and retain source metadata.
- MCP for Blender requires a running Blender process, enabled add-on and reachable MCP server. It is not itself a cloud GPU or a free hosting provider.

### Integration boundary
- `src/integrations/cloud-3d-pipeline.js` describes the five provider contracts and can communicate with a future HTTPS backend.
- No backend, GPU worker, Blender runtime, MCP server, provider credentials, or storage bucket is deployed.
- Provider readiness remains `not-verified`; no external connection is active.
- The backend contract is inert until a genuinely free hosting/compute option is verified. Never add billing, credit purchase, or paid fallback behavior.
- Large assets should be imported manually or served from a verified free source; do not assume signed-upload storage is free.

### Verification
Run `npm run check` and `npm test`. These tests verify local code contracts only. They do not verify provider connectivity, free GPU availability, model inference, Blender MCP, or generated mesh quality.


## Free procedural auto-rigging — 2027-01-01

- `src/characters/procedural-auto-rig.js` now implements a local browser-side pipeline: geometry bounds -> anatomy template -> parented semantic joints -> per-vertex distance-based skin weights -> Three.js `SkinnedMesh` and `Skeleton`.
- Built-in starting templates: humanoid, quadruped, avian, serpentine and insectoid. Character identity and proportions are not hard-coded to Arka.
- This is deterministic template fitting, not a learned neural model. It does not infer hidden anatomy, understand arbitrary mesh topology, separate intersecting body parts, or guarantee production-quality deformation. Each result is marked `requiresReview`.
- The module is an API for the editor/runtime; it is not yet wired to a visible upload-and-rig button in a studio page. Do not claim end-user auto-rigging is already available until that UI integration and visual deformation tests are complete.
- Free-only policy: browser-side CPU execution only. No cloud worker, hosted inference, API key, token, credit, trial, or billable resource is used.
- Tests cover template coverage, joint hierarchy/bounds, normalized four-influence weights, and invalid inputs. These tests do not replace testing on real GLB/GLTF meshes and Android devices.

### What this reproduces from the UniRig workflow

UniRig's published design separates skeleton-tree prediction from per-vertex skinning prediction. This implementation mirrors those two engineering stages with anatomy templates and geometric distance weighting, but does not reproduce its learned transformer, point-cloud encoder, cross-attention model, training data, or accuracy. UniRig's official repository documents a CUDA-enabled GPU requirement (8 GB VRAM minimum) for generation; that is not a viable assumption for this static mobile browser project. See https://github.com/VAST-AI-Research/UniRig and https://zjp-shadow.github.io/works/UniRig/.
