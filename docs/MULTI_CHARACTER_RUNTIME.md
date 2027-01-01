# Multi-Character Runtime — Panduan Integrasi

Status: IMPLEMENTED (fondasi runtime); model dan rig final tetap DRAFT.

## Modul
- `src/characters/character-system.js`: `CharacterRegistry`, `CharacterFactory`, `CharacterController`.
- `CharacterRegistry`: menyimpan definisi berdasarkan ID stabil dan menolak ID duplikat.
- `CharacterFactory`: membuat karakter dari fungsi `build()` prosedural atau memuat GLB/GLTF melalui `GLTFLoader`; juga dapat mendaftarkan Object3D yang sudah dibuat.
- `CharacterController`: menyimpan state dan AnimationMixer per instance, memetakan aksi semantik ke nama klip, dan melakukan cross-fade.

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

## Banyak instance
Setiap pemanggilan `factory.create()` atau `attachExisting()` menghasilkan instance ID, transform, state, dan mixer sendiri. Geometri/material dapat dibagi bila memang aman. Hapus dengan `factory.remove(instanceId)`.

## Batasan yang wajib dipahami
1. `rigType` adalah metadata klasifikasi; modul ini tidak otomatis membuat skeleton humanoid/quadruped atau mengubah anatomi.
2. GLB harus sudah memiliki model, skeleton, dan klip animasi yang benar. `actions` hanya memetakan nama aksi semantik ke nama klip yang benar-benar ada.
3. Jika klip tidak tersedia, `play()` mengembalikan false kecuali aksi tercantum sebagai kemampuan prosedural pada definisi. Gerakan prosedural tetap harus ditulis oleh controller karakter.
4. Pengelolaan material/tekstur bersama berada di luar `remove()`; modul tidak membuang resource yang mungkin dipakai instance lain.
5. Arka pada demo saat ini masih model prosedural lama. Integrasi registry hanya mendaftarkan dan mengelola instance-nya; belum mengganti model atau kualitas visualnya.
6. Belum ada uji visual di browser Android. Keberhasilan commit atau deployment tidak membuktikan kualitas animasi/performa.

## Cara menambah karakter
1. Buat entri di `docs/CHARACTER_BIBLE.md` dan tetapkan ID unik.
2. Siapkan model GLB/GLTF dan rig sesuai anatomi, atau buat builder prosedural.
3. Daftarkan definisi dengan rigType, capabilities, dan pemetaan actions yang valid.
4. Buat instance melalui factory, lalu tambahkan root ke scene.
5. Uji karakter sendiri dan bersama karakter lain: deformasi, gerak, skala, orientasi, clipping, serta performa HP.
6. Ubah status DRAFT menjadi APPROVED hanya setelah referensi dan pengujian disetujui.
