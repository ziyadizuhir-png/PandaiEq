# Protokol dan keputusan WP16

## Eksperimen 1–8 · bentuk FR

Data sebenar terbitan Tier D. Tiada raw fixture terkawal. Arah a AutoEq ke b YAAP ditetapkan sebelum fit. Anggap Hz dan magnitude dB. Semak SHA-256, finite, susunan unik menaik, coverage serta jurang maksimum 1/6 octave sebagai polisi QC. Log2 Hz interpolasi linear dB. N(x)=x−x(1000). Gunakan grid log 961 titik 20–19955.54 Hz termasuk hujung. Tiada extrapolation, tambahan smoothing atau pembuangan outlier dalam analisis utama. Fail asal kekal dalam cache sahaja.

Tulis M dan R selepas N. Model pemerhatian ialah M_ir = N(X_i + L_ir + O_r + U_ir) dengan X komponen IEM, L interaksi beban, O chain operator, U sesi, unit dan noise. Daripada satu beza y=M_b−M_a setiap model, L, O dan U tidak boleh diasingkan. Tanpa unit sama, X juga mungkin berubah. Residual E_r=M_r−R_r. Dengan d=R_b−R_a, ralat ramalan D ialah M_a+d−M_b=d−y=E_a−E_b. Oleh itu eksperimen 2, 3 dan 4 menguji kuantiti berkaitan tepat. Tidak sah mengira tiga undian sokongan. Translation terbalik bagi D menukar tanda sahaja. Empirical fit arah lain perlu validation sendiri.

|Strategi|Operasi|Median RMS dB|RMS model terburuk|Maksimum setempat dB|
|---|---|---:|---:|---:|
|A|domain bebas, tiada translation|—|—|—|
|Identity diagnostik|salin M_a|3.544|4.522|29.550|
|C / D|residual atau tambah d|2.251|3.084|29.664|
|E mean|purata y latihan|2.014|2.922|29.833|
|E median|median y latihan|2.104|3.070|30.372|
|E Huber|lokasi robust|2.016|2.933|29.770|
|E smooth|median dilicinkan|2.067|3.096|31.166|
|G penuh|campuran median dan d|2.111|2.969|29.672|

18 fold leave-one-model-out. Semua data satu model dikeluarkan sebelum mengira statistik latihan di setiap frekuensi. Kaedah tetap tanpa tuning pada test. Satu unit tidak boleh dijejak merentasi nama berlainan. E guna 17 per fold. Tetapkan s=1.4826 MAD, Huber bermula di median, 10 IRLS dengan cutoff 1.345 max(0.05,s) dB. Smooth menggunakan Gaussian sigma 1/12 octave dengan sempadan reflect. G menggunakan k=1/(1+(s/1 dB)²), ramalan k median+(1−k)d. Priors ini untuk stress test sahaja. F bersyarat depth/impedance dan H ridge/ML tidak dijalankan kerana metadata hilang dan n kecil. Hanya 18 pemerhatian bebas berpotensi, bukan 18×961 sampel bebas.

[Semua fold](Experiment_Results.csv) menggunakan error anggaran tolak destinasi. MAE, median mutlak, RMS, peak mutlak dan lokasinya, bias bertanda, variance deskriptif merentasi grid dalam dB² dan pecahan |error|>2 dB. WRMS=√(Σwe²/Σw) dengan w=1 di bawah 8 kHz dan 0.15 selebihnya. Triage angka tidak menggambarkan ambang pendengaran. [Jalur](data/bands.csv) menggunakan had atas eksklusif, dipotong pada hujung data. SD merentasi model pada setiap titik kemudian median dalam jalur. Offset tetap d tidak mengubah sebaran antara model. Bias mean leave-one-out sifar secara algebra apabila diagregat, bukan jaminan ramalan tepat.

![Perbandingan jalur](figures/bands.svg)

D mengatasi identity pada 18/18 RMS penuh. Mean mengatasi D pada 15/18. Namun median RMS D 4–8 kHz naik daripada 1.457 kepada 1.697 dB. Di atas 8 kHz median D 4.987 dB, termasuk error 29.664 dB Sony IER-Z1R pada 18.976 kHz. Semak roll-off, noise floor dan sumber sebelum atribusi kepada rig. 500–1500 Hz kelihatan baik sebahagiannya kerana anchor memaksa beza sifar pada 1 kHz secara berterusan.

G masked hanya meramal apabila 100≤f<8000 dan s≤1 dB. Median coverage 52.19% titik log, abstention 47.81%. Pada mask latihan yang sama median RMS identity 2.560, D 0.964, G 0.726 dan median biasa 0.675 dB. Kaedah lebih kompleks tidak menang di sini. Jangan banding angka partial dengan full tanpa menyamakan coverage. Ini bukan julat sah untuk transfer pengguna. Bagi penggunaan sebenar, authority translation kosong di semua frekuensi.

[Sensitivity](data/sensitivity.csv) menukar satu faktor pada satu masa. D 241 titik memberi 2.290 dB, anchor 500 Hz 2.145, tolak median 101 titik log 500–1500 Hz 2.310. Melicinkan **semua** input selepas alignment dengan sigma 1/12 octave memberi 1.710 tetapi menyembunyikan peak sehingga maksimum turun daripada 29.664 kepada 20.262. Buang satu skor model bergilir tanpa latihan semula memberi julat median D 2.189–2.313. Tiada CI inferensi kerana convenience sample dan pergantungan fold. Depth, unit, seal, smoothing asal dan strata A–C belum boleh diuji.

## Eksperimen 9 · preference

Kekalkan pilot-v1 pada grid target 480 titik. Master Tilt mutlak −2 hingga 0 langkah 0.1 dB/oct, pivot 1 kHz. Bass tambahan −6 hingga +12 LS105 S1. Warmth ±3 PK300 Q0.8, Vocals ±4 PK2000 Q0.8, Clarity ±4 PK5000 Q1, Air ±4 HS10000 S1. Gain langkah 0.5 dB. P_r=(t−t0_r)log2(f/1000)+Σ response_dB(filter_j,g_j) pada 48 kHz seperti core. T_r=R_r+P_r. Jangan re-normalize T selepas menambah P. P tidak semestinya sifar di 1 kHz.

Ubah satu kawalan setiap kali dengan yang lain pada default. Maksimum |(T_a−T_a0)−(T_b−T_b0)| ialah 3.55e−15 dB bagi 122 tetapan, 95.16 ms untuk loop Node termasuk pembinaan kedua-dua target. Kesamaan berpunca daripada t0 dan basis sama. Ia tidak menguji perception, kesemua kombinasi, fit telinga atau ketepatan reference. Utamakan semakan Clarity dan Air kerana taburan ralat di jalur berkaitan. Tiada pengubahsuaian slider.

## Eksperimen 10 · semakan destinasi

[Semua 90 percubaan](benchmarks/peq.csv) menggunakan fit dan metrics core pada 48 kHz, maksimum 10 PK, budget 6500, grid 241 dan 8193. Ujian offline membina Sample terus daripada data cache, tanpa memasukkan rekod review palsu ke aplikasi. Interpolasi kedua daripada grid kajian. Skop semua fit 100 hingga <8000 Hz, di luar guna P sahaja dengan weight 0.15. G juga kembali kepada P apabila masked, guna mask bin terdekat. Dip sekurang-kurangnya 6 dB di bawah purata dua bahu ±1/6 octave mengehadkan desired kepada paling tinggi P. C=0. A guna M_b dan default. B guna M_b dan vektor rekaan [−0.8,1,0.5,−1,1,0.5]. D, mean dan G guna vektor sama tetapi M_b dianggarkan. Semua dinilai terhadap correction berdasarkan fail b bagi vektor masing-masing. A menguji tugas berbeza. B ialah pembanding terus. b ialah pembanding data, bukan ground truth akustik.

|Input|Median RMS destinasi dB|Median max dB|Triage sendiri → destinasi|Gain tertinggi dB|Median ms|Stop budget|
|---|---:|---:|---:|---:|---:|---:|
|A|0.412|1.478|18 → 18|8.016|98.9|16|
|B|0.416|1.281|16 → 16|8.037|98.2|16|
|D|1.123|3.617|16 → 0|9.908|102.8|15|
|G|0.977|2.991|12 → 0|8.571|80.8|9|
|mean|0.884|2.711|15 → 0|8.284|78.6|15|

Semua 90 feasible pada syarat dalaman, pole selepas quantization <1. Triage tambahan memerlukan WRMS ≤0.5, max ≤2 dB dan tiada dip violation melebihi 1e−8 di destinasi. WRMS di sini hanya titik eligible dengan weight 1. Spill tetap dilaporkan. B gagal FiiO FH3 dan Symphonium Audio Titan. Timeless D fit 0.324 dB sendiri tetapi 0.861 dB destinasi dan peak error 4.266 dB di 7917 Hz. Status budget pada candidate terpilih boleh berlaku sebelum keseluruhan had evaluations, bukan bukti convergence. Tiada preset diluluskan.

Node Linux satu larian, peak RSS proses PEQ 311284 KiB termasuk runtime dan allocation kesemua iterasi. Grid 961 Float64 menggunakan 7688 bytes setiap vektor. Projection O(6N) ditambah lookup reference, median offline O(Nm log m) per fold untuk m model. Cache vektor ikut revisi. Telefon tidak perlu memuat dataset. Elak inferensi mudah alih daripada masa server. Tiada browser, telefon, hardware atau ujian audio.
