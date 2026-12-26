# WP02–03 · Pemilihan rujukan IEM

**Keputusan sementara** — pilih mengikut provenance. Jika rig tidak diketahui, aktifkan simulasi sahaja. Bezakan target raw yang memasukkan transfer telinga dengan graf compensated yang sudah menolak baseline. Sifar pada graf kedua bergantung pada rujukannya. Free field menetapkan arah sumber. Diffuse field mempuratakan tenaga arah. Kedua-duanya memerlukan model telinga.

|Calon|Asal dan tujuan|Syarat penggunaan|
|---|---|---|
|JM-1 DF|[Penjelasan Headphones.com](https://headphones.com/blogs/reviews/crinear-reference-we-have-arrived) mengaitkannya dengan Joel Merrifield dan anggaran DF lebih menyerupai purata manusia daripada DF asal 5128|kunci versi, rig, tilt dan shelf|
|Headphones.com IEM DF|[Perubahan kalibrasi kanal](https://forum.headphones.com/t/crinear-reference-measurements-official-discussion/27081) boleh mengubah tafsiran 9 kHz|jangan pindah compensation antara paparan|
|IEF Neutral 2020|[Crinacle](https://crinacle.com/2020/10/05/in-ear-fidelitys-iem-neutral-target-gets-an-update-database-updates/) mengubah 2–6 kHz, sekitar +8 dB di 3 kHz relatif 800 Hz mengikut pendapat sendiri|jangan anggap sama dengan revisi lain atau fail 5128|
|Harman IE|[Har2019](https://aes.org/publications/elibrary-page/22696.pdf) versi terjemahan Type 4.3 dalam kajian. Fail AutoEq 2019 hanya comparator berasingan|uji versi rig yang betul, jangan guna AE|
|SoundGuys, DFMod, DF asal|kawalan kajian AES yang membezakan preference daripada DF fizikal|tiada data digital sepadan untuk fit silang|
|CrinEar Reference|[produk dan matlamat](14_CrinEar_Reference_Investigation.md)|asingkan unit daripada niat pereka|

## Perbandingan yang benar-benar dikira

Dua eksport berlabel JM-1 DF dan Headphones.com IEM DF, masing-masing −0.8 dB/oct dan B105 +3 dB. Hash [tersedia](data/inputs.csv). Anggap transformasi sama hanya untuk analisis sensitiviti. Tiada penyingkiran shelf secara tekaan. Normalisasi interpolasi log pada 1 kHz, tanpa smoothing tambahan. Nilai HP tolak JM dalam dB daripada [CSV](data/references.csv).

|Hz|Purata|RMS|Maks mutlak|
|---|---:|---:|---:|
|20–105|0.219|0.222|0.295|
|105–500|0.234|0.243|0.343|
|500–1500|−0.100|0.144|0.267|
|1500–4000|0.184|0.420|0.897|
|4000–8000|−0.248|0.773|2.006|
|8000–20000|−0.376|2.063|3.758|

Perbezaan di pinna gain lebih kecil daripada upper treble dalam fail ini. Purata menyembunyikan pembatalan tanda. [Enam control](data/six.csv) menganggar beza melalui slope delta −0.352 dan gain −1.51, −0.50, +0.22, +0.90, +1.33 dB mengikut urutan UI. WRMS 0.424, maksimum 3.547 dB. Sepuluh peak bebas memberi 0.047 dan 0.743 dB. Fit ini mengukur fleksibiliti, bukan pemadanan perceptual. Slope hasil fit turut menyerap kesan bentuk tempatan. Tiada anggaran varians reseat atau pengesahan versi asal. Dua fail ini jelas tidak identik, kesetaraan pendengaran belum diputuskan.

## Rantaian ukuran

[IEC 60318-4](https://webstore.iec.ch/en/publication/1445) menetapkan skop 100 Hz–10 kHz bagi simulasi occluded ear. Label 711 sahaja tidak menjamin pematuhan atau padanan dengan [5128](https://www.hbkworld.com/en/knowledge/resource-center/articles/high-frequency-hats). Dalam [AES §2](https://aes.org/publications/elibrary-page/22696.pdf) terjemahan menggunakan perbezaan fixture dan membincangkan variasi seal. Menambah offset sama kepada semua IEM mengabaikan interaksi impedans sumber dan beban.

Cadangan makmal — ukur L/R berasingan, beberapa unit setiap model, sekurang-kurangnya tiga reseat sebagai pilot, log tip, depth, seal, ANC, firmware, voltan dan impedans sumber. Bezakan leakage LF daripada tuning dengan ulang seal. Simpan raw, median dan MAD mengikut frekuensi. Banding normalisasi 1 kHz dengan median 500–1500 Hz untuk mengesan notch pada anchor. Uji tanpa smoothing dan Gaussian pada log f. Untuk terjemahan rig, ukur unit berpasangan dan ramal model tertinggal. Tolak pemetaan apabila selang ramalan lebih besar daripada perubahan yang ingin diuji. Tiada klaim pemulihan tekanan gegendang individu.

DF ber-tilt mudah diaudit dan diulang. Inspirasi CrinEar menambah satu pemboleh ubah LF. Hybrid purata tanpa rig sepadan merosakkan tafsiran. Individualized reference memerlukan pengukuran atau sesi tambahan dan pemisahan calibration. Dahulukan dua calon pertama sebagai eksperimen. Kekalkan profil peranti jika transfer gagal. Kos filter setiap strategi mesti dinilai pada residual akhir yang sama.
