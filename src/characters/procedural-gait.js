/** 
 * Lightweight procedural gait layer for simple pivot rigs.
 * Foot locking is a visual approximation; full IK requires knee/ankle targets.
 * All motion is applied relative to captured rest transforms.
 */
const rotationOf = object => ({
  x: object.rotation.x, y: object.rotation.y, z: object.rotation.z
});

export class ProceduralGaitController {
  constructor({ root, legs = [], arms = [], torso = null, head = null, stride = 1, frequency = 2.15 } = {}) {
    if (!root || legs.length < 2 || arms.length < 2) throw new Error("Gait requires root, two leg pivots and two arm pivots.");
    Object.assign(this, { root, legs, arms, torso, head, stride, frequency });
    this.phase = 0;
    this.weight = 0;
    this.rest = {
      rootY: root.position.y,
      rootRotation: rotationOf(root),
      legs: legs.map(rotationOf),
      arms: arms.map(rotationOf),
      torso: torso ? rotationOf(torso) : null,
      head: head ? rotationOf(head) : null
    };
  }

  update(delta, { walking = true, speed = 1, surfacePitch = 0, surfaceRoll = 0 } = {}) {
    const dt = Math.min(Math.max(Number(delta) || 0, 0), 0.05);
    const targetWeight = walking ? 1 : 0;
    this.weight += (targetWeight - this.weight) * (1 - Math.exp(-dt * 7));
    const rate = this.frequency * Math.max(0.35, Math.min(1.8, Number(speed) || 0));
    this.phase += dt * rate * Math.PI * 2;
    const p = this.phase;
    const left = Math.sin(p), right = Math.sin(p + Math.PI);
    const blend = this.weight;
    const strideScale = Math.max(0.55, Math.min(1.35, this.stride * (Number(speed) || 0)));
    const stanceL = left < -0.18 ? 0.18 : 1;
    const stanceR = right < -0.18 ? 0.18 : 1;
    const legOffsets = [
      left * 0.58 * strideScale * blend * stanceL,
      right * 0.58 * strideScale * blend * stanceR
    ];
    const armOffsets = [-left * 0.38 * blend, -right * 0.38 * blend];
    const smooth = (object, rest, offset, axis, factor) => {
      if (!object || !rest) return;
      const target = rest[axis] + offset;
      object.rotation[axis] += (target - object.rotation[axis]) * Math.min(1, dt * factor);
    };
    this.legs.forEach((joint, i) => smooth(joint, this.rest.legs[i], legOffsets[i], "x", 14));
    this.arms.forEach((joint, i) => smooth(joint, this.rest.arms[i], armOffsets[i], "x", 11));

    const lean = -0.055 * blend + Math.sin(p * 2) * 0.018 * blend;
    if (this.torso) {
      smooth(this.torso, this.rest.torso, lean, "z", 8);
      smooth(this.torso, this.rest.torso, (left - right) * 0.025 * blend, "y", 8);
    }
    if (this.head) {
      smooth(this.head, this.rest.head, -lean * 0.65 + Math.sin(p * 0.5) * 0.012 * blend, "z", 5);
    }

    const bounce = (Math.max(0, Math.sin(p * 2)) * 0.035 + Math.max(0, -Math.sin(p * 2)) * 0.012) * blend;
    this.root.position.y += (this.rest.rootY + bounce - this.root.position.y) * Math.min(1, dt * 12);
    smooth(this.root, this.rest.rootRotation, surfacePitch * blend, "x", 5);
    smooth(this.root, this.rest.rootRotation, surfaceRoll * blend, "z", 5);
    return { phase: p, gaitWeight: blend, stance: [stanceL < 1, stanceR < 1], speed };
  }

  reset() {
    this.weight = 0;
    this.root.position.y = this.rest.rootY;
    this.root.rotation.set(this.rest.rootRotation.x, this.rest.rootRotation.y, this.rest.rootRotation.z);
    this.legs.forEach((joint, i) => joint.rotation.set(this.rest.legs[i].x, this.rest.legs[i].y, this.rest.legs[i].z));
    this.arms.forEach((joint, i) => joint.rotation.set(this.rest.arms[i].x, this.rest.arms[i].y, this.rest.arms[i].z));
    if (this.torso) this.torso.rotation.set(this.rest.torso.x, this.rest.torso.y, this.rest.torso.z);
    if (this.head) this.head.rotation.set(this.rest.head.x, this.rest.head.y, this.rest.head.z);
  }
}
