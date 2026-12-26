# Pandai EQ — Personal core foundation 0.1
**Status:** limited offline prototype, bukan produk siap. Baseline main `52ca23caae40461ad37681e0d0c27006f48a8c66`. Rujuk research/ dan architecture/ (dikekalkan).

## Jalankan
Node.js 24 diperlukan. Tiada dependency runtime, akaun, API, backend, analytics atau data dihantar keluar.
```sh
npm test
npm run build
npm run dev
```
Buka URL localhost yang dicetak. Server tempatan menghidang fail statik sahaja. Untuk telefon, bina dist dan hos secara HTTPS dengan izin pemilik; service worker / installable PWA belum diuji. Jangan jadikan hos ini perkhidmatan awam. Build menggunakan native Node TypeScript stripping, bukan Vite; full type checking belum dilaksanakan.

## Workflow manual
1. Pilih JM-1 DF pilot 5128 atau 711. Kedua-duanya mengandungi tilt -1 dB/oct dan B105 +2 dB. Master Tilt ialah nilai mutlak; Bass ialah tambahan, mula 0.
2. Laraskan keenam-enam slider. Target relatif 1 kHz bagi asas; delta control tidak dinormalisasi semula. Export TXT atau CSV dua kolum tanpa header (Hz, dB), dan JSON sidecar untuk hash, reference, rig, basis, controls dan revision lineage.
3. Import FR TXT/CSV. Bukti konfigurasi fixture, calibration, transform, domain dan seal perlu diberikan dengan jujur. Sekiranya domain sebenar tidak diketahui, jangan attestation. Tidak ada automatic correction eligibility untuk pilot manifest. Offline fitting hanya draf bagi domain yang pemilik sendiri telah semak. Tiada cross-rig transform. Linked-channel sahaja.
4. Pilih sample rate dan band limit 0–10. Fit berjalan dalam worker, stale result dibuang. Lihat residual numerik, band tempatan, combined gain, quantized parameters, pole dan status. Diagnostic JSON bukan PEQ yang diluluskan; tiada destination-specific export atau playback.
5. Simpan snapshot setempat IndexedDB. Restore target dan nota; FR mesti diimport semula. Profile JSON lengkap bagi personal target, bukan backup keseluruhan database. Plain TXT/CSV import graph sahaja (metadata tiada); untuk guna target tersimpan pada IEM baru, import JSON dan FR yang serasi. Calibration dan global learned delta tidak masuk target.
6. Audio import ialah diagnostic decode dan offline PCM render maksimum dua saat selepas decode (mono channel 0). Tiada audio output. Sample peak bukan true peak atau SPL.

## Organisasi kod
- src/domain/fr.ts dan registry.ts: parser strict, raw hash, preservasi data, manual metadata, uncertainty, 1 kHz alignment, log-frequency interpolation, no extrapolation.
- src/domain/target.ts: immutable reference/tilt/control/preference/calibration layers, calibration zero dan automatic transfer inactive; control basis RBJ 48 kHz sebagai definisi target yang versioned, realization pada Fs sebenar yang dipilih. Deep-dip detector provisional (6 dB di bawah purata shoulders ±1/6 octave); clamp correction ke preference sahaja dan audit overshoot. Measurement correction <8 kHz; 711 <100 Hz masked sebagai precaution untuk pilot ini. Di luar region, hanya tonal delta; spill dilapor. Tiada dakwaan universal.
- src/dsp/biquad.ts: adaptasi RBJ daripada architecture/reference_implementations/target.mjs; PK/LS/HS, S (bukan generik Q), phases/group-delay approximation, quantization 0.01 parameter unit, pole checks. Sampled headroom peak plus provisional 1 dB; bukan clipping guarantee.
- src/dsp/optimizer.ts: greedy atom projection + bounded nonlinear coordinate refinement; peak QR bounds 0.3–10, gain -12/+3 dB, center 20–18 kHz, shelf S=1. Peak-only atau mixed. Dynamic band allocation, weighted sum of squares + .025² gain regularization. Adaptive step convergence bukan global optimality; allocation shares evaluation budget, bank scoring/validation tidak termasuk nonlinear counter. Quantized choices divalidasi grid 8193 berbanding fit grid 241; select by feasibility, triage, local max then WRMS; stops at first passing triage. Failed/partial fit is diagnostic. Phase 2 pilot gate .5 dB WRMS dan 2 dB max <8 kHz bukan threshold perceptual.
- src/audio/offline.ts: DF-II transposed numerical PCM and gate closed. No physical playback. src/storage/profiles.ts: local immutable snapshots, revision guard dan schema for N-of-1 notes/session; observation qualification belum diimplementasi.
- src/ui, src/workers: minimal graph/test harness, undo/stop; no production UI.

## Reproduce
```sh
npm test
npm run oracle # Python NumPy/SciPy installed
PUBLIC_DIR=/path/to/pinned/inputs npm run benchmark
PUBLIC_DIR=/path/to/pinned/inputs OPENBLAS_NUM_THREADS=1 python architecture/benchmarks/replay.py
SQUIG_DIR=/path/to/pinned/squig node scripts/squig.ts
(cd architecture && python tests/browser.py)
```
Benchmark inputs 0.csv–12.csv: dapatkan dari URL pinned dan semak SHA-256 mengikut research/data/public_sources.csv. No redistribution of measurements. Squiglink sources: ikut architecture/tests/squig.mjs dan audit architecture/; pin hash diperiksa oleh script, execute dua pure parser/interpolator functions sahaja. Deployment lain belum disahkan. Benchmarks output implementation/benchmarks. Oracle menggunakan independent SciPy SOS evaluation/render dengan coefficients yang sama; tidak mengesahkan browser. Semua dataset dan validation synthetic/technical, tiada human result. 

Pinned Squiglink lab commit: [9ff842c539b058cc726207b689c904c9efff75fd](https://github.com/squiglink/lab/tree/9ff842c539b058cc726207b689c904c9efff75fd) (0BSD). Obtain config.js and equalizer.js from that commit. Interpolation there linear Hz and endpoint-clamped, unlike canonical log-Hz interpolation. Its grid extends to 20186.3823 Hz (our export ends at 20000 Hz); endpoint clamp in external application is not a verified acoustic extension. Its own normalization may shift the display.
