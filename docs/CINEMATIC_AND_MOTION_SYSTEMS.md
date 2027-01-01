# Cinematic rendering and character motion

## Implemented foundations
- Procedural canvas noise, roughness and bump textures, generated locally and applied to standard/physical materials.
- ACES filmic tone mapping configuration and directional shadow configuration.
- Procedural gait layer with phase-driven alternating legs/arms, stance-window foot-plant approximation, counter-rotation, additive lean, anticipation, bounce/hang-time approximation and landing recovery blend.

## Existing scene systems
- Directional shadow maps are already enabled in `index.html`.
- Planar reflection is provided by `PuddleSystem` using Three.js `Reflector`.
- Distance fog is already configured on the scene.

## Not yet implemented / limitations
- A true AO pass, emissive bloom post-processing, Fresnel rim shader and physically based subsurface scattering are not enabled by this foundation.
- Foot locking is an approximation because the current procedural character has no articulated ankle/knee hierarchy or world-space IK solver.
- Hand IK, stride warping against measured travel distance, motion warping to target transforms, inertialization blending across animation clips, kinetic-chain solving and active ragdoll require a validated skeleton, animation clips/targets, and (for active ragdoll) a physics engine. They are not claimed as implemented.
- Procedural noise maps are generic detail maps, not scanned realistic material textures. Apply them selectively; do not apply one map indiscriminately to skin, fabric, glass and foliage.
- Performance must be checked on the target Android device before enabling expensive post-processing.
