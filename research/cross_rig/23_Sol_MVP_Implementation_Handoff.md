# Sol · Functional MVP

## Keputusan yang boleh terus dibina

Kekalkan satu nama My Sound dengan realization terasing. A ialah lalai. B membina graf eksperimen menggunakan z, **tanpa** mengangkut M, C, filter, preamp atau raw T. C ialah alat diagnostik. D, E dan G tinggal di makmal. Lihat [aliran](diagrams/flow.mmd) dan [types](schemas/types.ts). Tiada import daripada aplikasi ke research. Ujian kecil di [project.ts](reference_implementations/project.ts) untuk input typed dipercayai. JSON luar wajib melalui decoder, allowlist dan pemeriksaan hash. Hash sendiri tidak mengesahkan sumber.

|Keutamaan dan kos|Fail, kontrak dan langkah|Kebergantungan dan syarat lulus|Gagal|
|---|---|---|---|
|P0 sederhana · identiti|Extend src/domain/fr.ts dan registry.ts. Ambil Environment, Session, Anchor. fingerprint(e) → Promise<string>, check(e,r,a) → Promise<'insufficient' atau 'incompatible' atau 'experimental'>. Validasi → hash tuple versioned → banding rekod registry dipercayai.|A. Uji fixture berlainan dalam keluarga sama, calibration bertukar, compensated, pinna hilang, hash reference berubah. Semua mesti ditolak. Kekalkan compatibility dan review asal sebagai syarat tambahan.|Simpan asal, graph sahaja. Jangan cipta attestation.|
|P0 sederhana · storage|src/storage/ tambah migrateV1(p:Profile) → {legacy:Profile,environmentHash:null}. Store environments, sessions dan realizations by revision. Atomik salin → semak semua hash → commit pointer baru.|A/G. IndexedDB tempatan. Uji quota, reload, fail di tengah dan restore backup v1. Snapshot lampau tidak berubah.|Abort transaksi, baca legacy dan minta metadata.|
|P1 kecil · graf|src/domain/target.ts gunakan graph seperti signature project.ts. Decoder ketat pilih source revision sebenar, verify restoreProfile, hash environment dan basis. Pilih destination dari registry. Salin six sekali → target(dst,z) → renderText → Sidecar. Jangan terima z lain bagi revision sama.|A dan consent untuk eksperimen grafik. Band penuh, metadata lengkap, distinct hash fail. Uji default identity, tiada C, 122 langkah, partial/gap, tamper dan import tanpa sidecar. Fixture mock bukan kelulusan pilot.|Batalkan jika tiada consent atau bukti, jangan apply.|
|P2 tinggi · translation|Hanya research/cross_rig/scripts/run.py. Calon masa depan estimate(src:Curve,pairId:string,version:string) → {deltaDb:Float64Array,bands:Band[]} atau null. Lookup pasangan berarah, julat intersection, abstain jika domain berbeza daripada set validasi.|A–D khusus raw. Perlu data unit sama, model disimpan keluar, cek worst case dan liputan. Tiada rekod transform dibenarkan sekarang.|null, minta FR native.|
|P3 tinggi · DSP|src/workers/ serta src/dsp/optimizer.ts. submit(rev:number,rows:Sample[],dense:Sample[],options:FitOptions) → Promise<FitResult>. Compose T−M+C sekali, fit, semak quantized dan state semasa.|A–G untuk automatik. Uji cancellation, stale, spike, pole, gain, destination mismatch, rollback. B guna bukti projection sendiri tanpa bergantung pada kejayaan D.|Draf terakhir sah atau mute.|
|P4 sederhana · pemerhatian|src/storage/ tambah append(obs:{id:string,session:string,env:string,unit:string,z:Six,revision:string,consent:boolean,calibrationId:string|null}) → Promise<void>. Resolve immutable session, semak kelayakan, simpan strata sahaja.|F/G. Uji opt-out, delete dan bina semula snapshot, holdout tidak masuk latihan, drift, undo/reset.|Kuarantin, profil manual terus tersedia.|

Sol Medium boleh mengurus P0 dan paparan P1. Perlukan semakan saintifik lebih mendalam untuk correspondence, reka bentuk eksperimen, covariance, threshold dan tafsiran fit. Jangan hidupkan laluan audio melalui WP16.

## Gate dan sempadan operasi

|Gate|Bukti minimum dan tindakan|Kini|
|---|---|---|
|A|Sumber, raw history, unit Hz/dB, environment, seal, coverage, hash dan reference disemak. Lulus hanya membenarkan calon domain tempatan.|PARTIAL, pilot tiada chain penuh|
|B|Justifikasi dua anchor melalui generator, DF dan pengukuran unit sama. Kenal pasti domain dan had, kemudian banding graf.|BLOCKED|
|C|Raw memerlukan held-out Tier A merentas model, unit dan operator, baseline mudah, local peak dan coverage. Projection perlu delta numerik, target native dan validation khusus penggunaan. Tetapkan margin engineering terlebih dahulu.|PARTIAL, algebra sahaja untuk B|
|D|Uji coverage prediction interval dengan calibration split model bebas dan stress seal. Gunakan mask eksplisit. Tiada interval sah daripada D.|PARTIAL, abstain|
|E|Uji satu fit terhadap destinasi sebenar, audit spill, true peak, quantization, clipping dan route.|BLOCKED untuk transfer|
|F|N-of-1 berulang hanya selepas keselamatan playback disahkan. Perlukan manfaat yang ditetapkan pemilik lebih awal.|NOT EXECUTED|
|G|Regression, browser, persistence, hardware, accessibility dan rollback sebelum pelepasan opt-in.|NOT EXECUTED end-to-end|

Draf graf offline boleh dikaji tanpa mengaktifkan EQ. Eksperimen pendengaran terkawal memerlukan A–E mengikut laluan dan semakan keselamatan berasingan. G tidak boleh dilangkau untuk automasi. Unknown atau bukti tidak cukup → insufficient. Konflik diketahui → incompatible. Eksperimen → review manual sahaja. Conditionally compatible kelak memerlukan band dan prosedur bernama. Compatible hanya untuk rekod yang telah diluluskan secara khusus.

## Uncertainty, calibration dan kegagalan

Untuk model linear tempatan gunakan Var(D)=wᵀΣw bagi [R_b,P_b,M_b,C_b] dengan w=[1,1,−1,1]. Jika menganggar M_b=M_a+R_b−R_a, R_b terbatal tepat dan D=P_b−E_a+C_b. Mengira variance R_b dua kali salah. N turut mewujudkan covariance merentasi bin. Asingkan scatter sesi, fit dan unit, ralat sumber, anchor, pairing, transform, populasi dataset dan uncertainty preference. SD unknown kekal null. Jika hanya upper bounds mutlak sah, jumlahkan bound mengikut nilai mutlak pekali selepas pembatalan. Jangan tukar MAD Tier D menjadi kebarangkalian.

Bagi band disahkan kelak, proposal authority α dalam [0,1] mengawal bahagian correction sahaja, desired=P+α(R−M)+C. α=0 di luar sokongan, C juga sifar jika tidak sah. Kekalkan penalti spill ke arah P, semak kesan skirt di luar mask. Elak weighting berdasarkan variance yang sama dua kali. Fit core max 10 termasuk semua lapisan, preamp berasingan dari cascade + margin 1 dB provisional. Ukur PCM, intersample dan A/B secara bebas sebelum playback. Tiada inferens SPL. Calibration lama invalid apabila unit, tips, depth, seal, environment, reference atau correction berubah. Suspected notch mungkin ralat rig. Ulang reseat, banding residual terhadap tanpa C dan sahkan dengan muzik. Jangan boost dip atau pindahkan C. Sweep terus disekat.

Punca → mitigasi → pemulihan. Salah rig atau baseline berganda boleh mencipta correction luas, tolak dengan hash dan default identity. Resonans setempat boleh terlepas RMS, blok dengan max dan paparkan jalur. Cache lama boleh menghantar EQ salah, guna monotonic revision dan digest bersama environment, measurement, anchor, basis, z, calibration, fs, bounds, solver, mask dan destinasi. Transfer buffer salinan ke worker selepas edit, cancel kerja lama, buang reply jika rev atau digest berubah. Quota atau fail hilang memerlukan rollback, bukan reset senyap. Jangan sync atau muat naik muzik.

## Smartphone dan export

My IEMs → import asal, minta database dan rig serta butiran lanjut secara contextual. “Rig belum dikenal pasti. Semak sumber.” “Reference tidak sepadan. Pilih ukuran lain.” “Liputan separa. Lihat jalur.” My Sound → pilih revision → variant destinasi → “Draf eksperimen. Bunyi belum disahkan.” Tunjuk tindakan Pratonton dan Batal. Tiada butang convert. Tune mengekalkan enam kawalan, graf optional dan Sweep berasingan. Details menunjukkan provenance, coverage, max residual, spill dan sebab sekatan. Jangan tukar loop atau mulakan playback.

Profil JSON simpan Sidecar bersama rekod kedua-dua Environment, anchor, metadata X11 termasuk tilt dan shelf, Profile asal, hash TXT/CSV tepat serta lineage. Nama PandaiEQ-<env>-<ref>-<rev> Target.txt. TXT tab atau CSV koma tanpa header, grid targetGrid, simpan normalization N pada reference dan P selepas itu. Semak semula bytes dan derive semula graf ketika import. Teks sahaja graph-only. Jangan bergantung pada nama fail atau label deployment untuk memilih rig.

X10 diperiksa pada pin architecture/17. config.js tsvParse mengabaikan komen * dan mengambil dua nombor pertama. graphtool.js memeriksa sekurang-kurangnya 128 titik. equalizer.js interpolasi linear Hz dengan endpoint clamp. Grid luar boleh sampai 20186 Hz, hujung itu bukan coverage baharu. Normalization find_offset atau anchor frekuensi bergantung konfigurasi, tidak menjamin offset 1 kHz kekal. Ujian scripts/squig.ts kedua-dua separator 480 titik pada kedua-dua reference memberi ralat maksimum <5e−9 dB pada ujian pin. Metadata hilang. [Super Review](https://squig.link/) dan [Lab](https://squig.link/lab/hana/) bukan bukti semua deployment menerima fail sama. Uji upload, duplicate name, normalization, hujung dan round-trip bagi setiap deployment sebelum label compatible. Tiada upload live dilakukan.

## N-of-1 dan learning

Gunakan z_irs=θ+b_i+ρ_r+γ_ir+ε_irs bagi setiap parameter. Jika rig berbeza sentiasa menggunakan IEM berbeza, b dan ρ confounded. Satu pemilik juga tidak mengasingkan bias model daripada interaksi individu tanpa andaian tambahan. Kekalkan strata, jangan pool atau belajar daripada PEQ dan C. Perlu consent khusus, fit konsisten, pengesahan muzik, tiada kegagalan solver, rekod C dan ulang hari lain. Semak outlier, banding median per IEM dengan mean, kawal pemberat per peranti dan lihat drift antara blok masa.

Pemilik tentukan manfaat minimum dan kriteria berhenti sebelum membuka keputusan. Bekukan revisi sumber dan ketepikan satu model sepenuhnya. Gunakan unit sama pada kedua-dua rig jika tersedia untuk memisahkan rig daripada IEM. Latih preference pada IEM lain. Hasilkan target native yang ditala bebas, projection dan default. Gunakan FR destinasi sama bagi ketiga-tiga, C off, fit dan tips sama, loop muzik tetap, aras dipadankan dengan kaedah yang disahkan. Rawakkan kod A/B dan seimbangkan urutan terbalik, sorok graf, ulang pada hari lain serta selepas reseat, rekod seed, rehat dan hentikan bila tidak selesa. Benarkan seri. Nilai secara berasingan pilihan, naturalness, fatigue, pembetulan z, masa dan kesilapan UI. Lapor beza berpasangan per sesi dan per IEM, kestabilan arah dan sensitivity selepas reseat. Jangan kira ulang klip sebagai peserta. Jika tiada manfaat konsisten terhadap default atau terlalu jauh daripada native mengikut margin pemilik, kekalkan manual. Tiada generalisasi populasi.

## Arahan ringkas serasi AGENTS.md

Baca indeks WP16 dan kontrak P0 dahulu. Kekalkan main bebas dependency tambahan. Jangan ubah registry pilot, cipta review palsu, import cache kajian, auto-apply, transfer calibration atau gabung strata. Jalankan npm test dan tests WP16 sebelum PR. Laporkan kegagalan termasuk stale reply dan mask. Gate terbuka memerlukan bukti berasingan bagi setiap arah dan versi.
