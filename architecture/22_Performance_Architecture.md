# Bajet prestasi · hipotesis engineering

Semua sasaran berikut ialah cadangan ujian awal, tiada bacaan telefon. Gunakan Galaxy S24 Ultra Android 17 Chrome dan PWA jika dipasang, Android RAM rendah dan desktop Chromium/Firefox/WebKit. Log versi sebenar, Fs route wired/Bluetooth, suhu, RAM, bateri dan keadaan foreground. Gunakan PCM sintetik sah dan audio ujian berlesen, 44.1/48/96 kHz. Asingkan cold/warm, 3 warmup dan 30 ulangan pilot dengan p50, p95, maksimum dan run gagal.

|Operasi|Bajet pilot|Kaedah|
|---|---|---|
|Startup shell offline|p95 ≤2 s|navigation ke interactive tanpa decode|
|Decode 5 min stereo 48k|≤5 s pada device sasaran jika diterima|input bytes hingga PCM siap|
|Analisis 5 min|≤15 s|job ke ranking termasuk transfer|
|Slider dan graf|≤16.7 ms frame, ≤50 ms input feedback|pointer timestamp ke frame|
|Preview feasible|≤200 ms p95|edit ke sampel berubah melalui loopback, ukur latency route juga|
|Final optimizer|≤2 s p95|release ke validation lengkap, asingkan timeout|
|RAM tambahan|≤256 MiB pilot|peak process termasuk native PCM dan cache|
|CPU serta bateri|purata ≤1 core dan tambahan ≤3 mata peratus bateri per 30 min|banding playback baseline, brightness dan route tetap|
|Glitch|0 dikesan sepanjang 30 min|capture discontinuity dan drift dengan stimulus diketahui|

300×48000×2×4=115200000 bytes=115.2 MB≈109.86 MiB. Dua salinan sudah 219.73 MiB sebelum compressed bytes, resampling dan graph. Preflight frame estimate dengan metadata, tolak jika melebihi budget termasuk overhead atau fail terlalu besar tanpa decoder bounded. DecodeAudioData boleh memerlukan seluruh fail. Jangan menjanjikan streaming tanpa decoder berasingan. Hantar chunk salinan Float32 1 s ke worker, had dua in-flight, ring buffer, statistik agregat dan cache LRU. Float64 untuk solver. Jangan pindah ownership AudioBuffer asal. Hentikan analisis semasa trial. Untuk telefon terhad minta klip lebih pendek.

Ukur long tasks, latency dan dropout semasa drag, cancellation dan resume. Hanya pertimbang Worklet apabila native gagal, WASM jika profiling menunjukkan compute dominan selepas cache dan transfer. Banding kos download, startup dan copy dengan hasil numerik sepadan.
