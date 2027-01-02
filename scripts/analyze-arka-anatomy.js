import { readFile } from "node:fs/promises";

const inputPath = process.argv[2];
if (!inputPath) throw new Error("Usage: node scripts/analyze-arka-anatomy.js <body.obj>");
const source = await readFile(inputPath, "utf8");
const vertices = [];
for (const line of source.split(/\r?\n/)) {
  if (!line.startsWith("v ")) continue;
  const point = line.trim().split(/\s+/).slice(1, 4).map(Number);
  if (point.length !== 3 || point.some(value => !Number.isFinite(value))) {
    throw new Error("Invalid vertex at index " + vertices.length);
  }
  vertices.push(point);
}
if (vertices.length < 1000) throw new Error("Expected a complete body mesh; found " + vertices.length + " vertices.");

const min = [0, 1, 2].map(axis => Math.min(...vertices.map(point => point[axis])));
const max = [0, 1, 2].map(axis => Math.max(...vertices.map(point => point[axis])));
const height = max[1] - min[1];
if (!(height > 0)) throw new Error("Body mesh has no measurable vertical extent.");
const sections = [];
for (let percent = 5; percent <= 95; percent += 5) {
  const y = min[1] + height * percent / 100;
  const halfBand = height * 0.0075;
  const slice = vertices.filter(point => Math.abs(point[1] - y) <= halfBand);
  if (slice.length < 4) {
    sections.push({ heightPercent: percent, sampleCount: slice.length, measurable: false });
    continue;
  }
  const x = slice.map(point => point[0]);
  const z = slice.map(point => point[2]);
  sections.push({
    heightPercent: percent,
    sampleCount: slice.length,
    measurable: true,
    width: Number((Math.max(...x) - Math.min(...x)).toFixed(5)),
    depth: Number((Math.max(...z) - Math.min(...z)).toFixed(5)),
    centerX: Number(((Math.max(...x) + Math.min(...x)) / 2).toFixed(5)),
    centerZ: Number(((Math.max(...z) + Math.min(...z)) / 2).toFixed(5))
  });
}
const report = {
  source: inputPath,
  vertexCount: vertices.length,
  bounds: { min, max },
  dimensions: {
    width: Number((max[0] - min[0]).toFixed(5)),
    height: Number(height.toFixed(5)),
    depth: Number((max[2] - min[2]).toFixed(5))
  },
  sections,
  interpretation: "Descriptive geometry measurements only. These values do not certify age, sex, anatomical correctness, joint topology, or deformation quality."
};
process.stdout.write(JSON.stringify(report, null, 2) + "\n");
