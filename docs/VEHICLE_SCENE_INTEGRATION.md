# Vehicle scene integration

`VehicleSceneSystem` connects supplied Three.js vehicle models to the vehicle
physics and fleet collision runtime. It is integrated into the main scene loop
and pauses with the scene.

## Runtime API

The main page exposes `window.__ANIMASI_VEHICLES__`:

```js
const root = new THREE.Group(); // replace with a loaded GLTF vehicle root
const { physics, rig } = window.__ANIMASI_VEHICLES__.add("car-01", {
  type: "car",
  root,
  wheels: [], // pass wheel pivot objects from the GLTF model
  radius: 1.4,
  position: { x: 0, y: 0, z: 0 }
});

// Each frame, pass input values (0..1 throttle/brake, -1..1 steer).
window.__ANIMASI_VEHICLES__.update(deltaSeconds, {
  "car-01": { throttle: 1, brake: 0, steer: 0.2 }
});
```

The main scene calls `update(deltaSeconds)` automatically. Add a vehicle only
after supplying a compatible Three.js Object3D. `remove(id)` removes it from
the fleet and scene.

## Current limits

The main story scene does not yet include a finished vehicle model or player
controls for spawning/driving one. The public API and physics bridge are in
place; the separate vehicle studio remains the interactive demonstration.
Collision bodies are approximate horizontal circles, not full rigid-body
vehicle collision geometry.
