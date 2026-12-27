# WP17 · Berapa banyak kawalan yang berguna?
**Keputusan sementara untuk pemilik** — Kekalkan enam pilot-v1. Ubah cara menilai dan menyimpan hasil. Paparkan semua kawalan, cadangkan urutan luas dahulu, kemudian uji hasil secara buta dengan pilihan seri. Body ialah pencabar ketujuh paling relevan. Jangan aktifkan Brilliance global atau rebase profil. Tiada bukti manusia tentang bilangan minimum bagi pemilik ini.

- [Kaedah dan kriteria](protocol.md) · [Bukti dan kaedah alternatif](evidence.md) · [Matriks sumber](Evidence_Matrix.csv)
- [Analisis dan keputusan](findings.md) · [Graf](results.svg) · [Protokol telefon](owner.md) · [Pilihan seni bina dan handoff](handoff.md)
- Definisi dan contoh setting [models.json](models.json), carian [search.csv](search.csv), [ringkasan sasaran](summary.csv), [Jacobian](independence.csv), [residual unik](unique.csv), [nonlinear](nonlinear.csv), [ujian PEQ](peq.csv), [langkah](step.csv), [sensitiviti](sensitivity.csv), [pembelajaran](learning.csv), [perbandingan sepadan](matched.csv), [discovery](discovery.csv), [menu](menu.csv), [adaptif](adaptive.csv), [STFT](smart.json), [resolusi](resolution.csv).
- Terhad kepada research/control_optimization, berasaskan PR #7 pada 15e4ad68722a50779a165c6b0d8f607650b93e47. Tiada perubahan produk, audio atau data pengguna.

![Respons, korelasi, singular values, taburan residual dan pembelajaran](results.svg)

## Reproduksi
Dari root, Node 24.24.0, Python 3.12, NumPy 2.3.5, SciPy 1.17.0, matplotlib 3.10.8. Semak kebenaran data tempatan dahulu. Guna cache peribadi kosong atau simpan fail bernombor di situ. Run pertama memilih URL AutoEq pada commit 7ae0f56d53074872b028649617a22bbb4232feb7 daripada ../data/public_sources.csv (0 Harman 2019, 1–12 oratory1990), 13–15 ganti 2019 dengan 2016, 2017-1, 2017-2. Larian ini memperoleh bytes melalui GitHub connector, SHA-256 disemak bagi semua 16 termasuk [hash tambahan](hashes). Laluan muat turun urllib tidak diuji di rangkaian ini. Jangan commit cache atau anggap hak edaran. Tiada fail muzik diperlukan.

~~~sh
npm test && npm run build
node research/cross_rig/tests/check.ts && python -B research/cross_rig/tests/qa.py
cd research/control_optimization
export OPENBLAS_NUM_THREADS=1
cache=$(mktemp -d)
python explore.py "$cache"
node peq.mjs "$cache"
node check.mjs
python challenge.py "$cache"
python audit.py "$cache"
~~~

explore, challenge dan audit mengimport run.py yang menjana semula jadual asas termasuk scores.csv terperinci tempatan. Ringkasan local/relaxed ada dalam summary.csv. Jangan campur semula split. Seed 1701/1702, 190/19, 77/780+i, 793 dalam skrip. Masa berubah mengikut sistem. Lulus 22/22 Node, build, WP16 122 setting dan QA Python, semakan basis dan pivot, 288 baris PEQ dengan pole, preamp dan bilangan filter diperiksa. Tiada ujian baru browser, telefon, fatigue, audio sebenar atau pendengaran. Tarikh pelan bukan pendaftaran awal bebas. Tiada inferens statistik terhadap pemilik.
