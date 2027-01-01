# Universal Animation System

Status: DRAFT

## Purpose
The Universal Animation System exposes semantic actions while preserving anatomy-specific behavior. A humanoid and a quadruped do not share one generic walk cycle.

## Built-in profiles
- `humanoid`: idle, walk, run, jump, sit, wave, interact.
- `quadruped`: idle, walk, run, jump, sit.
- `custom`: no assumed actions; provide a custom profile or procedural handler.

## Clip resolution
The system searches existing GLTF animation clips by normalized aliases. For example, `mixamo walk` normalizes to `mixamowalk`, so it is not silently treated as `walk`; name matching is exact after normalization. Supply an explicit `definition.actions` mapping when the asset uses nonstandard names.

Example:
```js
characterRegistry.register({
  id: "dog",
  rigType: "quadruped",
  model: "./assets/dog.glb",
  actions: { walk: "Dog_Walk", idle: "Dog_Idle" }
});
```

## Runtime
```js
import { UniversalAnimationSystem } from "./src/characters/animation-system.js";
const animationSystem = new UniversalAnimationSystem(characterFactory);
animationSystem.play("dog#1", "walk", { fade: 0.25 });
console.log(animationSystem.available("dog#1"));
```

## Limitations
- This system selects and crossfades clips already included in the model; it does not create keyframes, retarget skeletons, or generate missing clips.
- A clip can still be anatomically wrong even if its name matches. Review each asset.
- Procedural actions require a character-specific update callback or declared capability.
- The current Arka mesh is procedural and has no bone skeleton or GLTF clips. Its rig validation is expected to report invalid; existing scene movement remains driven by the demo's own code.
- No new character asset or animation clip is included in this commit.
