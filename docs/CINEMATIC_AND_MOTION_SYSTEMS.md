# Cinematic rendering and character motion

## Integrated into the main scene
- ACES Filmic tone mapping is now configured on the primary WebGL renderer with a restrained exposure.
- Procedural roughness and bump maps are generated locally and applied to ground and road without replacing their base color maps.
- Directional soft shadows remain enabled.
- Existing planar puddle reflections and distance fog remain active.
- Environment density increased with instanced grass, wildflowers and stones to limit draw calls.

## Existing motion foundations
- Procedural gait, alternating arm/leg swing, counter-rotation, torso lean, bounce and a simple stance-window foot-plant approximation.
- The foot-plant method is not world-space foot locking. No ankle/knee IK solver exists yet.

## Not implemented or still approximate
- No real screen-space ambient occlusion pass, emissive bloom post-processing, Fresnel rim shader or physically based subsurface scattering.
- Hand IK, measured-distance stride warping, target-based motion warping, inertialization between clips, full kinetic-chain solving and active ragdoll are not implemented.
- Active ragdoll requires a physics engine and a validated articulated skeleton; it is not a gait sine-wave feature.
- Procedural bump/roughness textures are stylized generic detail, not scanned material textures.
- Browser syntax/tests do not prove visual quality or frame rate on the user's Android device. Visual and thermal testing on the target phone is still required.
- Expensive post-processing is intentionally not enabled until mobile performance is measured.
