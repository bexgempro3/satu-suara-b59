# Film Bible — *Satu Suara di Bawah Laut* (Kapal Selam B-59, 27 Oktober 1962)

## 1. Identitas & Format Produksi
- **Judul:** *Satu Suara di Bawah Laut*
- **Subjudul Historis:** *Kapal Selam Soviet B-59 — 27 Oktober 1962*
- **Bahasa Narasi & Subtitle:** Bahasa Indonesia (VTT ter-sync kata per kata via Groq Whisper `--lang id`)
- **Format:** `1920×1080` @ `24 fps`, `dpr={1}`, durasi target `~52–58 detik` *(frame exact dikunci setelah `narration.wav` & `subtitles.vtt` selesai)*
- **Pipeline Eksekusi:** Authoring & TTS/VTT lokal (ringan) → Build, SFX synthesis (`numpy`/`scipy`/`ffmpeg`), QA Contact Sheets, Polish Pass & Final 1080p Encode via **GitHub Actions (`gh`)**

---

## 2. Logline & Alur Kausal (*Tujuan → Namun → Maka*)
- **Logline:** Terperangkap tanpa kontak radio di kedalaman Laut Sargasso saat kapal perusak AS menjatuhkan *depth charge* latihan di puncak Krisis Rudal Kuba, Kepala Staf Brigade **Vasili Arkhipov** menjadi satu-satunya suara yang menolak meluncurkan torpedo nuklir T-5—membawa kapal selam B-59 naik ke permukaan dan mencegah perang nuklir.
- **Kausalitas (Anti-Montase):**
  1. B-59 bersembunyi jauh di bawah laut dalam kondisi baterai sekarat dan suhu kabin >50°C untuk menghindari deteksi →
  2. *Namun* kapal perang AS mendeteksi mereka dan menjatuhkan *depth charge* peledak sinyal, membuat Kapten Savitsky yakin Perang Dunia III telah pecah →
  3. *Maka* Savitsky dan Perwira Politik Maslennikov memutar dua kunci otorisasi torpedo nuklir T-5, tinggal menunggu kunci ketiga dari Arkhipov →
  4. *Namun* di tengah guncangan ledakan dan desakan ruang kendali yang mencekik, Arkhipov tegas menolak dan menurunkan tangan pemegang kunci →
  5. *Maka* ia memutar katup udara tekan untuk menaikkan B-59 menembus ombak malam di bawah sorot lampu kapal perang, menyelamatkan dunia dengan satu keputusan tenang.

---

## 3. Ruang Lingkup & Arsitektur 3D Terpadu
- **Tokoh Utama (1 Hero):** **Vasili Arkhipov** (tinggi `1.78m`, mantel/seragam gelap Angkatan Laut Soviet, topi pet perwira berlingkar emas redup, kerah tegas, siluet bahu kokoh agar terbaca jelas dalam pencahayaan siluet & *rim light*).
- **Tokoh Sekunder (2 Kru Konflik):** **Kapten Valentin Savitsky** (di kolom periskop) & **Perwira Politik Ivan Maslennikov** (di konsol kunci T-5).
- **Panggung Persisten (`<SubmarineWorld />`):**
  - **Zona Bawah (`y = 0..3.4m`) — Kompartemen Kendali & Peluncuran B-59:** Lambung baja silindris berbingkai rusuk melengkung (*pressure hull ribs*), kisi lantai logam berlubang, pipa tembaga & katup roda atas, panel pengukur kaca berjarum, layar radar/sonar CRT hijau fosfor, tiang periskop tengah, lampu kandang merah darurat berayun, meja peta, dan konsol peluncuran torpedo T-5 berselubung pengaman merah.
  - **Zona Atas (`y = 4.2..14m`) — Menara Komando (*Conning Tower*) & Samudra Sargasso Malam:** Dek atas kapal selam yang sama dalam satu koordinat ruang, lautan bergelombang ber-shader, kabut permukaan, serta siluet kapal perusak AS dan kerucut lampu sorot di cakrawala jauh.

---

## 4. Color Script (60 / 30 / 10) & Hierarki Nilai
| Babak | 60% Atmosfer Dominan | 30% Midground & Material | 10% Aksen Bermotivasi | Suhu Cahaya |
| :--- | :--- | :--- | :--- | :--- |
| **Hook & Eskalasi (0–65%)** | Baja lambung hijau-kelabu gelap (`#11191c`) & kabut uap panas | Panel instrumen baja tua & tembaga teroksidasi (`#4a3b2c`) | Lampu darurat merah berdenyut (`#ff2a1a`) + fosfor radar CRT (`#35f28d`) | Klaustrofobik, kontras tinggi, asap tebal |
| **Klimaks Katup (65–82%)** | Baja gelap + semburan uap putih udara tekan (`#b8ccd4`) | Seragam gelap basah & roda katup kuningan | Pergeseran aksen merah padam → cahaya hijau instrumen aman (`#4af2a1`) | Dingin menembus panas |
| **Payoff Permukaan (82–100%)** | Samudra malam nila-hitam (`#081321`) & langit berawan tipis | Lambung B-59 basah mengilap (`#202933`) & buih putih | Kerucut sorot lampu kapal perang perak-hangat (`#dceeff` / `#ffd996`) | Luas, tenang, melegakan |

---

## 5. Character & Location Sheet
- **Arkhipov Rig (Hierarkis, Skala `1 unit = 1m`):**
  `Root -> Pelvis (y=0.92) -> Torso -> [Neck -> Head (Topi Pet + Visor mengilap + Mata ber-catchlight), L/R Shoulder -> UpperArm -> Forearm -> Hand]` + `L/R Hip -> Thigh -> Shin -> Boot`.
  Semua sendi digerakkan oleh `evalStaggeredPose(frame, keys)` + napas konstan (`sin(t*1.5)`), geser berat badan, kedipan mata seeded, dan *stride-locked walk* saat melangkah di lorong.
- **Kepadatan Dunia (Anti-Empty Quotas):**
  - *Foreground (1–3m):* Pipa vertikal kiri/kanan, rantai/kabel menggantung, katup roda kuningan dekat lensa untuk paralaks.
  - *Midground (12–25+ prop berkelompok):* Klaster panel meteran + tuas, meja peta + jangka/dokumen, konsol T-5 + indikator lampu, tiang periskop + roda putar, rak tabung udara bertekanan.
  - *Broken Ground (`InstancedMesh`):* 240+ paku keling (*rivets*) pada lengkung rusuk lambung, kisi pelat lantai berpola, genangan kondensasi mengilap di dek; di permukaan laut: gelombang ber-vertex shader + 300+ partikel buih/percikan ombak.
  - *Horizon 3 Lapis (Permukaan):* Dek & menara B-59 → ombak samudra berombak → 2 siluet kapal perusak AS jauh + lampu sorot menyapu kabut.

---

## 6. Action Beat Sheet (*Freeze-Camera Test* Wajib Lolos Setiap Shot)
*(Timestamp VTT & nomor frame exact akan dikunci setelah `subtitles.vtt` selesai digenerate.)*

| Shot | Porsi | Babak | Hero Action Verb (Gerak Nyata) | Reaksi Fisik Dunia | Gerak Lingkungan Konstan | Kamera & Lensa |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **S1** | `0–20%` | Hook: Kedalaman Terputus | Arkhipov melangkah 3.5m masuk ke ruang kontrol sambil menyeka pelipis & menunduk membaca meter kedalaman | Kisi dek bergetar ringan; bayangan pipa memanjang menyapu mantelnya | Uap CO2 berputar di bawah lampu merah; jarum manometer bergetar; sapuan radar CRT | `28mm` tracking rendah menyusuri lorong berbingkai pipa *foreground* |
| **S2** | `20–36%` | Eskalasi 1: *Depth Charge* | Ledakan mengguncang kapal — Savitsky terhuyung menghantam konsol, Arkhipov mencondong 20° mencengkeram pegangan atas | Lampu merah berkedip redup (*brownout*); percikan kondensasi & debu karat jatuh; katup uap menyembur | Rantai lampu berayun keras; jarum baterai anjlok ke zona merah; kabut bergulung | `35mm` getar singkat saat hentakan lalu mengunci sudut 180° (Arkhipov kanan) |
| **S3** | `36–52%` | Eskalasi 2: Kunci T-5 | Savitsky berputar 90° membanting buka tutup merah panel T-5; Maslennikov maju memutar kunci kedua | Tutup baja memantulkan kilau merah ke wajah; dua lampu *ARMED* menyala terang; jarum voltase lonjak | Strobo merah berkedip ritmis; kebocoran uap pipa berdesis; asap tipis naik dari panel | `50mm` medium shot melintasi bahu kiri Arkhipov di *foreground* |
| **S4** | `52–65%` | Eskalasi 3: Desakan Kunci ke-3 | Kedua perwira serentak menoleh; Savitsky mengacungkan kunci ke-3 ke arah Arkhipov | Sorot lampu gantung menyapu wajah Arkhipov; guncangan ledakan ke-2 menggetarkan kunci logam di udara | Kabut kabin merah menebal di depan lensa; radar sonar berdenyut cepat | `85mm` telephoto over-the-shoulder menyorot ketegangan wajah Arkhipov |
| **S5** | `65–82%` | Klimaks: Satu Penolakan | Jeda hening `0.6s`, lalu Arkhipov mengangkat tangan menekan kunci itu turun, menggeleng, lalu memutar penuh roda katup *ballast blow* | Lampu *ARMED* meredup; semburan udara tekan putih memenuhi dasar dek; jarum kedalaman berbalik naik drastis | Arus kabut putih deras mendorong uap panas; getaran lambung naik ke permukaan | `40mm` push-in ke tangan Arkhipov -> roda katup -> tatapan tenang ke atas hatch |
| **S6** | `82–100%` | Payoff: Permukaan Samudra | B-59 menyembul memecah ombak malam; Arkhipov berdiri tegak di anjungan menara komando menghadap laut lepas | Air laut meluncur deras dari lambung hitam; pusaran buih putih membelah gelombang; lampu sorot kapal AS membentuk *rim light* perak | Ombak laut Sargasso bergulung konstan; kabut malam & awan tipis bergerak; sorot lampu jauh menyapu perlahan | `24mm` wide crane pullback dari anjungan memperlihatkan B-59 utuh di samudra malam |

---

## 7. Desain Audio & Musik (4 Stem)
1. **Narasi (`0.95`):** Suara bariton tenang berwibawa (`Charon` / `Alnilam` — dipilih saat finalisasi `narration-script.json`), Bahasa Indonesia ringkas (~100–120 WPM) dengan jeda napas dramatis sebelum klimaks.
2. **Foley Kustom (`scripts/generate-sfx.py`, `numpy` + `scipy.signal` + `ffmpeg`):**
   - Dentuman *depth charge* dalam air (konvolusi gema lambung + denting logam teredam)
   - Ping sonar AS yang makin cepat di babak 2–3
   - Klik mekanis berat tutup panel T-5 & putaran kunci logam
   - Desis semburan udara tekan katup *ballast* + derak roda besi
   - Debur ombak samudra malam saat B-59 muncul di permukaan
3. **Skor Emosional Terkunci Frame:** Pad senar rendah (*bowed bass/cello*) bergetar pelan di Babak 1–2, pulsa ketegangan ritmis menuju Babak 3, **hening total `0.6s` (*pre-climax dropout*)** tepat sebelum Arkhipov menolak kunci T-5, lalu mekar nada mayor-minor pelan yang melegakan di permukaan laut (EQ dipotong `-4 dB` di `800 Hz – 2.5 kHz` agar narasi menembus bersih).
4. **Auto-Ducking:** Bed ambient/skor diturunkan halus dari `0.24` ke `0.10` selama jendela bicara dari `subtitles.vtt` dengan ramp `10 frame`.
