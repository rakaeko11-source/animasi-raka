# Skill Dewa 3 — Standar Produksi Khusus Three.js

Versi 1.0 | Target: Three.js r170, WebGLRenderer, browser Android dan desktop.

Dokumen ini menerjemahkan prinsip produksi Skill Dewa 3 ke implementasi Three.js. Instruksi generator video AI, skrip Python, dan fitur provider yang tidak tersedia di runtime web tidak dipakai secara langsung.

## 1. Prinsip produksi
1. Desain karakter, lokasi, properti, dan gaya visual ditetapkan sebelum adegan final diperluas.
2. Setiap aset memiliki identitas, versi, dan status. Jangan mengubah desain APPROVED tanpa membuat versi baru.
3. Produksi per shot; setiap shot memiliki satu aksi utama, durasi, kamera, pose awal, pose akhir, dan kondisi kontinuitas.
4. Pisahkan pembuatan objek, animasi, kamera, UI, dan lifecycle aplikasi.
5. Semua animasi berbasis delta time, bukan jumlah frame.
6. Performa HP adalah persyaratan utama: batasi draw calls, geometri, tekstur, shadow map, pixel ratio, dan transparansi.
7. Klaim kualitas harus berdasarkan pemeriksaan runtime dan visual, bukan hanya commit atau build sukses.

## 2. Arsitektur Three.js
Struktur target bertahap (jangan rewrite besar sekaligus):
```text
src/
  core/       createApp.js, assetManager.js, performance.js
  characters/ createArka.js, createClassmate.js, characterRig.js, characterAnimator.js
  environment/createSchool.js, createVegetation.js, environmentAnimator.js
  scenes/     schoolArrival.js
  cinematics/ shotController.js
  ui/         hud.js
  main.js
index.html
```
Repositori sekarang masih menggunakan satu index.html dengan JavaScript module. Struktur di atas adalah tujuan refactor bertahap, bukan alasan memindahkan semua kode sekaligus.

Scene graph: Scene sebagai root. Setiap karakter berupa Group root dengan child groups untuk pelvis, torso, head, arms, legs, hands, feet, hair, dan accessories. Pivot sendi ditempatkan tepat pada lokasi sendi; rotasi dilakukan pada pivot, bukan mengubah posisi mesh secara acak. Simpan referensi rig agar tidak mencari node setiap frame.

## 3. Model karakter
Primitive geometry hanya untuk prototipe. Perhalus siluet torso dan anggota tubuh; buat rambut sebagai beberapa lock/massa; pisahkan material kulit, kain, rambut, sepatu, dan aksesori. Gunakan LatheGeometry, ExtrudeGeometry, ShapeGeometry, CapsuleGeometry jika tersedia pada versi yang dipakai, atau BufferGeometry untuk bentuk khusus. Hindari ribuan mesh kecil.

Untuk model final, utamakan GLB/GLTF yang sudah di-rig. Muat dengan GLTFLoader; putar klip skeletal menggunakan THREE.AnimationMixer dan AnimationAction. Gunakan cross-fade untuk transisi idle, walk, turn, greet/wave. Morph targets dapat digunakan untuk ekspresi/lip-sync jika aset menyediakannya. Jangan mengklaim rig, facial rig, atau lip-sync sebelum aset tersedia dan diuji.

## 4. Sistem animasi
Gunakan satu render loop. Hitung delta time dan batasi lonjakan, misalnya Math.min(clock.getDelta(), 0.05). Urutan update: state adegan, animator karakter, animator lingkungan, kamera/shot, lalu render.

Semua gerak translasi/rotasi berbasis delta time. Hindari konstanta per-frame seperti cloud.position.x += 0.006 karena kecepatannya bergantung pada FPS. Gerak karakter harus mencakup anticipation, perpindahan berat badan, kontak kaki, follow-through, settle, serta idle mikro. Sinus hanya untuk gerak siklik ringan; jangan jadikan pengganti semua animasi. Langkah kaki harus punya fase kontak dan ayunan, tanpa foot sliding.

## 5. Kamera dan shot controller
Setiap shot mencatat ID, tujuan cerita, durasi, ukuran shot, posisi/target kamera, FOV, posisi awal karakter, aksi utama, pose akhir, dan kondisi cahaya/kontinuitas. Gunakan PerspectiveCamera sesuai kebutuhan. Haluskan gerak dengan Vector3.lerp, Quaternion.slerp, atau kurva. Shot controller mengelola timeline dan transisi; jangan menumpuk kondisi waktu di animate().

## 6. Lingkungan dinamis
Bangun foreground, midground, dan background. Gunakan InstancedMesh untuk objek berulang dalam jumlah besar. Level aktivitas: L1 tenang (angin, awan, vegetasi, burung sesekali); L2 aktif (ditambah manusia atau kendaraan relevan); L3 ramai (beberapa jalur aktivitas); L4 sangat dinamis (aktivitas terkoordinasi, bukan acak). Gerak objek jauh lebih kecil/lambat. Jangan membuat seluruh pohon berputar sebagai satu benda kaku.

## 7. Cahaya dan material
Gunakan renderer.outputColorSpace = THREE.SRGBColorSpace. Tetapkan tone mapping dan exposure secara konsisten bila digunakan. Reuse MeshStandardMaterial/MeshPhysicalMaterial. Cahaya utama, hemisphere/fill, dan rim light harus punya fungsi komposisi. Bayangan real-time mahal pada HP: batasi lampu shadow-casting, ukuran shadow map, dan penerima bayangan.

## 8. Optimasi Android
Sediakan quality tier Low/Medium/High. Batasi pixel ratio dengan Math.min(devicePixelRatio, cap). Low mengurangi pixel ratio dan mematikan/meminimalkan shadow; Medium memakai shadow terbatas; High hanya jika perangkat mampu. Reuse geometri, material, dan tekstur; gunakan InstancedMesh; hindari post-processing berat dan transparansi berlapis tanpa profiling. Resize harus memperbarui aspect, projection matrix, dan renderer. Tangani visibilitychange agar waktu tidak melonjak saat kembali dari background. Dispose geometry/material/texture saat scene dibuang.

## 9. Kontinuitas dan status aset
Catat waktu cerita, lokasi, screen direction, posisi karakter, kostum, properti, emosi, cuaca, arah cahaya, dan pose akhir. Shot berikutnya melanjutkan keadaan akhir shot sebelumnya kecuali ada cut/time jump yang disengaja.
Status aset: DRAFT (dibangun), REVIEW (siap diperiksa), APPROVED (acuan disahkan). Pelihara CHARACTER_BIBLE.md, WORLD_BIBLE.md, CONTINUITY_LEDGER.md, SHOT_LIST.md, GENERATION_LOG.md bila ada aset eksternal, dan QC_REPORT.md.

## 10. Quality control
Karakter: siluet, proporsi, wajah, rambut, pakaian, warna, detail khas, tampak depan/3-4/samping/belakang, deformasi sendi, konsistensi identitas.
Animasi: timing, anticipation, contact, foot sliding, follow-through, settle, ekspresi, transisi klip, pose awal/akhir.
Adegan: komposisi, arah layar, kontinuitas, depth layers, lighting, material, aktivitas latar, clipping, z-fighting, dan objek menembus tubuh.
Perangkat: uji browser Android nyata untuk waktu muat, FPS, throttling panas, sentuhan, resize/orientasi, WebGL context loss, dan memori. GitHub Actions hanya membuktikan build/deploy, bukan kualitas visual atau FPS.

## 11. Batas klaim
Three.js adalah library rendering 3D real-time. Ia tidak otomatis menghasilkan film final, model karakter studio, rig, lip-sync, atau audio. Jangan mengklaim kualitas setara studio sebelum model, rig, animasi, lighting, rendering, dan hasil akhir lulus review visual.

## 12. Urutan implementasi proyek Arka
1. Pertahankan adegan sekolah yang sudah berjalan.
2. Refactor karakter Arka ke fungsi pembuat/rig reusable tanpa merusak tampilan yang ada.
3. Ganti primitive yang paling terlihat dengan geometri lebih halus; pindah ke GLB rigged bila aset tersedia.
4. Pisahkan animator dari render loop dan ubah gerak menjadi delta-time based.
5. Buat shot controller untuk adegan tiba di sekolah dan menyapa teman.
6. Tambahkan aktivitas lingkungan bertahap dengan instancing.
7. Tambahkan quality tiers dan pengukuran performa Android.
8. Uji visual di HP dan catat hasil sebelum memperluas produksi.