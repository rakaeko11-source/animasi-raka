import { readFile, writeFile } from "node:fs/promises";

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
