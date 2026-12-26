# Pandai EQ · WP16 · 27 Disember 2026

**Keputusan untuk Functional MVP** — Simpan ukuran dan correction dalam environment asal. Satu My Sound boleh menyimpan enam nilai kawalan dan menghasilkan graf khusus bagi setiap anchor yang diperiksa. Jangan tukar raw FR secara automatik. Kekalkan calibration tempatan dan strata learning berasingan.

Daripada 18 pasangan model Tier D, mean leave-one-model-out menurunkan median RMS penuh 3.544 kepada 2.014 dB. Apabila diuji pada fail destinasi, tiada satu pun daripada 18 fit mean, 18 beza reference atau 18 hybrid memenuhi triage. Sebaliknya 16 daripada 18 fit menggunakan fail destinasi sendiri dengan preference yang sama memenuhi triage. Ini menguji dua koleksi fail dengan provenance terhad. Kesan rig terasing tidak boleh dianggarkan. Bukti makmal bebas X6 turut menolak andaian satu offset universal. Graf eksperimen boleh disediakan tanpa menunggu penyelesaian translation.

**Baseline** [main e904f16](https://github.com/ziyadizuhir-png/PandaiEq/tree/e904f16a2bce8eff2703854bd4feef6d51bf916d). [Design berasingan](https://github.com/ziyadizuhir-png/PandaiEq/tree/02cc487232252c3b7cc85a1a3a4ce5099d4f7a71/design) untuk konteks, tiada perubahan UI di sini. README, WP01–15, architecture 03–09, 12, 16–17, 19 dan 29 serta implementation README/STATUS memberi baseline. Audit kod menunjukkan fr.ts membezakan family/fixture tetapi tiada pengenalan lengkap operator atau prosedur. registry.ts masih memerlukan review, target.ts menggunakan tilt mutlak serta calibration tidak aktif. optimizer.ts menguji bank quantized. Worker/revision dan snapshot tempatan harus dilanjutkan dengan digest environment. Tiada perubahan core, playback atau hak penerbitan target asal.

## Peta dokumen dan ledger

|Permintaan|Lokasi dan kandungan|Status|
|---|---|---|
|00 indeks, 01 executive summary|Dokumen ini|COMPLETED|
|02 literature, 03 klasifikasi, 04 audit, 05 inventori, 26 references|[Bukti](02_Evidence.md), [matrix](Evidence_Matrix.csv), [manifest](Dataset_Manifest.csv)|COMPLETED audit fail, PARTIAL provenance dan data|
|06 matematik, 07 strategi, 08 protokol, 09 hasil, 10 uncertainty, 11 kawalan|[Eksperimen](09_Experimental_Results.md), [fold](Experiment_Results.csv), data/, figures/, scripts/, tests/|COMPLETED pengiraan proxy, PARTIAL validasi sebenar|
|12 calibration, 13 learning, 14 portability, 15 Squiglink, 16 PEQ, 17 N-of-1|[Handoff](23_Sol_MVP_Implementation_Handoff.md), [90 fit](benchmarks/peq.csv), experiments/|PARTIAL, NOT EXECUTED listening dan deployment|
|18 software, 19 UI, 20 performance, 21 risiko, 22 gates|[Handoff](23_Sol_MVP_Implementation_Handoff.md), [Node](09_Experimental_Results.md), schemas/, reference_implementations/, diagrams/|COMPLETED reka bentuk, NOT EXECUTED mobile|
|23 handoff, 24 readiness, 25 technical specification|[Sol](23_Sol_MVP_Implementation_Handoff.md), [keputusan](Decision_Register.csv), [traceability](Requirements_Traceability_Matrix.csv), model dalam 09|COMPLETED spesifikasi, BLOCKED auto-apply|

## Reproduksi dari root checkout

Node 24.24.0 native TypeScript, CPython 3.12.16, NumPy 2.3.5 dan SciPy 1.17.0. Tiada seed diperlukan. UUID dan masa profil tidak digunakan untuk scoring. Jalankan tanpa python -O. Tetapkan WP16 ke direktori peribadi kosong di luar git. Skrip mengambil fail awam pinned jika tiada cache. Larian asal mengambil bytes melalui GitHub Git blobs dan menyemak Git object ID serta SHA-256. Laluan raw HTTP alternatif dalam skrip menggunakan hash sama, belum diuji dari rangkaian ini. Jangan commit cache. Semak lesen sebelum mengambil semula. Masa berubah jika diulang.

~~~sh
export WP16="$(mktemp -d)"
python -m pip install numpy==2.3.5 scipy==1.17.0
npm test
p=research/cross_rig
python "$p/scripts/run.py"
python "$p/scripts/summary.py"
node "$p/tests/check.ts"
node "$p/experiments/peq.ts" > "$p/benchmarks/peq.csv"
python -B "$p/tests/qa.py"
export SQUIG_DIR="$(mktemp -d)"
for file in config.js equalizer.js; do
  curl -fsSL "https://raw.githubusercontent.com/squiglink/lab/9ff842c539b058cc726207b689c904c9efff75fd/$file" -o "$SQUIG_DIR/$file"
done
node scripts/squig.ts
~~~

Ujian dilaksanakan menggunakan cache disahkan. 9/9 ujian core lulus, parser pinned 4/4 kombinasi, check.ts dan qa.py lulus termasuk fold mutation, data invalid, no extrapolation, stability, headroom sampel, graph consent, mismatch, profile JSON dan plain-text graph only. Tiada typecheck penuh. Tiada manusia atau audio digunakan. TXT/CSV tidak membawa bukti identiti. Jangan naik taraf metadata secara senyap.

## Semakan kritikal dan keputusan pemilik

Pilihan 18 model, proksi dua database, grid, alignment, mask s≤1 dB, Huber, smoothing dan vektor ujian ialah pilihan penyelidik. Tiada endorsement pemilik. Tiada preregistration. Shared preference memperoleh delta serupa secara pembinaan dan B mendapat manfaat kerana menggunakan fail penilaian sebagai input native. Tiada bukti pemindahan persepsi di sini. Data campuran tidak menyokong pembelajaran universal. Mean memperbaiki ringkasan tetapi gagal local gate. Grid kedua tidak mencipta maklumat resolusi baharu. Untuk membatalkan keputusan konservatif ini perlu pasangan Tier A, margin dikunci sebelum holdout, pemeriksaan audio dan sesi pemilik. Pemilik perlu menentukan manfaat minimum dan sama ada mahu draf grafik eksperimen dalam My Sound. Kekalkan P0 dahulu.
