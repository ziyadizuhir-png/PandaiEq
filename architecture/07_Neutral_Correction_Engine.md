# Candidate reference correction

D0=R̂−M̂. Kekal sebagai array, tiada peruntukan band. Untuk linked stereo gunakan purata dB dua channel yang sah selepas alignment bersama, lapor residual kedua-duanya. Jika perbezaan kanal tidak dijelaskan, tahan linked fit sehingga disemak. Independent memerlukan profil destination yang menyokong channel routing.

Bina tiga mask. **Eligible** meliputi intersection input yang diketahui, seal baik, transform lengkap, tiada gap, dalam skop rig, f<8 kHz untuk auto pilot. **Review** untuk data treble diketahui tetapi tidak cukup yakin. **Missing** untuk kawasan luar coverage. D0 kekal missing di luar support. Pengguna boleh mencuba Air sebagai perubahan manual P pada domain digital, dengan amaran ketidakpastian. Jangan mendakwa kawasan itu telah diukur.

V1 pilot menggunakan weight biner bagi eligibility. Jika SD sah tersedia untuk semua titik, pilihan eksperimen w=1/(σ²+1 dB²) dinormal ke min aritmetik 1 pada set layak. Floor 1 dB ialah hyperparameter untuk sensitivity sweep. Masked band tidak boleh menarik fit kepada FR rekaan. Untuk menahan spill guna penalti berasingan F−P menuju sifar di kawasan tidak diukur dengan weight pilot 0.15. Laporkan spill secara berasingan. Tiada titik sah → noFit.

Dip tempatan yang ditanda cancellation, tidak berulang atau tidak diketahui sebabnya tidak boleh menerima boost correction. Cadangan detektor review jika median dua bahu ±1/6 octave melebihi pusat ≥6 dB. Sebarang dip yang memerlukan boost khusus perlu pengesahan repeatability, tiada boost khusus automatik dalam pilot. Uji Fq−P≤0 di mask larangan termasuk overlap. Jika gagal, tolak fit atau guna bypass. P tidak boleh digunakan untuk menyembunyikan correction. Batas ini ialah polisi konservatif sementara, bukan klasifikasi klinikal.
