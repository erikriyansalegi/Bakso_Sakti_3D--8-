# Bakso Sakti - Preview 3D (Three.js)

Proyek preview 3D untuk video narasi "bakso sakti". Lingkungan 3D prosedural, karakter = puppet 2D (billboard), timeline disinkronkan ke `Narasi.srt` dan `Narasi.wav`.
Durasi total 10:08.5 = adegan pembuka 4 dtk + narasi 10:00.49 + adegan penutup 4 dtk. Tidak ada teks subtitle di layar.

## Cara menjalankan (Windows)
1. Ekstrak ZIP, klik dua kali **jalankan.bat** (atau di PowerShell: `powershell -ExecutionPolicy Bypass -File jalankan.ps1`).
2. Saat pertama kali, skrip mengunduh Three.js r160 ke folder `lib/` (butuh internet sekali). Bila unduhan gagal, browser otomatis memakai CDN jsDelivr (tetap butuh internet).
3. Browser terbuka di `http://localhost:8765/index.html`. Tunggu bar muat, klik **Mulai**.
Jangan membuka `index.html` dengan klik dua kali (file://): audio dan modul ES butuh server lokal. Jendela PowerShell harus tetap terbuka selama menonton.

Kontrol: Spasi putar/jeda, panah kiri/kanan +-5 dtk, slider untuk loncat waktu, **G** debug kamera/tabrakan, **P** pascaproses on/off, **F** layar penuh, **H** sembunyikan kontrol. Kualitas: `?q=low|mid|high` (menu di bar bawah).

## Isi
- `audio/mix_full.mp3` : mix lengkap (narasi + musik ducking + SFX). Jam utama animasi = audio ini.
- `audio/stems/` (ZIP terpisah: Bakso_Sakti_stems_audio.zip, ekstrak ke folder audio/) : narasi (offset +4 dtk), musik (sudah ducked), SFX terpisah, untuk mixing ulang di editor video.
- `data/narasi.srt`, `data/envelope.json` (envelope suara narasi 50 Hz untuk lip-sync).
- `assets/puppets/` : karakter (lihat bawah). `js/` : kode. `tools/` : skrip Python pembuat audio.

## Karakter
- Tokoh utama (`hero`), anak cowok NPC (`anak`, juga dipakai sebagai anak 5 tahun di kilas balik), pria dewasa naik motor (`pria`, jalan kaki di mimpi), hantu wanita (`hantu`): **dari lampiran Anda, dipakai apa adanya**.
- 13 karakter dibuat dengan skill karakter-stickman, masing-masing beda rambut, tinggi, postur, aksesori dan warna abu-abu: paman pelanggan, ibu pelanggan, wanita lewat, bapak tetangga, ibu tetangga, remaja berheadphone, kakek, anak cewek, ibu muda (ibu si anak), pak ojek, penjual kopi, penjaga palang, ibu belanja. Ditambah 6 figuran yang berjalan bolak-balik di siang hari.
- Aturan NPC: kulit putih, mata dan mulut hitam, baju abu-abu, rambut hitam. Catatan: kepala bawaan skill selalu hitam, jadi salinan mesinnya saya ubah agar kulit NPC putih (hanya untuk NPC, bukan karakter lampiran).

## Sesuai peraturan render
- Karakter billboard (bidang tegak sejajar kamera, hanya yaw); arah hadap lewat parameter rig `by`/`hy`.
- Adegan biasa: kamera statis. Adegan dramatis: jalur CatmullRom, damping, guncangan genggam.
- Kamera: raycast anti-tembus, dorongan tabrakan, penjepit lantai, debug dengan **G**.
- Pascaproses: DOF + SSAO (shader kustom), NaN-clean sebelum dan sesudah bloom, bloom, FXAA, vinyet/grain. Semua smoothstep memakai edge0 < edge1.
- Material PBR prosedural (map + roughness + bump) di `js/textures.js`.

## Hal yang harus Anda ketahui (jujur)
1. **Belum pernah dirender di GPU.** Lingkungan pembuatan tidak punya jaringan untuk Three.js dan percobaan membuka browser headless diblokir oleh pemeriksa keamanan otomatis, jadi tidak ada uji visual. Yang sudah diuji: sintaks semua modul, pose yang dipakai ada di tiap karakter, jalur karakter dan kamera selama 10 menit tidak menghasilkan NaN, dan pembangun dunia berjalan di Node dengan Three.js tiruan. Kemungkinan perlu penyesuaian posisi kamera/karakter setelah Anda melihatnya. Tekan **G** untuk membantu. Bila ada error, muncul di banner merah di atas layar; kirim isinya agar bisa saya perbaiki.
2. Arah hadap karakter (`by=90` = kanan layar) dan pose mendorong gerobak/berbaring belum diverifikasi secara visual.
3. **Fisika**: memakai modul tabrakan kustom (lingkaran vs kotak di bidang XZ, `js/physics.js`), bukan mesin fisika seperti Rapier/Cannon.
4. Bayangan karakter berupa blob palsu, bukan bayangan nyata.
5. Sprite karakter digambar (SVG ke bitmap) saat dibutuhkan; beberapa detik pertama mungkin ada karakter muncul terlambat di komputer lambat. Muat awal menunggu sprite adegan pembuka.
6. Slow-motion (1:39.8-1:57): kereta, tetes hujan, dan waktu dunia diperlambat lewat tabel waktu; seek aman karena semuanya fungsi waktu.
7. Audio: musik dan SFX dibuat prosedural (sintesis Python). Musik ducking ~66% saat narasi bicara; SFX di-ducking 50% saat narasi bicara dan level globalnya diturunkan agar tidak mengalahkan narator.
8. Kamera: otomatis menghadap depan tokoh, jarak minimum (tidak closeup), menghindari gerobak/bangunan yang menghalangi, dan berganti sudut tiap sekitar 7 detik pada adegan panjang.


## Revisi ronde 2 (v6)
1. **Subtitle**: teks SRT tampil di bawah layar saat narator bicara (tombol **C** untuk sembunyi/tampil). Tidak tampil saat pertarungan.
2. **Arena kubah raksasa**: setelah kubah menutup (4:27), jalanan hilang dan dunia berganti ruang batu seluas ±300 m (pilar patah, batu melayang, cincin rune, dinding kubah, bulan ungu). Beringin tampak kecil di tengah. Kembali saat kilas balik/kubah muncul lagi.
3. **Pertarungan ±2 menit tanpa narator** disisipkan pada jeda sunyi narasi di 6:05.9 (sebelum "But right as I raised my fist"). Maka video total menjadi 12:08.5 (728.5 dtk). Musik taiko/senar/koor tegang + SFX khusus (kaw gagak, api, kamehameha, portal, perisai pecah, dll). Koreografi: ledakan aura, selendang, portal, rambut berduri, gagak maut, perisai, semburan api, adu terbang, batu raksasa, kamehameha vs gelombang gelap, kombo penutup. Data di `js/fightdata.js`, mesin di `js/fight.js`.
4. **Kamera tidak tertutup tokoh lain**: pengatur kamera menolak sudut yang garis pandangnya terhalang tokoh/benda, lalu mencoba jarak lebih jauh.
5. **Tabrakan motor**: lengan palang menutup, menghantam setang di 1:05.4, motor berhenti & roboh meluncur dengan percikan, pengendara terlempar parabola, mendarat di kerikil, berguling melintasi rel, kepala membentur rel di 1:11. SFX disinkronkan.

**Jujur**: saya tidak bisa menjalankan WebGL/peramban di lingkungan kerja saya, jadi tampilan 3D pertarungan, arena, dan tabrakan belum pernah saya lihat langsung; yang diuji hanya logika (tanpa NaN, semua pose ada, audio terbentuk). Sprite pose kekuatan digambar saat dibutuhkan; di PC lambat pertarungan bisa sedikit patah-patah di detik awal. Bila ada yang janggal, kirim tangkapan layar + menit:detik-nya.

## Revisi ronde 3 (v7)
1. **Arena pertarungan dipindah jauh dari beringin** (±63 m dari pohon, di tengah lantai kubah). Kamera pertarungan juga menghindari pohon.
2. **Pertarungan dirombak, Tokoh Utama kini lebih banyak menyerang**: perisai tinggal 2 kali singkat (±5 dtk) dan keduanya diakhiri *ledakan perisai* sebagai serangan balik. Ditambah:
   - adu fisik di darat (jab, cross, tendangan, uppercut, salto) dalam 5 ronde, hantu juga membalas;
   - duel di udara (terbang, benturan) dan hantaman menukik dari atas;
   - **semburan api raksasa** 2 kali (lebih besar dan lebih jauh jangkauannya);
   - **kamehameha tunggal** yang menghantam hantu, lalu **adu kamehameha vs gelombang gelap**;
   - **hujan batu 5 lemparan beruntun** (angkat 0,5 dtk, lempar langsung, lanjut lemparan berikutnya);
   - kamera lebih dekat (jarak 5-16 m untuk adegan fisik), kilat putih di awal dan akhir pertarungan.
3. **Flashback ibu tertabrak kereta**: kereta kini terlihat melaju sepanjang rel dan menabrak di 6:47.3 (debu + ledakan), dengan suara rumble, klakson kereta, deru lewat, rem berdecit, dan benturan.
4. Musik dan SFX pertarungan disusun ulang mengikuti koreografi baru; `audio/mix_full.mp3` sudah diperbarui (total tetap 12:08.5).

**Jujur**: sama seperti sebelumnya, saya tidak bisa menjalankan WebGL di lingkungan kerja saya, jadi hasil visual kereta dan pertarungan baru belum pernah saya lihat. Yang diuji hanya logika (tanpa NaN, pose ada, kamera berjalan, audio terbentuk). Bila ada yang janggal, kirim tangkapan layar + menit:detik-nya.

## Revisi ronde 4 (v8)
1. **Jangkrik** dikecilkan (volume sekitar 1/6 sebelumnya dan nada tingginya diredam) supaya narator jelas.
2. **Si rambut hijau dewasa lewat rel**: jalannya diperlambat (sekitar 8 detik, searah narasi "watch her son grow up"), kamera dipindah ke depan jalurnya sehingga wajahnya terlihat dan tidak terhalang. Motor yang lewat di sela adegan itu digeser waktunya.
3. **Atap rumah** dibalik: kini membentuk huruf A (bubungan di tengah, miring ke bawah ke arah luar), termasuk atap teras.
4. **Warna baju NPC** semuanya berbeda (tidak ada yang abu-abu). Figuran jalanan juga punya tampilan sendiri (6 tokoh baru), tidak lagi salinan NPC lain.
5. **Wajah NPC** berbeda-beda (ukuran mata, kelopak, alis, lebar mulut) dengan ekspresi dasar berbeda (ceria, murung, ngantuk, galak, dan sebagainya).
6. **Perkenalan hantu wanita** (2:18-2:52): hantu dipindah ke area terbuka di depan pohon, kamera di depannya, semua NPC dan figuran disembunyikan, akar gantung di dekatnya disingkirkan, dan ada aura ungu berdenyut dengan partikel melayang di sekelilingnya.

**Jujur**: belum bisa saya lihat secara visual (tidak ada WebGL di tempat kerja saya). Bila posisi kamera/hantu masih kurang pas, kirim tangkapan layar + menit:detiknya.

## Merekam jadi video
Proyek ini preview real-time. Untuk menjadi file video, gunakan perekam layar (mis. OBS) pada layar penuh sambil `mix_full.mp3` diputar, atau ganti audio hasil rekaman dengan `mix_full.mp3` di editor video.

## Render cloud otomatis

`render.mjs` menjalankan Three.js secara deterministik frame-by-frame menggunakan Playwright dan FFmpeg pada 1920x1080. Render lokal:

```powershell
npm install
npx playwright install chromium
npm run render -- --start 0 --end 728.49 --output Bakso_Sakti_3D_1080p.mp4
```

Argumen `--start` dan `--end` dalam detik menghasilkan potongan MP4 tanpa audio. Workflow `.github/workflows/render.yml` membagi 728.49 detik menjadi tujuh bagian paralel, menggabungkannya, mencampur seluruh berkas audio di `audio/`, lalu mengunggah `Bakso_Sakti_3D_1080p.mp4` sebagai GitHub Artifact.
