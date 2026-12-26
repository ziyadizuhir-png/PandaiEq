# WP13–15 · Seni bina dan pengesahan

```mermaid
flowchart TD
 A["Fail FR dan manifest rig"] --> B["Pengesahan dan alignment"]
 B --> C["Lapisan asal berversi"]
 C --> D["Worker fit dan quantization"]
 D --> E["Pengesahan residual dan pole"]
 E --> F["Preview dan eksport yang sama"]
 G["Audio tempatan"] --> H["Worker analisis"]
 H --> I["Loop terkunci"]
 I --> F
 F --> J["Sesi dan persetujuan simpan"]
 J --> K["Profil IndexedDB"]
```

**Cadangan awal.** TypeScript dengan Vite, UI HTML semantik ringan. React sesuai jika pasukan memerlukan komponen kompleks. Vanilla meminimumkan dependency tetapi perlu disiplin state. Svelte atau Vue sesuai dengan ujian bundle dan maintainability setara. Jangan lalukan sampel melalui rendering UI. PWA hanya memproses playback sendiri. Native Android, Flutter dengan bridge atau C++/JUCE wajar jika perlu keupayaan audio platform dan background yang disahkan. Tauri/Electron menambah kebergantungan desktop, Python ialah oracle penyelidikan. Rust/WASM hanya selepas profiling menunjukkan bottleneck compute melebihi kos salinan dan startup.

## Kontrak

1. Import menyimpan hash raw, rig/version, unit, compensation, transforms, smoothing, L/R, state peranti dan provenance. Tolak NaN, duplicate, unit tidak sah dan liputan tidak cukup. Simpan source asal berasingan daripada resampling.
2. Setiap edit mendapat revision monotonik. Worker memproses buffer pindahan dan membuang hasil lama. Cache key termasuk FR, rig, Fs, bounds, reference, calibration dan control. Hentikan ranking semasa A/B. Had memori PCM stereo float32 48 kHz untuk lima minit sekitar 115.2 MB sebelum salinan. Guna potongan atau tolak dengan mesej jelas jika decode terlalu besar.
3. Fail tempatan melalui File API. Uji WAV, FLAC, AAC dan MP3 fixture sah setiap browser. Fail tidak disokong mesti gagal dengan selamat. Guna actual AudioContext.sampleRate. Refit bila output berubah. Jika context suspended atau tab hilang fokus, pause dan batalkan trial tanpa merekod undi. Sambung hanya selepas tindakan pengguna.
4. Preview menggunakan dua chain dengan filter yang telah dikuantumkan, preamp dan gain perbandingan berasingan. Preroll bagi state. Crossfade linear komplementari pada sumber segerak untuk mengelak pertambahan gain dua salinan sama. Uji phase cancellation ketika fade. Tiada allocation, I/O atau lock dalam audio callback. Worklet hanya jika node native gagal memenuhi format atau masa. Asingkan preview ideal daripada bunyi yang benar-benar boleh dieksport.
5. IndexedDB transaksi atomik dengan schema version, backup JSON dan ujian migrasi. Jangan cache fail muzik dalam service worker. Simpan metadata minimum dengan izin, pilihan padam, tiada upload lalai. Uji eviction, quota, upgrade offline dan pemulihan snapshot lama. Export menyatakan Fs, Fc, Q/slope, gain, preamp, rounding dan had destinasi. Jangan wariskan compensation loudness A/B.

## Gate platform · NOT EXECUTED

Jalankan code/browser.py pada mesin Chromium. Ulang pada Android sebenar, banding impulse cascade dan getFrequencyResponse dengan oracle, kemudian import eksport pada destinasi dan ukur loopback. Variasikan gain dua arah, Fs, bypass dan format. Cadangan gate makmal maksimum 0.1 dB pada band sah selepas quantization, semua pole stabil, tiada clipping atau dropout. Ukur p50/p95 edit-ke-audio, RAM puncak, CPU, suhu dan glitch selama 30 minit pada peranti sasaran. Banding JS Worker, native nodes, Worklet dan WASM dengan input sama. Tiada jaminan offline, background atau system-wide sebelum ujian.
