# WP11 · Pelan prapendaftaran — NOT EXECUTED

Tiada peserta direkrut. Semua bilangan, margin dan tempoh berikut ialah parameter pilot. Dapatkan persetujuan, semakan etika yang berkenaan dan penyeliaan aras akustik sebelum pengambilan. Rekrut pendengar dewasa terlatih dan pemula merentas umur serta pengalaman IEM. Rekod sejarah pendengaran secara sukarela dan minimum. Hentikan jika fit menyakitkan atau aras tidak dapat dikawal.

## Reka bentuk

Pilot 12 peserta untuk mengesan masalah prosedur, anggar variance berpasangan dan kadar dropout. Dua hari berasingan, blok pendek dengan rehat, sesi tambahan mengikut toleransi. Sebarkan modul dengan balanced incomplete blocks. Jangan anggap semua modul boleh dipelajari daripada 12 orang. Latihan menggunakan petikan berasingan. Simpan seed dan pemetaan keadaan di luar paparan. Randomize urutan dalam peserta, seimbangkan A/B dan kesan bawaan, gunakan reseat antara blok. Tetapkan volume selepas latihan. Rujuk [kaedah aras](15_Naturalness_Validation_Protocol.md).

|Modul|Manipulasi dan kawalan|Endpoint dan ancaman|
|---|---|---|
|Diskriminasi|ABX, X rawak, A dan B boleh diulang pada playhead sama. Uji enam control dengan kedua-dua arah, gain besar ke kecil|ketepatan vs chance 0.5, response time dan confidence. Cegah klik dan petunjuk loudness|
|Threshold|2AFC dengan standard latihan, 2-down/1-up, mula 2 dB atau 0.4 dB/oct, kecilkan langkah selepas reversal, purata enam reversal terakhir daripada lapan|anggaran threshold untuk petikan itu, censor jika cap dicapai. Banding Q dan aras, asingkan daripada liking|
|Calibration|baseline, sham, cut individu. Rawak calibration dahulu atau tonal dahulu. Uji joint fit lawan sequential pada sumber sama|dispersion log Fc, gain dan lebar selepas reseat, music acceptance, perubahan notch sebenar|
|Segmen|manual, rawak, energy, contrast, hybrid. Cross-track split mengikut artis, genre dan rakaman. Annotator bebas tandakan vokal dan onset|ketepatan ABX primer, precision@3 vokal, masa, fatigue. Banding riff-only dengan suara dan iringan|
|Solver|ideal convolution terkawal lawan 5 dan 10 peak pada IEM sama. Uji juga cubaan multi-start, LM transformed, SQP dan differential evolution dengan masa sama|residual, true peak, ABX, noninferiority naturalness, latency. Padankan delay dan phase jika mengasingkan magnitude|
|Transfer|latih tanpa satu IEM, banding zero, mean, median, weighted dan hierarchical. Kunci hyperparameter sebelum holdout. Buat holdout temporal berasingan|preference berpasangan dan jarak ke tuning bebas pada peranti baharu. Jangan bocorkan sesi IEM sama melalui preprocessing|
|UI|satu halaman enam control lawan lima tanpa Warmth, label persepsi lawan label + graf, order balanced. Tugasan betulkan vokal tenggelam, undo dan export|kejayaan tanpa bantuan, masa, salah slider, beban subjektif, ralat export dan drift akibat graf|
|Naturalness|[protokol khusus](15_Naturalness_Validation_Protocol.md)|rating primer dan ulangan tersembunyi|

## Analisis

Kunci outcome primer setiap eksperimen. Gunakan logistic mixed model untuk ketepatan, Bradley–Terry dengan kesan urutan untuk preference dan model linear mixed untuk skala berterusan. Benarkan random intercept peserta, lagu dan peranti serta slope peserta jika data mencukupi. Laporkan beza mata, odds ratio, CI 95% bootstrap pada peserta, paired plots dan agreement antara hari melalui bias serta limits of agreement. Ulangan trial tidak menggantikan peserta. Holm bagi keluarga enam control dan contrast sekunder yang dipradaftarkan. Laporkan dropout, jawapan seri dan missing mengikut sebab. Asingkan sesi technical failure sebelum unblinding. Kekalkan keputusan tidak konsisten untuk sensitivity analysis. Ujian A=A mengukur bias respons tanpa jawapan preference yang betul.

Untuk satu contrast berpasangan, anggaran normal n≈[(1.96+0.842)σΔ/δ]². Jika SD perbezaan 15 dan kesan bermakna 5 mata, n≈71 pasangan lengkap bagi kuasa 80% dua sisi 5%. Ini contoh matematik. Ganti dengan variance pilot, margin ditentukan pendengar, simulasi model bercampur, multiplicity dan attrition sebelum kajian utama. Untuk equivalence, tetapkan margin dan TOST lebih awal. Keputusan tidak signifikan sahaja tidak membuktikan kesamaan.

## Rekod minimum

Simpan pseudonym, blok, seed, condition ID tersembunyi, hash stimulus, onset, tempoh, revision, rig, fit, Fs, loudness, true peak, pilihan, masa, ulangan, sebab batal dan symptom stop. Fail audio peribadi kekal tempatan. Pradaftar exclusions, transformasi dan skrip analisis sebelum membuka kunci.
