/**
 * Production contracts for the hybrid anime 2.5D pipeline.
 * This validates asset identity and shot composition; it does not fabricate artwork.
 */
export const VISUAL_ASSET_CATEGORIES = Object.freeze([
  "human", "animal", "creature", "plant", "world", "prop", "vehicle", "effect"
]);
export const ASSET_STATUSES = Object.freeze(["DRAFT", "REVIEW", "APPROVED", "ARCHIVED"]);
const safeId = value => /^[a-z0-9][a-z0-9-_]{1,63}$/.test(String(value || ""));
const finite = (value, fallback) => Number.isFinite(Number(value)) ? Number(value) : fallback;
function safeSource(value) {
  const source = String(value || "").trim();
  if (!source || /^(javascript|data):/i.test(source)) throw new Error("Asset source must be a safe image/model URL or project-relative path.");
  return source;
}
export function validateVisualAsset(input = {}) {
  if (!safeId(input.id)) throw new Error("Asset id must be a stable lowercase identifier.");
  if (!VISUAL_ASSET_CATEGORIES.includes(input.category)) throw new Error("Unsupported visual asset category.");
  if (!String(input.name || "").trim()) throw new Error("Asset name is required.");
  const status = input.status || "DRAFT";
  if (!ASSET_STATUSES.includes(status)) throw new Error("Invalid asset approval status.");
  const sources = (Array.isArray(input.sources) ? input.sources : input.source ? [input.source] : []).map(safeSource);
  if (!sources.length) throw new Error("At least one source asset is required.");
  const identity = input.identity && typeof input.identity === "object" ? structuredClone(input.identity) : {};
  const palette = Array.isArray(input.palette) ? input.palette.map(String) : [];
  const layers = Array.isArray(input.layers) ? input.layers.map((layer, index) => Object.freeze({
    id: String(layer.id || "layer-" + index),
    role: String(layer.role || "detail"),
    source: safeSource(layer.source),
    depth: finite(layer.depth, index * 0.01),
    pivot: Object.freeze({ x: finite(layer.pivot?.x, 0.5), y: finite(layer.pivot?.y, 0.5) })
  })) : [];
  return Object.freeze({
    id: input.id, category: input.category, name: String(input.name).trim(),
    status, style: "anime-2.5d", sources: Object.freeze(sources),
    identity: Object.freeze(identity), palette: Object.freeze(palette),
    layers: Object.freeze(layers), rigProfile: input.rigProfile || null,
    notes: String(input.notes || "")
  });
}
export function approveVisualAsset(asset, review = {}) {
  const validated = validateVisualAsset(asset);
  if (validated.status !== "REVIEW" && validated.status !== "DRAFT") throw new Error("Only draft/review assets can be approved.");
  if (!review.identityChecked || !review.visualChecked) throw new Error("Approval requires identity and visual review.");
  return validateVisualAsset({ ...validated, status: "APPROVED" });
}
export function normalizeAnimeShot(input = {}) {
  const duration = finite(input.duration, NaN);
  if (!(duration > 0 && duration <= 600)) throw new Error("Shot duration must be between 0 and 600 seconds.");
  const assets = Array.isArray(input.assets) ? input.assets.map(item => {
    if (!safeId(item.assetId)) throw new Error("Shot assetId must be a stable identifier.");
    if (!VISUAL_ASSET_CATEGORIES.includes(item.category)) throw new Error("Shot asset category is invalid.");
    return Object.freeze({
      assetId: item.assetId, category: item.category,
      depth: finite(item.depth, 0), parallax: Math.max(0, Math.min(2, finite(item.parallax, 1))),
      motion: String(item.motion || "none"),
      x: finite(item.x, 0), y: finite(item.y, 0), scale: Math.max(0.01, finite(item.scale, 1))
    });
  }) : [];
  if (new Set(assets.map(a => a.assetId)).size !== assets.length) throw new Error("Shot asset references must be unique.");
  return Object.freeze({
    id: safeId(input.id) ? input.id : "shot-01",
    duration, mood: String(input.mood || "neutral"),
    camera: Object.freeze({
      move: String(input.camera?.move || "static"),
      intensity: Math.max(0, Math.min(1, finite(input.camera?.intensity, 0.35))),
      focusDepth: finite(input.camera?.focusDepth, 0)
    }),
    assets: Object.freeze(assets),
    audio: Object.freeze(Array.isArray(input.audio) ? input.audio.map(cue => Object.freeze({
      id: String(cue.id || ""), channel: String(cue.channel || "sfx"),
      at: Math.max(0, finite(cue.at, 0)), source: cue.source ? safeSource(cue.source) : null
    })) : [])
  });
}
export function getAnimeQualityProfile(level = "medium") {
  const profiles = {
    low: { pixelRatio: 1, shadows: false, particles: 40, textureLimit: 1024, outline: false },
    medium: { pixelRatio: 1.25, shadows: true, particles: 120, textureLimit: 2048, outline: true },
    high: { pixelRatio: 1.5, shadows: true, particles: 260, textureLimit: 4096, outline: true }
  };
  return Object.freeze({ ...(profiles[level] || profiles.medium), level: profiles[level] ? level : "medium" });
}

/** A final shot may reference only approved canonical visual assets. */
export function validateShotAssetApproval(shotInput, assetInput = []) {
  const shot = normalizeAnimeShot(shotInput);
  const assets = assetInput instanceof Map
    ? assetInput
    : new Map((Array.isArray(assetInput) ? assetInput : []).map(asset => [asset.id, asset]));
  for (const reference of shot.assets) {
    const asset = assets.get(reference.assetId);
    if (!asset) throw new Error("Shot references a missing visual asset: " + reference.assetId);
    if (asset.status !== "APPROVED") throw new Error("Shot asset is not approved: " + reference.assetId);
    if (asset.category !== reference.category) throw new Error("Shot asset category mismatch: " + reference.assetId);
  }
  return shot;
}
