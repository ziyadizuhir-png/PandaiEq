# Pandai EQ · indeks penyelidikan

26 Disember 2026 · [Arahan induk](../ASTRA_RESEARCH_PROMPT.md) dan [README asal](../README.md) pada 64931b8. **Status keseluruhan PARTIAL**. Penomboran Astra digunakan. Semua WP mempunyai hasil atau protokol. Tiada validasi manusia, produk siap atau kelulusan klinikal.

## Laporan

1. [Ringkasan keputusan](01_Executive_Summary.md)
2. [Semakan literatur](02_Literature_Review.md)
3. [Matriks bukti](03_Evidence_Matrix.csv)
4. [Audit GitHub dan GitLab](04_Open_Source_Audit.md)
5. [Persamaan, control dan solver](05_DSP_Technical_Specification.md)
6. [Pelan eksperimen](06_Experimental_Validation_Plan.md)
7. [Hasil dan plot](07_Experimental_Results.md)
8. [Seni bina](08_Software_Architecture.md)
9. [Keselamatan, risiko dan jurang](09_Risk_and_Research_Gaps.md)
10. [Pelan induk separa sah](10_Pandai_EQ_Master_Plan_Validated.md)
11. [Bibliografi](11_References.md)
12. [Daftar keputusan](12_Decision_Register.csv)
13. [Perbandingan rujukan](13_IEM_Reference_Comparative_Study.md)
14. [CrinEar Reference](14_CrinEar_Reference_Investigation.md)
15. [Protokol naturalness](15_Naturalness_Validation_Protocol.md)

[Reproduksi dan dependency](code/README.md) · [Data dan hak akses](data/README.md) · [Log carian](data/search.csv). Jalankan run.py untuk simulasi, public.py untuk benchmark 12 trace. Jangan gunakan output sebagai preset.

## Completion ledger

COMPLETED merujuk hanya kepada kerja khusus di kolum kedua. Setiap WP kekal PARTIAL sehingga item terbuka selesai. BLOCKED bermakna input atau runtime yang diperlukan belum tersedia. NOT EXECUTED merujuk kepada eksperimen yang belum dibuat.

|WP Astra / README|COMPLETED|Baki|
|---|---|---|
|01 / 01|semakan loudness, masking dan ERB|NOT EXECUTED JND, adaptation dan fatigue|
|02 / 02|banding dua fail dan sensitivity|BLOCKED paired rig, varian dan reseat|
|03 / 15|identiti, niat, review serta protokol|BLOCKED raw CrinEar, IEF sepadan dan pengesahan tarikh primer|
|04 / 03|fit slope 1–10 peak terpilih|NOT EXECUTED optimum perceptual|
|05 / 04|sembilan kombinasi Warmth, enam basis|NOT EXECUTED validity label dan langkah|
|06 / 05|overlap, pole, delay, headroom dan rounding|NOT EXECUTED transient hardware|
|07 / 06|simulasi notch bersama|NOT EXECUTED repeatability telinga|
|08 / 07|ranking noise STFT|NOT EXECUTED muzik sah, vokal dan ML|
|09 / 08|12 trace awam, tiga trace terhad, solver dan bajet|NOT EXECUTED global search, generalisasi reseat|
|10 / 09|Monte Carlo bagi empat estimator|NOT EXECUTED holdout manusia dan drift|
|11 / 10|protokol, kuasa contoh dan analisis|NOT EXECUTED pengambilan peserta|
|12 / 11|audit statik sembilan repo GitHub dan satu GitLab|PARTIAL REW, APO, rePhase, WASM, dependency dan ujian upstream|
|13 / 12|reka bentuk dan precision SOS|BLOCKED Chromium tempatan. NOT EXECUTED Android dan export hardware|
|14 / 13|analisis gain dan prosedur stop|NOT EXECUTED dos SPL dan meter true peak disahkan|
|15 / 14|pelan UI satu halaman dan ujian pemula|NOT EXECUTED usability dan TalkBack|

Semakan skeptikal dalaman selesai. Replikasi bebas, systematic review dan kajian pengguna berada di luar hasil yang telah diperoleh.
