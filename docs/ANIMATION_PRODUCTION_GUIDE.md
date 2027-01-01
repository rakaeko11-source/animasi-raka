# Panduan Produksi Animasi — Three.js

Dokumen ini menjelaskan batas minimum yang sudah tersedia dan cara menyusun shot baru. Status contoh Arka tetap DRAFT; model prosedural di halaman utama bukan model final.

## Komponen runtime

- `CharacterRegistry`: identitas dan definisi karakter.
- `CharacterFactory`: membuat instance dari builder atau file GLB/GLTF. Instance skinned mesh memakai `SkeletonUtils.clone` agar skeleton tiap karakter terpisah.
- `RigAdapterRegistry`: memeriksa tulang humanoid, quadruped, avian, serpentine, insectoid, atau custom. Profil humanoid memakai anatomi manusia sebagai referensi; adapter memeriksa rig yang ada dan tidak membuat tulang.
- `UniversalAnimationSystem`: mencari clip animasi yang memang ada di asset dan memetakan nama semantik seperti `walk`, `run`, atau `wave`.
- `CharacterBehaviorSystem`: mengatur maksud/perilaku dan transisi. Handler tetap harus menggerakkan karakter.
- `KeyframeTrack`, `AnimationSequence`, `TimelinePlayer`: mengatur properti numerik Object3D berdasarkan waktu, easing, play, pause, resume, seek, dan loop.
- `AssetManager`: memuat GLB/GLTF dan tekstur, menghindari download ganda, serta membuat clone model skinned.
- `AudioDirector`: mengelola dialog, SFX, ambience, musik, cue timeline, volume, dan jeda/lanjut audio.
- `EnvironmentSystem` dan `EnvironmentLifeSystem`: cuaca, waktu, angin, hujan, burung, kupu-kupu, rumput, dan bendera.
- Pipeline GitHub Actions menjalankan smoke test browser Chromium untuk halaman utama dan studio humanoid pada viewport mobile.

## Menambahkan karakter GLB

1. Siapkan karakter di perangkat lunak 3D. Pastikan skala, orientasi, origin, nama tulang, dan material konsisten.
2. Buat rig dan skinning yang benar. Untuk humanoid, minimal siapkan pelvis/hips, spine, head, lengan, dan kaki.
3. Ekspor sebagai GLB dengan mesh, material, skeleton, dan animation clips yang diperlukan.
4. Simpan file di repository, misalnya `assets/characters/nama-karakter.glb`.
5. Daftarkan definisi karakter:

```js
characterRegistry.register({
  id: "nama-karakter",
  displayName: "Nama Karakter",
  status: "DRAFT",
  rigType: "humanoid",
  model: "./assets/characters/nama-karakter.glb",
  actions: {
    idle: "Idle",
    walk: "Walk",
    run: "Run",
    wave: "Wave"
  },
  capabilities: ["idle", "walk", "run", "wave"]
});

const instance = await characterFactory.create("nama-karakter", {
  instanceId: "nama-karakter-01"
});
scene.add(instance.root);
```

Nama pada `actions` harus sama persis dengan nama clip di file. Jika clip tidak ada, sistem harus mengembalikan kegagalan; jangan menganggap aksi berhasil. Rig humanoid yang tidak memenuhi tulang wajib akan terlihat pada `instance.rigValidation`.

## Membuat gerakan dengan keyframe

Timeline bekerja pada properti numerik seperti `position.x`, `position.z`, `rotation.y`, `scale.x`, atau `camera.fov`. Waktu menggunakan detik.

```js
import { AnimationSequence, TimelinePlayer } from "./src/animation/timeline.js";

const targets = new Map([
  ["hero", hero.root],
  ["camera", camera]
]);

const shot = new AnimationSequence({
  id: "hero-arrives",
  name: "Hero arrives",
  duration: 4,
  tracks: [
    {
      target: "hero",
      path: "position.z",
      keyframes: [
        { time: 0, value: -8, easing: "easeInOut" },
        { time: 4, value: 0, easing: "easeOut" }
      ]
    },
    {
      target: "camera",
      path: "position.y",
      keyframes: [
        { time: 0, value: 3 },
        { time: 4, value: 2.5, easing: "easeInOut" }
      ]
    }
  ]
});

const player = new TimelinePlayer(id => targets.get(id));
player.play(shot);
// Panggil sekali setiap frame:
// player.update(deltaSeconds);
// Untuk seek dari editor: player.seek(2.5);
```

Untuk kamera, panggil `camera.lookAt(target)` setelah update bila kamera harus mengikuti subjek. Gerak tulang individual dapat ditimeline jika target tulang dimasukkan ke map, misalnya `["hero-arm", bone]` dan path `rotation.x`.

## Menyusun adegan

- Buat satu `AnimationSequence` per shot, jangan menggabungkan semua film menjadi satu track raksasa.
- Gunakan ID target yang stabil dan daftar eksplisit; jangan mencari semua objek scene setiap frame.
- Atur gerak karakter, properti kamera, dan properti objek melalui track terpisah.
- Gunakan `CharacterBehaviorSystem` untuk logika tingkat tinggi; gunakan keyframe atau clip rig untuk gerak yang terlihat.
- Buat pergantian shot dengan menghentikan player sebelumnya dan memainkan sequence berikutnya.
- Audio Director sudah tersedia untuk mengatur track dialog, SFX, ambience, dan musik. Lip-sync otomatis belum tersedia. Rendering video dilakukan terpisah melalui workflow HyperFrames/FFmpeg; editor saat ini belum mengubah semua upload lokal menjadi proyek render lengkap secara otomatis.

## Validasi

Jalankan:

```bash
npm run check
npm test
```

GitHub Actions menjalankan pemeriksaan sintaks, unit test, dan smoke test Chromium pada viewport mobile untuk halaman utama serta studio humanoid. Tes ini tidak menggantikan pengujian pada perangkat Android fisik.

## Batas yang belum boleh diklaim

- Keyframe timeline saat ini menginterpolasi angka; belum mendukung quaternion track, morph-target track khusus, constraints, atau graph editor.
- Pemetaan clip tidak membuat animasi yang hilang dan tidak retarget skeleton secara otomatis.
- Rig adapter memvalidasi tulang; tidak membangun rig atau memperbaiki skin weights.
- Perilaku karakter bukan AI otonom, pathfinding, collision solver, atau sistem emosi.
- Model contoh Arka masih procedural placeholder, bukan aset karakter final.
- Project sudah memiliki fondasi untuk menyusun shot animasi melalui kode, tetapi belum menjadi aplikasi editor animasi drag-and-drop atau studio film otomatis.
