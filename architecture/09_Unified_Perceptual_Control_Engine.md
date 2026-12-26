# Satu skrin · enam fungsi v1

Semua pilihan angka ialah parameter pilot daripada [05](../research/05_DSP_Technical_Specification.md). Fc dalam Hz, dB gain tambahan, PK Q RBJ, shelf S=1. Default gain tambahan 0, langkah 0.5. Tilt mutlak mula t₀ apabila mengaudit identity. Cadangan mula −1 untuk sesi baharu mesti dipaparkan sebagai edit jelas jika t₀ berbeza. Tiada silent clamp.

|Control|Bentuk dan julat|Tujuan dan loop|Interaksi dan ujian|
|---|---|---|---|
|Master Tilt|x, pivot 1000, −2…0 langkah 0.1 dB/oct|imbangan broadband, bass dan treble bersama|periksa Bass dan headroom, beza slope dalam ABX|
|Bass|LS 105, −6…+12|fundamental kick berbanding harmonik|seal, Tilt dan Warmth. Uji 80/105/125|
|Warmth|PK 300 Q0.8 ±3|badan vokal rendah, cello|N2, banding tugas lima dan enam control|
|Vocals|PK 2000 Q0.8 ±4|kehadiran suara dengan iringan|gitar confound, uji vocal vs instrumental|
|Clarity|PK 5000 Q1 ±4|attack dan artikulasi|bertembung notch, pantau sibilance dan fatigue|
|Air|HS 10000 ±4|ekor cymbal berbanding mid|codec dan kanal, manual sahaja jika treble uncertain|

Semua label persepsi belum disahkan. Takrif region PK oleh dua titik half gain laporan 08, LS/HS oleh sisi rendah/tinggi Fc. Kira B menggunakan gain semasa. Tiada orthogonalization, tiada mapping wajib satu slider satu slot. Pertukaran basis ialah revision eksperimen yang tidak boleh dipool tanpa rebase. Semua control menjalankan pemeriksaan relatif C. Nilai acceptance pilot melalui repeatability, kejayaan tugas dan CI advantage berbanding sham, bukan andaian langkah = JND.

A2 pada +6 dB, 48 kHz, Fc 80/105/125 memberikan 1.556/3.000/3.972 dB pada 105 Hz dan 0.161/0.451/0.834 pada 200 Hz. Pilihan ini mengubah low mids walau plateau sama. Tiada pemenang perceptual.
