# Sol · keputusan sebelum Phase 9

**Pilih Option B sementara.** Jika bermula hari ini, kekalkan UI enam kawalan tetapi asingkan hasil yang boleh didengar daripada kedudukan slider dan tambah perbandingan buta pilihan. Faedah hybrid belum terbukti. Prestasi I pada bentuk licin tidak mengimbangi condition, uncertainty dan kos migrasi. Body kekal calon eksperimen seterusnya.

|Komponen|A minimum|B seimbang|C keupayaan maksimum|
|---|---|---|---|
|Urutan|Native → reference → enam manual → simpan|Native → broad → semak gangguan berulang → fine → blind → simpan|Native → anchor buta jika serasi → broad → uji C silang → pencarian adaptif → holdout|
|UI|E|E semua kelihatan, panduan optional|F atau I dalam sesi A/B penyelidikan, editor E warisan|
|Representasi|z dengan hash profile|z sumber, P grid terbitan, residual bank dan uncertainty sesi|fungsi spline regularized + taburan, z sebagai editor, basis beku|
|Calibration|C=0 jika tiada validasi|cut setempat berulang selepas broad, fit berpasangan sebelum dan selepas|banding order dan stimulus selepas gates, C kekal tempatan|
|Muzik|manual|STFT V, mask dan manual override|uji multi-resolution dan information gain pada korpus lokal|
|Discovery|MOA|MOA + pilihan seri buta terakhir dan hidden repeat|rating Bayesian finite menu dan paired challenges|
|Transfer|manual dalam domain|satu undi per device, strata, holdout dan consent|hierarchical effects jika crossed design menyokong, abstain jika tidak|
|PEQ|joint ≤10 + preamp|sama + periksa delta fizikal|sama + audit fidelity spline dan konflik C|
|Bukti perlu|test–retest|manfaat hasil buta vs masa|holdout baru, bateri, drift dan migration parity|
|Kos|rendah|rendah–sederhana, tiada rebase|tinggi, versi data, fitting dan model baharu|

## Registry dicadangkan
Semua dimensi ialah calon tonal global dalam strata yang serasi. Keyakinan matematik tinggi pada definisi digital, keyakinan label peribadi belum diuji. Gain selain Tilt relatif, default sifar.

|Nama|Respons|Julat, langkah|Tujuan|Had dan bukti manusia|
|---|---|---|---|---|
|Master Tilt|slope pivot 1 kHz|−2…0, 0.1 dB/oct mutlak, mula −1|imbangan luas|overlap Bass, bukti khusus rendah|
|Bass|LS 105 S1|−6…12, .5 dB|bass asas|seal, bukti sederhana dimensi luas P1|
|Warmth|PK 300 Q.8|±3, .5|low-mid body|uji ablation C, rendah|
|Vocals|PK 2000 Q.8|±4, .5|kehadiran|gitar dan campuran, rendah|
|Clarity|PK 5000 Q1|±4, .5|artikulasi|fricative dan fit, rendah|
|Air|HS 10000 S1|±4, .5|ekor treble|P1 menyokong treble luas, 10k khusus rendah|

E tiada perubahan skema. F eksperimen guna label neutral Mid body (800 Hz, Q1, ±3, .5). G hanya penyelidikan, jangan pindahkan resonance atau paksa boost. Enam baris ×44–48 px = 264–288 px, tujuh 308–336, lapan 352–384 sebelum graph/dock. Ini anggaran, bukan ujian tangan atau skrin. Kekalkan scroll semula jadi, satu skrin dan label tepat. Pilihan guided tidak menyembunyikan kawalan. Jangan tambah advanced drawer sehingga bukti pemilik.

## Kerja minimum, tiada perubahan produk dalam PR ini
1. **Adopt before Phase 9** — src/dsp/optimizer.ts, workers/fit.ts dan listen.ts. Tambah ujian step.csv dan perubahan selepas correction nyata. Kira h=Fq(new)−Fq(previous) daripada dua snapshot sah, simpan domain, bank hash, Fs, residual setempat, status triage dan sebab abstain. Jika bank sama atau centered h numerically zero, paparkan “Tiada perubahan EQ terhasil”. Jangan rekod sebagai penolakan pengguna. Jika perlu, uji secara offline meneruskan refinement selepas early triage untuk sasaran berlainan dan banding latency, gain dan konflik C. Jangan longgar guard atau tambah band.
2. **Adopt before Phase 9** — src/domain/target.ts, environment.ts, storage/profiles.ts. Simpan Six, initial, pilot-v1 dan original hash. Tambah rekod kajian berasingan yang merujuk revisionId, environmentHash, referenceHash, basisVersion, settings, fitHash, clipFrames, calibrationBinding, consent, vote dan uncertainty. P dikira semula dengan fungsi asal. Untuk legacy metadata hilang kekal unknown. Jangan purata PEQ. QR dalaman pilihan untuk diagnosis sahaja. learning.csv menunjukkan ridge boleh menaikkan bias. Semak leave-one-IEM-out sebelum automasi.
3. **Optional selepas gates** — src/ui/main.ts dan audio/comparison.ts. Mode sorok graf, urutan rawak, seri dan hidden repeat. Guna gain perbandingan berasingan. Tahan jika matching, lifecycle, provenance atau output belum diluluskan. src/dsp/calibration-fit.ts kekal paired. Jangan eksport C ke My Sound.
4. **Research only** — F/I memerlukan discriminated union profil baharu, validator bilangan/nama/step dan grid parity, hash baharu, region masks dinamik di dsp/smart-listening.ts, sensitivity UI dan schema projection. F boleh mula Body=0 hanya setelah parity 480 titik lulus. I mengubah makna slider, kekalkan v1 renderer. Jika re-fit paparkan residual dan minta semakan, jangan tulis ganti. Phase 10 eksport T=A(R)+P pada grid asal, TXT/CSV + JSON beridentiti rig. Tiada renormalisasi senyap, tiada jaminan semua deployment Squiglink. Tiada cross-rig raw conversion.
5. **Defer** — GP dan spline sehingga ujian device, RAM, dropout, priors dan repeatability. GP menu 65 pilihan menyimpan kira-kira 33 KiB untuk satu matriks Float64 65², latihan biasa O(n³). Cache P 480 Float64 ≈3.75 KiB setiap vector. **Reject now** — orthogonal slider awam, adaptive Fc senyap, universal Brilliance dan model source separation mandatori. Kos semantik dan pelaksanaan tidak disokong bukti. Tiada kerja Phase 9 atau 10 dilaksanakan.
