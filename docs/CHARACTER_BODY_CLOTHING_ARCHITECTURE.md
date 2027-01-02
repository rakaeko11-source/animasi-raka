# Character Body and Modular Clothing Architecture

Status: architecture decision record (ADR); implementation is not certified.

## 1. Decision

The character asset is composed from independent, replaceable layers:

1. **Body** — a clothing-free anatomical base mesh. It contains no shirt, trousers, shoes, backpack, badge, tie, hair, or other identity-specific accessory.
2. **Skeleton and deformation** — a rig bound to the body. The body owns its topology, skin weights, and any corrective deformation data.
3. **Clothing** — separate garment meshes, each with its own topology, material, fit metadata, and skin weights. Garments bind to a compatible rig or are retargeted through an explicit rig adapter.
4. **Accessories** — separate rigid or deformable assets attached through named sockets or their own rig.
5. **Character assembly** — a manifest that selects a body profile, rig, garments, hair, and accessories for a character.

Character identity must not be embedded in the generic body generator or clothing fitter.

## 2. Why the current Arka prototype is not an acceptable body foundation

The file src/characters/arka-anatomy-model.js currently constructs clothing and identity items together with the body. It includes shirt, tie, trousers, shoes, OSIS badge, backpack, and hair in the same character builder. Major body regions are separate primitives/lofts and intersect one another. This is a visual blockout, not a continuous production topology.

The current PR #4 skinning checks passing does not change that assessment. Its own browser output reports 137 skinned mesh parts and explicitly reports vertexSkinning:false for the semantic attachment rig. The auto-skinning checks prove weight validity and some vertex movement, not clean anatomical topology or natural joint deformation.

Do not label this prototype as a finished body, use it as the universal body template, or merge rig work on the assumption that geometry quality has been solved.

## 3. Body mesh requirements

The first body deliverable is a neutral, clothing-free humanoid base mesh. It must be authored and inspected in front, side, and back views.

Required regions:
- skull, jaw, ears, neck, shoulders and clavicle area;
- chest, rib cage, abdomen, lumbar area and pelvis;
- upper arms, elbows, forearms, wrists, palms, thumbs and fingers;
- thighs, knees, calves, ankles, feet and toes.

Topology requirements:
- Connected surface at deforming anatomical junctions; no intersecting primitive parts masquerading as a continuous body.
- Deliberate edge flow around shoulders, armpits, elbows, wrists, hips/crotch, knees and ankles.
- Sufficiently even polygon distribution, with added density where deformation requires it.
- Consistent normals, manifold surface where appropriate, no unintended holes, duplicate internal shells, degenerate faces, or self-intersections.
- Separate rigid details only where anatomically and technically appropriate.

A neutral A-pose or carefully defined relaxed bind pose must be fixed and documented. The body proportions are driven by a profile, not by Arka's identity. The first supported profile can be an adolescent humanoid; additional body plans are not implied until tested.

## 4. Modular clothing requirements

Every garment is an independent asset with:
- stable asset ID and category;
- compatible body-profile range and fit parameters;
- its own mesh and material slots;
- rig/skeleton compatibility declaration;
- skin weights or a validated weight-transfer result;
- garment layer/order metadata;
- collision and cloth-simulation metadata where needed;
- source and version metadata.

Tight garments should have edge flow compatible with the body in high-deformation areas. Loose garments may need different topology and later cloth simulation. A garment must be refitted to a target body before weight transfer is accepted.

**Universal means reusable through fitting and rig compatibility, not one-size-fits-all.** Different body proportions may require garment size variants or pattern adjustments. Never silently stretch a garment until it clips or distorts.

## 5. Rig binding and fitting

Initial workflow:
1. Select a body profile and neutral bind pose.
2. Fit the independent garment mesh to that body.
3. Check static intersections and minimum clearance.
4. Transfer or author garment skin weights using the same compatible skeleton.
5. Normalize and validate weights and joint indices.
6. Test representative poses and inspect clipping, pinching, and deformation.
7. Store the fitted garment as a reusable variant with explicit compatibility metadata.

A rigid accessory (e.g. badge, button, shoe ornament) may attach to a named socket. A deforming garment must not be treated as a rigid accessory.

A single skeleton can be shared by body and garments only when their bind transforms, joint ordering/identity, and coordinate spaces are compatible. Otherwise use a validated retarget/bind conversion. Do not assume matching bone names alone prove compatibility.

## 6. Character assembly example

Arka's eventual assembly should be conceptually:
- adolescent humanoid body profile;
- clothing-free body mesh;
- compatible humanoid skeleton and deformation data;
- separate white SMA shirt asset;
- separate navy tie asset;
- separate dark trousers asset;
- separate shoes asset;
- separate OSIS badge asset;
- separate backpack asset;
- separate hair asset.

Other characters can reuse the same compatible garment assets only when their body profile and fit checks pass. Their identity, proportions, and wardrobe selection remain independent.

## 7. Validation gates

A stage cannot be called complete merely because JavaScript syntax, unit tests, or GLB export passes.

### Gate A — body geometry
- Clothing/accessory inventory on the body asset is empty.
- Surface connectivity and manifold diagnostics are reported.
- Front, side, and back inspection is available.
- Shoulder, elbow, hip, knee, wrist and ankle topology is visually inspected.
- No intersecting primitive assembly is misrepresented as a continuous body.

### Gate B — body deformation
- Bind-pose preservation is measured.
- Shoulder raise, arm cross, elbow flex, wrist bend, hip flex, leg lift, knee flex, ankle flex and torso twist are tested.
- Screenshots and quantitative diagnostics are retained.
- A human visual review is required; automated numeric tests alone are insufficient.

### Gate C — clothing
- Garment exists independently of the body.
- Fit is checked on at least two distinct supported body profiles.
- Skin weights are valid and compatible.
- Pose tests report clipping/intersections and visible deformation failures.
- A garment that fails on a profile is marked incompatible rather than silently approved.

### Gate D — assembly/export
- Body, rig, garments and accessories remain separately identifiable in the scene and GLB.
- Reimported GLB preserves hierarchy, materials, skinning, and asset IDs.
- Export validation does not substitute for visual deformation review.

## 8. Scope and constraints

- Runtime target: browser-based Three.js, with Android as the user's primary device.
- Prefer local/browser-side and free tooling. No paid API, credit service, cloud inference, or hidden recurring cost.
- Do not require desktop Blender for the user's normal workflow.
- Do not produce a final character GLB or ZIP until the body and clothing validation gates pass.

## 9. Research basis

- Blender Manual, Mesh Structure / Topology: edge loops are a prerequisite for organic character animation; loops should follow deformation contours and be denser in areas such as shoulders and knees.
  https://docs.blender.org/manual/en/5.2/modeling/meshes/structure.html
- Khronos glTF 2.0 Specification, Skins and Skinned Mesh Attributes: skinning uses a joint hierarchy, inverse bind matrices, JOINTS and WEIGHTS attributes. This is the interchange contract for export; it does not guarantee good topology or deformation.
  https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html
- Three.js SkinnedMesh documentation: skinned geometry requires skin indices and weights and is deformed by a Skeleton.
  https://threejs.org/docs/#api/en/objects/SkinnedMesh
- Reallusion Character Creator Asset Developer Guide, Clothing Creation: garments are made as separate objects, bind/transfer weights, and tight garments should follow body edge flow around shoulders, elbows, knees, crotch and armpits. This is used as a documented production-workflow reference, not as a dependency.
  https://www.reallusion.com/character-creator/CC_Asset_Developer_Guide.pdf

## 10. Explicit non-goals for the first pass

- No universal clothing claim across arbitrary species.
- No automatic cloth simulation claim.
- No claim that voxel/metaball remeshing alone yields production-ready deformation topology.
- No rig/motion expansion before the base body passes geometry and deformation gates.

## 11. HM08 base-mesh candidate imported for inspection

A body-only copy of the MakeHuman HM08 base mesh is now stored at `assets/characters/humanoid-base-hm08.obj`. The extraction retains only the source OBJ `body` group and its referenced UV coordinates. It deliberately excludes helper geometry, joint cubes, helper-tights, helper-skirt, helper-hair, eye helpers, teeth helpers, and other non-body groups.

Measured directly from the upstream source OBJ during extraction:
- 13,380 body vertices (source vertex indices 1–13,380);
- 13,378 body faces;
- all 13,378 source body faces are quads;
- source body face edges form one connected component;
- no boundary edges and no edges shared by more than two body faces in the source quad topology;
- 14,517 referenced UV coordinates retained in the extracted OBJ.

The upstream MakeHuman documentation explicitly distinguishes the visible body vertices from helper geometry and documents the stable vertex ranges. It also states that the HM08 basemesh is shared by MakeHuman and MPFB and that the same topology is retained when reshaping. The bundled base mesh and other bundled graphical assets are CC0 1.0; the MakeHuman application source code has a separate AGPL license. See:
- https://static.makehumancommunity.org/about/concepts/basemesh.html
- https://static.makehumancommunity.org/mpfb/docs/assets/basemesh_and_helpers.html
- https://github.com/makehumancommunity/makehuman/blob/master/LICENSE.md

The browser inspection page is `humanoid-base-mesh.html`. It loads the extracted OBJ and provides front, side, back, and wireframe inspection. The automated regression test checks the source body counts and converts the quads to triangles for the current topology diagnostics.

**Important limits:** these structural counts do not prove anatomical accuracy, correct edge-loop placement for every deformation, absence of self-intersections, or good visual proportions. This is a neutral humanoid base candidate, not a verified adolescent body. Do not change its vertex/face count or ordering while using the source MakeHuman rig/targets/weights. Arka's age-appropriate proportions must be introduced as a compatible shape/profile deformation that preserves the required topology and vertex correspondence, then visually reviewed. No rig is approved by this import alone.
