# WP12 · Audit kod terpilih

Pemilik namespace dinyatakan pada setiap tajuk. Pautan mengunci SHA yang diperiksa. Tarikh author commit HEAD sewaktu semakan hanya petunjuk aktiviti. Status maintainer individu, release stabil, advisory, lesen transitif dan keseluruhan test suite belum disahkan. Semakan statik pada fungsi dan fail lesen, tiada suite upstream dijalankan. Semua cadangan ialah inspirasi kecuali dependency penyelidikan dalam requirements. Jangan import audio ke servis luar, jalankan parser dengan had memori dan semak lockfile, provenance serta hak dataset secara berasingan.

### [jaakkopasanen/AutoEq](https://github.com/jaakkopasanen/AutoEq)

[autoeq/peq.py](https://github.com/jaakkopasanen/AutoEq/blob/7ae0f56d53074872b028649617a22bbb4232feb7/autoeq/peq.py) · 2025-07-20 · [MIT](https://github.com/jaakkopasanen/AutoEq/blob/7ae0f56d53074872b028649617a22bbb4232feb7/LICENSE)

PEQ.optimize L711 memanggil SciPy fmin_slsqp. Komen kelebihan solver tidak membuktikan prestasi pada data ini. Banding konsep sahaja, hak data berasingan.

### [HEnquist/camilladsp](https://github.com/HEnquist/camilladsp)

[src/filters/biquad.rs](https://github.com/HEnquist/camilladsp/blob/4378c9d0973b8fffbc95bc2d0e37c0807a44ed48/src/filters/biquad.rs) · 2026-12-22 · [GPL-3 atau MPL-2 di header](https://github.com/HEnquist/camilladsp/blob/4378c9d0973b8fffbc95bc2d0e37c0807a44ed48/LICENSE_GLPv3.txt)

Rust process_single L435 digunakan loop waveform L462. Rujuk state setiap saluran dan ujian dalam fail. Jangan salin tanpa memilih terma.

### [wwmm/easyeffects](https://github.com/wwmm/easyeffects)

[src/equalizer.cpp](https://github.com/wwmm/easyeffects/blob/bd67ff402401c4c7101f3422388a1c72ee669d25/src/equalizer.cpp) · 2026-12-25 · [GPLv3 teks akar](https://github.com/wwmm/easyeffects/blob/bd67ff402401c4c7101f3422388a1c72ee669d25/LICENSE)

Equalizer::process L243 mengambil scoped_lock, memeriksa bypass dan ready. Integrasi PipeWire/LV2 tidak sesuai disalin ke callback Web Audio.

### [librosa/librosa](https://github.com/librosa/librosa)

[librosa/decompose.py](https://github.com/librosa/librosa/blob/052e15f59e858bc32effb31323284a73314eb0c3/librosa/decompose.py) · 2026-12-14 · [ISC](https://github.com/librosa/librosa/blob/052e15f59e858bc32effb31323284a73314eb0c3/LICENSE.md)

hpss menggunakan scipy.ndimage median_filter. tests/test_decompose.py ditemui. Gunakan offline sebagai baseline, harmonic tidak mengenal pasti penyanyi.

### [MTG/essentia](https://github.com/MTG/essentia)

[src/algorithms/spectral/spectralcentroidtime.cpp](https://github.com/MTG/essentia/blob/df27f949d7827a43b4afc216fd5c788454b0f8a4/src/algorithms/spectral/spectralcentroidtime.cpp) · 2026-11-18 · [AGPLv3](https://github.com/MTG/essentia/blob/df27f949d7827a43b4afc216fd5c788454b0f8a4/COPYING.txt)

SpectralCentroidTime::compute L62 menggunakan nisbah akar kuasa dan sample rate. test_spectralcentroidtime.py ditemui. Jangan samakan dengan bin centroid atau bundle secara automatik.

### [meyda/meyda](https://github.com/meyda/meyda)

[src/extractors/spectralCentroid.ts](https://github.com/meyda/meyda/blob/ecf256616d43292c82cbf96e60a91b19ca10eb64/src/extractors/spectralCentroid.ts) · 2024-04-21 · [MIT](https://github.com/meyda/meyda/blob/ecf256616d43292c82cbf96e60a91b19ca10eb64/LICENSE.md)

spectralCentroid menyerah kepada mu(1,ampSpectrum). __tests__/extractors/spectralCentroid.ts ditemui. Semak unit dengan sinus diketahui sebelum integrasi JS.

### [scipy/scipy](https://github.com/scipy/scipy)

[scipy/signal/_filter_design.py](https://github.com/scipy/scipy/blob/0c90c7b0a1f9e46c569bbce9257b8cf50a92646e/scipy/signal/_filter_design.py) · 2026-12-26 · [BSD 3-clause](https://github.com/scipy/scipy/blob/0c90c7b0a1f9e46c569bbce9257b8cf50a92646e/LICENSE.txt)

freqz_sos L1298 menggunakan freqz setiap seksyen. Oracle numerik Python sahaja. Versi pip dalam requirements berbeza daripada snapshot audit.

### [orottier/web-audio-api-rs](https://github.com/orottier/web-audio-api-rs)

[src/node/biquad_filter.rs](https://github.com/orottier/web-audio-api-rs/blob/e64160d332ef408fc0e22f0399460c60f3aeb94b/src/node/biquad_filter.rs) · 2026-11-17 · [MIT](https://github.com/orottier/web-audio-api-rs/blob/e64160d332ef408fc0e22f0399460c60f3aeb94b/LICENSE)

get_peaking_coefs L219 menerima f64, dispatch berasingan untuk shelf. Rust sebagai pembanding offline, tiada bukti latency Android.

### [GoogleChromeLabs/web-audio-samples](https://github.com/GoogleChromeLabs/web-audio-samples)

[src/tests/playwright/pages/perf-biquad-filter-node.html](https://github.com/GoogleChromeLabs/web-audio-samples/blob/e549c0371ea765c43ad5448fe8ee7076a5d36dab/src/tests/playwright/pages/perf-biquad-filter-node.html) · 2026-12-03 · [Apache-2.0](https://github.com/GoogleChromeLabs/web-audio-samples/blob/e549c0371ea765c43ad5448fe8ee7076a5d36dab/LICENSE)

perf-biquad-filter-node menggunakan AudioContext 48 kHz dan NUM_FILTER_NODES=50 walaupun mesej log menyebut 100. Kira node sebenar dalam benchmark.

### GitLab · Amazing Geese / Octave IIR Filter Design Tool

[calc_biquad3.m](https://gitlab.com/amazing-geese/octave-iir-filter-design-tool/-/blob/9a672f837fcf7cdf32efa099b5dbb7b9aa61c7d4/calc_biquad3.m) dan [gui.m](https://gitlab.com/amazing-geese/octave-iir-filter-design-tool/-/blob/3f3e0f2d8cca527a58d0aff32a9c0da6b5bd2de2/gui.m) mengikut commit terakhir setiap fail yang dipaparkan. Header fungsi Engineered Goose GPL-3.0-or-later. GUI update_plot memanggil freqz dengan 4096 titik.

Dalam case 10 dan 11, faktor dalam pekali ialah 2√(Aα). [Cookbook](https://www.w3.org/TR/audio-eq-cookbook/) menggunakan 2√A · α. Nisbah 1/√α untuk α positif menunjukkan perbezaan walaupun slope sama. Untuk α=0.25 faktor berganda. Ini penemuan statik, belum menjalankan Octave atau mengesahkan output GUI. Uji impulse serta titik separuh gain dan flank, semak susunan numerator/denominator. Jangan jadikan oracle. Ujian upstream dan aktiviti terkini belum diketahui.

### Jurang

[REW](https://www.roomeqwizard.com/help/help/html/equaliser.html) dan [Equalizer APO](https://sourceforge.net/projects/equalizerapo/) ditinjau sebagai destinasi sahaja. Sumber teras, rePhase dan laluan import sebenar belum diaudit. Untuk WASM, banding kernel Rust binaan terkunci dengan JS pada block size sebenar, ukur copy, warm-up dan glitch. Sampel Google di atas hanya benchmark native nodes. Tiada kelulusan reuse automatik.
