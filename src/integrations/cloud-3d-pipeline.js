/**
 * Cloud 3D integration boundary for the browser-based Animasi Raka editor.
 *
 * The browser submits jobs to a separately deployed HTTPS API. GPU providers,
 * model credentials, Blender and MCP servers must stay on that trusted backend.
 * This module intentionally does not pretend that external providers are live.
 */

export const CLOUD_3D_PROVIDERS = Object.freeze({
  mapAnything: Object.freeze({
    id: "map-anything",
    role: "environment-reconstruction",
    input: ["multi-view-images", "camera-intrinsics", "camera-poses", "depth"],
    output: ["reconstruction", "camera-data", "depth-data"],
    execution: "free-compute-only",
    licenseNote: "Choose the Apache-2.0 checkpoint for commercial use; the other public checkpoint is CC-BY-NC 4.0."
  }),
  hunyuan3d: Object.freeze({
    id: "hunyuan3d",
    role: "image-or-text-to-3d",
    input: ["image", "text-prompt"],
    output: ["glb", "mesh", "textures"],
    execution: "free-self-hosted-compute-only",
    licenseNote: "Use only open-source self-hosted execution on genuinely free compute; paid hosted APIs and credit-based generation are prohibited."
  }),
  unirig: Object.freeze({
    id: "unirig",
    role: "skeleton-and-skinning",
    input: ["mesh"],
    output: ["skeleton", "skinning-weights", "rigged-mesh"],
    execution: "gpu-worker",
    licenseNote: "Automatic rigging is a proposal; validate joints, weights and contacts before approval."
  }),
  polyHaven: Object.freeze({
    id: "polyhaven",
    role: "licensed-environment-assets",
    input: ["search-query", "asset-id"],
    output: ["model", "material", "texture", "hdri"],
    execution: "public-asset-catalog",
    licenseNote: "Poly Haven assets are CC0; retain source metadata in the project asset record."
  }),
  blenderMcp: Object.freeze({
    id: "blender-mcp",
    role: "3d-scene-processing",
    input: ["blender-python-operation", "asset-file"],
    output: ["glb", "fbx", "blend", "validation-report"],
    execution: "existing-free-blender-runtime-only",
    licenseNote: "Requires a running Blender process, enabled add-on and reachable MCP server."
  })
});

export const CLOUD_3D_TASKS = Object.freeze([
  "reconstruct-environment",
  "generate-model",
  "auto-rig",
  "search-polyhaven",
  "import-polyhaven",
  "process-blender",
  "export-glb"
]);

const isObject = value => value !== null && typeof value === "object" && !Array.isArray(value);
const safeText = (value, label, max = 160) => {
  const text = String(value ?? "").trim();
  if (!text || text.length > max) throw new Error(label + " is required and must be at most " + max + " characters.");
  return text;
};

export function getCloud3DReadiness(config = {}) {
  const endpoint = String(config.apiBaseUrl || "").trim();
  let validEndpoint = false;
  try {
    const url = new URL(endpoint);
    validEndpoint = url.protocol === "https:" || ["localhost", "127.0.0.1"].includes(url.hostname);
  } catch { /* no configured endpoint */ }
  return Object.freeze({
    configured: validEndpoint,
    connected: false,
    endpoint: validEndpoint ? endpoint.replace(/\/$/, "") : null,
    providers: Object.keys(CLOUD_3D_PROVIDERS).map(key => ({
      ...CLOUD_3D_PROVIDERS[key],
      status: "not-verified"
    })),
    message: validEndpoint
      ? "Endpoint configured only. Provider connectivity requires a successful health check and provider-specific test."
      : "No secure cloud API endpoint configured. No provider connection is active."
  });
}

export function validateCloud3DJob(input = {}) {
  const task = safeText(input.task, "Task", 64);
  if (!CLOUD_3D_TASKS.includes(task)) throw new Error("Unsupported cloud 3D task: " + task);
  const provider = safeText(input.provider, "Provider", 64);
  if (!Object.values(CLOUD_3D_PROVIDERS).some(item => item.id === provider)) {
    throw new Error("Unsupported cloud 3D provider: " + provider);
  }
  if (!isObject(input.inputs)) throw new Error("Job inputs must be an object.");
  const serialized = JSON.stringify(input.inputs);
  if (serialized.length > 250_000) throw new Error("Job metadata exceeds 250 KB; upload large assets using a signed upload URL.");
  return Object.freeze({
    task,
    provider,
    inputs: structuredClone(input.inputs),
    options: isObject(input.options) ? structuredClone(input.options) : {},
    projectId: input.projectId ? safeText(input.projectId, "Project ID", 80) : "animasi-raka"
  });
}

export class Cloud3DPipelineClient {
  constructor({ apiBaseUrl = "", fetchImpl = globalThis.fetch, timeoutMs = 20_000 } = {}) {
    this.apiBaseUrl = String(apiBaseUrl).replace(/\/$/, "");
    this.fetchImpl = fetchImpl;
    this.timeoutMs = Math.max(1000, Number(timeoutMs) || 20_000);
  }

  assertReady() {
    if (!this.apiBaseUrl) throw new Error("Cloud 3D API is not configured.");
    const url = new URL(this.apiBaseUrl);
    if (url.protocol !== "https:" && !["localhost", "127.0.0.1"].includes(url.hostname)) {
      throw new Error("Cloud 3D API must use HTTPS.");
    }
    if (typeof this.fetchImpl !== "function") throw new Error("Fetch API is unavailable.");
  }

  async request(path, { method = "GET", body, signal } = {}) {
    this.assertReady();
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.timeoutMs);
    const abort = () => controller.abort();
    signal?.addEventListener("abort", abort, { once: true });
    try {
      const response = await this.fetchImpl(this.apiBaseUrl + path, {
        method,
        headers: { accept: "application/json", ...(body ? { "content-type": "application/json" } : {}) },
        body: body ? JSON.stringify(body) : undefined,
        signal: controller.signal,
        credentials: "omit",
        mode: "cors"
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || "Cloud 3D API returned HTTP " + response.status);
      return payload;
    } finally {
      clearTimeout(timeout);
      signal?.removeEventListener("abort", abort);
    }
  }

  async health({ signal } = {}) {
    const result = await this.request("/health", { signal });
    if (result.status !== "ok") throw new Error("Cloud 3D API health response is not ready.");
    return result;
  }

  async submitJob(input, { signal } = {}) {
    const job = validateCloud3DJob(input);
    const result = await this.request("/api/3d/jobs", {
      method: "POST",
      body: job,
      signal
    });
    if (!result.job || !result.job.id) throw new Error("Cloud 3D API did not return a job ID.");
    return result.job;
  }

  async getJob(jobId, { signal } = {}) {
    const id = safeText(jobId, "Job ID", 128);
    return this.request("/api/3d/jobs/" + encodeURIComponent(id), { signal });
  }
}
