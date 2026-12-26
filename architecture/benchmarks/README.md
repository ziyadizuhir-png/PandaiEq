# Reproduksi

Gunakan checkout penuh. Dari architecture/, Python 3.12.16 Linux x86_64 AMD EPYC 9V45, NumPy 2.3.5, SciPy 1.17.0, Playwright 1.62.0 mengikut ../research/code/requirements.txt. Node 24.24.0 tanpa pakej tambahan. Tiada muzik atau FR sumber disertakan.

1. Ambil fail sah dalam ../research/data/public_sources.csv mengikut URL terkunci dan simpan 0.csv hingga 12.csv di satu folder. Jalankan `OPENBLAS_NUM_THREADS=1 PUBLIC_DIR=/path/to/mirror python benchmarks/replay.py`. Hash mesti tepat. Scratch terpencil. Parameter asal, seed NumPy 261226 bagi simulasi sahaja. Banding baseline rtol 1e-5 atol 1e-7 kecuali seconds. SVG dibanding byte. dense.csv mengandungi residual 20k bertanda, WRMS, max dua rantau, status dan triage. Gunakan versi sama untuk ujian regresi.
2. `node tests/core.mjs` menjana Synthetic-v1.txt. R sintetik slope −1 dan LS +3 pada 105 Hz. Delta [0.2,2,1,−1,0.5,1] mengikut definisi 48 kHz. Ujian JSON kecil hanya serialisasi fixture. Tiada fitting hardware. 
3. Checkout [squiglink/lab](https://github.com/squiglink/lab/tree/9ff842c539b058cc726207b689c904c9efff75fd) pada SHA dalam pautan. `node tests/squig.mjs /path/to/lab`. Hash fail selepas trimEnd + LF disemak sebelum mengekstrak tsvParse dan interp. Jangan jalankan kod import pengguna. Tiada pemindahan data ke Squiglink. Banding raw sebelum normalization.
4. `python -m playwright install chromium` pada hos yang menyokongnya, kemudian `python tests/browser.py`. Ujian ini belum menghasilkan bacaan. Banding model Node dengan produk magnitude node dan FFT impulse 65536 sampel. Ulang dengan adapter sebenar dan loopback sebelum membuka gate.
5. `python tests/check.py` untuk integriti dokumen. Masa ujian Python tidak boleh ditafsir sebagai prestasi browser. Ujian deterministik melainkan dinyatakan. Keputusan terhad kepada fixture dalam kod.

6. `node tests/portable.mjs` menjalankan fixture sintetik dua kumpulan layak dan satu seeded. Expected θ=[0.2,2,0.5,−0.5,0,0]. Semak algebra target pada grid internal termasuk titik sentinel akhir, serialisasi subset, rejection apabila rig, anchor, versi, theta atau total berubah dan pengasingan C. Ini bukan serializer TargetBundle penuh atau bukti transfer manusia.

7. `node tests/bundle.mjs` selepas core. Fixture kedua menormalkan R pada 1 kHz, menggunakan grid TXT dan delta yang sama. Ujian roundtrip JSON TargetBundle sintetik terhad serta tujuh negative cases. Validator ini sengaja hanya menerima vektor tetap. Ia bukan validator input bebas.
