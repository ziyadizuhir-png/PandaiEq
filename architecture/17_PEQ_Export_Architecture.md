# Dua laluan eksport · target FR dan PEQ

## Target T v1

Gunakan fail neutral UTF-8 LF, titik perpuluhan, frekuensi menaik unik dalam Hz, magnitude dB. Nama PandaiEQ-<shortID>-v<revision> Target.txt. Dalam template sebenar gantikan kurungan dengan token alfanumerik. Grid pilot 20·2^(k/48) selagi <20000, tambah 20000 tepat. 480 baris. Hz 9 perpuluhan, dB 8. Sertakan hanya coverage sah. Jika tidak penuh, label partial dan jangan eksport Squiglink automatik yang akan memanjangkan tepi. Jangan letak PEQ, C, preamp atau A/B dalam fail ini.

|Format|Kontrak|Bukti / gate|
|---|---|---|
|Squiglink TXT|dua kolum tab tanpa header, Upload Target|A3 parser pinned lulus, UI live belum diuji|
|REW FR TXT|dua kolum tab sama, Import Frequency Response, tiada phase|[manual](https://roomeqwizard.com/betahelp/help/html/dataimport.html) sekurang-kurangnya lima baris ascending. Magnitude relatif walau dilabel SPL. Aplikasi belum diuji|
|CSV|comma dua kolum tanpa header untuk round trip v1|parser dalaman A2. Gunakan TXT untuk REW|
|JSON|TargetBundle v1 + hash bytes teks, transforms dan dependencies|format authoritative, validator penuh belum diuji|

[Sumber Squiglink lab](https://github.com/squiglink/lab/tree/9ff842c539b058cc726207b689c904c9efff75fd), LICENSE 0BSD. [config.js L83–89](https://github.com/squiglink/lab/blob/9ff842c539b058cc726207b689c904c9efff75fd/config.js#L83-L89) tsvParse trim, buang baris * dan guna dua token pertama whitespace/comma melalui parseFloat. [graphtool.js L2411](https://github.com/squiglink/lab/blob/9ff842c539b058cc726207b689c904c9efff75fd/graphtool.js#L2411) menolak <128 dan nama target sedia ada. File input .csv/.txt. [equalizer.js L38](https://github.com/squiglink/lab/blob/9ff842c539b058cc726207b689c904c9efff75fd/equalizer.js#L38) linear Hz, clamp endpoint. Grid L1485 bermula 20, faktor 2^(1/48) hingga 20186.382308. [Dokumentasi](https://github.com/squiglink/lab/blob/9ff842c539b058cc726207b689c904c9efff75fd/Documentation.md) menerangkan smoothing dan normalization. Config ini default dB 60 atau pilihan Hz 500. normalizePhone menggunakan find_offset atau offset bin frequency. Bukan anchor A projek.

A3 Node menjalankan fungsi sebenar dengan 480 baris synthetic, tab, space dan comma. Max beza dB interpolasi berbanding teks bagi 479 bin pertama 2.854e−11, bin akhir menyalin 20 kHz. Tiada data sah tambahan. Banding selepas membuang constant offset pada anchor sama dengan smoothing dimatikan. Jangan dakwa semua deployment sama. Jika versi berubah ulang test dan manual upload synthetic, tiada upload automatik.

**Import** asingkan parser ketat daripada parser luar. Had saiz, tolak field asing atau nonfinite dan prototype keys, semak hash bytes, foreign keys, revision, masks, unit, basis, transform chain dan permissions. Recompute P dan T dari curves jika tersedia. Padankan offset, grid dan residual setiap bin dalam toleransi serialisasi sementara 1e−6 dB. Jika rights melarang R atau derived curve, jangan embed data terlarang. Export recipe sahaja apabila dibenarkan, hash dependency mesti dipulihkan secara sah. Bare TXT/CSV tanpa sidecar ialah view-only sehingga provenance disahkan. Jangan infer enam slider daripada raw. Imported bundle tidak mewarisi consent, authorization, autoApply atau tokens audio. Preview diff dahulu dan import atomik sebagai fork. History backup termasuk parent graph. Public share guna opaque supporting IDs sahaja, tiada lagu, nama atau detail peribadi.

## PEQ destinasi · A4

|Adapter|Yang disokong oleh sumber|Polisi v1|
|---|---|---|
|[Equalizer APO](https://sourceforge.net/p/equalizerapo/wiki/Configuration%20reference/)|Preamp dB, channel dan PK Fc Hz Gain dB Q. Preamp boleh bertambah|subset linked PK, parse balik config terasing. Semak preamp sedia ada|
|[Peace](https://sourceforge.net/p/peace-equalizer-apo-extension/wiki/Features%20FAQ/)|UI Equalizer APO dengan import|profil sendiri. Jangan andaikan parser dan pembundaran sama|
|[Poweramp](https://forum.powerampapp.com/topic/27839-enabling-parametric-equalizer/)|preset parametric dan perbincangan AutoEQ|periksa build dan import tepat, manual review sahaja|
|[Qudelix-5K](https://www.qudelix.com/blogs/5k-dac-amp/equalizer)|vendor menyatakan 20-band PEQ/GEQ|kunci firmware dan mode. Had projek 10. Sahkan limit dan preamp di device|
|[Wavelet](https://pittvandewitt.github.io/Wavelet/Import/)|GraphicEQ dengan frekuensi ditetapkan|secondary sampled export sahaja selepas grid disahkan. Bukan PEQ atau target|

Tiada profil production verified. Tetapkan setiap keupayaan tidak diketahui kepada unsupported, jangan reka precision. Adapter memerlukan version, routing, slots, gain, Fc, Q/S, step, convention, Fs dan preamp. Kuantum origin+step·roundHalfAway((value−origin)/step) dalam decimal ticks. Preamp dibulat ke arah lebih negatif. Jika di luar bounds, jangan clamp senyap. Refit dengan constraints destination, encode → parse → coefficients → pole → residual, true peak, response mismatch dan audition hash baharu. Jika unsupported atau mismatch, tahan export, benarkan draf teknikal. Contoh sintaks subset `Filter 1: ON PK Fc 300 Hz Gain -1.0 dB Q 0.80`. Tiada trim comparison. Aplikasi luar dan loopback masih NOT EXECUTED.
