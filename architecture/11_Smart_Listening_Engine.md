# Smart Listening · baseline tempatan

Decode PCM asal ke sample rate dikenal pasti. Worker menerima chunk stereo, menyimpan overlap 3072, STFT Hann periodic 4096 hop 1024. Jumlah kuasa L dan R, elak pembatalan mono. Gunakan one-sided power dengan faktor 2 kecuali DC/Nyquist, buang DC dan bin di luar liputan digital. Puratakan kuasa atas frame lengkap. Ini pembetulan berbanding run.py yang menggunakan default padding SciPy dan endpoint interpolation. Cache pipeline hash berasingan.

Calon bermula setiap 1 s, panjang penuh 6,12,20 s. 6 untuk perubahan segera, 12 default pilot, 20 untuk konteks dan fatigue. Tiada pemenang empirikal. Untuk setiap calon tolak NaN, fail pendek, peak ≥1 atau total power sifar. Tanda crest berlebihan atau seam buruk untuk review. pᵢ=Pᵢ/ΣP, hᵢ=FqB−FqA pada bin sebenar tanpa comparison gain. E=Σpᵢhᵢ². μ=Σpᵢhᵢ. V=√max(0,Σpᵢ(hᵢ−μ)²). Ini stabil apabila h hampir malar. V tidak berubah jika ditambah pemalar. E=V²+μ². Sumber sempit boleh memberi E besar dan V kecil. Tiada model masking penuh.

## Ranking v1

Gunakan kawasan laporan 09, tambah band perbandingan di luar region. Untuk tilt/final perlukan kuasa bawah dan atas 1 kHz. Untuk calibration perlukan tiga interval ±1/12 octave sekitar L,T,H, potong di titik tengah log jika overlap. Dip hanya review, tiada boost. Gate pilot setiap region sekurang-kurangnya 1% kuasa calon, sekurang-kurangnya separuh subwindow 1 s mempunyai signal, V>0. Jika gagal, manual. Jangan meneka vokal. Label “tenaga sekitar 2 kHz, semak suara”. Pada final tambah semakan beberapa lagu berbeza.

Susun mengikut median V subwindow menurun supaya satu transient tidak mendominasi, kemudian V keseluruhan, seam RMS beza 20 ms awal/akhir ternormalisasi menaik, onset paling awal. Pulangkan sehingga tiga calon tidak bertindih per lagu dengan alasan dan coverage. Tiada auto pindah ketika loop terkunci. Lock startFrame/endExclusive, fade, speed, playhead, gain pair dan hash stimulus sepanjang trial. Edit mencipta trial baharu dengan interval sama. Manual sentiasa tersedia termasuk jika scoring gagal. Gunakan BS.1770 untuk comparison setelah render, bukan sebagai skor V.

Cache mengikut track hash, decoder, Fs, pipeline, duration, response pair dan mask. Simpan statistik kuasa per saat dalam RAM, bukan lagu di IndexedDB. Untuk 300 s ×2049 bin float32 sekitar 2.46 MB mono agregat. Batalkan antara chunk. N4 hanya noise. Banding manual, random, E dan V pada lagu sah, artist holdout dan annotation vokal sebelum menambah model masking atau ML.
