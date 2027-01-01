import test from "node:test";
import assert from "node:assert/strict";
import { VehiclePhysics, VehicleRigController, VehicleFleetSystem, VEHICLE_PRESETS } from "../src/vehicles/vehicle-physics.js";

test("all vehicle families have distinct physical presets", () => {
  for (const type of ["car","motorcycle","bicycle","truck","bus","boat","airplane","helicopter"]) {
    const vehicle = new VehiclePhysics({ type });
    assert.ok(vehicle.config.mass > 0);
    assert.ok(vehicle.config.engineForce > 0);
    assert.equal(vehicle.state.speed, 0);
  }
  assert.notEqual(VEHICLE_PRESETS.car.mass, VEHICLE_PRESETS.truck.mass);
  assert.notEqual(VEHICLE_PRESETS.boat.drag, VEHICLE_PRESETS.airplane.drag);
});

test("car accelerates, steers, and brakes under fixed-step simulation", () => {
  const vehicle = new VehiclePhysics({ type:"car" });
  for(let i=0;i<240;i++) vehicle.update(1/60,{throttle:1});
  assert.ok(vehicle.state.speed > 4);
  const before=vehicle.state.yaw;
  for(let i=0;i<120;i++) vehicle.update(1/60,{throttle:0.6,steer:0.7});
  assert.notEqual(vehicle.state.yaw,before);
  const speed=vehicle.state.speed;
  for(let i=0;i<240;i++) vehicle.update(1/60,{brake:1});
  assert.ok(vehicle.state.speed < speed);
});


test("steering direction follows the vehicle coordinate convention: right is +X, left is -X", () => {
  const right = new VehiclePhysics({ type: "car" });
  for (let i = 0; i < 240; i++) right.update(1 / 120, { throttle: 1, steer: 1 });
  assert.ok(right.state.yaw > 0, "right steering must produce positive yaw");
  assert.ok(right.state.x > 0, "right steering must move toward world +X");

  const left = new VehiclePhysics({ type: "car" });
  for (let i = 0; i < 240; i++) left.update(1 / 120, { throttle: 1, steer: -1 });
  assert.ok(left.state.yaw < 0, "left steering must produce negative yaw");
  assert.ok(left.state.x < 0, "left steering must move toward world -X");
});

test("wet surface reduces tire grip and collision bounds contain vehicle", () => {
  const dry=new VehiclePhysics({type:"car"});
  const wet=new VehiclePhysics({type:"car"});
  dry.step(1/60,{throttle:1,steer:1},{grip:1,wetness:0});
  wet.step(1/60,{throttle:1,steer:1},{grip:1,wetness:1});
  assert.ok(wet.lastTelemetry.grip < dry.lastTelemetry.grip);
  const bounded=new VehiclePhysics({type:"car",bounds:{minX:-1,maxX:1,minZ:-1,maxZ:1}});
  bounded.reset({x:0.99});
  bounded.step(0.1,{throttle:1,steer:1});
  assert.ok(bounded.state.x<=1 && bounded.state.x>=-1);
});

test("aircraft develops lift and helicopter responds to collective lift", () => {
  const plane=new VehiclePhysics({type:"airplane",groundHeight:0});
  for(let i=0;i<1200;i++) plane.update(1/60,{throttle:1});
  assert.ok(plane.state.speed>25);
  const heli=new VehiclePhysics({type:"helicopter",groundHeight:0});
  for(let i=0;i<120;i++) heli.update(1/60,{throttle:1});
  assert.ok(heli.state.y>0);
});

test("boat floats at water surface and responds to steering", () => {
  const boat=new VehiclePhysics({type:"boat",waterHeight:2});
  boat.reset({y:2});
  for(let i=0;i<180;i++) boat.update(1/60,{throttle:0.6,steer:0.5});
  assert.ok(Math.abs(boat.state.y-2)<0.2);
  assert.ok(Math.abs(boat.state.yaw)>0);
});

test("vehicle rig applies simulation transform and wheel motion", () => {
  const physics=new VehiclePhysics({type:"car"});
  const root={position:{set(x,y,z){this.x=x;this.y=y;this.z=z;}},rotation:{set(x,y,z){this.x=x;this.y=y;this.z=z;}}};
  const wheel={rotation:{x:0,y:0}};
  const rig=new VehicleRigController({physics,root,wheels:[wheel]});
  rig.update(1/30,{throttle:1});
  assert.ok(wheel.rotation.x>0);
  assert.equal(root.position.y,physics.state.y);
});


test("telemetry is safe before the first fixed physics tick and after reset", () => {
  const vehicle = new VehiclePhysics({ type: "car" });
  const first = vehicle.update(0.001);
  assert.equal(first.telemetry.speedKmh, 0);
  assert.equal(first.telemetry.grip, vehicle.config.grip);
  vehicle.reset();
  assert.equal(vehicle.update(0.001).telemetry.rpm, 850);
});


test("vehicle fleet resolves overlapping bodies and reports collision", () => {
  const fleet = new VehicleFleetSystem();
  const a = new VehiclePhysics({ type: "car" });
  const b = new VehiclePhysics({ type: "truck" });
  a.reset({ x: 0, z: 0 });
  b.reset({ x: 1, z: 0 });
  a.state.vx = 3;
  b.state.vx = -1;
  let reported = 0;
  fleet.add("car-1", a, { radius: 1, onCollision: () => reported++ });
  fleet.add("truck-1", b, { radius: 1, onCollision: () => reported++ });
  const result = fleet.update(1 / 120);
  assert.ok(result.collisions.length > 0);
  assert.ok(Math.abs(b.state.x - a.state.x) >= 1.99);
  assert.equal(reported, 2);
  assert.ok(a.state.damage > 0 && b.state.damage > 0);
});
