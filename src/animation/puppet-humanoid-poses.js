/**
 * Lightweight pose sampler for the 2.5D humanoid cutout puppet.
 * Walk/run use a stance/swing gait envelope; foot lift is an authored 2D offset,
 * not world-space foot locking or anatomical IK.
 */
const TAU = Math.PI * 2;
const clamp01 = value => Math.max(0, Math.min(1, value));
const smoothstep = value => { const x = clamp01(value); return x * x * (3 - 2 * x); };

function sampleGait(role, mode, t) {
  const frequency = mode === "run" ? 3.1 : 1.65;
  const stride = mode === "run" ? 0.82 : 0.55;
  const sideOffset = /L$/.test(role) ? 0 : 0.5;
  const cycle = ((t * frequency + sideOffset) % 1 + 1) % 1;
  const stance = 0.62;
  const inSwing = cycle >= stance;
  const swingProgress = inSwing ? (cycle - stance) / (1 - stance) : 0;
  const lift = inSwing ? Math.sin(Math.PI * swingProgress) * (mode === "run" ? 0.22 : 0.12) : 0;
  const phase = cycle * TAU;
  const legSwing = Math.sin(phase) * stride;
  const pose = { rotation: 0, x: 0, y: 0 };

  if (/^thigh/.test(role)) pose.rotation = legSwing;
  if (/^shin/.test(role)) pose.rotation = inSwing ? Math.sin(Math.PI * swingProgress) * (mode === "run" ? 0.82 : 0.58) : 0.025;
  if (/^foot/.test(role)) {
    pose.rotation = inSwing ? -Math.sin(Math.PI * swingProgress) * 0.22 : 0;
    pose.y = lift;
  }
  if (/^upperArm/.test(role)) pose.rotation = -legSwing * 0.72;
  if (/^forearm/.test(role)) pose.rotation = 0.08 + Math.max(0, -Math.sin(phase)) * 0.16;
  if (role === "torso") {
    pose.rotation = mode === "run" ? -0.10 : -0.035;
    pose.y = Math.abs(Math.sin(t * frequency * TAU * 2)) * (mode === "run" ? 0.075 : 0.025);
  }
  if (role === "head") pose.rotation = Math.sin(t * frequency * TAU * 2) * 0.012;
  return pose;
}

export function sampleHumanoidPose(role, mode, elapsedSeconds) {
  const t = Math.max(0, Number(elapsedSeconds) || 0);
  const side = /L$/.test(role) ? -1 : 1;
  const pose = { rotation: 0, x: 0, y: 0 };
  if (mode === "idle") {
    if (role === "torso") pose.y = Math.sin(t * 2.1) * 0.025;
    if (role === "head") pose.rotation = Math.sin(t * 1.3) * 0.012;
    if (/upperArm/.test(role)) pose.rotation = Math.sin(t * 2.1 + side) * 0.018;
  } else if (mode === "walk" || mode === "run") {
    return sampleGait(role, mode, t);
  } else if (mode === "jump") {
    const cycle = (t % 1.6) / 1.6;
    const lift = Math.sin(cycle * Math.PI);
    if (role === "torso") { pose.y = lift * 0.72; pose.rotation = -0.045; }
    if (/^(upperArm|forearm)/.test(role)) pose.rotation = (role.startsWith("upperArm") ? -0.85 : 0.25) * side;
    if (/^(thigh|shin)/.test(role)) pose.rotation = role.startsWith("thigh") ? -0.30 * side : 0.55 * side;
    if (/^foot/.test(role)) pose.rotation = -0.16 * side;
    if (role === "head") pose.y = lift * 0.72;
  } else if (mode === "wave") {
    if (role === "upperArmR") pose.rotation = -0.95;
    if (role === "forearmR") pose.rotation = Math.sin(t * 9) * 0.38 - 0.25;
    if (role === "handR") pose.rotation = Math.sin(t * 9) * 0.20;
    if (role === "torso") pose.rotation = -0.025;
  } else if (mode === "talk") {
    if (role === "torso") pose.y = Math.sin(t * 3.2) * 0.012;
    if (role === "head") pose.rotation = Math.sin(t * 4.1) * 0.025;
    if (/upperArm/.test(role)) pose.rotation = Math.sin(t * 2.7 + side) * 0.06;
    if (/forearm/.test(role)) pose.rotation = Math.sin(t * 3.4 + side) * 0.08;
  }
  return pose;
}

export function humanoidMotionOptions() {
  return [
    ["idle", "Diam / bernapas"],
    ["walk", "Berjalan di tempat"],
    ["run", "Berlari di tempat"],
    ["jump", "Melompat"],
    ["wave", "Melambaikan tangan"],
    ["talk", "Berbicara / gestur"]
  ];
}
