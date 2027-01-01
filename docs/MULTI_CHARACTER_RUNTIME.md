# Multi-Character Runtime — Panduan Integrasi

Status: DRAFT (fondasi runtime dan adapter tersedia); model, rig produksi, dan controller gerak non-humanoid tetap DRAFT.

## Modul
- `src/characters/character-system.js`: `CharacterRegistry`, `CharacterFactory`, `CharacterController`.
- `src/characters/rig-adapters.js`: `RigAdapterRegistry`, `HumanoidRigAdapter`, `QuadrupedRigAdapter`, `CustomRigAdapter`.
- `CharacterRegistry`: menyimpan definisi berdasarkan ID stabil dan menolak ID duplikat.
- `CharacterFactory`: membuat karakter dari fungsi `build()` prosedural atau memuat GLB/GLTF melalui `GLTFLoader`; juga dapat mendaftarkan Object3D yang sudah dibuat.
- `CharacterController`: menyimpan state dan AnimationMixer per instance, memetakan aksi semantik ke nama klip, dan melakukan cross-fade.
- Rig adapter memeriksa tulang yang sudah ada di model, memetakan nama tulang ke nama semantik, dan menyediakan titik ekstensi update khusus anatomi. Hasil pemeriksaan tersedia di `instance.rigValidation`; field `missing` berisi tulang wajib yang tidak ditemukan, sedangkan `optionalMissing` berisi tulang opsional.

## Contoh definisi karakter
```js
registry.register({
  id: "kelinci",
  displayName: "Kelinci",
  assetVersion: "0.1.0",
  status: "DRAFT",
  rigType: "quadruped",
  model: "./assets/characters/kelinci/model.glb",
  capabilities: ["idle", "walk", "run"],
  actions: {
    idle: "Rabbit_Idle",
    walk: "Rabbit_Walk",
    run: "Rabbit_Run"
  }
});
const rabbit = await factory.create("kelinci");
scene.add(rabbit.root);
rabbit.controller.play("walk");
```

Untuk robot, makhluk fantasi, atau anatomi khusus, gunakan `rigType: "custom"` dan profil/klip yang sesuai. Untuk karakter prosedural, definisi dapat menyediakan `build({ THREE, options })` yang mengembalikan Object3D. Berikan `update({ deltaSeconds, state, instance })` pada opsi `create()`/`attachExisting()` untuk menggerakkan karakter prosedural per instance.

## Pemeriksaan rig dan adapter khusus

Adapter bawaan tersedia untuk humanoid, quadruped, avian, serpentine, insectoid, dan custom. Adapter memetakan tulang yang sudah ada ke nama anatomi semantik. Ia tidak membuat skeleton, skin weights, atau gerakan.

```js
const report = factory.rigAdapters.inspect("humanoid", characterRoot);
console.log(report.valid, report.missing, report.optionalMissing);
factory.rigAdapters.register("custom-creature", customAdapter);
```

Gunakan `requireValidRig: true` saat memasang aset produksi agar model yang kehilangan tulang wajib ditolak. Profil humanoid menggunakan anatomi manusia sebagai referensi, tetapi profil lain memakai struktur tubuh masing-masing.

## Banyak instance
Setiap pemanggilan `factory.create()` atau `attachExisting()` menghasilkan instance ID, transform, state, dan mixer sendiri. Geometri/material dapat dibagi bila memang aman. Hapus dengan `factory.remove(instanceId)`.

## Batasan yang wajib dipahami
1. Rig adapter memeriksa dan memetakan skeleton yang sudah ada; modul ini tidak otomatis membuat skeleton humanoid/quadruped, retargeting, atau mengubah anatomi.
2. GLB harus sudah memiliki model, skeleton, dan klip animasi yang benar. `actions` hanya memetakan nama aksi semantik ke nama klip yang benar-benar ada.
3. Jika klip tidak tersedia, `play()` mengembalikan false kecuali aksi tercantum sebagai kemampuan prosedural pada definisi. Gerakan prosedural tetap harus ditulis oleh controller karakter.
4. Pengelolaan material/tekstur bersama berada di luar `remove()`; modul tidak membuang resource yang mungkin dipakai instance lain.
5. Adegan utama saat ini memakai humanoid low-poly generik dari ANIMA3D dengan skeleton dan locomotion. Ini bukan model final yang disetujui dan belum cocok dengan desain karakter kanonis.
6. CI sudah menjalankan smoke test browser Chromium untuk halaman utama dan studio humanoid pada viewport mobile; perangkat Android fisik dan kualitas visual final tetap perlu diuji.

## Cara menambah karakter
1. Buat entri di `docs/CHARACTER_BIBLE.md` dan tetapkan ID unik.
2. Siapkan model GLB/GLTF dan rig sesuai anatomi, atau buat builder prosedural.
3. Daftarkan definisi dengan rigType, capabilities, dan pemetaan actions yang valid.
4. Buat instance melalui factory, lalu tambahkan root ke scene.
5. Uji karakter sendiri dan bersama karakter lain: deformasi, gerak, skala, orientasi, clipping, serta performa HP.
6. Ubah status DRAFT menjadi APPROVED hanya setelah referensi dan pengujian disetujui.
