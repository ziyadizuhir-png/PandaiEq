# Data · schema v1 dan transaksi

[TypeScript](schemas/domain.ts) mentakrif field wajib dan optional (?). Semua ID immutable revision UUID kecuali claim ID kajian, waktu UTC, hash SHA-256 bait exact, unit eksplisit. JSON menggunakan UTF-8, sort key recursively, array ikut urutan, finite decimal, normalize −0 kepada 0 untuk hash semantic. Gunakan satu canonical serializer dan golden vector lintas runtime. Simpan raw bytes hash berasingan. Tolak ID duplicate, cycle, dangling links yang tidak disenaraikan sebagai dependencies, schema masa depan dan parent dalam lineage lain. Foreign key kepada ID revision, bukan pointer mutable. IEM awal boleh diwujudkan kosong, revision berikut merujuk measurement yang memaut revision IEM asal.

|Store / pemilik|Rekod dan syarat tulis|
|---|---|
|registry / importer|FrequencyResponse sama panjang, Hz ketat, dB finite. MeasurementTransform hash berantai. MeasurementUncertainty interval tersusun dalam coverage, dispersion ≥0. ReferenceProfile dan EvidenceReference bersumber versi sah|
|devices / app|IEMProfile, MeasurementProfile. Pastikan state fit tepat dan semua channel unik, log operasi|
|calibration / experimental|CalibrationSession dan CalibrationMap. L<T<H, bandwidth H−L, cut sahaja, session confirmed, key unik, link baseline|
|controls / domain|TonalControlDefinition set enam dalam turutan v1. TonalControlState delta finite dalam bounds selepas tambah t₀, edit ikut step. Derived mean boleh di luar tick, jangan quantize sehingga edit jelas|
|preferences / consent|PreferenceObservation, PreferenceProfile, PersonalTarget, TargetBundle. Same rig, ID anchor, hash basis dan projection. MAD tidak diketahui nullable. Supporting session pseudonymous. Imported dependency ID opaque tidak melayakkan learning|
|sessions / app|ListeningSession, ListeningSegment dan MusicTrack metadata hanya dengan consent. Frame integer dalam track, event monotonic, cancelled tidak melatih|
|runtime / workers|AudioFeatures meanPower 2049 nonnegative, OptimizationRequest dan OptimizationResult RAM sahaja. Snapshot diagnostic boleh disimpan tanpa buffer|
|presets / adapter|ExportProfile limits tersusun dan step positif. EQPreset ≤10 PEQFilter, Fs sama, valid union. ValidationResult subjek hash payload tanpa senarai validation bagi mengelak cycle, metric finite atau missing dengan reason|

IndexedDB pandai-eq, version 1. Stores mengikut jadual kecuali runtime, tambah blobs, pointers dan journal. Stage parse, hash, schema dan quota sebelum transaksi. Satu readwrite transaction memeriksa expected parent, menulis records baru, journal serta pointer terakhir. Jika conflict/read failure abort, reload diff, jangan last-writer-wins. Dua tab guna compare-and-swap dan notification. Jangan await network dalam transaksi. Boot semak active kemudian lastGood, validasi semula, mute. Undo memindah pointer kepada snapshot lama tetapi mencipta revision kerja baharu.

Migration vN→vN+1 pure per type. Backup dahulu, bina shadow records, uji counts, hash dan invariants, promote atomik. Gagal kekalkan snapshot lama read-only. Tiada inferens metadata lama. JSON backup manifest schema, hashes, records, parent, blobs base64 jika dibenarkan, dan senarai dependency luaran. Restore dry-run di namespace baru, preview changes, fork jika ID bercanggah, invalidasi token. Kegagalan quota → purge caches turunan dengan izin untuk data persisten, simpan RAM draft dan tawar backup. Eviction memerlukan backup pengguna, tiada jaminan recovery.

Service worker cache app shell berversi sahaja. Jangan cache fail muzik, URL blob, FR pengguna atau sesi melalui service worker. Import tempatan, tiada analytics lalai. Padam profil membuang dependent keys dan blobs tanpa rujukan, revoke URL, clear worker, histories dan journal berkaitan. Beritahu backup luar kekal di bawah kawalan pengguna. Offline memerlukan shell dan reference dependencies sedia ada.
