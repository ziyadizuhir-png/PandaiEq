# Personal Preference Target · fungsi teras

Pengguna memiliki dua hasil berbeza. **Target** ialah respons penuh untuk anchor sah, boleh disunting, dibanding, diimport, dibackup dan dieksport walaupun experimental jika hak membenarkan. **Preset** ialah realisasi untuk satu IEM dan destinasi. Tiada averaging filter atau FR selepas calibration.

## Estimand dan unit

zᵤᵢₛ=θᵤ+bᵢ+δᵤᵢ+εᵤᵢₛ dalam basis v1, koordinat pertama dB/oct, lima berikut dB. Menambah v pada θ dan menolak v daripada semua b memberi pemerhatian sama. b dan δ turut bercampur dalam seorang pengguna. Oleh itu θ ialah ringkasan bersyarat pada anchor dan sampel device, bukan HRTF sebenar. Gunakan enam koordinat untuk editing, P(f) untuk memeriksa kesan nonlinear dan T(f) untuk portability. Jangan kira RMS merentas unit bercampur sebagai ralat akustik. N5 merupakan simulasi tanpa unit seragam dunia sebenar.

## Eligibility dan aggregation

1. Consent eksplisit per sesi. Rekod z penuh akhir sahaja selepas audition Fq, hash control, state asal, fit, residual, keputusan A/B dan sama ada seeded. Tolak batal, stale, metadata tidak lengkap, fit gagal, review unresolved, hearing discomfort dan session dipengaruhi preset automatik untuk latihan utama. Rekod sebab. Jangan gunakan C atau PEQ sebagai features. Jika C aktif tag strata dan banding analisis tanpa C.
2. Kelompokkan mengikut exact reference revision, rig, basis, alignment dan mode. Dalam setiap deviceGroup (model dan mod yang sama, unit sebagai subrekod), collapse sesi berulang kepada median koordinat. Setiap group satu undi. Nilai arah, MAD, perbezaan antara hari dan sensitivity leave-one-device-out. Single group kekal personal draft. Label multi-device hanya jika device berlainan menyumbang. Tiada bilangan menjamin reliability.
3. Baseline mean dan median koordinat. Median dipilih untuk draft robust kerana N5, walaupun mean menang dalam keadaan bersih. Untuk weighted pilot, tetapkan wᵢⱼ=1/(sᵢⱼ²+τⱼ²) dengan s dispersion test-retest, τ floor daripada pilot held-out dalam unit sama. Jika tiada variance guna equal weights dan flag unknown. Shrink ke zero melalui Σwz/(Σw+κ) dengan κ ditune dalam train split. Jangan guna oracle corruption label. Hierarchical hanya selepas data silang membenarkan identifikasi.
4. Kuarantin jika identiti rig, metadata atau sejarah bercanggah. Tanda outlier jika mengecualikan satu device membalik arah kesan melebihi variability antara hari. Minta review, simpan analisis dengan dan tanpa, tiada pembuangan automatik. Jika MAD belum boleh dianggarkan simpan unknown, bukan sifar. Banding snapshot lama dengan sesi bebas baharu merentas masa. Jika drift berterusan, fork revision dan hentikan pooling automatik.
5. θ menghasilkan P(θ) dan T=R̂+P. View raw/compensated dengan anchor jelas dan confidence ordinal per region. Edit membuat child manual z, confidence turun ke unknown, history kekal. Undo memulihkan pointer. Reset memulakan snapshot zero dan menawarkan pemadaman berasingan. Tarik balik consent membina semula daripada data dibenarkan dan menandakan snapshot terjejas stale.

## Menggunakan target pada IEM baru

Import Mbaru → exact compatibility → pilih revision T dengan sedar → D=T−M̂baru → solve ≤10 → triage, headroom, audition → calibration baharu pilihan → compose semula dengan Cbaru → validate, save, export. Auto-fit yang diminta pengguna berbeza daripada auto-apply tanpa pilihan. Feature gate autoApply=false. Hanya buka melalui perubahan schema dan keputusan selepas holdout peranti serta masa, superiority preference berbanding zero dan tuning individu yang munasabah, tanpa kemerosotan naturalness melebihi margin pradaftar. Jangan latih menggunakan undi holdout atau loop seeded yang sama. Profil setiap IEM berfungsi walaupun learning dimatikan.
