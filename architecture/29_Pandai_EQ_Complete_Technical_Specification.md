# Pandai EQ — spesifikasi teknikal bersepadu v1

**Your ears. Your sound.** Status reka bentuk untuk MVP offline. Baseline [27bf7d8baf6b5c37894e88c5356d39b66361eb68](https://github.com/ziyadizuhir-png/PandaiEq/commit/27bf7d8baf6b5c37894e88c5356d39b66361eb68), PR #1 merged. Tiada production app dibina. Dokumen 03–28 dalam [indeks](00_Architecture_Index.md) adalah sebahagian kontrak ini. Jika terdapat konflik, sekatan keselamatan 15, identiti rig 05 dan hak data 17 mengatasi kemudahan workflow.

## 1 · Kontrak produk dan sains

Produk menghasilkan dua artifak bebas. Personal Preference Target menyimpan T, R, P, enam koordinat dan metadata supaya boleh digunakan pada IEM baru. EQPreset merealisasi T pada satu peranti, channel, route, sample rate dan destinasi. T boleh dihasilkan secara manual atau daripada pemerhatian layak. Pengguna mesti boleh memilih, mengubah, membuat versi, membandingkan, mengimport dan mengeksport target secara berasingan. Jika sumber tidak boleh diedarkan, hanya recipe yang sah. Kesetaraan matematik tidak menjamin bunyi natural atau kesukaan. S20 menguji preference, S0 ialah pernyataan pengeluar dan N3 membuktikan hanya perbezaan fail. JM-1, HP, Harman IE dan IEF mesti mempunyai versi sah. CrinEar hanya proxy eksperimen berlabel.

## 2 · Satu transaksi hujung ke hujung

1. Simpan source dan semak hak, rig, transform, fit, channels, anchor dan mask. Unknown → GRAPH_ONLY. Tiada extrapolation untuk correction.
2. Pilih reference yang serasi. A(y)=y−y(1 kHz). z mengandungi slope delta dan lima gain tambahan pada basis 48 kHz. P(z)=z₀ log₂(f/1000)+ΣBⱼ(f,zⱼ). T=A(R)+P. Gunakan sama ada total yang disahkan atau recompute. Jangan tambah P pada total. Jika pengguna memuatkan learned θ ia menggantikan z awal sekali. Calibration tidak masuk T.
3. Untuk IEM baru, Doff=T−A(Mbaru). Don=Doff+Cbaru. C hanya residual selepas baseline yang disahkan pada fit ini. Jika identiti R=M dan delta sifar, bypass. Simpan ideal secara immutable. Pilih profil destination sebelum solve.
4. Joint optimizer minimumkan weighted squared residual serta regularization, capped 10 keseluruhan tanpa preamp. Untuk C aktif, bekukan Foff dan uji (Fon−Foff)−C. Kira pole, gain, max mengikut region dan WRMS selepas quantize dan parse. Jika gagal, simpan diagnosis dan jangan terbitkan preset berlabel lulus.
5. Laluan digital menggunakan sumber sama, preamp, cascade sebenar, comparison trim, crossfade dan master stop. Headroom awal −max(0,max Fq)−margin. Periksa PCM sebenar, true peak, route dan transition sebelum membenarkan bunyi. Tiada inference SPL. C0 lebih ketat daripada D. Final mesti diaudisi semula jika hash parameter, Fs, preamp, saluran atau destination berubah.
6. Simpan atomic snapshot, export bytes yang diperiksa sahaja. Pengguna boleh menyerahkan z akhir secara opt-in. Gabungkan device dengan satu undi per group, lapor dispersion serta ketidakpastian. Pengguna boleh meminta auto-fit terhadap T yang dipilih. Tiada auto-apply tanpa validasi holdout.

## 3 · Software dan perubahan konsep

Reducer TypeScript tunggal memegang revision dan menghasilkan pure request. Worker memiliki scratch. Audio service memegang PCM dan context. IndexedDB menyimpan snapshots, bukan lagu secara default. UI utama mengekalkan semua enam control, manual loop, undo dan stop. Smart Listening hanya memberi cadangan yang boleh ditolak. Vanilla TS/Vite ialah pilihan awal, React dan WASM ditangguh. Perubahan berbanding susunan asal termasuk memilih destinasi awal, muzik sebelum calibration, target portable sejak fasa 0 dan pengesahan akhir selepas quantization. PWA bukan system-wide EQ.

## 4 · Hasil yang boleh diaudit

|Pemeriksaan|Hasil sebenar|Batas|
|---|---|---|
|Baseline dan A1|36 fit diulang. Median 5/100,10/100,10/500 ialah 0.922,0.453,0.452 dB|bukan latency mobile|
|Grid 8193 selepas rounding|median 0.899,0.445,0.444. Pada 10/500, 7/12 lulus dua threshold dan 6/12 juga berstatus positif. Maks LT8 5.32444 dB|sumber sama, tiada holdout fizikal|
|A2|maks beza basis Node vs CSV 4.16×10⁻⁹ dB, 10 peak +3 pada Fc sama menghasilkan +30 dB|sampling dan fixture terhad|
|Target|sesi sintetik, isolasi C, seed exclusion, teks, CSV dan JSON fixture berjaya. TargetBundle sintetik serta tujuh negative cases lulus|tiada validator produk generik|
|A3|480 baris melalui tsvParse dan interp terkunci. Tiga delimiter. Bin melebihi 20 kHz clamp endpoint|tiada UI live atau bukti semua deployment|
|A4|dokumentasi format disemak|tiada round trip REW desktop atau hardware|

## 5 · Readiness dan urutan

|Skop|Kedudukan|Tindakan|
|---|---|---|
|Registry, provenance, domain, RBJ, storage contract|READY FOR IMPLEMENTATION|mulakan fixture dan migration tests|
|Target editor, import/export, offline fit, enam control|READY FOR LIMITED PROTOTYPE|gunakan data sah dan draf berlabel|
|Default, descriptor, weights, latency budgets|PROVISIONAL|ubah melalui revision dan protokol|
|Mixed solver, audio, gain dan equivalence|REQUIRES COMPUTATIONAL VALIDATION|golden, render dan adapter tests|
|Calibration, usefulness, preference, naturalness|REQUIRES HUMAN LISTENING VALIDATION|pilot terkawal selepas safety|
|Consumer tone, auto-transfer, perkakasan belum disahkan|BLOCKED|C0, holdout atau loopback mengikut fungsi|

Ikut [roadmap 0–6](25_Implementation_Roadmap.md). MVP pertama boleh menyunting T, melihat perbezaan dan melakukan fitting offline. Audio, EQ export ke produk dan auto-transfer tidak dihidupkan oleh dokumentasi. Feature flags fail closed dan terikat build, capability serta hasil ujian.

## 6 · Semakan skeptikal dan ledger

- COMPLETED untuk audit baseline, model, ADR, matriks 34 requirement, FMEA, wireframe, schema, rajah, protokol, numerical replay dan ujian fixture yang disenaraikan. Kriteria U ialah kontrak; tiada kelulusan produk tersirat. Tiada requirement dalam matriks tanpa ID bukti dan ujian. Source scope yang lemah kekal rationale engineering.
- PARTIAL untuk format luaran, rights, typed schema dan verifikasi reference. Sasaran rig berbeza tidak boleh dikurangkan terus. Ujian grid sama tidak menjawab variability reseat. Calibration relatif menambah kos dan boleh menjejaskan global fit. A/B matched masih boleh membocorkan petunjuk. Graph Fq bukan measurement Fplay. Oracle sendiri menggambar model yang sama, maka ujian fizikal masih perlu.
- BLOCKED untuk Chromium headless yang tiada, makmal calibrated, fixture CrinEar sah, peranti dan peserta. NOT EXECUTED untuk TypeScript compile penuh, mixed dan equal-budget comparison, true peak certification, real music, Android, usability, storage migration sebenar, semua G01–G14 sebagai kajian lengkap serta review bebas pihak ketiga.
- Pilihan tanpa keputusan pemilik termasuk basis digital 48 kHz, mask, grid, budget, batas cut, median, storage, adapter subset, UX, gate dan parameter pilot. Semuanya boleh disemak di [register](28_Architecture_Decision_Register.csv). Semakan kritikal dalaman bukan peer review luar. Tuntutan universal neutrality, pemulihan pendengaran, naturalness terbukti dan jaminan SPL tidak dibenarkan oleh bukti.
