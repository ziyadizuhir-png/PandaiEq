# Spesifikasi DSP · calon penyelidikan

Semua had dan parameter reka bentuk di sini bersifat sementara kecuali had produk 10 band. [Kod](code/run.py) melaksanakan subset eksperimen. Asas formula [Audio EQ Cookbook](https://www.w3.org/TR/audio-eq-cookbook/) dan [Web Audio](https://www.w3.org/TR/webaudio-1.0/#BiquadFilterNode).

## Model dan invariants

Gunakan dB, Hz dan kadar sampel sebenar. Letakkan x=log₂(f/1000). Jika R mengandungi slope t₀ dan shelf tersimpan, D=R−M+(t−t₀)x+ΣUⱼ+C. R dan M ialah raw rujukan dan ukuran pada rig sama selepas alignment yang direkod. C ialah residual peranti selepas correction asas. Uⱼ ialah perubahan daripada keadaan tersimpan, termasuk bass. Jika reference tanpa slope, t₀=0. Jika metadata tidak pasti, jangan mengagak. Unit test R=M, t=t₀, C=U=0 mesti memberi identity. Memindah pivot dari p ke q menambah pemalar t log₂(p/q), yang mempengaruhi headroom walaupun bentuk selepas matching kekal sama.

|Input|Bentuk awal|Julat UI eksperimen|
|---|---|---|
|Master Tilt|garis log pivot 1 kHz|−2…0 langkah 0.1 dB/oct|
|Bass|LS 105 Hz S=1|−6…+12 dB|
|Warmth|PK 300 Hz Q=0.8|±3 dB|
|Vocals|PK 2 kHz Q=0.8|±4 dB|
|Clarity|PK 5 kHz Q=1|±4 dB|
|Air|HS 10 kHz S=1|±4 dB|

Langkah gain 0.5 dB untuk pilot. Jangan janjikan semua kombinasi boleh dieksport. Pada −2, tilt sahaja memerlukan +11.29 dB di 20 Hz relatif pivot. Bina semula daripada lapisan asal bagi setiap edit. Jangan orthogonalize slider secara automatik. Projection mengukur redundancy tetapi boleh menghasilkan lobus lawan arah yang sukar diterangkan.

## Persamaan

Untuk z pada unit circle, H(z)=∏(b₀+b₁z⁻¹+b₂z⁻²)/(a₀+a₁z⁻¹+a₂z⁻²). Bahagi semua pekali dengan a₀. Magnitude cascade ialah jumlah 20 log₁₀|Hᵢ|, phase ialah jumlah phase unwrapped, group delay dalam saat ialah −dφ/d(2πf). Hitung pole daripada akar denominator selepas pembundaran. Semak setiap seksyen, termasuk state peralihan.

A=10^(g/40), ω=2πFc/Fs, c=cos ω. Untuk PK, α=sin ω/(2Q), b=(1+αA,−2c,1−αA), a=(1+α/A,−2c,1−α/A). Untuk shelf, α=sin ω · √((A+1/A)(1/S−1)+2)/2. Dengan u=A+1, v=A−1, d=2√A · α, s=+1 untuk LS atau −1 untuk HS,

- b=A(u−svc+d, 2s(v−suc), u−svc−d)
- a=(u+svc+d, −2s(v+suc), u+svc−d)

Native shelf menggunakan bentuk S=1. Q node tidak mengawal slope shelf. Dalam konvensyen α=sin ω/(2Q), S=1 memberi Q=1/√2. Semak definisi di destinasi. Jangan salin nombor Q secara literal.

## Fit WP09

Grid 241 titik log 20–20000 Hz pada Fs 48 kHz. Objective ujian J=Σwᵢ(Fᵢ−Dᵢ)²+0.025²Σgⱼ². WRMS=√(Σwᵢeᵢ²/Σwᵢ). Berat 1 di bawah 8 kHz dan 0.15 selebihnya ialah stress test pilihan penyelidik. Ia tidak mewakili variance terukur. Smoothing menggunakan Gaussian σ=2 bin, kira-kira 0.083 octave. Basis overlap menggunakan response +1 dB dan slope +1, proxy density f/(f+229) pada grid log. Tiada inferens JND. Semak max pada grid dan peak serta phase pada 4097 titik. Overshoot antara titik masih mungkin.

```text
validate rig, transforms, device bounds, sample rate
calculate D from immutable source layers
select normalized projections from 55 centres × 4 widths
refit all linear gains with bounds after each addition
optimize log Fc, gain, log Q jointly
quantize and recompute response, pole radius, gain and calibration delta
return best feasible fit or retain previous safe state with warning
```

Kod menggunakan 20–18000 Hz, −12…+3 dB, Q 0.3–10, peak sahaja. Bank awal 25–16000 Hz, Q 0.45/1/3/7. Kekangan hardware mesti dibaca mengikut profil. TRF bounded nonlinear least squares dan L-BFGS-B diuji dengan init sama. Status TRF 0 menandakan had nfev, positif ialah termination criterion. Semak status bersama residual. LM memerlukan reparameterization bagi bounds. SQP berguna bagi ketaksamaan headroom tetapi gradient maksimum boleh tidak licin. Differential evolution memerlukan banyak evaluasi. Uji multi-start TRF dan hybrid global→local secara offline dengan bajet masa sama sebelum memilih. Tiada keputusan empirikal untuk alternatif tersebut.

Calon produksi menambah penalti boost dalam dip tidak stabil, Q tinggi dan λΣcᵢ[(F_on−F_off)−C]². Dapatkan c daripada repeatability dan music validation. Banding dengan weighting tempatan yang telah diuji. Beri keutamaan kepada fit dengan residual tempatan kecil apabila WRMS serupa. Gate percubaan WRMS ≤0.5 dan maks ≤2 dB di bawah 8 kHz hanya untuk triage jurutera. Laporkan kawasan atas berasingan. Kalibrasi semula gate melalui ABX, toleransi pengguna dan variance reseat. Gagal gate bermaksud papar residual dan tawarkan rollback.

## WP07 · Residual peribadi

Sweep untuk lokasi kasar, tone diskret untuk bracketing, warble untuk mengurangkan pergantungan pada satu titik, narrowband pink noise untuk band terhingga, muzik untuk keputusan akhir. Semuanya dipengaruhi loudness dan hearing. Ukur selepas baseline correction dan sebelum control, kemudian uji semula dengan control akhir. Banding urutan terbalik secara counterbalanced. Jangan masukkan peak yang telah dibuang baseline dua kali.

Catat bahu bawah L, pusat T, bahu atas H pada paksi log. Anggap √(LH) sebagai semakan T dan T/(H−L) sebagai seed Q apabila bahu mewakili separuh gain. Sahkan melalui response digital sebenar. Ulang arah naik/turun, kiri/kanan dan reseat. Mulakan pada 0 dB, banding cut kecil berperingkat dengan bypass tersembunyi dan benarkan setiap notch dimatikan. Jika lokasi tidak berulang, tanda dip dalam, seal berubah atau muzik tidak mengesahkan, guna C=0. Jangan boost cancellation. Simpan median pusat log dan dispersion, bukan diagnosis sensitiviti. Tukar tip, ANC, firmware atau fit membatalkan confidence.

## WP08 · Ranking

Pada STFT Hann 4096 hop 1024, p ialah kuasa purata bin ternormalisasi. Untuk perubahan dB h, baseline E=Σp h² dan contrast V=√(E−(Σp h)²). V menyingkirkan komponen gain seragam pada anggaran tertib pertama. Ia tidak memodelkan masking atau BS.1770. Gunakan h sebenar selepas fit untuk ranking produksi. Untuk peak, minta liputan pusat dan kedua-dua bahu. Untuk final, gabung variasi timbre dan liputan semua band. Singkir senyap, clipping dan seam buruk, turunkan skor jika transient tunggal mendominasi. Pilih petikan pelbagai dengan overlap minimum. Kekalkan loop, playhead dan crossfade sama merentas A/B. Beri manual override atau mesej bahan tidak cukup. Uji durasi 6/12/20 s. Tiada auto-switch semasa menilai.

## WP10 · Pemindahan

Model cadangan zᵤᵢₛ=θᵤ+bᵢ+δᵤᵢ+εᵤᵢₛ dalam enam koordinat relatif kepada anchor yang sama. θ ialah preference bersama, b ialah bias device/rig, δ interaksi telinga dan IEM, ε sesi. Dengan satu pengguna dan satu unit setiap model komponen berkenaan tidak dikenal pasti secara bebas. Jangan belajar daripada PEQ akhir. Mulakan pada zero delta, kelompokkan sesi mengikut device, guna median robust atau shrinkage mengikut variance test-retest. Hadkan berat device yang kerap digunakan. Kuarantin outlier untuk semakan. Bekukan snapshot ketika drift dan banding sesi lama/baharu. Model hierarchical memerlukan prior yang diuji dan data silang. Hanya aktifkan apabila holdout mengatasi neutral dan pengguna menerima cadangan.
