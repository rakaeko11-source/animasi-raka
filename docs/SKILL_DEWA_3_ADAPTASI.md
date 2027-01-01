# Standar Produksi — Adaptasi Skill Dewa 3

Dokumen ini mengadaptasi `skill-dewa (3).skill` untuk proyek runtime Three.js/WebGL. Skill Dewa 3 aslinya berorientasi pada pipeline generator video AI; skrip Python dan perintah generatornya tidak dianggap kompatibel langsung dengan aplikasi web ini.

## Prinsip wajib
1. **Desain sebelum animasi final.** Karakter, lokasi, properti, gaya visual, dan acuan harus didokumentasikan sebelum adegan final diperluas.
2. **Sumber kanonis.** Setiap karakter, lokasi, dan properti penting memiliki satu catatan acuan berversi.
3. **Tidak ada redesign diam-diam.** Wajah, proporsi, rambut, pakaian, warna, dan ciri khas tidak diubah tanpa persetujuan.
4. **Produksi per shot.** Satu shot memiliki satu aksi utama, awal dan akhir yang jelas, serta pose akhir yang menyambung ke shot berikutnya.
5. **Kontinuitas.** Jaga arah layar, posisi kiri-kanan, waktu, cahaya, cuaca, pakaian, properti, dan keadaan emosi.
6. **Gerak sekunder.** Tambahkan kedipan, napas, rambut, pakaian, dedaunan, awan, dan aktivitas latar hanya jika sesuai konteks.
7. **Gerak latar terukur.** Gunakan beberapa lapisan kedalaman; jangan membuat semua objek bergerak sekaligus.
8. **Pemeriksaan sebelum klaim.** Build sukses bukan bukti visual benar. Uji runtime dan tinjau tampilan pada perangkat sebelum menyatakan lolos.

## Gaya visual sasaran
- Stylized 3D animated feature-film look; bukan anime 2D dan bukan fotorealisme.
- Kulit lembut, rambut berkelompok dengan detail, kain bertekstur, bentuk karakter yang terbaca jelas.
- Komposisi sinematik, pemisahan subjek dari latar, pencahayaan utama dan rim light.
- Target framing 16:9 untuk shot sinematik; UI tetap responsif pada layar HP.
- Target gerak produksi 24 fps. Runtime WebGL saat ini berjalan mengikuti refresh/performa perangkat; 24 fps belum dijamin dan harus diukur.

## Standar shot
- Variasikan wide, medium, close-up, over-shoulder, detail, dan POV.
- Hindari dua shot berurutan dengan ukuran dan sudut kamera sama.
- Aksi kompleks dipecah menjadi beberapa shot.
- Beri jeda visual setelah momen emosi penting.
- Pastikan pose akhir shot mendukung awal shot berikutnya.

## Lingkungan dinamis
Tiap lokasi memiliki level aktivitas dan daftar elemen yang masuk akal.
- Level 1 — tenang: minimal 3 elemen; dedaunan, awan, burung, rumput.
- Level 2 — aktif: minimal 4 elemen; wajib manusia atau kendaraan.
- Level 3 — ramai: minimal 5 elemen; manusia dan kendaraan.
- Level 4 — sangat dinamis: minimal 7 elemen; manusia dan kendaraan.

Gerak menggunakan lapisan depan (lebih cepat), tengah, dan jauh (lebih lambat). Angin per adegan konsisten pada pohon, rumput, rambut, dan pakaian. Jangan menambahkan gerakan yang tidak masuk akal untuk lokasi atau shot.

## Gerbang kualitas
Setiap aset diberi status:
- DRAFT: masih dibangun.
- REVIEW: siap ditinjau, belum disahkan.
- APPROVED: acuan kanonis yang disetujui.

Pemeriksaan karakter: siluet, proporsi, wajah, rambut, pakaian, warna, detail khas, dan konsistensi tampak depan/samping/belakang.
Pemeriksaan adegan: komposisi, arah gerak, kontinuitas, cahaya, kedalaman, gerak latar, dan performa perangkat.
Pemeriksaan animasi: timing, anticipation, contact, follow-through, settle, ekspresi, serta pose awal/akhir.

## Batas teknis
- Three.js/WebGL menghasilkan adegan 3D real-time, bukan otomatis file video final.
- Build/deployment GitHub Actions tidak membuktikan tampilan berjalan benar di browser.
- Identitas karakter tidak dapat dianggap terkunci hanya karena bentuk prosedural dibuat lewat kode; acuan visual dan persetujuan tetap diperlukan.
- Jangan menyebut kualitas setara film studio sebelum model, rig, animasi, pencahayaan, dan hasil render benar-benar memenuhi pemeriksaan.

## Urutan kerja proyek
1. Catat dan kunci acuan karakter.
2. Catat dan kunci acuan lokasi serta properti.
3. Bangun model/rig dan sistem gerak.
4. Bangun lingkungan dinamis sesuai level.
5. Susun shot dan gerak kamera.
6. Tinjau visual dan performa di HP.
7. Baru perluas menjadi rangkaian adegan dan produksi panjang.
