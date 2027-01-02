import { createServer } from "node:http";
import { mkdir, readFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { chromium } from "playwright";

const root = process.cwd();
const mime = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".png": "image/png",
  ".webp": "image/webp",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav"
};
const server = createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    const file = resolve(root, "." + pathname);
    if (file !== root && !file.startsWith(root + sep)) throw new Error("Invalid path");
    const data = await readFile(file);
    res.writeHead(200, { "content-type": mime[extname(file)] || "application/octet-stream" });
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end("Not found");
  }
});
await mkdir("artifacts", { recursive: true });
await new Promise(resolveListen => server.listen(4173, "127.0.0.1", resolveListen));

let browser;
try {
  browser = await chromium.launch({
    headless: true,
    args: ["--enable-webgl", "--ignore-gpu-blocklist", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
  });
  for (const route of ["/arka-procedural-model-studio.html", "/studio-auto-rig.html", "/arka-anatomy-continuous.html", "/index.html", "/studio-humanoid.html", "/studio-vehicles.html", "/studio-2d.html", "/studio-puppet.html"]) {
    const page = await browser.newPage({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 1 });
    const errors = [];
    page.on("pageerror", error => errors.push(error.stack || error.message));
    page.on("console", message => { if (message.type() === "error") errors.push("console: " + message.text()); });
    await page.goto("http://127.0.0.1:4173" + route, { waitUntil: "domcontentloaded", timeout: 60000 });
    try { await page.waitForSelector("canvas", { timeout: 60000 }); }
    catch (error) { throw new Error(route + " failed to create canvas: " + errors.join(" | ") + " " + error.message); }
    if (route === "/humanoid-base-mesh.html") {
      await page.waitForFunction(() => window.__HM08_DIAGNOSTICS__?.ready === true, null, { timeout: 60000 });
      const mesh = await page.evaluate(() => window.__HM08_DIAGNOSTICS__);
      if (mesh.vertices !== 13380 || mesh.triangles !== 26756 || mesh.meshCount !== 1) throw new Error("HM08 viewer loaded unexpected geometry: " + JSON.stringify(mesh));
      for (const view of ["front", "side", "back"]) {
        await page.locator("#" + view).click();
        await page.waitForTimeout(200);
        await page.screenshot({ path: "artifacts/hm08-" + view + ".png", fullPage: false });
      }
      await page.locator("#wire").click();
      await page.waitForTimeout(200);
      await page.screenshot({ path: "artifacts/hm08-wireframe.png", fullPage: false });
      console.log("HM08 BODY VIEWER PASS " + JSON.stringify(mesh));
    } else if (route === "/arka-anatomy-continuous.html") {
      await page.waitForFunction(() => window.__ARKA_CONTINUOUS_ANATOMY__?.ready === true, null, { timeout: 60000 });
      const anatomy = await page.evaluate(() => window.__ARKA_CONTINUOUS_ANATOMY__);
      if (anatomy.vertices !== 13380 || anatomy.triangles !== 26756 || anatomy.sourceQuadFaces !== 13378 || anatomy.meshObjects !== 1 || anatomy.morph !== "universal-male-young-minmuscle-averageweight" || anatomy.morphedVertices !== 3585 || anatomy.height !== 1.75 || !anatomy.continuousBody) {
        throw new Error("Continuous anatomy base did not load expected body geometry: " + JSON.stringify(anatomy));
      }
      for (const view of ["front", "side", "back"]) {
        await page.locator("#" + view).click();
        await page.waitForTimeout(250);
        await page.screenshot({ path: "artifacts/arka-continuous-" + view + ".png", fullPage: false });
      }
      await page.locator("#wire").click();
      await page.waitForTimeout(250);
      await page.screenshot({ path: "artifacts/arka-continuous-wireframe.png", fullPage: false });
      await page.locator("#solid").click();
      await page.locator("#rig").click();
      await page.waitForFunction(() => window.__ARKA_CONTINUOUS_ANATOMY__?.rigged === true, null, { timeout: 30000 });
      const rig = await page.evaluate(() => window.__ARKA_CONTINUOUS_ANATOMY__);
      if (rig.jointCount !== 53 || !(rig.maxBindPoseError < 1e-4)) throw new Error("MakeHuman rig failed bind-pose validation: " + JSON.stringify({joints:rig.jointCount,bindError:rig.maxBindPoseError}));
      const beforePose = await page.evaluate(() => {
        const m=window.__ARKA_CONTINUOUS_ANATOMY__.mesh,v=new window.__THREE__.Vector3();
        return Array.from({length:m.geometry.attributes.position.count},(_,i)=>{m.getVertexPosition(i,v);return [v.x,v.y,v.z];});
      });
      await page.locator("#pose").click();
      await page.waitForTimeout(300);
      const movement = await page.evaluate(before => {
        const m=window.__ARKA_CONTINUOUS_ANATOMY__.mesh,v=new window.__THREE__.Vector3();let moved=0,max=0;
        for(let i=0;i<before.length;i++){m.getVertexPosition(i,v);const d=Math.hypot(v.x-before[i][0],v.y-before[i][1],v.z-before[i][2]);if(d>1e-4)moved++;max=Math.max(max,d);}
        return {moved,max};
      }, beforePose);
      if (movement.moved < 100 || !(movement.max > 0.01)) throw new Error("MakeHuman pose did not deform the body as expected: " + JSON.stringify(movement));
      await page.screenshot({ path: "artifacts/arka-rig-asymmetric-pose.png", fullPage: false });
      await page.locator("#reset").click();
      const [download] = await Promise.all([page.waitForEvent("download",{timeout:30000}),page.locator("#export").click()]);
      if (download.suggestedFilename() !== "Arka_Anatomy_Skinned_Experimental.glb") throw new Error("Skinned GLB export filename mismatch");
      const exported = await readFile(await download.path());
      if (exported.length < 1000 || exported.toString("ascii",0,4) !== "glTF") throw new Error("Skinned GLB export is invalid");
      console.log("ARKA CONTINUOUS ANATOMY + MAKEHUMAN RIG PASS " + JSON.stringify({vertices:anatomy.vertices,quads:anatomy.sourceQuadFaces,joints:rig.jointCount,bindError:rig.maxBindPoseError,poseMovement:movement,glbBytes:exported.length}));
    } else if (route === "/studio-vehicles.html") {
      try {
        await page.waitForFunction(() => window.__VEHICLE_DIAGNOSTICS__?.ready === true, null, { timeout: 30000 });
      } catch (error) {
        throw new Error("Vehicle studio failed to initialize. " + errors.join(" | ") + " " + error.message);
      }
      const types = ["car","motorcycle","bicycle","truck","bus","boat","airplane","helicopter"];
      for (const type of types) {
        await page.locator("#type").selectOption(type);
        const visual = await page.evaluate(() => ({type:window.__VEHICLE_DIAGNOSTICS__.type,meshes:window.__VEHICLE_DIAGNOSTICS__.visualMeshCount,wheels:window.__VEHICLE_DIAGNOSTICS__.wheelCount,outlines:window.__VEHICLE_DIAGNOSTICS__.outlineCount,styled:window.__VEHICLE_DIAGNOSTICS__.styledMeshes}));
        if (visual.type !== type) throw new Error("Vehicle selection failed: " + type);
        if (visual.meshes < 5) throw new Error("Vehicle visual model is incomplete: " + type + " (" + visual.meshes + " meshes)");
        if (visual.styled < 1 || visual.outlines < 1) throw new Error("Anime cel/outline renderer missing for vehicle: " + type);
        if (["car","truck","bus","motorcycle","bicycle"].includes(type) && visual.wheels < 2) throw new Error("Vehicle wheels missing: " + type);
      }
      await page.locator("#type").selectOption("car");
      const button = await page.locator("#throttle").boundingBox();
      await page.mouse.move(button.x + button.width / 2, button.y + button.height / 2);
      await page.mouse.down();
      await page.waitForTimeout(500);
      await page.mouse.up();
      await page.waitForTimeout(100);
      const speed = await page.evaluate(() => window.__VEHICLE_DIAGNOSTICS__.state.speed);
      if (!(speed > 0)) throw new Error("Vehicle throttle did not accelerate: " + speed);
    } else if (route === "/studio-2d.html") {
      await page.waitForTimeout(500);
    } else if (route === "/studio-puppet.html") {
      for (const species of ["humanoid","quadruped","avian","serpentine","insectoid","plant"]) {
        await page.locator("#species").selectOption(species);
        const count = await page.locator("#motion option").count();
        if (count < 2) throw new Error("Puppet motion profile missing: " + species);
      }
    } else if (route === "/arka-anatomy-model.html") {
      await page.waitForFunction(() => window.__ARKA_ANATOMY_DIAGNOSTICS__?.ready === true, null, { timeout: 30000 });
      const model = await page.evaluate(() => window.__ARKA_ANATOMY_DIAGNOSTICS__);
      if (model.meshCount < 45 || Math.abs(model.height - 1.75) > 0.001 || model.rigged) throw new Error("Arka anatomy model metadata invalid: " + JSON.stringify(model));
      await page.locator("#side").click();
      await page.locator("#back").click();
      await page.locator("#front").click();
      const [download] = await Promise.all([page.waitForEvent("download", {timeout:30000}),page.locator("#export").click()]);
      if (download.suggestedFilename() !== "Arka_CHAR-MC-001_Anatomy.glb") throw new Error("Arka anatomy GLB filename mismatch");
      const file = await download.path();
      const data = await readFile(file);
      if (data.length < 1000 || data.toString("ascii",0,4) !== "glTF") throw new Error("Arka anatomy export is not a valid GLB container");
      console.log("ARKA ANATOMY MODEL + GLB EXPORT PASS (geometry only; rig not certified)");
    } else if (route === "/studio-auto-rig.html") {
      const fixtureBytes = await page.evaluate(async () => {
        const THREE = await import("three");
        const { GLTFExporter } = await import("three/addons/exporters/GLTFExporter.js");
        const { createAutoRiggedMesh, createAutoRiggedModel } = await import("/src/characters/procedural-auto-rig.js");
        const deformationGeometry = new THREE.BoxGeometry(0.6, 1.8, 0.4, 4, 12, 4);
        const deformationSource = new THREE.Mesh(deformationGeometry, new THREE.MeshStandardMaterial());
        const deformationRig = createAutoRiggedMesh(THREE, deformationSource, "humanoid");
        const deformationMesh = deformationRig.mesh;
        deformationMesh.updateMatrixWorld(true);
        deformationRig.skeleton.update();
        const skinIndex = deformationMesh.geometry.getAttribute("skinIndex");
        const skinWeight = deformationMesh.geometry.getAttribute("skinWeight");
        const headIndex = deformationRig.skeleton.bones.findIndex(bone => bone.name === "head");
        const before = new Map();
        const point = new THREE.Vector3();
        for (let i = 0; i < skinIndex.count; i++) {
          let hasHeadWeight = false;
          for (let k = 0; k < 4; k++) {
            if (skinIndex.array[i * 4 + k] === headIndex && skinWeight.array[i * 4 + k] > 0.01) hasHeadWeight = true;
          }
          if (hasHeadWeight) before.set(i, deformationMesh.getVertexPosition(i, new THREE.Vector3()).clone());
        }
        deformationRig.skeleton.bones[headIndex].rotation.z = 0.55;
        deformationMesh.updateMatrixWorld(true);
        deformationRig.skeleton.update();
        let movedVertices = 0;
        for (const [index, original] of before) {
          const moved = deformationMesh.getVertexPosition(index, point).distanceTo(original);
          if (moved > 1e-4) movedVertices++;
        }
        if (!movedVertices) throw new Error("Rig deformation test failed: rotating the head bone moved no weighted vertices.");
        const characterGroup = new THREE.Group();
        const bodyMesh = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.8, 0.4, 4, 12, 4), new THREE.MeshStandardMaterial());
        bodyMesh.name = "character-body";
        const hairMesh = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.24, 0.46, 3, 2, 3), new THREE.MeshStandardMaterial());
        hairMesh.name = "character-hair";
        hairMesh.position.y = 0.82;
        characterGroup.add(bodyMesh, hairMesh);
        const wholeCharacterRig = createAutoRiggedModel(THREE, characterGroup, "humanoid");
        if (wholeCharacterRig.report.meshCount !== 2) throw new Error("Whole-character rig did not bind every mesh.");
        if (!wholeCharacterRig.meshes.every(mesh => mesh.skeleton === wholeCharacterRig.skeleton)) throw new Error("Character meshes do not share one skeleton.");
        if (wholeCharacterRig.meshes.some(mesh => !mesh.isSkinnedMesh || !mesh.geometry.getAttribute("skinWeight"))) throw new Error("A character mesh is missing skinning attributes.");
        for (const mesh of wholeCharacterRig.meshes) {
          const weights = mesh.geometry.getAttribute("skinWeight");
          for (let i = 0; i < weights.count; i++) {
            const sum = weights.getX(i) + weights.getY(i) + weights.getZ(i) + weights.getW(i);
            if (!Number.isFinite(sum) || Math.abs(sum - 1) > 1e-5) throw new Error("Whole-character skin weights are not normalized on " + mesh.name + " vertex " + i);
          }
        }
        const hairRig = wholeCharacterRig.meshes.find(mesh => mesh.name === "character-hair");
        hairRig.geometry.computeBoundingBox();
        const hairCenterY = (hairRig.geometry.boundingBox.min.y + hairRig.geometry.boundingBox.max.y) / 2;
        if (Math.abs(hairCenterY - 0.82) > 1e-4) throw new Error("Child mesh transform was not baked into character-local coordinates: " + hairCenterY);
        const headBone = wholeCharacterRig.skeleton.getBoneByName("head");
        const hairIndices = hairRig.geometry.getAttribute("skinIndex");
        const hairWeights = hairRig.geometry.getAttribute("skinWeight");
        const headIndexInSkeleton = wholeCharacterRig.skeleton.bones.indexOf(headBone);
        let headInfluencedHairVertices = 0;
        const hairBefore = [];
        for (let i = 0; i < hairRig.geometry.getAttribute("position").count; i++) {
          for (let k = 0; k < 4; k++) {
            if (hairIndices.array[i * 4 + k] === headIndexInSkeleton && hairWeights.array[i * 4 + k] > 0.01) {
              headInfluencedHairVertices++;
              break;
            }
          }
          hairBefore.push(hairRig.getVertexPosition(i, new THREE.Vector3()).clone());
        }
        if (!headInfluencedHairVertices) throw new Error("Hair mesh has no head-bone influence.");
        headBone.rotation.z = 0.45;
        characterGroup.updateMatrixWorld(true);
        wholeCharacterRig.skeleton.update();
        let hairMoved = 0;
        for (let i = 0; i < hairBefore.length; i++) {
          if (hairRig.getVertexPosition(i, new THREE.Vector3()).distanceTo(hairBefore[i]) > 0.01) hairMoved++;
        }
        if (!hairMoved) throw new Error("Rotating the shared head bone did not deform the separate hair mesh.");


        if (wholeCharacterRig.report.jointCount < 40) throw new Error("Whole-character rig is missing articulated humanoid joints.");

        const fixture = new THREE.Scene();
        const geometry = new THREE.BoxGeometry(0.6, 1.8, 0.4, 2, 6, 2);
        const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color: 0x6699cc }));
        mesh.name = "fixture-character";
        const hair = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.44, 2, 2, 2), new THREE.MeshStandardMaterial({ color: 0x222222 }));
        hair.name = "fixture-hair";
        hair.position.y = 0.78;
        fixture.add(mesh, hair);
        const binary = await new Promise((resolve, reject) => {
          new GLTFExporter().parse(fixture, resolve, reject, { binary: true });
        });
        return Array.from(new Uint8Array(binary));
      });
      const fixtureBuffer = Buffer.from(fixtureBytes);
      for (const anatomy of ["humanoid", "quadruped", "avian", "serpentine", "insectoid"]) {
        await page.locator("#anatomy").selectOption(anatomy);
        await page.locator("#file").setInputFiles({
          name: "fixture-character.glb",
          mimeType: "model/gltf-binary",
          buffer: fixtureBuffer
        });
        await page.waitForFunction(() => document.querySelector("#status")?.textContent.includes("Model dimuat"), null, { timeout: 30000 });
        await page.locator("#rig").click();
        await page.waitForTimeout(300);
        const rigStatus = await page.locator("#status").textContent();
        if (!rigStatus.includes("Rig seluruh karakter dibuat")) throw new Error("Whole-character rig failed for " + anatomy + ": " + rigStatus);
        const previewReady = await page.evaluate(() => ({
          helperVisible: window.__AUTO_RIG_DIAGNOSTICS__?.helperVisible,
          jointCount: window.__AUTO_RIG_DIAGNOSTICS__?.jointCount,
          motionEnabled: !document.querySelector("#motionAction").disabled
        }));
        if (!previewReady.helperVisible || previewReady.jointCount < 5 || !previewReady.motionEnabled) throw new Error("Skeleton or motion preview was not initialized: " + anatomy);
        const motionOption = await page.locator("#motionAction option").evaluateAll(options => options.find(option => option.value !== "idle")?.value);
        if (!motionOption) throw new Error("No non-idle motion action available for " + anatomy);
        await page.locator("#motionAction").selectOption(motionOption);
        await page.locator("#motionSpeed").fill("1.4");
        await page.locator("#motionEnergy").fill("0.65");
        await page.locator("#motionSlope").fill("12");
        await page.locator("#motionWind").fill("0.4");
        await page.locator("#motionMood").selectOption("alert");
        await page.waitForTimeout(350);
        const motionState = await page.evaluate(() => ({
          action: window.__AUTO_RIG_DIAGNOSTICS__.motionAction,
          phase: window.__AUTO_RIG_DIAGNOSTICS__.motionPhase,
          animatedBones: window.__AUTO_RIG_DIAGNOSTICS__.motionAnimatedBones,
          playing: window.__AUTO_RIG_DIAGNOSTICS__.motionPlaying
        }));
        if (motionState.action !== motionOption || motionState.phase <= 0 || motionState.animatedBones < 1 || !motionState.playing) throw new Error("Adaptive motion did not run for " + anatomy + ": " + JSON.stringify(motionState));
        await page.locator("#motionToggle").click();
        if (await page.evaluate(() => window.__AUTO_RIG_DIAGNOSTICS__.motionPlaying)) throw new Error("Motion pause control failed for " + anatomy);
        await page.locator("#motionToggle").click();
        if (!(await page.evaluate(() => window.__AUTO_RIG_DIAGNOSTICS__.motionPlaying))) throw new Error("Motion resume control failed for " + anatomy);
        await page.locator("#jointChoice").selectOption("head");
        await page.locator("#jointAxis").selectOption("z");
        await page.locator("#jointAngle").evaluate(element => {
          element.value = "35";
          element.dispatchEvent(new Event("input", { bubbles: true }));
        });
        const posedAngle = await page.evaluate(() => window.__AUTO_RIG_DIAGNOSTICS__.selectedJointRotation);
        if (Math.abs(posedAngle - 35 * Math.PI / 180) > 1e-4) throw new Error("Joint pose control failed: " + anatomy);
        await page.locator("#resetPose").click();
        const resetAngle = await page.evaluate(() => window.__AUTO_RIG_DIAGNOSTICS__.selectedJointRotation);
        if (Math.abs(resetAngle) > 1e-4) throw new Error("Joint reset failed: " + anatomy);
        const rigState = await page.evaluate(() => ({
          report: document.querySelector("#status").textContent,
          selected: document.querySelector("#meshChoice").selectedOptions[0]?.textContent,
          meshCount: document.querySelectorAll("#meshChoice option").length
        }));
        if (!rigState.report.includes("Anatomi: " + anatomy)) throw new Error("Wrong anatomy rig generated: " + anatomy);
        if (!rigState.selected?.includes("fixture-character")) throw new Error("Rigged mesh was not retained as the selected mesh: " + anatomy);
        if (rigState.meshCount !== 2) throw new Error("Whole-character rig did not retain both body and hair meshes: " + rigState.meshCount);
        const shared = await page.evaluate(() => ({count:window.__AUTO_RIG_DIAGNOSTICS__.riggedMeshCount,shared:window.__AUTO_RIG_DIAGNOSTICS__.allMeshesShareSkeleton}));
        if (shared.count !== 2 || !shared.shared) throw new Error("Character meshes are not bound to one shared skeleton: " + JSON.stringify(shared));
      }
      const [rigDownload] = await Promise.all([
        page.waitForEvent("download", { timeout: 30000 }),
        page.locator("#export").click()
      ]);
      if (rigDownload.suggestedFilename() !== "animasi-raka-auto-rig.glb") throw new Error("Auto-rig export filename mismatch");
      const exportedPath = await rigDownload.path();
      const exportedBuffer = await readFile(exportedPath);
      if (exportedBuffer.length < 100) throw new Error("Exported GLB is unexpectedly small or empty");
      await page.locator("#file").setInputFiles({
        name: rigDownload.suggestedFilename(),
        mimeType: "model/gltf-binary",
        buffer: exportedBuffer
      });
      await page.waitForFunction(() => document.querySelector("#status")?.textContent.includes("Model dimuat"), null, { timeout: 30000 });
      await page.waitForFunction(() => window.__AUTO_RIG_DIAGNOSTICS__?.loadedSkinnedMeshCount === 2, null, { timeout: 30000 });
      const roundTrip = await page.evaluate(() => ({meshCount:document.querySelectorAll("#meshChoice option").length,skinned:window.__AUTO_RIG_DIAGNOSTICS__.loadedSkinnedMeshCount}));
      if (roundTrip.meshCount !== 2 || roundTrip.skinned !== 2) throw new Error("Exported rigged GLB did not preserve both skinned character meshes: " + JSON.stringify(roundTrip));
    } else if (route === "/arka-procedural-model-studio.html") {
      await page.waitForFunction(() => document.querySelector("#status")?.textContent.includes("Mesh berhasil dibangun"), null, { timeout: 30000 });
      const initial = await page.locator("#status").textContent();
      if (!initial.includes("Tinggi bounding box")) throw new Error("Arka blockout did not report its measured dimensions");
      await page.locator("#rig").click();
      await page.waitForFunction(() => document.querySelector("#status")?.textContent.includes("Rig humanoid prosedural terpasang"), null, { timeout: 30000 });
      for (const action of ["idle", "walk", "wave", "run", "jump", "turn"]) {
        await page.locator("#" + action).click();
        const state = await page.locator("#status").textContent();
        if (!state.includes("Memutar klip Arka_")) throw new Error("Arka action did not start: " + action + " — " + state);
      }
      const [download] = await Promise.all([
        page.waitForEvent("download", { timeout: 30000 }),
        page.locator("#export").click()
      ]);
      if (download.suggestedFilename() !== "arka_rig_animation_test.glb") throw new Error("Arka GLB export filename mismatch");
      const output = await download.path();
      const data = await readFile(output);
      if (data.length < 100 || data.toString("ascii", 0, 4) !== "glTF") throw new Error("Arka export is not a valid GLB container");
      console.log("ARKA PROTOTYPE ACTIONS + GLB EXPORT PASS (not a deformation-quality certification)");
    } else if (route === "/studio-humanoid.html") {
      await page.waitForFunction(() => document.querySelector("#status")?.textContent.includes("berhasil dimuat"), null, { timeout: 60000 });
      const style = await page.evaluate(() => window.__HUMANOID_ANIME_STYLE__);
      if (!style || style.styledMeshes < 1 || style.outlines < 1) throw new Error("Humanoid anime cel/outline style missing");
      for (const mode of ["idle", "walk", "run"]) {
        await page.locator('[data-mode="' + mode + '"]').click();
      }
      await page.locator("#wave").click();
      await page.locator("#turn").click();
    } else {
      await page.waitForFunction(() => window.__ANIMASI_DIAGNOSTICS__?.mainRig?.boneCount > 0, null, { timeout: 30000 });
      const rig = await page.evaluate(() => window.__ANIMASI_DIAGNOSTICS__.mainRig);
      const animeStyle = await page.evaluate(() => window.__ANIME_25D_DIAGNOSTICS__);
      if (!animeStyle || animeStyle.styledMeshes < 1 || animeStyle.styledMaterials < 1) throw new Error("Main scene anime cel renderer did not style any meshes");
      const vehicleApi = await page.evaluate(() => typeof window.__ANIMASI_VEHICLES__?.add === "function" && typeof window.__ANIMASI_VEHICLES__?.update === "function" && typeof window.__ANIMASI_VEHICLES__?.setInputs === "function");
      if (!vehicleApi) throw new Error("Main scene vehicle runtime API is missing");
      if (!rig.valid) throw new Error("Main humanoid rig validation failed: " + rig.missing.join(", "));
      await page.locator("#pauseBtn").click();
      await page.locator("#pauseBtn").click();
    }
    await page.waitForTimeout(1200);
    if (errors.length) throw new Error(route + " runtime errors: " + errors.join(" | "));
    const canvas = await page.locator("canvas").count();
    if (!canvas) throw new Error(route + " did not create a WebGL canvas");
    console.log("BROWSER SMOKE PASS " + route);
    await page.close();
  }
} finally {
  await browser?.close();
  await new Promise(resolveClose => server.close(resolveClose));
}
