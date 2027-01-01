# Universal species motion

The character runtime includes a procedural fallback for five anatomy families:
humanoid, quadruped, avian, serpentine, and insectoid.

## Use

A character definition still declares its anatomy family. When a model is attached,
the rig adapter resolves semantic bones and the factory creates a
`SpeciesMotionController` automatically unless `proceduralMotion: false` is passed.

```js
const instance = await characterFactory.create("wolf", { model: "./assets/wolf.glb" });
instance.controller.play("trot");
characterFactory.update(deltaSeconds);
```

The action names available depend on the anatomy family:
- Humanoid: idle, walk, run, jump, wave
- Quadruped: idle, walk, trot, run, gallop, jump
- Avian: idle, walk, hop, flap, glide, takeoff, land
- Serpentine: idle, slither, swim, coil, strike
- Insectoid: idle, crawl, walk, run, climb, fly

Baked GLTF clips take precedence when the semantic action resolves to an actual clip.
Procedural motion is a fallback and can be disabled per asset. Switching from a baked
clip to procedural motion fades the clip out and resets the procedural pose first.

## Limits

This is a lightweight animation-grade pose generator. It rotates existing mapped bones;
it does not create a skeleton, mesh, skin weights, foot contacts, inverse kinematics,
muscle deformation, secondary dynamics, or species-specific facial animation.
Quadruped and multi-limb gaits are approximations, not biomechanically exact cycles.
Use authored clips or a dedicated animation/IK solution for hero shots.
