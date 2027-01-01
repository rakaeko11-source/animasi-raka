# Universal Animation System

Status: DRAFT — reusable runtime foundation, not an automatic character/animation generator.

## Purpose
Expose semantic actions while keeping movement anatomy-specific. Humanoids, quadrupeds, birds, serpentine bodies, and multi-limbed creatures must not be forced to share one skeleton or one walk cycle.

## Built-in anatomy profiles and adapters
- `humanoid`: human-reference biped; required core bones are hips, spine, head, upper arms, and upper legs. Lower arms, hands, lower legs, feet, toes, neck, and jaw are optional.
- `quadruped`: mammalian four-limb body plan.
- `avian`: winged biped with two wings and two legs.
- `serpentine`: elongated axial body with multiple spine sections.
- `insectoid`: six-leg body plan.
- `custom`: user-supplied anatomy and controller.

Profiles describe semantic anatomy and expected motion sets. Adapters inspect existing `THREE.Bone` nodes, resolve semantic names, and report missing required/optional bones. They do not create bones, meshes, skin weights, or motion.

## Clip resolution
The system maps semantic actions to clips already contained in a model. Built-in aliases are normalized and matched exactly. Use an explicit `definition.actions` mapping for vendor-specific clip names.

## Procedural actions
An action is accepted procedurally only when:
1. the action is declared in `definition.capabilities`, and
2. the instance supplies an `update({ deltaSeconds, state, instance })` handler that actually implements it.

A callback existing by itself does not make every action valid. `available()` reports clips and declared procedural capabilities, not proof of animation quality.

## Current scene implementation
The main page currently uses the ANIMA3D generated humanoid builder with skeletal locomotion and Foot IK for its sample character and classmates. This replaces the earlier box-built character placeholder. The generated model is generic low-poly and is not a final approved character asset. Other anatomy profiles currently provide validation/mapping foundations; they do not yet have complete built-in mesh generators or locomotion controllers.

## Limitations
- No automatic retargeting between unrelated skeletons.
- No automatic creation of production skeletons, skin weights, corrective shapes, facial blendshapes, or missing clips.
- Procedural gait is a lightweight pivot-rig helper; it is not a full anatomical muscle/IK solver.
- A matching clip name does not prove that the clip suits the model's anatomy.
- Runtime browser smoke tests cover the main page and humanoid studio in headless Chromium at a mobile viewport. They are not a substitute for testing on the user's physical Android device or evaluating final visual quality.
