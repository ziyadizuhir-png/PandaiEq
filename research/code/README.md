# Reproduksi dari research/

Gunakan checkout sementara kerana skrip menulis semula CSV dan plot. Python Linux dan CPU direkodkan dalam data/environment.txt. Pasang dependency daripada requirements.txt dalam virtual environment. Chromium hanya diperlukan untuk ujian pilihan.

```bash
python -m venv .venv
. .venv/bin/activate
python -m pip install -r code/requirements.txt
export OPENBLAS_NUM_THREADS=1
python code/run.py
python code/public.py
```

Pilihan offline untuk benchmark awam — letakkan 0.csv hingga 12.csv mengikut public_sources.csv dalam direktori berasingan dan jalankan `PUBLIC_DIR=/path/to/files python code/public.py`. Untuk lima fail terhad lihat [manifest](../data/README.md) dan jalankan `python code/run.py /path/to/authorized/files`. public.py dan browser.py mengimport run.py, jadi eksperimen sintetik dijalankan semula. Timing dan perubahan kecil numerik bergantung kepada BLAS, CPU dan versi. Seed NumPy 261226 untuk learning kemudian segments. Solver deterministik dengan satu permulaan.

Ujian browser tambahan **belum dijalankan dengan jayanya**. Pasang dengan `python -m playwright install chromium`, kemudian `python code/browser.py`. Semak browser.csv pada semua Fs dan Q terhadap reference. Ujian ini tidak memerlukan playback fizikal. Banding export hardware secara berasingan.

Semak `python code/check.py` untuk konsistensi snapshot penuh. Keputusan terbitan terhad kekal dalam checkout jika input pilihan tidak diberikan.
