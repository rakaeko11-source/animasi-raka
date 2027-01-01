/**
 * Lightweight procedural gait layer for simple pivot rigs.
 * Foot locking is a visual approximation; full IK requires knee/ankle targets.
 */
export class ProceduralGaitController {
  constructor({ root, legs = [], arms = [], torso = null, head = null, stride = 1, frequency = 2.15 } = {}) {
    if (!root || legs.length < 2 || arms.length < 2) throw new Error("Gait requires root, two leg pivots and two arm pivots.");
    Object.assign(this, { root, legs, arms, torso, head, stride, frequency });
    this.phase = 0;
    this.weight = 0;
    this.previous = { lean: 0, bounce: 0, arm: [0, 0] };
    this.footPlant = [0, 0];
  }
  update(delta, { walking = true, speed = 1, surfacePitch = 0, surfaceRoll = 0 } = {}) {
    const dt = Math.min(Math.max(Number(delta) || 0, 0), 0.05);
    const targetWeight = walking ? 1 : 0;
    this.weight += (targetWeight - this.weight) * (1 - Math.exp(-dt * 7));
    const rate = this.frequency * Math.max(0.35, Math.min(1.8, speed));
    this.phase += dt * rate * Math.PI * 2;
    const p = this.phase;
    const left = Math.sin(p), right = Math.sin(p + Math.PI);
    const blend = this.weight;
    const strideScale = Math.max(0.55, Math.min(1.35, this.stride * speed));
    // Stance windows flatten the foot pivot to reduce visible sliding.
    const stanceL = left < -0.18 ? 0.18 : 1;
    const stanceR = right < -0.18 ? 0.18 : 1;
    const legL = left * 0.58 * strideScale * blend * stanceL;
    const legR = right * 0.58 * strideScale * blend * stanceR;
    this.legs[0].rotation.x += (legL - this.legs[0].rotation.x) * Math.min(1, dt * 14);
    this.legs[1].rotation.x += (legR - this.legs[1].rotation.x) * Math.min(1, dt * 14);
    const armL = -left * 0.38 * blend;
    const armR = -right * 0.38 * blend;
    this.arms[0].rotation.x += (armL - this.arms[0].rotation.x) * Math.min(1, dt * 11);
    this.arms[1].rotation.x += (armR - this.arms[1].rotation.x) * Math.min(1, dt * 11);
    // Counter-rotation, additive lean, anticipation and landing recovery.
    const lean = -0.055 * blend + Math.sin(p * 2) * 0.018 * blend;
    if (this.torso) {
      this.torso.rotation.z += (lean - this.torso.rotation.z) * Math.min(1, dt * 8);
      this.torso.rotation.y += ((left - right) * 0.025 * blend - this.torso.rotation.y) * Math.min(1, dt * 8);
    }
    if (this.head) {
      const headTarget = -lean * 0.65 + Math.sin(p * 0.5) * 0.012 * blend;
      this.head.rotation.z += (headTarget - this.head.rotation.z) * Math.min(1, dt * 5);
    }
    const bounce = (Math.max(0, Math.sin(p * 2)) * 0.035 + Math.max(0, -Math.sin(p * 2)) * 0.012) * blend;
    const recovery = (1 - blend) * Math.exp(-dt * 5);
    this.root.position.y += ((bounce + recovery * 0.01) - this.root.position.y) * Math.min(1, dt * 12);
    // Surface alignment is intentionally subtle for uneven-ground shots.
    this.root.rotation.x += (surfacePitch * blend - this.root.rotation.x) * Math.min(1, dt * 5);
    this.root.rotation.z += (surfaceRoll * blend - this.root.rotation.z) * Math.min(1, dt * 5);
    return { phase: p, gaitWeight: blend, stance: [stanceL < 1, stanceR < 1], speed };
  }
  reset() {
    this.weight = 0;
    this.root.position.y = 0;
    this.root.rotation.set(0, this.root.rotation.y, 0);
    this.legs.forEach(x => x.rotation.set(0, 0, 0));
    this.arms.forEach(x => x.rotation.x = 0);
    if (this.torso) this.torso.rotation.set(0, 0, 0);
    if (this.head) this.head.rotation.set(0, 0, 0);
  }
}
