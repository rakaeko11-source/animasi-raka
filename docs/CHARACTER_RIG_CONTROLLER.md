# Universal Character Rig Controller

## Tujuan

`CharacterRigController` mengendalikan tulang dan ekspresi wajah pada model yang memang sudah memiliki skeleton dan morph targets. Modul ini berlaku untuk instance karakter apa pun; bukan khusus Arka.

## API tulang

Setiap instance dari `CharacterFactory` memiliki `instance.rigController`.

```js
const character = await characterFactory.create("hero");
const rig = character.rigController;

console.log(rig.report());
rig.setBoneRotation("head", { x: 0, y: 0.2, z: 0 });
rig.setBoneRotation("leftUpperArm", { z: -0.8 });
rig.resetPose();
```

Rotasi memakai radian. Semantik tulang yang dipetakan bawaan:
- Humanoid: head, neck, left/right upper arm, left/right lower arm, left/right upper leg, left/right lower leg.
- Quadruped: head, neck, tail, empat upper leg.
- Custom: perlu adapter/pemetaan khusus.

Pemetaan bergantung pada nama tulang model. Nama yang tidak cocok tidak akan ditemukan; hasilnya dilaporkan, bukan ditebak.

## API ekspresi wajah

```js
rig.setExpression("happy", 0.8);
rig.setExpression("blink", 1);
rig.setExpression("neutral");
```

Ekspresi bawaan: neutral, happy, sad, angry, surprised, blink. Sistem mencari nama morph target yang cocok secara normalisasi nama. Ekspresi hanya bekerja bila model menyediakan morph targets yang sesuai. Sistem tidak membuat bentuk wajah atau blendshape yang belum ada.

## Editor Android

Di Studio Adegan:
1. Pilih instance karakter yang sudah diimpor.
2. Pilih tulang pada bagian Kontrol tulang.
3. Masukkan rotasi X/Y/Z dalam derajat lalu tekan Terapkan Rotasi Tulang.
4. Gunakan Reset Pose untuk mengembalikan tulang ke pose awal.
5. Pilih ekspresi dan intensitas, lalu tekan Terapkan Ekspresi.

Kontrol tulang hanya menampilkan tulang yang berhasil dipetakan. Kontrol ekspresi memerlukan morph targets.

## Persyaratan aset

Model GLB/GLTF harus memiliki:
- mesh yang sudah di-skin ke skeleton,
- nama tulang yang dapat dipetakan atau adapter custom,
- morph target wajah jika ingin memakai ekspresi,
- klip animasi jika ingin memakai gerakan berbasis AnimationMixer.

GLB tanpa skeleton tetap bisa tampil sebagai objek, tetapi tidak memiliki kontrol tulang. GLB tanpa morph targets tidak dapat menerima ekspresi wajah.

## Batasan

- Tidak membuat rig, skin weights, tulang, morph targets, atau animasi baru.
- Tidak melakukan retargeting otomatis.
- Tidak melakukan lip-sync dari audio.
- Kontrol tulang saat ini berupa rotasi langsung, bukan IK, constraints, atau editor pose berbasis gizmo.
- Kesesuaian nama tulang dan morph target harus diuji per aset.
