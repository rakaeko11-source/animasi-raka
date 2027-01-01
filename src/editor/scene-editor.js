import { applyAnimeCelShading } from "../render/anime-cel-shading.js";

/**
 * Mobile-friendly scene editor for the Three.js animation studio.
 * Edits existing scene objects, imports GLB/GLTF character assets by URL,
 * scrubs the active timeline, and saves/loads portable scene transform data.
 */
export function mountSceneEditor({
  THREE, scene, camera, characterFactory, timelinePlayer, timelineTargets
}) {
  if (!THREE || !scene || !camera || !characterFactory || !timelinePlayer) {
    throw new Error("Scene editor requires THREE, scene, camera, characterFactory and timelinePlayer.");
  }

  const style = document.createElement("style");
  style.textContent = `
    #studioEditorToggle { position:fixed; right:12px; bottom:14px; z-index:20; border:0; border-radius:12px; padding:12px 15px; background:#f0b83f; color:#172033; font-weight:800; box-shadow:0 4px 16px #0005; }
    #studioEditor { position:fixed; z-index:19; left:10px; right:10px; bottom:64px; max-height:72vh; overflow:auto; padding:13px; border:1px solid #ffffff30; border-radius:14px; background:#101b2bea; color:#fff; font:13px Arial,sans-serif; box-shadow:0 8px 28px #0007; display:none; }
    #studioEditor.open { display:block; }
    #studioEditor h3 { margin:0 0 10px; font-size:15px; }
    #studioEditor label { display:block; margin:8px 0 4px; color:#d8e2f0; font-size:11px; }
    #studioEditor input,#studioEditor select { width:100%; min-width:0; border:1px solid #52627b; border-radius:7px; padding:8px; background:#1b2a40; color:#fff; }
    #studioEditor button { border:0; border-radius:7px; padding:9px 10px; background:#315b91; color:white; font-weight:700; }
    #studioEditor .studioGrid { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:7px; }
    #studioEditor .studioActions { display:flex; flex-wrap:wrap; gap:7px; margin-top:10px; }
    #studioEditor .studioActions button { flex:1; }
    #studioEditor small { color:#aebdd0; line-height:1.4; display:block; margin-top:7px; }
  `;
  document.head.appendChild(style);

  const toggle = document.createElement("button");
  toggle.id = "studioEditorToggle";
  toggle.type = "button";
  toggle.textContent = "BUKA EDITOR";
  document.body.appendChild(toggle);

  const panel = document.createElement("section");
  panel.id = "studioEditor";
  panel.innerHTML = `
    <h3>Studio Adegan 3D</h3>
    <label for="studioObject">Objek / karakter</label>
    <select id="studioObject"></select>
    <label>Posisi X · Y · Z</label>
    <div class="studioGrid"><input id="studioPX" type="number" step="0.1" aria-label="Posisi X"><input id="studioPY" type="number" step="0.1" aria-label="Posisi Y"><input id="studioPZ" type="number" step="0.1" aria-label="Posisi Z"></div>
    <label>Rotasi X · Y · Z (derajat)</label>
    <div class="studioGrid"><input id="studioRX" type="number" step="1" aria-label="Rotasi X"><input id="studioRY" type="number" step="1" aria-label="Rotasi Y"><input id="studioRZ" type="number" step="1" aria-label="Rotasi Z"></div>
    <label>Skala X · Y · Z</label>
    <div class="studioGrid"><input id="studioSX" type="number" step="0.1" min="0.01" aria-label="Skala X"><input id="studioSY" type="number" step="0.1" min="0.01" aria-label="Skala Y"><input id="studioSZ" type="number" step="0.1" min="0.01" aria-label="Skala Z"></div>
    <label for="studioTime">Timeline — waktu (detik)</label>
    <input id="studioTime" type="range" min="0" max="26" step="0.05" value="0">
    <small id="studioTimeLabel">0.00 detik</small>
    <label for="studioBone">Kontrol tulang / bone</label>
    <select id="studioBone"></select>
    <div class="studioGrid"><input id="studioBoneX" type="number" step="1" value="0" aria-label="Rotasi tulang X derajat"><input id="studioBoneY" type="number" step="1" value="0" aria-label="Rotasi tulang Y derajat"><input id="studioBoneZ" type="number" step="1" value="0" aria-label="Rotasi tulang Z derajat"></div>
    <div class="studioActions"><button id="studioApplyBone" type="button">TERAPKAN ROTASI TULANG</button><button id="studioResetPose" type="button">RESET POSE</button></div>
    <label for="studioExpression">Ekspresi wajah (memerlukan morph target)</label>
    <select id="studioExpression"><option value="neutral">Neutral</option><option value="happy">Happy</option><option value="sad">Sad</option><option value="angry">Angry</option><option value="surprised">Surprised</option><option value="blink">Blink</option></select>
    <label for="studioExpressionIntensity">Intensitas ekspresi</label>
    <input id="studioExpressionIntensity" type="range" min="0" max="1" step="0.05" value="1">
    <button id="studioApplyExpression" type="button">TERAPKAN EKSPRESI</button>
    <label for="studioModelUrl">Impor aset anime 2.5D GLB/GLTF melalui URL langsung</label>
    <label for="studioAssetCategory">Kategori aset</label>
    <select id="studioAssetCategory"><option value="human">Manusia</option><option value="animal">Hewan</option><option value="creature">Makhluk fantasi</option><option value="plant">Tumbuhan</option><option value="world">Dunia / lingkungan</option><option value="prop">Properti</option><option value="vehicle">Kendaraan</option><option value="effect">Efek</option></select>
    <input id="studioModelUrl" type="url" placeholder="https://.../karakter.glb">
    <label for="studioRig">Tipe rig</label>
    <select id="studioRig"><option value="humanoid">Humanoid / manusia</option><option value="quadruped">Quadruped / hewan berkaki empat</option><option value="avian">Avian / burung</option><option value="serpentine">Serpentine / ular-naga</option><option value="insectoid">Insectoid / serangga</option><option value="custom">Custom / lainnya</option></select>
    <div class="studioActions"><button id="studioImport" type="button">IMPOR MODEL</button><button id="studioFrame" type="button">FOKUS KAMERA</button><button id="studioFollow" type="button">IKUTI ARKA</button></div>
    <div class="studioActions"><button id="studioSave" type="button">SIMPAN PROYEK</button><button id="studioLoad" type="button">BUKA PROYEK</button></div>
    <input id="studioFile" type="file" accept="application/json,.json" hidden>
    <small id="studioStatus">Perubahan transformasi diterapkan langsung ke objek terpilih. Impor model membutuhkan URL file GLB/GLTF yang dapat diakses publik.</small>
  `;
  document.body.appendChild(panel);

  const el = id => panel.querySelector("#" + id);
  const status = message => { el("studioStatus").textContent = message; };
  const objects = new Map();
  const assetMixers = new Map();

  function addObject(id, object, label = id) {
    objects.set(id, { object, label });
    const option = document.createElement("option");
    option.value = id;
    option.textContent = label;
    el("studioObject").appendChild(option);
  }

  for (const instance of characterFactory.list()) {
    addObject(instance.instanceId, instance.root, instance.instanceId);
  }

  function selected() {
    return objects.get(el("studioObject").value)?.object || null;
  }

  function readTransform() {
    const object = selected();
    if (!object) return;
    const values = {
      PX: object.position.x, PY: object.position.y, PZ: object.position.z,
      RX: THREE.MathUtils.radToDeg(object.rotation.x),
      RY: THREE.MathUtils.radToDeg(object.rotation.y),
      RZ: THREE.MathUtils.radToDeg(object.rotation.z),
      SX: object.scale.x, SY: object.scale.y, SZ: object.scale.z
    };
    for (const [key, value] of Object.entries(values)) el("studio" + key).value = Number(value.toFixed(3));
  }

  function applyTransform() {
    const object = selected();
    if (!object) return;
    const number = key => {
      const value = Number(el("studio" + key).value);
      return Number.isFinite(value) ? value : 0;
    };
    object.position.set(number("PX"), number("PY"), number("PZ"));
    object.rotation.set(
      THREE.MathUtils.degToRad(number("RX")),
      THREE.MathUtils.degToRad(number("RY")),
      THREE.MathUtils.degToRad(number("RZ"))
    );
    object.scale.set(
      Math.max(0.01, number("SX")),
      Math.max(0.01, number("SY")),
      Math.max(0.01, number("SZ"))
    );
  }

  function selectedInstance() {
    const object = selected();
    return characterFactory.list().find(instance => instance.root === object) || null;
  }

  function refreshRigControls() {
    const instance = selectedInstance();
    const select = el("studioBone");
    select.innerHTML = "";
    const bones = instance?.rigController?.report?.().bones || [];
    for (const semantic of bones) {
      const option = document.createElement("option");
      option.value = semantic;
      option.textContent = semantic;
      select.appendChild(option);
    }
    const enabled = bones.length > 0;
    el("studioBone").disabled = !enabled;
    el("studioApplyBone").disabled = !enabled;
    el("studioResetPose").disabled = !enabled;
    el("studioApplyExpression").disabled = !instance?.rigController?.report?.().morphTargetCount;
  }

  el("studioObject").addEventListener("change", () => {
    readTransform();
    refreshRigControls();
  });
  for (const key of ["PX","PY","PZ","RX","RY","RZ","SX","SY","SZ"]) {
    el("studio" + key).addEventListener("change", applyTransform);
  }
  readTransform();
  refreshRigControls();

  el("studioApplyBone").addEventListener("click", () => {
    const rig = selectedInstance()?.rigController;
    if (!rig) { status("Karakter ini tidak memiliki controller rig."); return; }
    const degrees = key => Number(el("studioBone" + key).value) || 0;
    const result = rig.setBoneRotation(el("studioBone").value, {
      x: THREE.MathUtils.degToRad(degrees("X")),
      y: THREE.MathUtils.degToRad(degrees("Y")),
      z: THREE.MathUtils.degToRad(degrees("Z"))
    });
    status(result.ok ? "Rotasi tulang diterapkan." : "Gagal: tulang tidak ditemukan.");
  });
  el("studioResetPose").addEventListener("click", () => {
    const result = selectedInstance()?.rigController?.resetPose();
    status(result?.ok ? "Pose tulang dikembalikan ke pose awal." : "Controller rig tidak tersedia.");
  });
  el("studioApplyExpression").addEventListener("click", () => {
    const rig = selectedInstance()?.rigController;
    if (!rig) { status("Controller wajah tidak tersedia."); return; }
    const result = rig.setExpression(el("studioExpression").value, Number(el("studioExpressionIntensity").value));
    status(result.ok
      ? "Ekspresi diterapkan pada " + result.changed.length + " morph target."
      : "Ekspresi tidak diterapkan. Morph target yang cocok tidak ditemukan: " + (result.missing || []).join(", "));
  });

  toggle.addEventListener("click", () => {
    panel.classList.toggle("open");
    toggle.textContent = panel.classList.contains("open") ? "TUTUP EDITOR" : "BUKA EDITOR";
  });

  const activeSequence = () => timelinePlayer.sequence;
  el("studioTime").addEventListener("input", event => {
    const sequence = activeSequence();
    if (!sequence) return;
    timelinePlayer.pause();
    timelinePlayer.seek(Number(event.target.value));
    el("studioTimeLabel").textContent = Number(event.target.value).toFixed(2) + " detik";
  });

  el("studioImport").addEventListener("click", async () => {
    const url = el("studioModelUrl").value.trim();
    if (!url) { status("Masukkan URL langsung file .glb atau .gltf terlebih dahulu."); return; }
    const category = el("studioAssetCategory").value;
    const id = "imported-" + category + "-" + (objects.size + 1);
    const instanceId = id + "-instance";
    try {
      status("Mengunduh dan memuat aset " + category + "…");
      if (["human","animal","creature"].includes(category)) {
        const rigType = el("studioRig").value;
        characterFactory.registry.register({
          id, displayName: id, status: "DRAFT", rigType, model: url,
          capabilities: [], actions: {}, metadata: { category }
        });
        const instance = await characterFactory.create(id, { instanceId, metadata: { importedFrom: url, category } });
        instance.root.userData.importedFrom = url;
        instance.root.userData.visualCategory = category;
        instance.animeStyle = applyAnimeCelShading(instance.root, THREE, { levels: 4 });
        scene.add(instance.root);
        addObject(instanceId, instance.root, id);
        timelineTargets?.set(instanceId, instance.root);
        const validation = instance.rigValidation;
        status("Aset dimuat dengan rig " + rigType + ". Validasi rig: " + (validation.valid ? "valid" : "belum lengkap") +
          ". Klip animasi: " + instance.animations.length + ".");
      } else {
        const loaded = await characterFactory.assets.instantiateGLTF(url);
        const object = loaded.scene;
        object.userData.visualCategory = category;
        object.userData.importedAnimations = loaded.animations;
        if (loaded.animations.length) {
          const mixer = new THREE.AnimationMixer(object);
          mixer.clipAction(loaded.animations[0]).play();
          assetMixers.set(instanceId, mixer);
        }
        object.userData.importedFrom = url;
        object.userData.animeStyle = applyAnimeCelShading(object, THREE, { levels: 4 });
        scene.add(object);
        addObject(instanceId, object, id);
        timelineTargets?.set(instanceId, object);
        status("Aset " + category + " berhasil dimuat dan diberi gaya anime cel. Animasi GLTF tersedia: " + loaded.animations.length + ".");
      }
      el("studioObject").value = instanceId;
      readTransform();
      refreshRigControls();
    } catch (error) {
      status("Impor gagal: " + error.message);
    }
  });

  el("studioFrame").addEventListener("click", () => {
    const object = selected();
    if (!object) return;
    const box = new THREE.Box3().setFromObject(object);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const distance = Math.max(size.x, size.y, size.z, 2) * 2.4;
    camera.position.set(center.x + distance * 0.65, center.y + distance * 0.5, center.z + distance);
    camera.lookAt(center);
    camera.userData.manualControl = true;
  });

  el("studioFollow").addEventListener("click", () => {
    camera.userData.manualControl = false;
    status("Kamera kembali mengikuti Arka.");
  });

  function projectData() {
    return {
      format: "animasi-raka-scene",
      version: 1,
      savedAt: new Date().toISOString(),
      objects: [...objects.entries()].map(([id, entry]) => ({
        id,
        source: entry.object.userData.importedFrom || null,
        category: entry.object.userData.visualCategory || null,
        position: entry.object.position.toArray(),
        rotation: [entry.object.rotation.x, entry.object.rotation.y, entry.object.rotation.z],
        scale: entry.object.scale.toArray()
      })),
      camera: {
        position: camera.position.toArray(),
        rotation: [camera.rotation.x, camera.rotation.y, camera.rotation.z]
      },
      timeline: { sequenceId: activeSequence()?.id || null, time: timelinePlayer.time }
    };
  }

  el("studioSave").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(projectData(), null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "proyek-animasi-raka.json";
    anchor.click();
    URL.revokeObjectURL(url);
    status("Data transformasi proyek diekspor. File model GLB/GLTF tidak disalin ke JSON.");
  });

  el("studioLoad").addEventListener("click", () => el("studioFile").click());
  el("studioFile").addEventListener("change", async event => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (data.format !== "animasi-raka-scene" || data.version !== 1 || !Array.isArray(data.objects)) {
        throw new Error("Format proyek tidak dikenali.");
      }
      for (const item of data.objects) {
        const object = objects.get(item.id)?.object;
        if (!object) continue;
        if (item.position?.length === 3) object.position.fromArray(item.position);
        if (item.rotation?.length === 3) object.rotation.set(...item.rotation);
        if (item.scale?.length === 3) object.scale.fromArray(item.scale);
      }
      if (data.camera?.position?.length === 3) camera.position.fromArray(data.camera.position);
      if (data.camera?.rotation?.length === 3) camera.rotation.set(...data.camera.rotation);
      if (activeSequence() && Number.isFinite(data.timeline?.time)) {
        timelinePlayer.pause();
        timelinePlayer.seek(data.timeline.time);
        el("studioTime").value = String(data.timeline.time);
        el("studioTimeLabel").textContent = data.timeline.time.toFixed(2) + " detik";
      }
      readTransform();
      status("Proyek berhasil dibuka. Transformasi objek yang tersedia telah dipulihkan.");
    } catch (error) {
      status("Gagal membuka proyek: " + error.message);
    } finally {
      event.target.value = "";
    }
  });

  return {
    refresh: readTransform,
    update(deltaSeconds, paused = false) {
      if (paused) return;
      const delta = Math.min(Math.max(Number(deltaSeconds) || 0, 0), 0.05);
      for (const mixer of assetMixers.values()) mixer.update(delta);
    },
    getProjectData: projectData,
    destroy() { style.remove(); toggle.remove(); panel.remove(); }
  };
}
