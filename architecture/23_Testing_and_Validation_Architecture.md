# Testing dan validasi saintifik

## Kontrak QA

U01–U34 dalam [matriks](27_Requirements_Traceability_Matrix.csv) menetapkan acceptance per requirement. [FMEA](24_Risk_and_Failure_Mode_Analysis.md) menambah kes negatif. A1–A3 meliputi subset sahaja. Uji pada tiga tingkat berasingan.

- CI offline wajib bagi setiap perubahan. Uji identity R=M dan slope, shelf, C dan θ tepat sekali selepas undo, duplicate ID, unit salah, max slot, Jury selepas rounding, graph dan hash. Property suite dicadangkan menjana 1000 kes seed 261226, Fc log uniform dalam bounds, Q log uniform, gain kedua arah dan S=.5/1. Uji gain sifar, midpoint, inverse boost/cut, monotonic quantization dan response finite. Banding Node dengan SciPy complex dan impulse. Golden tidak boleh dijana semula tanpa review diff. Regress A1 toleransi dalam README benchmark. Termination, feasibility, triage dan kelulusan akhir ialah empat assertion berbeza.
- Integration dan E2E. Mainkan fixture sah di OfflineAudioContext, impulse dan getFrequencyResponse pada 44.1/48/96 kHz, silence, bypass, transition, preroll, seek, route dan sample rate. Gate provisional maksimum 0.1 dB sepanjang band sah selepas trim dibuang serta true peak D. Jangan average error merentas device. Uji encoded bytes, parser adapter, actual loopback, graph dan token. Inject request A→B→A, delayed preview selepas final, worker crash, revoke semasa save, quota, migration terputus, offline refresh, backup, restore dan delete. E2E import rig→tune→save→export target→IEM kedua termasuk mismatch.
- Release memerlukan hardware, accessibility, battery dan human endpoints yang berkaitan. Rekod build, seed, hardware, input hash, failure dan raw output. Tiada keputusan manusia atau platform diperoleh daripada unit tests.

## Empat belas gate · semua kajian manusia NOT EXECUTED

Ikut [pelan sedia ada](../research/06_Experimental_Validation_Plan.md) dan [naturalness](../research/15_Naturalness_Validation_Protocol.md). Pradaftar endpoint, kontras, margin penting, exclusions, stopping, power berdasarkan SD pilot dan model sebenar. Dewasa consent, semakan etika dan gate D/C0 sebelum pendedahan. Satu IEM bagi blok, periksa seal, reseat antara blok, keadaan tanpa label, urutan randomized counterbalanced, latihan berasingan, aras dipadan meter dan blind fine match, petikan sama, ulangan hari berlainan. Sesi kuasa rendah menghasilkan hipotesis sahaja.

|Gate|Perbandingan|Endpoint dan keputusan buka|
|---|---|---|
|G01|DF sah pada rig sama, transform sama|naturalness berpasangan berulang, elak default jika CI tidak meyakinkan|
|G02|JM tilt sama, LF 0 vs proxy +2|naturalness primer, liking sekunder. Jangan infer ranking produk|
|G03|slope −0.5/−1/−1.5|preference dan level interaction, lapor heterogeneity|
|G04|80/105/125 Hz gain plateau sama|paired liking, timbre dan seal. Pilih jika besar dan berulang|
|G05|lima vs enam termasuk Warmth|recovery timbre dan masa. Kekal enam sebagai produk sehingga review|
|G06|setiap control vs sham dan arah songsang|ABX chance 0.5 serta ketepatan descriptor dan repeatability berasingan|
|G07|cut vs sham, reseat, dua urutan|MAD log pusat, agreement gain dan muzik merentas hari|
|G08|paired objective vs weight|eC, global error dan penilaian muzik, guard trade-off|
|G09|random/manual/E/V, 6/12/20 s|ABX, masa, fatigue, precision vocal dengan annotation dan artis holdout|
|G10|5/10 dan mixed vs ideal|model, unit dan reseat tertinggal. Laporkan max LT8 dan CI paired, residual envelope|
|G11|oracle vs browser vs output hardware|maksimum, dBTP dan pole setiap mode. Tiada adapter tanpa pengesahan|
|G12|zero, device-only, median, mean, weighted|leave-one-IEM dan temporal holdout. CI advantage bermakna vs zero, noninferiority vs tuning bebas ikut margin awal|
|G13|label vs graph, pemula dan terlatih|kejayaan tanpa bantuan, salah tindakan, masa, TalkBack dan bias|
|G14|fault injection dan rantaian makmal|tiada output tanpa permit, calibrated cap dan watchdog. Tiada generalisasi SPL|

Mixed logistic bagi diskriminasi, Bradley–Terry atau paired ordinal untuk liking, mixed model continuous untuk rating naturalness dan fatigue dengan peserta, lagu dan device sebagai random effects apabila estimable. Lapor effect sizes, beza mata atau odds ratio dan 95% CI bootstrap kelompok peserta, Holm bagi keluarga kontras. Laporkan seri, dropout, agreement dan drift. TOST untuk equivalence dengan margin awal. ABX tidak menguji preference. Fatigue dinilai sebelum/selepas tempoh sama. Selang merentas margin keputusan bermaksud kekal experimental. Jangan buka gate hanya kerana p besar.
