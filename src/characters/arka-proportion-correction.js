// Smooth, torso-only proportion correction calibrated to a 17-year-old male reference profile.
// Reference: Lee (2015), Korean boys age 17: height 173.2 cm, chest 91 cm,
// waist 77 cm, hip 95 cm. Girth targets are proportionally normalized to 1.75 m.
// These are population reference values, not an individual Indonesian body prescription.
const PROFILE = [
  { height: 0.70, scale: 1.0000, centerZ: 0.0200 },
  { height: 0.78, scale: 0.9800, centerZ: 0.0250 },
  { height: 0.874, scale: 0.940038, centerZ: 0.026881 },
  { height: 0.960, scale: 0.9300, centerZ: 0.0400 },
  { height: 1.061, scale: 0.915620, centerZ: 0.051977 },
  { height: 1.160, scale: 0.9800, centerZ: 0.0400 },
  { height: 1.230, scale: 1.0350, centerZ: 0.0250 },
  { height: 1.297, scale: 1.078669, centerZ: 0.016712 },
  { height: 1.360, scale: 1.0400, centerZ: 0.0180 },
  { height: 1.420, scale: 1.0000, centerZ: 0.0200 },
  { height: 1.750, scale: 1.0000, centerZ: 0.0000 }
];

const smoothstep = value => {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
};

export function arkaTorsoProfileAt(heightMeters) {
  if (heightMeters <= PROFILE[0].height) return { ...PROFILE[0] };
  for (let i = 1; i < PROFILE.length; i++) {
    const right = PROFILE[i];
    if (heightMeters <= right.height) {
      const left = PROFILE[i - 1];
      const t = smoothstep((heightMeters - left.height) / (right.height - left.height));
      return {
        height: heightMeters,
        scale: left.scale + (right.scale - left.scale) * t,
        centerZ: left.centerZ + (right.centerZ - left.centerZ) * t
      };
    }
  }
  return { ...PROFILE[PROFILE.length - 1], height: heightMeters };
}

export function correctArkaTorsoProportions(values, heightMeters, sourceToMeters = 1) {
  const profile = arkaTorsoProfileAt(heightMeters);
  const lateral = 1 - smoothstep((Math.abs(values[0] * sourceToMeters) - 0.18) / 0.04);
  const factor = 1 + (profile.scale - 1) * lateral;
  const centerZSource = profile.centerZ / sourceToMeters;
  values[0] *= factor;
  values[2] = centerZSource + (values[2] - centerZSource) * factor;
  return values;
}

export const ARKA_ANTHROPOMETRY_REFERENCE = Object.freeze({
  source: "Lee, Estimation of body size and growth patterns in Korean boys, Journal of Physiological Anthropology (2015)",
  sourceHeightCm: 173.2,
  normalizedHeightCm: 175,
  chestCm: 91 * 175 / 173.2,
  waistCm: 77 * 175 / 173.2,
  hipCm: 95 * 175 / 173.2,
  shoulderHeightCm: 140.4 * 175 / 173.2,
  waistHeightCm: 105 * 175 / 173.2,
  crotchHeightCm: 79.9 * 175 / 173.2
});
