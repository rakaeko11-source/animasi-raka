# Audit Produksi Model 3D Karakter — Dunia Arka

Tanggal audit: 2027-01-02  
Status: PIPELINE CANDIDATE VERIFIED; NO CHARACTER GLB APPROVED

## 1. Target produksi

Lima karakter inti harus menjadi lima aset mandiri:

| Karakter | ID | Target file | Status model 3D |
|---|---|---|---|
| Arka | CHAR-MC-001 | `arka.glb` | BELUM ADA |
| Dimas | CHAR-SUP-001 | `dimas.glb` | BELUM ADA |
| Salsa | CHAR-SUP-002 | `salsa.glb` | BELUM ADA |
| Nayla | CHAR-SUP-003 | `nayla.glb` | BELUM ADA |
| Rizky | CHAR-SUP-004 | `rizky.glb` | BELUM ADA |

Urutan wajib: Arka → Dimas → Salsa → Nayla → Rizky. Setiap karakter mempunyai mesh, material, skeleton, skinning, ekspresi, dan klip animasi sendiri. Aset tidak boleh digabung menjadi satu model atau dianggap selesai hanya karena berhasil diekspor.

## 2. Audit repository yang terverifikasi

Commit yang diperiksa: `b7e8efbf61eb18cd2b4d5f80bcb12513be9d71c0`.

- Repository belum menyimpan file model 3D karakter (.glb, .gltf, .fbx, .obj, .blend).
- `assets/visual-asset-manifest.json` menyimpan metadata referensi, tetapi `sourceRef` menunjuk ke Library pengguna dan bukan URL yang dapat dimuat oleh GitHub Pages.
- `studio-auto-rig.html` mengimpor GLB dan memasang skeleton template. Studio tersebut bukan generator mesh karakter.
- `createAutoRiggedModel` memakai template joint dari bounding box dan skin weights berdasarkan jarak ke segmen tulang.
- Uji browser memakai geometri sintetis (body box dan hair box). Ini hanya memvalidasi perilaku teknis pada fixture, bukan anatomi, wajah, pakaian, atau deformasi model Arka.
- Workflow GitHub Actions pada commit tersebut lulus. Kelulusan ini tidak mengubah status aset: kelima model 3D tetap belum tersedia.

## 3. Riset jalur rekonstruksi bentuk 3D

### Kandidat pertama: Hunyuan3D-2mv

Space resmi Tencent saat diperiksa berstatus **Running on Zero**. Implementasinya menyediakan input terpisah Front, Back, Left, Right; kode inferensi mengumpulkan tampilan yang tersedia ke dalam dictionary multi-view dan menyediakan fungsi shape generation. Model card resmi juga memberi contoh input Front, Left, Back.

- Space: https://huggingface.co/spaces/tencent/Hunyuan3D-2mv
- Model card: https://huggingface.co/tencent/Hunyuan3D-2mv
- Kode model: https://github.com/Tencent-Hunyuan/Hunyuan3D-2
- Model 2mv memang merupakan fine-tune yang mendukung multi-view controlled shape generation.
- Tombol `Gen Shape` menghasilkan `white_mesh.glb`. Space juga mempunyai tombol `Gen Textured Shape` yang menghasilkan `textured_mesh.glb`, tetapi tombol tersebut hanya ditampilkan bila texture generator berhasil dimuat (`HAS_TEXTUREGEN=True`). Pada source Space, shape-only diberi batas GPU 40 detik dan proses gabungan shape+texture 90 detik. Jadi file bertekstur hanya boleh dinyatakan tersedia setelah tombol terlihat dan output textured GLB benar-benar diunduh.
- Space berjalan di ZeroGPU. Dokumentasi Hugging Face menyebut kuota 5 menit GPU per hari untuk akun gratis dan 2 menit untuk pengguna tanpa autentikasi; kuota reset 24 jam setelah penggunaan pertama. Space API menyatakan permintaan ZeroGPU anonim dapat gagal karena batas run, jadi gunakan UI setelah login ke akun Hugging Face sendiri. Jangan kirim HF token/password ke ChatGPT, jangan membeli kredit, dan berhenti jika kuota gratis habis. Sumber: https://huggingface.co/docs/hub/main/en/spaces-zerogpu dan https://huggingface.co/spaces/tencent/Hunyuan3D-2mv/agents.md.
- Lisensi resmi Hunyuan3D-2.0 adalah Tencent Hunyuan 3D 2.0 Community License Agreement (bukan MIT). Lisensi mengecualikan EU, UK, dan Korea Selatan; distribusi memiliki kewajiban menyertakan perjanjian/Notice; dan produk dengan lebih dari 1 juta MAU memerlukan izin tambahan. Bagian lisensi juga membatasi penggunaan, distribusi, serta penayangan output di luar Territory. Header kode Space menyebut non-commercial, sehingga ada ketidakkonsistenan komentar vs. naskah Community License. Untuk eksperimen internal di Indonesia, pastikan menerima dan mengikuti LICENSE aktual; untuk film yang akan dipublikasikan secara global, jangan gunakan output ini sebagai aset produksi sebelum hak distribusi wilayahnya dipastikan. Sumber: https://github.com/Tencent-Hunyuan/Hunyuan3D-2/blob/main/LICENSE.
- Perjanjian Hunyuan3D-2 yang diperiksa mengecualikan wilayah EU, UK, dan Korea Selatan serta memiliki ketentuan distribusi dan ambang lebih dari 1 juta monthly active users. Periksa naskah perjanjian terkini dan cakupan khusus 2mv sebelum penggunaan komersial atau distribusi model/derivatif.

### Kandidat tekstur: Hunyuan3D-2.1

Space resmi Hunyuan3D-2.1 juga saat audit berstatus **Running on Zero** dan menyediakan implementasi shape generation serta PBR texture generation.

- Space: https://huggingface.co/spaces/tencent/Hunyuan3D-2.1
- Model card/repository: https://github.com/Tencent-Hunyuan/Hunyuan3D-2.1
- Dokumentasi model menyebut kebutuhan VRAM sekitar 10 GB untuk shape, 21 GB untuk texture, dan 29 GB untuk shape+texture secara lokal.
- Source Gradio saat ini memiliki komponen MultiView (Front/Back/Left/Right) hanya ketika `MV_MODE` aktif. Source menetapkan `MV_MODE` dari substring `mv` pada `args.model_path`, sedangkan argumen default adalah `tencent/Hunyuan3D-2.1`. Karena konfigurasi runtime Space dapat mengubah argumen, **jangan menganggap UI live mendukung multi-view sebelum benar-benar melihat empat slot tersebut**.
- Tombol `Gen Textured Shape` hanya ditampilkan bila texture generator berhasil dimuat. Source membatasi fungsi gabungan itu sampai 180 detik GPU; model card menyebut total VRAM lokal 29 GB.
- Texture pipeline juga mempunyai fungsi Python yang dapat mempaint mesh dari `mesh_path` dan `image_path`, tetapi Gradio Space yang diperiksa tidak secara jelas menyediakan input unggah GLB terpisah untuk tahap paint saja. Jadi jangan menganggapnya sebagai layanan texturing GLB eksternal yang sudah terbukti.
- File LICENSE repository menyebut Tencent Hunyuan 3D 2.1 Community License Agreement: wilayah EU/UK/Korea Selatan dikecualikan; distribusi karya/model mempunyai kewajiban pemberitahuan; penggunaan komersial dengan MAU lebih dari 1 juta membutuhkan izin tambahan. Source Gradio masih memuat komentar "NON-COMMERCIAL LICENSE", sehingga simpan salinan LICENSE aktual dan jangan mengandalkan komentar kode sebagai pengganti teks perjanjian.
- Space merupakan hosted service tanpa biaya penggunaan ZeroGPU dalam kuota gratis yang tersedia. Proses penuh dapat memakan sebagian besar kuota harian; jangan membeli kredit atau mengaktifkan hardware berbayar.

**Keputusan:** Hunyuan3D-2mv adalah kandidat utama untuk bentuk Arka karena Space resminya secara eksplisit menyediakan empat slot tampilan. Gunakan `Gen Textured Shape` jika tombol benar-benar tersedia; jika tidak, unduh `white_mesh.glb` dan catat bahwa tekstur masih belum ada. Jangan menganggap tekstur tersedia sebelum memeriksa file GLB hasil unduhan.

### Kandidat rigging: SkinTokens / TokenRig

- Space: https://huggingface.co/spaces/VAST-AI/SkinTokens
- Kode: https://github.com/VAST-AI-Research/SkinTokens
- Repository utama menyatakan lisensi MIT; Space publik saat audit berjalan di ZeroGPU. Sistem menerima satu mesh 3D dan menghasilkan hierarki skeleton serta skinning weights.
- Dokumentasi repository menyebut kebutuhan minimal GPU NVIDIA 14 GB untuk inferensi lokal.
- **Lisensi bobot/data belum boleh dianggap beres untuk produksi:** issue terbuka #9 membahas folder Michelangelo yang berlisensi GPL serta meminta kejelasan hak checkpoint, komponen transformer, dan provenance data training. Collaborator menjawab bahwa hanya subfolder Michelangelo yang ditandai GPL, tetapi permintaan bukti checkpoint/data tetap belum ditutup pada saat audit (2027-01-02). Sumber: https://github.com/VAST-AI-Research/SkinTokens/issues/9.
- Karena itu, SkinTokens/TokenRig hanya kandidat uji teknis sampai batas kode, checkpoint, dan data latihnya mendapat kejelasan yang memadai. Jangan menafsirkan label MIT pada repository utama sebagai bukti seluruh bobot/data mempunyai status identik.
- Output tetap harus diuji pada model Arka. Prediksi skeleton/weights bukan jaminan bahwa anatomi stylized, rambut, pakaian, dan deformasi akan benar.

### Kandidat yang tidak dipilih untuk multi-view utama: TRELLIS.2

- Repo: https://github.com/microsoft/TRELLIS.2
- Model card menyebut 4B image-to-3D dan lisensi MIT, tetapi input resmi berorientasi satu gambar.
- Instalasi lokal yang didokumentasikan memerlukan setidaknya 24 GB VRAM NVIDIA.
- Karena tujuan kita memanfaatkan tampak depan/samping/belakang, jangan memperlakukan TRELLIS.2 single-image sebagai rekonstruksi multi-view yang konsisten.

## 4. Pipeline produksi yang ditetapkan

### A — Persiapan referensi

1. Gunakan lembar karakter asli yang disetujui sebagai sumber identitas.
2. Sediakan tampak depan, kiri, belakang, kanan yang benar-benar menggambarkan karakter yang sama dengan skala, tinggi kamera, pose, dan proporsi konsisten.
3. Aksesori yang dapat dilepas (ransel, kacamata jika perlu, dan properti) dicatat sebagai mesh/prop terpisah bila pemisahan itu membantu rig dan animasi.
4. Gambar hasil generatif hanya berstatus DRAFT sampai dibandingkan dengan desain asli. Detail yang tidak tampak pada sumber harus ditandai sebagai asumsi, bukan fakta.

### B — Rekonstruksi mesh

1. Gunakan model yang menerima multi-view; untuk uji pertama, gunakan Front + Left + Back. Tambahkan Right jika hasilnya membantu.
2. Simpan file input dan metadata metode/model yang dipakai.
3. Periksa mesh dari depan, samping, belakang, dan 3/4. Tolak hasil yang mengubah identitas wajah, siluet rambut, seragam, atau proporsi.
4. Periksa orientasi sumbu, skala, pusat model, normals, UV/material, disconnected islands, non-manifold edges, degenerate faces, lubang, dan interpenetrasi bagian.
5. Jangan mengarang angka polygon/vertex atau menyebut topologi quad jika belum diukur dari file sebenarnya.
6. Jika geometri tidak bisa dideformasi dengan aman, lakukan cleanup/retopology sebelum rig. Jangan menutup tahap ini hanya dengan mesh bertekstur yang tampak baik.

### C — Rigging dan skinning

1. Uji SkinTokens pada hasil mesh nyata sebagai kandidat utama.
2. Simpan skeleton, hierarki parent-child, posisi joint, dan weight map.
3. Periksa bahu, siku, pergelangan, jari, pinggul, lutut, pergelangan kaki, leher, dan kepala.
4. Pisahkan mesh rambut, kulit, pakaian, aksesori, dan bagian yang perlu rigid attachment jika pemisahan itu mencegah weight bleeding.
5. Template auto-rig repository tetap hanya fallback/preview sampai dibandingkan secara visual dengan rig kandidat dan lulus gerbang deformasi.
6. Weight yang totalnya 1 bukan bukti skinning benar.

### D — Ekspresi dan gerakan

1. Ekspresi hanya dinyatakan tersedia bila blendshape/morph target atau rig wajah benar-benar ada.
2. Uji idle/napas, berjalan, berlari, melompat dan mendarat, melambaikan tangan, berputar, berhenti, serta transisi.
3. Periksa foot contact, foot sliding, keseimbangan, pusat massa, penetrasi sendi, clipping pakaian, dan gerakan rambut.
4. Prosedural motion preview tidak boleh disamakan dengan animasi manusia yang telah divalidasi artistik.
5. Setelah setiap perubahan rig/weights, ulangi semua pose kritis.

### E — Ekspor dan validasi

1. Ekspor GLB terpisah untuk karakter tersebut.
2. Impor ulang GLB pada viewer/runtime proyek.
3. Pastikan nama mesh, material/tekstur, skeleton, skin indices/weights, morph targets, skala, dan orientasi tetap benar.
4. Ulangi pose dan pemeriksaan deformasi setelah impor ulang.
5. Baru setelah seluruh gerbang lolos, status aset dapat menjadi APPROVED.

## 5. Gerbang kelulusan Arka

Arka belum selesai sampai seluruh bukti berikut ada:

- GLB Arka yang benar-benar dapat dibuka dan diputar dari berbagai sudut.
- Siluet, wajah, rambut, seragam, emblem OSIS, celana, sepatu, dan ransel cocok dengan sumber desain.
- Mesh dan topology QC disertai hasil pemeriksaan aktual.
- Skeleton dan skin weights tersedia dan bisa diperiksa.
- Deformasi pose ekstrem lulus pada model sebenarnya.
- Ekspresi yang dinyatakan tersedia benar-benar tersimpan di aset.
- Idle, walk, run, jump/land, wave, turn, stop, dan transisi lulus inspeksi.
- GLB hasil ekspor dapat diimpor ulang dan diuji lagi.

Setelah Arka lulus, gunakan pipeline yang sama untuk Dimas, Salsa, Nayla, dan Rizky. Jangan lanjut ke karakter berikutnya hanya karena model sebelumnya dapat diekspor.

## 6. Status referensi 2D tambahan

Sebuah lembar turnaround 2D Arka resolusi tinggi telah dibuat sebagai referensi DRAFT untuk eksperimen multi-view. Lembar tersebut bukan file 3D, tidak berisi mesh/skeleton/skin weights, dan badge OSIS-nya belum merupakan reproduksi presisi dari lambang sumber. Jangan tandai sebagai sumber identitas final tanpa koreksi.

Set input referensi draft disimpan terpisah di sesi kerja; gambar tersebut belum menjadi aset publik repository. File model 3D tidak boleh diklaim telah dibuat sebelum GLB aktual diserahkan dan diuji.

## 7. Aturan biaya dan transparansi

- Tidak memakai API berbayar, token/kredit, trial berbayar, GPU cloud berbayar, atau server berbayar.
- Hosted ZeroGPU boleh dipakai hanya dalam kuota gratis yang disediakan. Jangan menambahkan kredit atau mengaktifkan tagihan. Jika kuota habis, berhenti.
- Catat nama model, versi/checkpoint, tanggal, lisensi, input, dan file output.
- Pisahkan status: VERIFIED, DRAFT, FAILED, NOT TESTED. Jangan mengubah NOT TESTED menjadi VERIFIED berdasarkan tes sintetis.
- Semua file teman harus terpisah: `dimas.glb`, `salsa.glb`, `nayla.glb`, `rizky.glb`.

## 8. Perbaikan controller gerak yang telah divalidasi

Setelah audit awal, dua kelemahan pada preview motion diperbaiki:

- Humanoid kini mempunyai respons angin berupa sway kecil yang dikompensasikan pada spine, chest, dan head. Ini bukan simulasi rambut atau kain; secondary motion tersebut masih belum dibuat.
- Mood kini memengaruhi panjang langkah humanoid, sementara perbedaan mood idle memengaruhi gerak mikro kepala.
- Energi tetap memengaruhi kecepatan fase dan stride; tes sekarang membandingkan dua kondisi energi untuk memastikan perubahan benar-benar terukur.
- Tes angin dan mood membandingkan hasil pose, bukan hanya memeriksa nilai finite.

Commit implementasi motion: `6dde97f451a6f630a59c712cb805915112c8fa4e`  
Commit pengetatan tes: `ddb07ada244ca607d1223e7477b7ce7375119de6`

Workflow validasi untuk commit tes terakhir:
- Validate animation modules: https://github.com/rakaeko11-source/animasi-raka/actions/runs/53192327280 — SUCCESS.
- GitHub Pages deployment: https://github.com/rakaeko11-source/animasi-raka/actions/runs/53192325890 — SUCCESS.

Validasi tersebut mencakup kode dan fixture browser. Validasi tersebut belum mencakup gerak pada mesh karakter nyata.

## 9. Sumber utama yang diperiksa

- Tencent Hunyuan3D-2mv model card: https://huggingface.co/tencent/Hunyuan3D-2mv
- Tencent Hunyuan3D-2mv Space: https://huggingface.co/spaces/tencent/Hunyuan3D-2mv
- Hunyuan3D-2 source and license: https://github.com/Tencent-Hunyuan/Hunyuan3D-2
- Hugging Face ZeroGPU quotas: https://huggingface.co/docs/hub/main/en/spaces-zerogpu
- SkinTokens source: https://github.com/VAST-AI-Research/SkinTokens
- SkinTokens Space: https://huggingface.co/spaces/VAST-AI/SkinTokens
- TRELLIS.2 source: https://github.com/microsoft/TRELLIS.2
