# ROBOT LEGENDS: BATTLE ARENA

MOBA 2D isometrik berbahasa Indonesia. Satu pemain mengendalikan satu dari sepuluh robot, ditemani empat bot melawan lima bot. Simulasi berjalan lokal, bukan PvP daring.

## Menjalankan

Buka `dist/index.html` di browser modern. Semua ilustrasi, sprite, font, dan kode permainan sudah tertanam dalam berkas tersebut. Untuk bermain di ponsel, gunakan orientasi lanskap. Musik dan efek suara aktif setelah interaksi pertama.

Untuk membangun dari sumber, gunakan Node.js 20.19+ atau 22.12+, kemudian jalankan `npm ci` dan `npm run build`. Untuk pengembangan, jalankan `npm run dev`. Gunakan `npm run dev -- --host` di jaringan lokal tepercaya agar ponsel dapat membuka alamat jaringan yang ditampilkan Vite.

## Bermain

Pilih **Mulai Bermain**, hero, kesulitan bot, lalu **Masuk Arena**. Ikuti minion di salah satu jalur, hancurkan turret, dan serang kristal lawan. Boss Hydra di sungai memberi bonus serangan tim selama 45 detik. Kembali ke markas untuk mengisi HP dan mana.

| Aksi | Desktop | Layar sentuh |
| --- | --- | --- |
| Bergerak | WASD, panah, atau klik tanah | Joystick atau ketuk tanah |
| Serang | Klik lawan atau tahan Spasi | Ketuk lawan atau tahan tombol pedang |
| Skill 1, 2, 3 | Q, E, F | Ikon 1, 2, 3 |
| Ultimate mulai level 4 | R | Ult |
| Recall, Regen | B, G | Recall, Regen |
| Toko, statistik, jeda | I, Tab, Esc | Gold, skor, tombol jeda |

Ketuk peta mini untuk menuju lokasi. Seret ikon skill jarak jauh untuk membidik, lalu lepas untuk menyerang. Tanpa diarahkan, skill membidik otomatis. **Latihan** dimulai dari level 15 dengan 8.000 gold dan cooldown singkat, tanpa mengubah statistik.

Profil, pengaturan, pencapaian, dan 30 hasil pertandingan terakhir tersimpan dalam `localStorage` browser jika diizinkan. Pertandingan aktif tidak dilanjutkan setelah halaman dimuat ulang.

## Verifikasi

- `npx tsc --noEmit` memeriksa tipe.
- `node --test tests/match.test.mjs` menguji simulasi termasuk skill semua hero, ekonomi, respawn, boss, dan kondisi akhir.
- `npm run build` menghasilkan versi HTML mandiri.