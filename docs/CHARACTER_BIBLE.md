# Character Bible — Dunia Arka

Status dokumen: WORKING BASELINE  
Prioritas produksi: Arka dan empat sahabatnya. Pengembangan universal ditunda sampai kelima karakter lulus validasi rig, deformasi, dan gerakan.

## Sumber acuan dan aturan kontinuitas

Gunakan aset referensi yang sudah tersedia di Library proyek:
- `Lembar Karakter Siswa OSIS.png`: acuan utama desain Arka.
- `Lembar Karakter Sahabat Arka di SMA.png`: acuan lineup dan desain awal Dimas, Salsa, Nayla, Rizky.
- `Daftar_Referensi_Karakter_Proyek_Arka.pdf`: acuan status persetujuan dan identitas karakter.
- `Misteri Gudang Tua di Sekolah.png` dan `Misteri Gudang Lama di Sekolah.png`: acuan kontinuitas penampilan dalam adegan.

Jangan menyamakan deskripsi teks dengan model 3D. Referensi gambar mengunci desain visual; rig dan skinning harus dibuat pada mesh 3D yang dibangun dari referensi tersebut. Jangan mengklaim mesh/GLB final tersedia sebelum benar-benar dibuat dan diuji.

## Karakter inti

### Arka — `arka` / `CHAR-MC-001`
- Status identitas: APPROVED menurut daftar referensi; model 3D: BELUM TERSEDIA/ BELUM TERVERIFIKASI.
- Peran: pemeran utama, siswa SMA.
- Usia: 17 tahun.
- Tinggi acuan: 175 cm.
- Bentuk visual: remaja laki-laki, rambut hitam lurus berlapis dengan poni, mata gelap, kulit sawo matang terang.
- Kostum utama: kemeja putih lengan pendek, dasi biru tua, celana abu/biru gelap, sepatu hitam, emblem OSIS pada saku; ransel hitam untuk adegan yang memerlukannya.
- Ciri kontinuitas: rambut lurus hitam, emblem OSIS, dasi biru tua, wajah dan proporsi remaja.
- Ekspresi acuan pada lembar karakter: normal, senyum, samping, terkejut, marah, sedih, tertawa, serius, berpikir.
- Rig target: humanoid remaja; tulang pelvis, spine/chest/neck/head, clavicle, upper/lower arm, hand/fingers, upper/lower leg, foot/toes.
- Prioritas: karakter pertama untuk pembuatan mesh, rig, skinning, facial shapes, dan validasi animasi.

### Dimas — `dimas` / `CHAR-SUP-001`
- Status identitas: DRAFT (konsep visual awal).
- Peran: sahabat Arka.
- Usia: 17 tahun; tinggi acuan 178 cm.
- Bentuk visual: remaja laki-laki, rambut gelap bergelombang/bervolume.
- Sifat naratif acuan: percaya diri, humoris, ramah, sedikit nakal.
- Kostum: seragam sekolah putih dan dasi biru tua; detail emblem mengikuti desain grup.
- Ciri kontinuitas: rambut bergelombang, siluet sedikit lebih tinggi daripada Arka.
- Rig target: humanoid; proporsi dan bobot skinning tersendiri.

### Salsa — `salsa` / `CHAR-SUP-002`
- Status identitas: DRAFT (konsep visual awal).
- Peran: sahabat Arka.
- Usia: 17 tahun; tinggi acuan 165 cm.
- Bentuk visual: remaja perempuan, rambut hitam panjang lurus.
- Sifat naratif acuan: cerdas, penyayang, empatik.
- Kostum: seragam sekolah putih dengan dasi/pita sesuai lembar referensi grup.
- Ciri kontinuitas: rambut panjang lurus dan siluet feminin ramping.
- Rig target: humanoid; proporsi dan bobot skinning tersendiri.

### Nayla — `nayla` / `CHAR-SUP-003`
- Status identitas: DRAFT (konsep visual awal).
- Peran: sahabat Arka.
- Usia: 17 tahun; tinggi acuan 163 cm.
- Bentuk visual: remaja perempuan, rambut gelap sebahu, bando/headband.
- Sifat naratif acuan: ceria, aktif, mudah bergaul.
- Kostum: seragam sekolah putih dan dasi/pita sesuai lembar referensi grup.
- Ciri kontinuitas: rambut sebahu dan bando.
- Rig target: humanoid; proporsi dan bobot skinning tersendiri.

### Rizky — `rizky` / `CHAR-SUP-004`
- Status identitas: DRAFT (konsep visual awal).
- Peran: sahabat Arka.
- Usia: 17 tahun; tinggi acuan 176 cm.
- Bentuk visual: remaja laki-laki, rambut hitam rapi, kacamata berbingkai gelap.
- Sifat naratif acuan: tenang, pintar, analitis.
- Kostum: seragam sekolah putih dan dasi biru tua.
- Ciri kontinuitas: kacamata dan rambut rapi.
- Rig target: humanoid; proporsi dan bobot skinning tersendiri.

## Urutan produksi dan gerbang kelulusan

1. Arka: bangun mesh 3D yang setia pada lembar referensi, termasuk pakaian dan aksesori.
2. Arka: buat skeleton humanoid bernama konsisten, tempatkan sendi secara anatomis, lakukan skinning dan koreksi deformasi.
3. Arka: buat facial blendshapes yang diperlukan; jangan mengklaim ekspresi tersedia jika morph targets belum ada.
4. Arka: uji idle/breathing, walk, run, jump/land, wave, turn, stop, dan transisi. Periksa foot contact, keseimbangan, dan deformasi dari beberapa sudut.
5. Setelah Arka lulus, ulangi pipeline yang sama secara terpisah untuk Dimas, Salsa, Nayla, dan Rizky.
6. Hanya setelah kelima karakter tervalidasi, generalisasikan pipeline menjadi sistem universal.

## Status aset yang wajib dicatat

- Referensi gambar bukan mesh 3D.
- Placeholder prosedural bukan model final.
- Skeleton tanpa skinning bukan rig siap animasi.
- Bobot yang ternormalisasi bukan bukti deformasi visual yang benar.
- Tes unit bukan pengganti pengujian GLB dan inspeksi visual.
- Jangan memberi status APPROVED pada model, rig, atau klip sebelum gerbang uji terkait lulus.

## Riwayat perubahan

- 2027-01-02: baseline diperbarui berdasarkan lembar karakter dan daftar referensi yang tersedia; prioritas produksi dikembalikan ke lima karakter utama, dimulai dari Arka.
