# Vehicle scene integration

`VehicleSceneSystem` connects supplied Three.js vehicle models to the vehicle
physics and fleet collision runtime. It is integrated into the main scene loop
and pauses with the scene.

## Runtime API

The main page exposes `window.__ANIMASI_VEHICLES__`:

```js
const root = loadedVehicleGLTF.scene; // a Three.js Object3D from your vehicle asset
const { physics, rig } = window.__ANIMASI_VEHICLES__.add("car-01", {
  type: "car",
  root,
  wheels: wheelPivots, // pass wheel pivot objects from the GLTF model
  radius: 1.4,
  position: { x: 0, y: 0, z: 0 }
});

// Set held controls; the main scene loop advances physics automatically.
window.__ANIMASI_VEHICLES__.setInputs({
  "car-01": { throttle: 1, brake: 0, steer: 0.2 }
});
```

The main scene calls `update(deltaSeconds)` automatically and uses the latest values from `setInputs`. Add a vehicle only
after supplying a compatible Three.js Object3D. `remove(id)` removes it from
the fleet and scene.

## Current limits

The main story scene does not yet include a finished vehicle model or player
controls for spawning/driving one. The public API and physics bridge are in
place; the separate vehicle studio remains the interactive demonstration.
Collision bodies are approximate horizontal circles, not full rigid-body
vehicle collision geometry.
