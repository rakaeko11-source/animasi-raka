# Puddle reflections and real-time shadows

## Puddle reflections
The scene imports Three.js `Reflector` and creates two shallow planar water surfaces on the road. They reflect the visible scene and lighting, using 256×256 render targets to limit GPU cost on Android.

`PuddleSystem` is reusable:
- `add({ x, z, width, depth, y, tint })` creates a horizontal reflective surface.
- `dispose()` releases reflector geometry, material and render target.
- Render-target resolution is clamped to 128–512 pixels.

This is planar screen-space scene reflection, not a water simulation. It does not yet include animated ripples, refraction, depth-based edges or rain impact rings. Each reflector adds another scene render, so keep the count low on mobile.

## Shadows
The renderer uses Three.js directional-light shadow maps with a bounded orthographic shadow camera, bias and normal bias. Ground, road and walkway receive shadows. Procedural meshes use cast/receive flags; sphere meshes now receive shadows as well.

Imported character GLTF meshes are configured by `configureCharacterShadows` in `src/characters/character-system.js`. It enables both `castShadow` and `receiveShadow` by default. Pass `{ shadows: false }` to `CharacterFactory.attachExisting` to opt out, or pass `shadowOptions` to override the flags.

## Limitations
Shadow quality and coverage depend on the directional-light shadow frustum and map resolution. Transparent materials, very large scenes and multiple simultaneous shadow-casting lights are not handled specially. The current setup prioritizes a practical mobile balance over film-render quality.
