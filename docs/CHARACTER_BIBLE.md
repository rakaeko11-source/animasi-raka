# Character Bible — Katalog Multi-Karakter

Status katalog: DRAFT. Dokumen ini adalah sistem acuan untuk banyak karakter, bukan hanya Arka. Setiap karakter harus memiliki entri dan ID unik. Jangan menganggap karakter baru sebagai variasi Arka.

## Aturan katalog
- ID karakter unik dan stabil; gunakan huruf kecil tanpa spasi (contoh: `arka`, `nama-karakter`).
- Pisahkan identitas inti, varian kostum, model 3D, rig, klip animasi, suara, dan status persetujuan.
- Catat desain tiap karakter secara mandiri. Jangan menyalin wajah, proporsi, warna, pakaian, atau ciri khas karakter lain.
- Model/rig/animasi boleh digunakan ulang hanya jika lisensi, bentuk, dan kompatibilitas teknis memang sesuai.
- Setiap karakter memiliki status DRAFT, REVIEW, atau APPROVED serta nomor versi aset.
- Nama, usia, sifat, hubungan, dan ciri visual tidak boleh dikarang jika belum diberikan atau disetujui dalam pengembangan cerita.

## Template entri karakter
Salin bagian ini untuk setiap karakter baru:

### [Nama karakter] — `[character_id]`
- Status: DRAFT / REVIEW / APPROVED
- Versi aset:
- Peran dalam cerita:
- Usia atau kelompok usia (jika relevan):
- Jenis anatomi: humanoid / quadruped / hewan / robot / fantasi / custom
- Tinggi atau skala relatif:
- Bentuk tubuh dan siluet:
- Wajah/kepala:
- Mata dan ekspresi:
- Rambut/bulu/kulit/permukaan:
- Warna utama dan sekunder:
- Pakaian dan aksesori:
- Ciri khas yang tidak boleh berubah:
- Kepribadian dan pola gerak:
- Rig type dan node mapping:
- Klip/kemampuan animasi yang benar-benar tersedia:
- Suara/voice ID (jika tersedia):
- Referensi tampak depan, 3/4, samping, belakang:
- Referensi ekspresi:
- Catatan kontinuitas:

## Entri karakter yang sudah ada
### Arka — `arka`
- Status: DRAFT; desain final belum disahkan.
- Peran: pemeran utama pada demo Three.js saat ini.
- Usia: 17 tahun.
- Gender: laki-laki.
- Rambut: hitam, lurus.
- Pakaian sekolah: kemeja putih SMA, dasi biru tua, emblem sekolah.
- Model Three.js saat ini: placeholder prosedural; belum menjadi model final atau standar untuk karakter lain.

### Dua teman sekelas pada demo
- Status: placeholder tanpa identitas final.
- Nama, usia, kepribadian, ciri fisik, kostum, dan hubungan belum ditetapkan di katalog.
- Jangan menetapkan detail tersebut tanpa acuan atau persetujuan.

## Aturan rig dan animasi lintas karakter
- Jangan memaksakan satu skeleton untuk semua karakter.
- Gunakan adapter rig: humanoid, quadruped, dan custom.
- Animator memakai semantic actions, tetapi hanya menjalankan aksi yang didukung rig/klip karakter.
- Karakter dengan ekor, sayap, telinga, tanduk, roda, tentakel, atau bagian khusus harus punya mapping dan aturan gerak sendiri.
- Setiap instance memiliki state dan mixer independen, meskipun asset geometry/material dapat dibagi untuk efisiensi.

## Riwayat perubahan
Catat tanggal, character_id, versi lama/baru, perubahan, alasan, dan persetujuan. Jangan menimpa referensi APPROVED; buat versi baru.