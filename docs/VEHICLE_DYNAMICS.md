# Vehicle Dynamics

Status: implemented simulation foundation with mobile browser demo; not a high-fidelity engineering simulator.

## Supported presets
- Car: front steering response, tire grip, rolling resistance, aerodynamic drag, braking, wheel spin.
- Motorcycle and bicycle: two-wheel lean response and steering dynamics.
- Truck and bus: higher mass, torque/braking demand, longer wheelbase and softer suspension metadata.
- Boat: water resistance, buoyancy approximation, water steering and hull attitude.
- Airplane: thrust, speed-dependent lift, pitch and ground contact.
- Helicopter: collective lift, vertical velocity, yaw/steering and rotor spin.

## Coordinates and units
Three.js convention used here: +Z forward, +X right, +Y up. Internal values use metres, seconds, kilograms, newtons, and metres per second. Input axes are normalized to [-1, 1] or [0, 1].

## API
```js
import { VehiclePhysics, VehicleRigController } from "./src/vehicles/vehicle-physics.js";

const physics = new VehiclePhysics({
  type: "car",
  groundHeight: 0,
  bounds: { minX: -40, maxX: 40, minZ: -100, maxZ: 100 }
});
const controller = new VehicleRigController({
  physics,
  root: vehicleRoot,
  wheels: wheelMeshes,
  steeringWheels: frontWheels
});

controller.update(deltaSeconds, {
  throttle: 0.7,
  brake: 0,
  steer: -0.25,
  handbrake: 0
}, {
  grip: 1,
  wetness: 0.2,
  slope: 0,
  windX: 0,
  windZ: 0,
  groundHeight: 0,
  waterHeight: 0
});
```

## Simulation details
- Fixed-step integration at 120 Hz with bounded substeps to reduce frame-rate dependence.
- Longitudinal engine force, service/hand braking, rolling resistance and quadratic aerodynamic drag.
- Lateral tire-slip damping and grip-limited acceleration; wet surfaces reduce available grip.
- Bicycle/motorcycle lean, vehicle yaw/steering response, wheel spin, RPM and simple gear telemetry.
- Configurable world bounds with a basic bounce/damage response.
- Boat buoyancy/water drag and aircraft lift/helicopter collective lift approximations.
- Three.js rig adapter applies root transforms, wheel spin, steering pivots, propeller and rotor rotation.

## Demo
Open `studio-vehicles.html`. Touch controls support throttle, brake, steering and lift/handbrake. Switch between all eight vehicle types.

## Known limitations
- This is designed for animation and interactive preview, not real-world vehicle engineering, crash prediction, or driving instruction.
- No full rigid-body collision solver, wheel raycasts, tire Pacejka model, differential, drivetrain clutch/gearbox, ABS/traction control, suspension spring-damper solver, buoyant hull mesh integration, propeller fluid simulation, or aerodynamic control-surface model yet.
- Vehicle demo silhouettes are procedural preview meshes, not production vehicle assets.
- Character anatomy adapters validate and map existing skeletons; they do not generate production meshes, skin weights, corrective shapes, facial rigs, or complete species-specific motion libraries.
- Verify on a physical Android device for touch feel, thermals, and sustained frame rate.
