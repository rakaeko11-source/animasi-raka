import { readFile, writeFile } from "node:fs/promises";
import { correctArkaTorsoProportions } from "../src/characters/arka-proportion-correction.js";

const [basePath, targetPath, outputPath] = process.argv.slice(2);
if (!basePath || !targetPath || !outputPath) {
  throw new Error("Usage: node scripts/build-arka-anatomy.js <base.obj> <morph.target> <output.obj>");
}

const base = await readFile(basePath, "utf8");
const target = await readFile(targetPath, "utf8");
const deltas = new Map();

for (const line of target.split(/\r?\n/)) {
  if (!/^\d+\s/.test(line)) continue;
  const [indexText, dxText, dzText, dyText] = line.trim().split(/\s+/);
  const index = Number(indexText);
  // MakeHuman Target._load_text stores the three values directly as (x, y, z).
  // The text columns are index, dx, dz, dy, so map them to the OBJ axes as [dx, dz, dy].
  const delta = [Number(dxText), Number(dzText), Number(dyText)];
  if (!Number.isInteger(index) || index < 0 || delta.some(value => !Number.isFinite(value))) {
    throw new Error("Invalid morph target row: " + line);
  }
  if (deltas.has(index)) throw new Error("Duplicate morph vertex index: " + index);
  deltas.set(index, delta);
}

let vertexIndex = 0;
const BODY_MIN_Y = -8.1676;
const BODY_HEIGHT = 16.6590;
let changedVertices = 0;
const output = [
  "# Arka continuous anatomy base: HM08 + official MakeHuman CC0 universal-male-young-minmuscle-averageweight target",
  "# Target is a young-adult category approximation, not an exact chronological-age-17 body model.",
  "# Regenerate: node scripts/build-arka-anatomy.js assets/characters/humanoid-base-hm08.obj assets/characters/morph-targets/universal-male-young-minmuscle-averageweight.target assets/characters/arka-base-male-young.obj"
];

for (const line of base.split(/\r?\n/)) {
  if (!line.startsWith("v ")) {
    if (line.trim()) output.push(line);
    continue;
  }
  const values = line.trim().split(/\s+/).slice(1, 4).map(Number);
  if (values.length !== 3 || values.some(value => !Number.isFinite(value))) {
    throw new Error("Invalid base vertex at index " + vertexIndex);
  }
  const delta = deltas.get(vertexIndex);
  if (delta) {
    for (let axis = 0; axis < 3; axis++) values[axis] += delta[axis];
    changedVertices++;
  }
  // Provisional proportion correction, applied in source coordinates after the official morph.
  // Y is vertical; X is lateral; +Z is anterior (front), -Z posterior (back).
  const y = values[1];
  const t = (y - BODY_MIN_Y) / BODY_HEIGHT;
  const smooth = (a, c, v) => { const q = Math.max(0, Math.min(1, (v-a)/(c-a))); return q*q*(3-2*q); };
  const pelvisBand = smooth(0.43, 0.54, t) * (1 - smooth(0.66, 0.76, t));
  const legBand = 1 - smooth(0.43, 0.56, t);
  const abdomenBand = smooth(0.51, 0.60, t) * (1 - smooth(0.72, 0.80, t));
  const posteriorBand = smooth(0.44, 0.53, t) * (1 - smooth(0.66, 0.75, t));
  const upperPosture = smooth(0.57, 0.88, t);
  // Narrow the stance below the pelvis and reduce excessive pelvic breadth.
  values[0] *= 1 - 0.13 * legBand - 0.11 * pelvisBand;
  // Reduce posterior gluteal projection and anterior abdominal projection.
  if (values[2] < 0) values[2] *= 1 - 0.19 * posteriorBand;
  if (values[2] > 0) values[2] *= 1 - 0.14 * abdomenBand;
  // Bring upper torso/head slightly back to reduce the forward-slumped silhouette.
  if (Math.abs(values[0]) < 1.35) values[2] -= 0.38 * upperPosture;
  const normalizedHeight = ((values[1] - BODY_MIN_Y) / BODY_HEIGHT) * 1.75;
  correctArkaTorsoProportions(values, normalizedHeight, 1.75 / BODY_HEIGHT);
  output.push("v " + values.map(value => value.toFixed(6)).join(" "));
  vertexIndex++;
}

for (const index of deltas.keys()) {
  if (index >= vertexIndex) deltas.delete(index); // Official target also contains helper-geometry indices excluded from the body-only mesh.
}
if (vertexIndex !== 13380) throw new Error("Unexpected HM08 vertex count: " + vertexIndex);
if (changedVertices !== deltas.size) throw new Error("Not all morph target vertices were applied.");

await writeFile(outputPath, output.join("\n") + "\n");
process.stdout.write(JSON.stringify({ outputPath, vertexCount: vertexIndex, changedVertices, targetRows: deltas.size }) + "\n");
