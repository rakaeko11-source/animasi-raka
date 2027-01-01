/**
 * Procedural locomotion for anatomy-mapped skeletal rigs.
 * Works on existing bones only; it does not generate geometry, skin weights or IK.
 */
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const ACTIONS = Object.freeze({
  humanoid: ["idle","walk","run","jump","wave"],
  quadruped: ["idle","walk","trot","run","gallop","jump"],
  avian: ["idle","walk","hop","flap","glide","takeoff","land"],
  serpentine: ["idle","slither","swim","coil","strike"],
  insectoid: ["idle","crawl","walk","run","climb","fly"]
});

export class SpeciesMotionController {
  constructor(instance, { frequency = 2.1, blendSpeed = 8 } = {}) {
    if (!instance?.root || !instance?.rigValidation?.rigType) {
      throw new Error("SpeciesMotionController requires a validated character instance.");
    }
    this.instance = instance;
    this.type = instance.rigValidation.rigType;
    this.bones = instance.rigValidation.resolved || {};
    this.frequency = frequency;
    this.blendSpeed = blendSpeed;
    this.phase = 0;
    this.weight = 0;
    this.action = "idle";
    this.rest = new Map();
    for (const bone of Object.values(this.bones)) {
      if (bone?.rotation && !this.rest.has(bone)) {
        this.rest.set(bone, { x: bone.rotation.x, y: bone.rotation.y, z: bone.rotation.z });
      }
    }
  }

  supports(action) { return (ACTIONS[this.type] || []).includes(action); }

  setAction(action) {
    if (!this.supports(action)) return false;
    this.action = action;
    return true;
  }

  update(deltaSeconds, { action = this.action, speed = 1, intensity = 1 } = {}) {
    if (!this.supports(action)) return { ok: false, reason: "unsupported-action", action, rigType: this.type };
    this.action = action;
    const dt = clamp(Number(deltaSeconds) || 0, 0, 0.05);
    const pace = clamp(Number(speed) || 0, 0.15, 2.5);
    const amount = clamp(Number(intensity) || 0, 0, 1);
    const moving = action !== "idle" && action !== "glide";
    const targetWeight = amount * (moving ? 1 : 0.22);
    this.weight += (targetWeight - this.weight) * (1 - Math.exp(-this.blendSpeed * dt));
    this.phase += dt * this.frequency * pace * Math.PI * 2;
    const p = this.phase, w = this.weight;
    const offsets = new Map();
    const put = (semantic, axis, value) => {
      const bone = this.bones[semantic];
      if (!bone?.rotation || !this.rest.has(bone)) return;
      const item = offsets.get(bone) || {};
      item[axis] = value;
      offsets.set(bone, item);
    };
    const wave = (phase, scale = 1) => Math.sin(phase) * scale * w;

    if (this.type === "humanoid") {
      const stride = action === "run" ? 0.88 : 0.58;
      const active = ["walk","run","jump"].includes(action);
      const swing = active ? stride : 0;
      put("leftUpperLeg","x",wave(p,swing));
      put("rightUpperLeg","x",wave(p+Math.PI,swing));
      put("leftUpperArm","x",wave(p+Math.PI, action === "wave" ? 0.1 : 0.34));
      put("rightUpperArm","x",wave(p, action === "wave" ? 0.1 : 0.34));
      put("spine","z",wave(p*2, action === "run" ? 0.035 : 0.018));
      put("head","y",action === "wave" ? wave(p*0.5,0.12) : wave(p*0.5,0.018));
      if (action === "wave") put("rightUpperArm","z",0.65*w + wave(p*2,0.12));
      if (action === "jump") { put("leftUpperLeg","x",-0.48*w); put("rightUpperLeg","x",-0.48*w); }
    } else if (this.type === "quadruped") {
      const stride = action === "run" || action === "gallop" ? 0.82 : 0.48;
      const gait = ["walk","trot","run","gallop","jump"].includes(action);
      const phaseFL = p, phaseFR = p + Math.PI;
      const phaseRL = p + (action === "trot" ? Math.PI : 0.7*Math.PI);
      const phaseRR = phaseRL + Math.PI;
      for (const [name, phase] of [["frontLeftUpper",phaseFL],["frontRightUpper",phaseFR],["rearLeftUpper",phaseRL],["rearRightUpper",phaseRR]]) put(name,"x",gait ? wave(phase,stride) : 0);
      put("tail","y",wave(p*0.5,0.22));
      put("head","x",wave(p*2,0.035));
      put("spine","z",wave(p*2,action === "gallop" ? 0.07 : 0.025));
      if (action === "jump") for (const name of ["frontLeftUpper","frontRightUpper","rearLeftUpper","rearRightUpper"]) put(name,"x",-0.45*w);
    } else if (this.type === "avian") {
      const flying = ["flap","takeoff"].includes(action);
      const wing = flying ? 0.78 : action === "glide" ? 0.12 : 0;
      put("leftWing","z",wave(p,wing));
      put("rightWing","z",-wave(p,wing));
      put("leftWingTip","z",wave(p+0.45,wing*0.55));
      put("rightWingTip","z",-wave(p+0.45,wing*0.55));
      put("leftLeg","x",wave(p,action === "walk" || action === "hop" ? 0.42 : 0.08));
      put("rightLeg","x",wave(p+Math.PI,action === "walk" || action === "hop" ? 0.42 : 0.08));
      put("tail","x",wave(p*2,0.06));
      put("head","y",wave(p*0.5,0.035));
    } else if (this.type === "serpentine") {
      const swimming = action === "swim";
      const slithering = action === "slither" || swimming || action === "strike";
      const scale = action === "strike" ? 0.08 : slithering ? 0.28 : action === "coil" ? 0.16 : 0.025;
      put("bodyFront","y",wave(p,scale));
      put("bodyMid","y",wave(p-0.8,scale*1.25));
      put("bodyRear","y",wave(p-1.6,scale*1.5));
      put("tail","y",wave(p-2.4,scale*1.7));
      put("head","y",action === "strike" ? wave(p*1.7,0.2) : wave(p-2.8,0.045));
      put("neck","x",action === "strike" ? -0.42*w : wave(p*0.5,0.035));
    } else if (this.type === "insectoid") {
      const crawling = ["crawl","walk","run","climb"].includes(action);
      const stride = action === "run" ? 0.62 : 0.38;
      const tripodA = ["frontLeftLeg","middleRightLeg","rearLeftLeg"];
      const tripodB = ["frontRightLeg","middleLeftLeg","rearRightLeg"];
      for (const name of tripodA) put(name,"x",crawling ? wave(p,stride) : 0);
      for (const name of tripodB) put(name,"x",crawling ? wave(p+Math.PI,stride) : 0);
      put("leftAntenna","z",wave(p*1.4,0.14));
      put("rightAntenna","z",-wave(p*1.4,0.14));
      put("abdomen","y",wave(p*2,0.035));
      if (action === "fly") {
        put("leftWing","z",wave(p,0.8));
        put("rightWing","z",-wave(p,0.8));
      }
    }

    for (const [bone, base] of this.rest) {
      bone.rotation.x = base.x;
      bone.rotation.y = base.y;
      bone.rotation.z = base.z;
    }
    for (const [bone, delta] of offsets) {
      const base = this.rest.get(bone);
      for (const axis of ["x","y","z"]) {
        bone.rotation[axis] = base[axis] + (delta[axis] || 0);
      }
    }
    return { ok: true, rigType: this.type, action, phase: p, blend: w, animatedBones: offsets.size };
  }

  reset() {
    for (const [bone, rotation] of this.rest) {
      bone.rotation.x = rotation.x;
      bone.rotation.y = rotation.y;
      bone.rotation.z = rotation.z;
    }
    this.weight = 0;
    this.action = "idle";
    return true;
  }
}
