# Model matematik normatif v1

Hz positif, response dB magnitude, Float64. Simpan log₂ f untuk interpolasi linear dB. A(y)=y−y(1000). Untuk linked L/R gunakan satu offset bersama daripada min dB kedua-dua channel pada 1 kHz, kekalkan ketakseimbangan dalam rekod. Reference mono dinormalisasi berasingan. Raw offset yang tidak diketahui bukan SPL. Anchor tidak boleh berada di luar coverage atau dalam gap. Jangan normalize semula setiap control.

x=log₂(f/1000). R̂=A(R), M̂=A(M), z=(t−t₀,b,w,v,c,a). Setiap gain ialah filter tambahan relatif reference yang dibekukan. P=z₀x+ΣBⱼ(f,zⱼ), B ialah magnitude digital sebenar pada design Fs 48000, bukan z kali respons 1 dB. T=R̂+P. D=T−M̂+C di domain layak. Pada edit state penuh menggantikan z. θ hanya initializer. Target tersimpan yang telah ditambah P tidak menerima P lagi. Untuk paparan anchor 0, hantar T−T(1000) dan rekod offset T(1000) untuk restore. Format sintetik standalone dalam ujian menggunakan T tanpa shift.

Jika pengguna mengganti gain shelf asal dengan gain mutlak g, gunakan B(g)−B(g₀) pada konvensyen yang diketahui, bukan B(g−g₀) secara umum. MVP hanya menawarkan delta tambahan. Untuk g=0 semua B sifar. R̂=M̂, t=t₀, U=C=0 memberi D=0 tepat dan bypass tanpa filter. Perubahan pivot hanya menambah pemalar. Simpan ideal pada 20–20000 Hz dan band sah secara berasingan. Kurangkan coverage jika Nyquist rendah, jangan reka sampel.

Uncertainty. Bagi transform linear L termasuk alignment, Σout=LΣinLᵀ. Var(R−M)=VarR+VarM−2Cov(R,M). Jika covariance tidak diketahui lapor bound SD≤σR+σM jika kedua-dua SD diketahui. Untuk dispersion reseat lapor MAD mentah jika taburan tidak diketahui. Jangan tukar MAD menjadi kebarangkalian. C mempunyai mask repeatability sendiri, P mempunyai dispersion antara device. Jangan campur dengan confidence measurement. Jika tiada uncertainty kuantitatif, nyatakan unknown dan hadkan kepada pilot manual yang telah disemak.

Fs reka bentuk mengunci bentuk target rentas peranti. Fs actual menentukan pekali PEQ. Memindah ke Fs lain memerlukan refit, pengiraan semula headroom dan audition. Profil versi lama read-only sehingga rebase eksplisit.
