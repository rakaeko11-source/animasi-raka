import { readFileSync, writeFileSync, unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

for (const page of ["index.html", "studio-2d.html", "studio-puppet.html", "studio-humanoid.html", "studio-edit.html", "studio-edit.html"]) {
  const html = readFileSync(new URL("../" + page, import.meta.url), "utf8");
  const match = html.match(/<script\s+type=["']module["']\s*>([\s\S]*?)<\/script>/i);
  if (!match) throw new Error(page + " has no inline module script");
  const file = join(tmpdir(), "animasi-raka-" + page.replace(/[^a-z0-9]/gi, "-") + ".mjs");
  try {
    writeFileSync(file, match[1], "utf8");
    const result = spawnSync(process.execPath, ["--check", file], { encoding: "utf8" });
    if (result.stdout) process.stdout.write(result.stdout);
    if (result.stderr) process.stderr.write(result.stderr);
    if (result.status !== 0) process.exit(result.status || 1);
    process.stdout.write(page + " inline module syntax: OK\n");
  } finally {
    try { unlinkSync(file); } catch {}
  }
}
