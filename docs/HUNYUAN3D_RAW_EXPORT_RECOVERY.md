# Hunyuan3D-2mv raw GLB export patch

## Audited cause

In the inspected Tencent Space source, `shape_generation()` exports the generated mesh to `white_mesh.glb` and returns its path through `file_out`. The Gen Shape event already wires `file_out` as its first output. The component is hidden with `visible=False`, so the raw file is not exposed in the UI.

The separate Transform action loads the file again and runs mesh cleanup/reduction. That is the path currently failing with `Unknown format for load: ply`.

## Patch

This patch changes only the visibility of the existing File component. It does not alter inference, post-processing, mesh contents, or paid services.

## Important limits

- This does NOT modify Tencent's public Space.
- It cannot recover the file in the old Tencent Space session; its server-side path is not accessible to this chat or the user's phone.
- Apply this to a duplicate of the Space in the user's own Hugging Face account. A new generation there still consumes the account's GPU quota.
- Do not buy credits or enable paid hardware.
- The raw GLB is untextured and not yet a finished or rigged character.
- Hunyuan3D is under Tencent's non-commercial license. Check the applicable license before use or distribution.

## Steps

1. Open https://huggingface.co/spaces/tencent/Hunyuan3D-2mv
2. Duplicate the Space into your own account, if the Duplicate action is available.
3. In the duplicate, open `gradio_app.py`.
4. Apply this one-line change:

Before:
`file_out = gr.File(label="File", visible=False)`

After:
`file_out = gr.File(label="Raw generated GLB (download before Transform)", visible=True)`

5. Commit the change and wait for the duplicate to rebuild.
6. Upload the four Arka views and run Gen Shape once in the duplicate.
7. Download the visible raw GLB File component immediately. Do NOT press Transform.
8. Upload the GLB here for mesh inspection.

## Automated patch script

Run from the duplicated Space repository:

```bash
python patch_gradio_app.py gradio_app.py
```

The script checks the expected source line and generation output wiring before writing. It refuses to patch if the upstream source has changed.
