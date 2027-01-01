/**
 * Deterministic fixed-step vehicle dynamics for Three.js scenes.
 * Coordinates: +Z forward, +X right, +Y up. Units: metres, seconds, kg.
 * This is a real-time animation model, not a certified engineering simulator.
 */
export const VEHICLE_PRESETS = Object.freeze({
  car: { mass: 1450, engineForce: 7200, brakeForce: 12500, maxSpeed: 55, steerAngle: 0.52, wheelBase: 2.65, drag: 0.42, rolling: 0.014, grip: 1.0, aero: 0.45, suspension: 0.34, buoyancy: 0 },
  motorcycle: { mass: 210, engineForce: 2600, brakeForce: 3800, maxSpeed: 48, steerAngle: 0.62, wheelBase: 1.42, drag: 0.55, rolling: 0.018, grip: 0.92, aero: 0.62, suspension: 0.22, buoyancy: 0, twoWheel: true },
  bicycle: { mass: 95, engineForce: 480, brakeForce: 950, maxSpeed: 18, steerAngle: 0.68, wheelBase: 1.05, drag: 0.72, rolling: 0.022, grip: 0.78, aero: 0.82, suspension: 0.08, buoyancy: 0, twoWheel: true },
  truck: { mass: 8500, engineForce: 19000, brakeForce: 42000, maxSpeed: 32, steerAngle: 0.36, wheelBase: 4.8, drag: 0.78, rolling: 0.018, grip: 0.82, aero: 0.95, suspension: 0.48, buoyancy: 0 },
  bus: { mass: 11200, engineForce: 22000, brakeForce: 52000, maxSpeed: 28, steerAngle: 0.32, wheelBase: 5.6, drag: 0.86, rolling: 0.02, grip: 0.8, aero: 1.05, suspension: 0.5, buoyancy: 0 },
  boat: { mass: 1800, engineForce: 6200, brakeForce: 0, maxSpeed: 24, steerAngle: 0.48, wheelBase: 3.2, drag: 1.2, rolling: 0.08, grip: 0.7, aero: 0.08, suspension: 0.08, buoyancy: 1, waterDrag: 0.9 },
  airplane: { mass: 5200, engineForce: 26000, brakeForce: 9000, maxSpeed: 115, steerAngle: 0.32, wheelBase: 8, drag: 0.28, rolling: 0.012, grip: 0.55, aero: 0.5, suspension: 0.18, buoyancy: 0, flight: true, lift: 0.0034 },
  helicopter: { mass: 2400, engineForce: 15000, brakeForce: 0, maxSpeed: 72, steerAngle: 0.42, wheelBase: 5, drag: 0.5, rolling: 0.02, grip: 0.5, aero: 0.7, suspension: 0.18, buoyancy: 0, flight: true, lift: 0.006, rotorLift: true }
});

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const finite = (v, fallback = 0) => Number.isFinite(Number(v)) ? Number(v) : fallback;

export class VehiclePhysics {
  constructor({ type = "car", mass, gravity = 9.81, fixedStep = 1 / 120, maxSubSteps = 12, groundHeight = 0, waterHeight = 0, bounds = null } = {}) {
    const preset = VEHICLE_PRESETS[type];
    if (!preset) throw new Error("Unknown vehicle type: " + type);
    this.type = type;
    this.config = { ...preset, ...(mass > 0 ? { mass } : {}) };
    this.gravity = gravity;
    this.fixedStep = fixedStep;
    this.maxSubSteps = maxSubSteps;
    this.groundHeight = groundHeight;
    this.waterHeight = waterHeight;
    this.bounds = bounds;
    this.accumulator = 0;
    this.state = { x: 0, y: groundHeight, z: 0, yaw: 0, speed: 0, vx: 0, vz: 0, verticalSpeed: 0, yawRate: 0, pitch: 0, roll: 0, wheelSpin: 0, steering: 0, grounded: true, submerged: false, rpm: 850, gear: 1, damage: 0 };
    this.lastTelemetry = { speed: 0, speedKmh: 0, rpm: 850, gear: 1, grounded: true, submerged: false, grip: this.config.grip, longitudinalAcceleration: 0, lateralSpeed: 0, damage: 0 };
  }

  reset(position = {}) {
    Object.assign(this.state, { x: finite(position.x), y: finite(position.y, this.groundHeight), z: finite(position.z), yaw: finite(position.yaw), speed: 0, vx: 0, vz: 0, verticalSpeed: 0, yawRate: 0, pitch: 0, roll: 0, wheelSpin: 0, steering: 0, grounded: true, submerged: false, rpm: 850, gear: 1, damage: 0 });
    this.accumulator = 0;
    this.lastTelemetry = { speed: 0, speedKmh: 0, rpm: 850, gear: 1, grounded: true, submerged: false, grip: this.config.grip, longitudinalAcceleration: 0, lateralSpeed: 0, damage: 0 };
    return this.state;
  }

  step(dt, input = {}, environment = {}) {
    const c = this.config, s = this.state;
    const throttle = clamp(finite(input.throttle), 0, 1);
    const brake = clamp(finite(input.brake), 0, 1);
    const steer = clamp(finite(input.steer), -1, 1);
    const handbrake = clamp(finite(input.handbrake), 0, 1);
    const windX = finite(environment.windX), windZ = finite(environment.windZ);
    const slope = finite(environment.slope);
    const surfaceGrip = clamp(finite(environment.grip, 1), 0.05, 1.5);
    const wet = clamp(finite(environment.wetness), 0, 1);
    const grip = c.grip * surfaceGrip * (1 - wet * 0.48);
    const speed = Math.hypot(s.vx, s.vz);
    const forwardX = Math.sin(s.yaw), forwardZ = Math.cos(s.yaw);
    const lateralX = Math.cos(s.yaw), lateralZ = -Math.sin(s.yaw);
    const forwardSpeed = s.vx * forwardX + s.vz * forwardZ;
    const lateralSpeed = s.vx * lateralX + s.vz * lateralZ;
    const submerged = c.buoyancy > 0 && s.y < finite(environment.waterHeight, this.waterHeight) + 0.15;
    s.submerged = submerged;

    const engine = throttle * c.engineForce * (1 - clamp(s.damage, 0, 0.85));
    const brakeForce = brake * c.brakeForce + handbrake * c.brakeForce * 0.7;
    const aeroDrag = 0.5 * 1.225 * c.drag * c.aero * speed * speed;
    const rolling = c.rolling * c.mass * this.gravity * (Math.abs(forwardSpeed) > 0.08 ? Math.sign(forwardSpeed) : 0);
    const waterResistance = submerged ? c.waterDrag * speed * speed * 20 : 0;
    let longitudinal = (engine - brakeForce * Math.sign(forwardSpeed || 1) - aeroDrag * Math.sign(forwardSpeed) - rolling - waterResistance * Math.sign(forwardSpeed)) / c.mass;
    longitudinal -= this.gravity * Math.sin(slope);

    // Tire friction circle limits combined longitudinal and lateral force.
    const maxGripAccel = grip * this.gravity;
    longitudinal = clamp(longitudinal, -maxGripAccel, maxGripAccel);
    const steerAngle = steer * c.steerAngle * clamp(1 - speed / (c.maxSpeed * 1.35), 0.18, 1);
    const targetYawRate = c.flight ? steerAngle * clamp(forwardSpeed / Math.max(c.wheelBase, 1), -2.2, 2.2) : (Math.abs(forwardSpeed) > 0.15 ? Math.tan(steerAngle) * forwardSpeed / c.wheelBase : 0);
    s.yawRate += (targetYawRate - s.yawRate) * Math.min(1, dt * (submerged ? 1.2 : 5));
    s.yaw += s.yawRate * dt;

    const lateralDamping = clamp(1 - dt * (submerged ? 0.65 : 4.5 * grip), 0, 1);
    const lateralAccel = clamp(-lateralSpeed * (c.twoWheel ? 1.8 : 3.4) * grip, -maxGripAccel, maxGripAccel);
    // Apply tire damping to lateral slip only. Damping world velocity would
    // incorrectly cancel forward engine acceleration and cap every vehicle.
    const nextForwardSpeed = forwardSpeed + longitudinal * dt;
    const nextLateralSpeed = (lateralSpeed + lateralAccel * dt) * lateralDamping;
    s.vx = forwardX * nextForwardSpeed + lateralX * nextLateralSpeed + windX * dt * (c.flight ? 0.025 : 0.003);
    s.vz = forwardZ * nextForwardSpeed + lateralZ * nextLateralSpeed + windZ * dt * (c.flight ? 0.025 : 0.003);

    const currentSpeed = Math.hypot(s.vx, s.vz);
    if (currentSpeed > c.maxSpeed) {
      const scale = c.maxSpeed / currentSpeed;
      s.vx *= scale; s.vz *= scale;
    }
    s.x += s.vx * dt;
    s.z += s.vz * dt;
    s.speed = Math.hypot(s.vx, s.vz);
    s.steering = steerAngle;
    s.wheelSpin += forwardSpeed * dt / 0.34;

    const waterLine = finite(environment.waterHeight, this.waterHeight);
    const ground = finite(environment.groundHeight, this.groundHeight);
    if (c.flight) {
      const lift = c.rotorLift ? throttle * c.mass * this.gravity * 1.12 : 0.5 * 1.225 * c.lift * s.speed * s.speed;
      const verticalAccel = (lift - c.mass * this.gravity) / c.mass + finite(input.lift) * this.gravity;
      s.verticalSpeed += verticalAccel * dt;
      s.verticalSpeed = clamp(s.verticalSpeed, -24, 24);
      s.y += s.verticalSpeed * dt;
      s.grounded = s.y <= ground;
      if (s.grounded) { s.y = ground; s.verticalSpeed = Math.max(0, s.verticalSpeed); }
      s.pitch = clamp(finite(input.pitch) * 0.45 - longitudinal * 0.018, -0.65, 0.65);
      s.roll = clamp(-steer * 0.45, -0.65, 0.65);
    } else if (c.buoyancy) {
      const depth = waterLine - s.y;
      const buoyancyAccel = depth > -0.15 ? clamp(depth * 5.5, -2, 12) : -this.gravity;
      s.verticalSpeed += (buoyancyAccel - this.gravity * 0.04) * dt;
      s.verticalSpeed *= Math.max(0, 1 - dt * 1.4);
      s.y += s.verticalSpeed * dt;
      s.y = Math.min(s.y, waterLine + 0.04);
      s.grounded = false;
      s.pitch = clamp(-longitudinal * 0.018, -0.22, 0.22);
      s.roll = clamp(-steer * Math.min(s.speed / 12, 0.3), -0.22, 0.22);
    } else {
      s.y = ground + Math.sin(s.wheelSpin * 2) * 0.006 * clamp(s.speed / 12, 0, 1);
      s.verticalSpeed = 0;
      s.grounded = true;
      const targetRoll = c.twoWheel ? -steer * clamp(s.speed / 14, 0, 0.55) : -steer * clamp(s.speed / 32, 0, 0.12);
      s.roll += (targetRoll - s.roll) * Math.min(1, dt * 4);
      s.pitch += ((-longitudinal * 0.018) - s.pitch) * Math.min(1, dt * 4);
    }

    if (this.bounds) {
      const b = this.bounds;
      const hit = s.x < b.minX || s.x > b.maxX || s.z < b.minZ || s.z > b.maxZ;
      if (hit) {
        s.x = clamp(s.x, b.minX, b.maxX); s.z = clamp(s.z, b.minZ, b.maxZ);
        s.vx *= -0.22; s.vz *= -0.22; s.damage = clamp(s.damage + Math.max(0, currentSpeed - 2) * 0.002, 0, 0.85);
      }
    }
    s.rpm = clamp(850 + throttle * 5700 + Math.abs(forwardSpeed) * 75, 850, 6500);
    s.gear = Math.max(1, Math.min(6, Math.floor(s.speed / Math.max(c.maxSpeed / 6, 1)) + 1));
    this.lastTelemetry = { speed: s.speed, speedKmh: s.speed * 3.6, rpm: s.rpm, gear: s.gear, grounded: s.grounded, submerged: s.submerged, grip, longitudinalAcceleration: longitudinal, lateralSpeed, damage: s.damage };
    return s;
  }

  update(deltaSeconds, input = {}, environment = {}) {
    const dt = clamp(finite(deltaSeconds), 0, 0.25);
    this.accumulator += dt;
    let steps = 0;
    while (this.accumulator >= this.fixedStep && steps < this.maxSubSteps) {
      this.step(this.fixedStep, input, environment);
      this.accumulator -= this.fixedStep;
      steps++;
    }
    if (steps === this.maxSubSteps && this.accumulator > this.fixedStep * this.maxSubSteps) this.accumulator = 0;
    return { state: this.state, telemetry: this.lastTelemetry, steps };
  }
}

export class VehicleRigController {
  constructor({ physics, root, wheels = [], steeringWheels = [], propeller = null, rotor = null, suspensionParts = [] } = {}) {
    if (!physics || !root) throw new Error("VehicleRigController requires physics and a Three.js root.");
    Object.assign(this, { physics, root, wheels, steeringWheels, propeller, rotor, suspensionParts });
    this.wheelRest = wheels.map(w => w.rotation?.x || 0);
  }
  update(delta, input, environment) {
    const result = this.physics.update(delta, input, environment);
    this.sync(delta);
    return result;
  }
  sync(delta) {
    const s = this.physics.state;
    this.root.position.set(s.x, s.y, s.z);
    this.root.rotation.set(s.pitch, s.yaw, s.roll, "YXZ");
    for (const wheel of this.wheels) if (wheel.rotation) wheel.rotation.x += s.speed * delta / 0.34;
    for (const wheel of this.steeringWheels) if (wheel.rotation) wheel.rotation.y = s.steering;
    if (this.propeller) this.propeller.rotation.y += s.rpm * delta * 0.018;
    if (this.rotor) this.rotor.rotation.y += delta * (s.rpm * 0.035 + 8);
    return this.physics.lastTelemetry;
  }
}


/**
 * Coordinates multiple vehicle simulations and broad-phase body collisions.
 * Collision shapes are horizontal circles; use a dedicated rigid-body engine
 * when accurate multi-point impacts, stacking, or rollover are required.
 */
export class VehicleFleetSystem {
  constructor({ collisionRestitution = 0.18, collisionIterations = 2 } = {}) {
    this.vehicles = new Map();
    this.collisionRestitution = clamp(finite(collisionRestitution, 0.18), 0, 1);
    this.collisionIterations = Math.max(1, Math.floor(finite(collisionIterations, 2)));
  }

  add(id, physics, { radius = 1.2, onCollision = null } = {}) {
    if (!id || this.vehicles.has(id)) throw new Error("Vehicle id must be unique.");
    if (!(physics instanceof VehiclePhysics)) throw new TypeError("Expected VehiclePhysics instance.");
    this.vehicles.set(id, { id, physics, radius: Math.max(0.1, finite(radius, 1.2)), onCollision });
    return physics;
  }

  remove(id) { return this.vehicles.delete(id); }
  get(id) { return this.vehicles.get(id)?.physics || null; }

  update(deltaSeconds, inputs = {}, environment = {}) {
    const results = new Map();
    for (const [id, entry] of this.vehicles) {
      results.set(id, entry.physics.update(deltaSeconds, inputs[id] || {}, environment[id] || environment));
    }
    const entries = [...this.vehicles.values()];
    const collisionPairs = new Map();
    for (let iteration = 0; iteration < this.collisionIterations; iteration++) {
      for (let i = 0; i < entries.length; i++) for (let j = i + 1; j < entries.length; j++) {
        const a = entries[i], b = entries[j], sa = a.physics.state, sb = b.physics.state;
        const dx = sb.x - sa.x, dz = sb.z - sa.z;
        const distanceSq = dx * dx + dz * dz, minDistance = a.radius + b.radius;
        if (distanceSq >= minDistance * minDistance) continue;
        const distance = Math.sqrt(Math.max(distanceSq, 1e-8));
        const nx = distance > 1e-4 ? dx / distance : 1, nz = distance > 1e-4 ? dz / distance : 0;
        const penetration = minDistance - distance;
        const totalMass = a.physics.config.mass + b.physics.config.mass;
        sa.x -= nx * penetration * b.physics.config.mass / totalMass;
        sa.z -= nz * penetration * b.physics.config.mass / totalMass;
        sb.x += nx * penetration * a.physics.config.mass / totalMass;
        sb.z += nz * penetration * a.physics.config.mass / totalMass;
        const relative = (sb.vx - sa.vx) * nx + (sb.vz - sa.vz) * nz;
        if (relative < 0) {
          const impulse = -(1 + this.collisionRestitution) * relative / (1 / a.physics.config.mass + 1 / b.physics.config.mass);
          sa.vx -= impulse * nx / a.physics.config.mass;
          sa.vz -= impulse * nz / a.physics.config.mass;
          sb.vx += impulse * nx / b.physics.config.mass;
          sb.vz += impulse * nz / b.physics.config.mass;
          const severity = Math.abs(relative);
          sa.damage = clamp(sa.damage + severity * 0.006, 0, 0.85);
          sb.damage = clamp(sb.damage + severity * 0.006, 0, 0.85);
        }
        const key = a.id + "::" + b.id;
        if (!collisionPairs.has(key)) {
          const collision = { a: a.id, b: b.id, penetration, relativeSpeed: Math.abs(relative) };
          collisionPairs.set(key, collision);
          a.onCollision?.(collision);
          b.onCollision?.(collision);
        }
      }
    }
    return { results, collisions: [...collisionPairs.values()] };
  }

  dispose() { this.vehicles.clear(); }
}
