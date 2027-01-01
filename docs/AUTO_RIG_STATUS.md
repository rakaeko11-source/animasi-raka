# Status Auto-Rig Karakter

Pembaruan: 2027-01-02

## Perbaikan yang sudah diterapkan

- Studio tidak lagi memasang rig hanya pada mesh yang dipilih.
- Fungsi `createAutoRiggedModel` mengumpulkan semua mesh dalam satu model karakter, membake transformasi anak ke ruang lokal model, lalu mengikat seluruh mesh ke satu skeleton bersama.
- Setiap mesh mempertahankan material, nama, visibility, shadow flags, layer, render order, dan user data dasarnya.
- Studio menampilkan jumlah joint, jumlah mesh, jumlah vertex, serta metode skinning yang dipakai.
- Diagnostik browser memeriksa bahwa seluruh mesh memakai skeleton yang sama.
- Uji deformasi memutar tulang kepala dan memastikan mesh rambut yang terpisah ikut berubah bentuk.
- Uji bobot memastikan setiap vertex memiliki jumlah skin weight sebesar 1.
- Uji ekspor-impor GLB memeriksa bahwa seluruh mesh tetap berupa skinned mesh setelah round-trip.
- Perhitungan pose jump duplikat pada motion controller dihapus.

## Batasan yang masih nyata

- Rig humanoid masih berupa template proporsi dari bounding box, bukan deteksi anatomi semantik dari bentuk mesh.
- Skinning masih memakai jarak terhadap segmen tulang. Ini bukan automatic weight painting berkualitas produksi dan belum menjamin deformasi bahu, siku, panggul, lutut, jari, wajah, rambut, atau kain yang benar.
- Belum ada IK, foot locking, motion capture, atau sistem koreksi kontak kaki.
- Gerakan prosedural adalah preview, bukan animasi manusia yang sudah tervalidasi secara artistik.
- Repository belum memiliki mesh karakter Arka dalam format 3D. Lembar karakter yang tersedia adalah referensi gambar, bukan mesh.
- Karena mesh Arka belum ada, pengujian browser memakai fixture sintetis multi-mesh. Lulus fixture tidak membuktikan rig Arka sudah berhasil.

## Gerbang validasi sebelum status produksi

1. Bangun mesh 3D Arka dari lembar desain dengan siluet, wajah, rambut, seragam, emblem, tas, dan sepatu yang dapat diperiksa dari beberapa sudut.
2. Pasang rig seluruh mesh pada satu skeleton, lalu inspeksi weight map dan deformasi.
3. Periksa pose ekstrem dari depan, samping, dan belakang; koreksi weight dan joint placement.
4. Uji idle, napas, jalan, lari, lompat/landing, melambaikan tangan, berputar, dan berhenti dengan foot contact.
5. Ekspor GLB, impor ulang, lalu ulangi pemeriksaan visual dan deformasi.
6. Baru setelah semua gerbang itu lulus, tandai model Arka sebagai siap produksi.

## Makna status tes

Lulusnya unit test, browser smoke test, dan ekspor-impor fixture hanya membuktikan fungsi teknis yang diuji. Itu bukan persetujuan kualitas visual karakter dan bukan bukti model Arka sudah tersedia.
