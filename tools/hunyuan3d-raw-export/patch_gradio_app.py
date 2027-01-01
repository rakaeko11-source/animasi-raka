#!/usr/bin/env python3
"""Expose the raw GLB download in a user-owned duplicate of Tencent's Space."""
from pathlib import Path
import ast
import sys

target = Path(sys.argv[1] if len(sys.argv) > 1 else "gradio_app.py")
old = 'file_out = gr.File(label="File", visible=False)'
new = 'file_out = gr.File(label="Raw generated GLB (download before Transform)", visible=True)'

if not target.is_file():
    raise SystemExit(f"ERROR: {target} not found.")
source = target.read_text(encoding="utf-8")
count = source.count(old)

if count == 0:
    if new in source:
        print("Already patched.")
        raise SystemExit(0)
    raise SystemExit("ERROR: expected source line not found; no changes made.")
if count != 1:
    raise SystemExit(f"ERROR: expected exactly one target line, found {count}; no changes made.")
if "outputs=[file_out, html_gen_mesh, stats, seed]" not in source:
    raise SystemExit("ERROR: generation output wiring differs from audited source; no changes made.")

patched = source.replace(old, new, 1)
ast.parse(patched)
target.write_text(patched, encoding="utf-8")
print("PATCHED. Gen Shape already returns the raw white_mesh.glb path to file_out.")
print("After the duplicate Space rebuilds, run Gen Shape once and download from the visible File component.")
