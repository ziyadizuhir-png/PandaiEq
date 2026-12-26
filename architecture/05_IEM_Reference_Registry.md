# Registry · versi dan keserasian

Satu registry, banyak reference, tepat satu anchor aktif per sesi. Tiada default global tersembunyi. ID tidak mengikut display name. Setiap revision menyimpan metadata dalam ReferenceProfile, bytes asal dan hash, transform ordered, status hak dan evidence. Hash ialah identiti kandungan, bukan bukti kesahihan ukuran.

|Keluarga|Sumber|Syarat|
|---|---|---|
|JM-1 DF, Headphones.com IEM DF|S2 S1 N3|dua namespace. Sahkan revision, rig dan t₀ sendiri|
|Harman IE|S20 N7|bezakan 2019, terjemahan 4.3 dan archive AutoEq|
|IEF Neutral|S14|kunci revision dan rig. Jangan tukar edisi mengikut nama|
|CrinEar-inspired|S0 S2|proxy eksperimen JM-1 −1 dan sekitar +2 LF. LS 105 S=1 ialah andaian ujian. Tiada label rasmi atau dakwaan naturalness|
|Lain|ID bukti baharu|review provenance, hak dan uncertainty sebelum allowlist|

Gate validate bytes → type IE → metadata lengkap → exact match family, fixture, calibration, compensation dan baseline hash → registration dalam compatibleRigHashes → liputan anchor dan mask bukan kosong → hak operasi. Unknown mana-mana syarat bermaksud GRAPH_ONLY. Compensated hanya jika baseline sama dan sejarah boleh diaudit. Jangan anggap perkataan “711” membuktikan IEC atau “5128” membuktikan calibration. Tiada laluan auto cross-rig. Kajian terjemahan perlu pasangan unit sama L/R merentas fixture, reseat, interval error dan held-out model. Tolak jika uncertainty menenggelamkan signal preference.

Migration membuat child ID. Jika hanya metadata paparan berubah dan semua hash saintifik kekal, relink dengan audit. Jika R berubah pada rig sama, pengguna pilih simpan target lama atau fit semula P'=Tlama−Rbaru pada enam fungsi, paparkan residual dan minta audition. Jangan carry confidence, calibration atau auto-transfer. Jika rig berubah, kekalkan profil berasingan.
