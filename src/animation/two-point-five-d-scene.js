/**
 * Small, dependency-injected primitives for the 2.5D image compositor.
 * Three.js stays in the browser entry point; these helpers are unit-testable.
 */
export function validateLayer(input = {}) {
  const id = String(input.id || "").trim();
  const url = String(input.url || "").trim();
  if (!id) throw new Error("Layer id is required.");
  if (!url) throw new Error("Layer image URL is required.");
  const number = (value, fallback) => Number.isFinite(Number(value)) ? Number(value) : fallback;
  return Object.freeze({
    id, url,
    x: number(input.x, 0),
    y: number(input.y, 0),
    z: number(input.z, 0),
    width: Math.max(0.01, number(input.width, 1)),
    height: Math.max(0.01, number(input.height, 1)),
    parallax: Math.max(0, Math.min(2, number(input.parallax, 1))),
    opacity: Math.max(0, Math.min(1, number(input.opacity, 1)))
  });
}

export function sampleMotion(from, to, progress, easing = "easeInOut") {
  const t = Math.max(0, Math.min(1, Number(progress) || 0));
  const eased = easing === "linear" ? t
    : easing === "easeOut" ? 1 - (1 - t) * (1 - t)
    : easing === "easeIn" ? t * t
    : t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  return Number(from) + (Number(to) - Number(from)) * eased;
}

export function normalizeShot(input = {}) {
  const duration = Number(input.duration);
  if (!Number.isFinite(duration) || duration <= 0 || duration > 600) {
    throw new Error("Shot duration must be between 0 and 600 seconds.");
  }
  const layers = Array.isArray(input.layers) ? input.layers.map(validateLayer) : [];
  const ids = layers.map(layer => layer.id);
  if (new Set(ids).size !== ids.length) throw new Error("Layer ids must be unique.");
  return Object.freeze({
    id: String(input.id || "shot-01"),
    duration,
    mood: String(input.mood || "neutral"),
    layers: Object.freeze(layers)
  });
}
