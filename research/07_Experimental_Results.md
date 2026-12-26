# Hasil pengiraan · 26 Disember 2026

Tiada peserta atau ukuran akustik baharu. Semua dB merujuk magnitude digital atau residual. [Kod](code/run.py), [sampel awam](code/public.py), [persekitaran](data/environment.txt) dan [kaedah](05_DSP_Technical_Specification.md).

## WP09 · Ujian awam

Pilih setiap entri ke-18 bermula indeks 0 daripada 212 entri oratory1990/data/in-ear AutoEq mengikut urutan API. Dua belas model daripada 1MORE Quad Driver hingga Truthear Gate. [Manifest](data/public_sources.csv) mengunci commit dan input. Benchmark terhadap Harman in-ear 2019 dalam repo sama. Nama folder tidak mengesahkan fixture atau keadaan setiap unit. Endpoint 19955.54 Hz diteruskan secara malar ke 20 kHz. Tiada pertukaran ke 5128.

|Peak / bajet nfev|Median WRMS|Median maks <8 kHz|Median maks ≥8 kHz|Median saat|Had dicapai|
|---|---:|---:|---:|---:|---:|
|5 / 100|0.922|2.474|8.842|0.052|3/12|
|10 / 100|0.453|0.813|5.423|0.156|8/12|
|10 / 500|0.452|0.808|5.411|0.322|2/12|

[Semua fit](data/public_fits.csv) · [lokasi ralat](data/public_local.csv). Pada bajet 500, KZ ES4 masih 4.984 dB di bawah 8 kHz dan 15.153 dB di 20 kHz. Sepuluh daripada dua belas maksimum jatuh di 20 kHz. Laporkan boundary secara berasingan. Gain cascade tertinggi 15.025 dB walaupun setiap peak dibatasi +3 dB. Semua pole diuji dalam unit circle. Pembundaran dua perpuluhan mengubah response sehingga 0.053 dB. Median WRMS hampir tidak berubah apabila bajet naik walaupun lebih banyak fit selesai. Satu timing per keadaan dalam proses Python, bukan ukuran p95 telefon. Tiada jaminan global optimum atau sampel mewakili pasaran.

## WP02, WP06–09 · Fail terhad dan kompromi

[Perbandingan DF](13_IEM_Reference_Comparative_Study.md) dan [rekod solver](data/fits.csv). Dua eksport ber-transformasi × tiga trace UsyTrace. Ini stress test berasaskan bentuk, tiada preskripsi.

|Trace|JM 5 → 10 WRMS|HP 5 → 10 WRMS|Maks HP 10|
|---|---:|---:|---:|
|Zero 2|0.668 → 0.392|0.804 → 0.381|3.105|
|Pure|0.583 → 0.299|0.687 → 0.411|7.137|
|Pudding|0.429 → 0.185|0.504 → 0.349|6.413|

Median init, L-BFGS-B dan TRF bagi enam pasangan 10 band masing-masing 0.021, 0.247 dan 0.123 s. Semua L-BFGS-B status 1 mencapai limit. Perbandingan berdasarkan bajet berbeza unit, tidak wajar mengisytiharkan pemenang universal. [Smoothing](data/sensitivity.csv) menaikkan ralat Pudding JM terhadap data asal daripada 0.185 kepada 0.299 walaupun skor pada target licin 0.122. Uniform weight menurunkan maksimum Zero2 JM daripada 3.100 kepada 1.475 tetapi WRMS naik ke 0.458.

Pada simulasi dua band dengan tambahan notch 6 kHz, maks ralat perubahan tempatan turun 0.397 → 0.201 dB apabila berat setempat didarab sepuluh. WRMS global naik 0.070 → 0.097. Maks ralat global juga meningkat. Ukur perubahan berbanding fit sebelum calibration pada titik |cal|>1 dB.

## WP04–06 · Geometri control

![Respons +1 dB setiap control](data/local.svg)

[Overlap](data/overlap.csv) Pearson log-grid selepas membuang min. Tilt/Bass −0.808, Tilt/Warmth −0.259, Bass/Warmth −0.261, Vocals/Clarity +0.288, Clarity/Air −0.007. Korelasi rendah boleh wujud walaupun skirt bertindih. Selepas projection pada lima control lain dan intercept, Warmth 300 Hz menyisakan RMS 0.093/0.117/0.140 bagi Q 0.6/0.8/1.2 setiap +1 dB. Grid alternatif 220/400 Hz dan proxy ERB turut disimpan. Tiada korelasi persepsi manusia.

![Slope ideal dan bilangan peak](data/slope.svg)

[Tilt](data/tilt.csv) −1 dB/oct memberi WRMS 1.600, 1.190, 0.327, 0.211, 0.017 dB untuk 1/2/3/5/10 peak. Fit terakhir mencapai had. Maksimum 5 peak lebih tinggi daripada 3. Kes terpencil ini tidak menempah lima slot untuk tilt.

## WP08, WP10, WP13

- [Segmen](data/segments.csv) — lapan noise enam saat, pusat 80/300/2000/5000 Hz, lebar Gaussian 0.08 atau 1 octave pada amplitud FFT. Pada Vocals, energy proxy memilih ID2 (0.991), contrast selepas centering memilih ID6 (0.272 dB berbanding 0.006 untuk ID2). Perubahan hampir seragam pada satu band menyerupai volume. Tiada vocal sebenar.
- [Learning](data/learning.csv) — 500 replikasi setiap keadaan, n=1/3/6, enam koordinat Gaussian bebas unit standard. Noise 0.65, pencemaran per device menambah noise SD 3. Pada n=3 bersih, purata RMSE zero/mean/median/oracle ialah 0.966/0.360/0.421/0.338. Pada p=0.25 hasilnya 0.960/0.821/0.640/0.435. Oracle tahu label pencemaran dan menggunakan shrinkage. Ini kelebihan maklumat, bukan algoritma produksi. Tiada drift atau bias rig sepunya.
- [Precision](data/precision.csv) — 15 impulse 32768 sampel, float32 SOS berbanding response analitik float64, −5 dB setiap filter secara berasingan pada 44.1/48/96 kHz. Maksimum 0.01299 dB. Termasuk truncation dan FFT. Chromium gagal dilancar kerana binary tiada. Browser, export fizikal, muzik sebenar, latency Android, kajian manusia dan ujian CrinEar sebenar **NOT EXECUTED**.
