/**
 * Lightweight pose sampler for the 2.5D humanoid cutout puppet.
 * Angles are additive offsets from each authored neutral pivot pose.
 * This is deliberately a 2D acting layer, not a claim of anatomical IK.
 */
const TAU = Math.PI * 2;
const clamp01 = value => Math.max(0, Math.min(1, Number(value) || 0));

export function sampleHumanoidPose(role, mode, elapsedSeconds) {
  const t = Math.max(0, Number(elapsedSeconds) || 0);
  const side = /L$/.test(role) ? -1 : 1;
  const phase = t * TAU * (mode === "run" ? 3.1 : 1.65);
  const wave = Math.sin(phase);
  const pose = { rotation: 0, x: 0, y: 0 };
  if (mode === "idle") {
    if (role === "torso") pose.y = Math.sin(t * 2.1) * 0.025;
    if (role === "head") pose.rotation = Math.sin(t * 1.3) * 0.012;
    if (/upperArm/.test(role)) pose.rotation = Math.sin(t * 2.1 + side) * 0.018;
  } else if (mode === "walk" || mode === "run") {
    const stride = mode === "run" ? 0.82 : 0.55;
    const swing = wave * stride * side;
    if (/^(upperArm|thigh)/.test(role)) pose.rotation = role.startsWith("upperArm") ? -swing * 0.72 : swing;
    if (/^forearm/.test(role)) pose.rotation = 0.12 + Math.max(0, -wave * side) * 0.20;
    if (/^shin/.test(role)) pose.rotation = Math.max(0, wave * side) * (mode === "run" ? 0.72 : 0.48);
    if (/^foot/.test(role)) pose.rotation = -Math.max(0, wave * side) * 0.18;
    if (role === "torso") { pose.rotation = mode === "run" ? -0.10 : -0.035; pose.y = Math.abs(Math.sin(phase * 2)) * (mode === "run" ? 0.10 : 0.045); }
    if (role === "head") { pose.rotation = Math.sin(phase * 2) * 0.018; pose.y = Math.abs(Math.sin(phase * 2)) * 0.012; }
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

export function normalizeMotionTime(value) {
  return Math.max(0, Number.isFinite(Number(value)) ? Number(value) : 0);
}
