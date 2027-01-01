# Skill Dewa 3 — Standar Produksi Multi-Karakter untuk Three.js

Versi 2.0 | Target runtime: Three.js r170, WebGLRenderer, browser Android dan desktop.

Dokumen ini mengadaptasi Skill Dewa 3 untuk produksi animasi 3D real-time di Three.js. Sistem dirancang untuk banyak karakter dengan bentuk tubuh, usia, spesies, kostum, rig, dan gaya gerak berbeda. Arka hanyalah salah satu karakter dalam proyek, bukan template wajib bagi semua karakter.

## 1. Prinsip inti multi-karakter
1. Setiap karakter adalah entitas mandiri dengan ID unik, Character Bible, model, rig, material, animasi, suara (bila ada), dan versi aset sendiri.
2. Jangan mengasumsikan semua karakter humanoid. Sistem harus mendukung humanoid, hewan, makhluk fantasi, robot, serta karakter dengan proporsi nonstandar.
3. Pisahkan identitas visual karakter dari sistem geraknya. Animator generik mengendalikan kemampuan rig; profil karakter memetakan kemampuan itu ke tulang/node aktual.
4. Satu karakter dapat memiliki beberapa kostum/ekspresi/varian, tetapi perubahan harus tercatat sebagai varian, bukan menimpa identitas utama.
5. Jangan berbagi skeleton atau klip animasi antar karakter kecuali struktur rig dan skala geraknya memang kompatibel.
6. Semua aset memiliki status DRAFT, REVIEW, atau APPROVED. Karakter baru tidak otomatis mengubah desain karakter yang sudah disahkan.
7. Setiap shot boleh memuat satu atau banyak karakter. Atur blocking, fokus, interaksi, dan kontinuitas masing-masing karakter.

## 2. Arsitektur Three.js
Struktur target bertahap:
```text
src/
  core/          createApp.js, assetManager.js, performance.js
  characters/
    CharacterRegistry.js
    CharacterFactory.js
    CharacterController.js
    CharacterAnimator.js
    rigs/        humanoidRig.js, quadrupedRig.js, customRig.js
    profiles/    <characterId>.js
    assets/      <characterId>/model.glb, textures/
  environment/  createLocation.js, environmentAnimator.js
  scenes/        <sceneId>.js
  cinematics/    shotController.js, blocking.js
  audio/         voiceManager.js, audioController.js
  ui/            hud.js
  main.js
index.html
```
Repositori saat ini masih menggunakan satu index.html. Struktur tersebut adalah tujuan refactor bertahap; jangan memindahkan semua kode sekaligus dan jangan merusak adegan yang sudah berjalan.

### Registry karakter
Gunakan ID stabil, bukan nama tampilan, sebagai kunci. Contoh konsep data:
```js
const characterDefinition = {
  id: "arka",
  displayName: "Arka",
  assetVersion: "0.1.0",
  status: "DRAFT",
  model: "characters/arka/model.glb",
  rigType: "humanoid",
  animatorProfile: "humanoidTeen",
  scale: 1,
  capabilities: ["idle", "walk", "run", "turn", "wave"],
  materials: {},
  voiceId: null
};
```
Ini contoh skema, bukan pernyataan bahwa file GLB atau voice sudah tersedia. CharacterRegistry mendaftarkan definisi; CharacterFactory memuat model dan memasang rig/controller; CharacterController mengelola state per instance.

### Instance dan pemisahan data
- Dua instance dari karakter yang sama boleh memakai geometri/material/texture bersama untuk menghemat memori, tetapi transform, state, mixer, dan aksi animasinya harus independen.
- Karakter berbeda tidak boleh tertukar karena indeks array atau nama node yang kebetulan sama. Selalu gunakan characterId dan referensi instance.
- Sediakan dispose/release untuk asset yang tidak lagi digunakan; jangan dispose resource bersama saat satu instance dihapus.

## 3. Sistem rig yang fleksibel
Gunakan adapter rig, bukan satu rig yang dipaksakan ke semua bentuk.
- Humanoid: pelvis, spine, neck, head, upper/lower arms, hands, upper/lower legs, feet.
- Quadruped: root, spine, neck/head, shoulder/hip, upper/lower legs, paws, tail.
- Custom: node mapping ditentukan per karakter, misalnya sayap, tentakel, roda, rahang, antena, atau ekor tambahan.
- Non-rigged/procedural: gunakan controller khusus dengan batas kemampuan yang dinyatakan jelas.

Untuk GLB/GLTF gunakan GLTFLoader. Untuk skeletal animation gunakan THREE.AnimationMixer, AnimationAction, dan cross-fade. Profil rig memetakan semantic action (idle, locomotion, turn, gesture, reaction) ke klip yang tersedia. Jika klip tidak ada, jangan memanggilnya seolah-olah tersedia; gunakan fallback yang cocok atau tandai kemampuan tidak didukung.

## 4. Model dan identitas karakter
Primitive geometry hanya untuk prototipe. Model final sebaiknya memakai GLB/GLTF yang sudah dimodelkan dan di-rig. Bentuk khusus dapat memakai BufferGeometry, ExtrudeGeometry, LatheGeometry, atau geometri lain yang sesuai.
Setiap karakter memiliki ciri yang harus dijaga: siluet, proporsi, wajah/muzzle, mata, rambut/bulu/permukaan, warna, pakaian, aksesori, tanda khas, skala relatif, serta batas deformasi. Jangan menyalin bentuk wajah, proporsi, kostum, atau palet Arka ke karakter lain kecuali memang ditentukan desain.

## 5. Animator dan state karakter
Animator generik menerima semantic state dan memanggil kemampuan rig yang sesuai. Contoh state: idle, locomotion, turn, interact, gesture, reaction, speak, rest. State machine tiap karakter dapat berbeda; karakter berkaki empat tidak memakai siklus langkah humanoid.
Semua update berbasis delta time. Satu render loop menjalankan: update scene state, update controller setiap karakter aktif, update lingkungan, update kamera/shot, render. Batasi lonjakan delta setelah tab kembali aktif.
Gerak yang relevan: anticipation, weight shift, contact, follow-through, settle, dan secondary motion. Terapkan sesuai anatomi karakter. Jangan membuat telinga, ekor, rambut, pakaian, sayap, atau antena bergerak jika karakter tidak memilikinya.

## 6. Interaksi antar-karakter
Shot dengan beberapa karakter harus mendefinisikan siapa melakukan aksi, siapa bereaksi, target pandangan, jarak, orientasi tubuh, urutan giliran, dan pose akhir. Hindari semua karakter melakukan idle atau gesture yang sama dan serempak.
Untuk dialog, simpan speakerId, audio/voice asset, subtitle, timing, dan ekspresi sebagai data shot. Lip-sync hanya boleh aktif jika audio dan facial rig/blend shapes tersedia.

## 7. Kamera dan shot controller
Setiap shot mencatat ID, tujuan cerita, durasi, ukuran shot, posisi/target kamera, FOV, karakter yang hadir, blocking, aksi utama, pose akhir, serta kondisi kontinuitas. Gunakan Vector3.lerp, Quaternion.slerp, atau kurva untuk pergerakan halus. Shot controller mengatur timeline dan transisi; jangan menumpuk kondisi waktu di animate().

## 8. Lingkungan dinamis
Bangun foreground, midground, dan background. Gunakan InstancedMesh untuk objek berulang. Level aktivitas: L1 tenang; L2 aktif dengan manusia atau kendaraan; L3 ramai dengan beberapa jalur aktivitas; L4 sangat dinamis namun terkoordinasi. Aktivitas latar harus mendukung cerita dan tidak mencuri fokus dari karakter utama.

## 9. Cahaya, material, dan optimasi Android
Gunakan renderer.outputColorSpace = THREE.SRGBColorSpace dan reuse material/geometry/texture. Sediakan quality tier Low/Medium/High. Batasi pixel ratio, shadow map, draw calls, transparansi, dan post-processing. Gunakan instancing untuk kerumunan atau objek berulang jika sesuai. Tangani resize, visibilitychange, WebGL context loss, dan disposal resource.

## 10. Kontinuitas dan status produksi
Catat untuk setiap karakter: ID, versi model, kostum/varian, skala, posisi, orientasi, emosi, aksi, properti, suara, serta status aset. Catat juga waktu cerita, lokasi, arah layar, cuaca, cahaya, dan pose akhir shot. Shot berikutnya mewarisi keadaan tersebut kecuali ada cut/time jump yang disengaja.
Pelihara CHARACTER_BIBLE.md sebagai katalog dan spesifikasi tiap karakter; WORLD_BIBLE.md untuk lokasi; CONTINUITY_LEDGER.md untuk kontinuitas; SHOT_LIST.md untuk shot; QC_REPORT.md untuk pemeriksaan.

## 11. Quality control
Periksa setiap karakter secara individual dan dalam interaksi: siluet, proporsi, detail identitas, material, tampak berbagai sudut, deformasi rig, kualitas gerak, foot/paw sliding, clipping, dan konsistensi antarshot. Periksa juga performa saat beberapa karakter tampil bersamaan di Android.
Build/deploy bukan bukti visual benar. Pengujian akhir harus dilakukan di browser/perangkat nyata dan hasilnya dicatat.

## 12. Batas klaim dan urutan kerja
Three.js adalah library rendering 3D real-time; ia tidak otomatis menghasilkan model, rig, lip-sync, suara, atau file film final. Jangan klaim kemampuan yang belum tersedia.
Urutan: buat registry dan template karakter; masukkan Arka sebagai satu entri; bangun satu karakter tambahan dengan rig/proporsi berbeda untuk menguji generalisasi; uji dua atau lebih karakter bersamaan; optimalkan Android; baru perluas produksi. Jangan menjadikan Arka sebagai template universal.