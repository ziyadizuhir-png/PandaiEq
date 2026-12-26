# Playback · graph fizikal

Source PCM segerak → preamp laluan → cascade Fq mengikut channel → gain comparison → gain fade → sum → master mute → destination. Tone melalui cap tambahan sebelum laluan sama. Bypass ialah bank kosong dengan attenuation mencukupi. Dalam LTI scalar gain malar commute dengan filter. Preamp di hadapan mengurangkan internal peak. Gain berubah mengikut masa tidak commute. Letakkan envelope selepas filter dan master kill terakhir. Periksa state dalaman terutama fixed point.

## Lifecycle

Satu AudioContext selepas gesture, mula muted. Baca sampleRate dan semak decoder, route, permission, output channels. Satu source fan-out ke A dan B memastikan playhead sama. Linked stereo mengekalkan L/R, independent melalui splitter dan merger eksplisit. Larang downmix senyap. Gunakan BiquadFilterNode PK dan shelf S=1 jika verified. Jika S lain, refit untuk jenis disokong atau sekat. Tiada filter parsing dalam callback. Worker tidak memanggil audio API.

Jadual pada currentTime. Loop interval frame [start,end), bina buffer seam sekali dengan overlap raised cosine komplementari 20 ms sementara. Ulang buffer sama untuk kedua-dua chain. Pada seek atau edit, bina chain baharu gain 0, preroll PCM sama untuk settle, kemudian crossfade. Seed preroll sampel ceil(log(1e−5)/logρ) bagi 0<ρ<1, sifar untuk identity. Uji tail impulse berasingan kerana repeated poles boleh lebih lambat. Jika tidak cukup sejarah, mulakan loop semula secara muted dengan sejarah cyclic.

Switch 30 ms pilot y=(1−u)A+uB dengan u ramp 0→1. A=B memberi unity, A=−B memberi null pada tengah. Tiada penilaian ketika transition. Sahkan render termasuk tail, periksa phase dan click. Jangan ubah parameter chain audible mendadak. Slider membina snapshot baharu. A dan B diukur mengikut BS.1770 pada petikan sama. Gunakan target lebih rendah dan trim negatif sahaja, fine match buta jika perlu kemudian common attenuation. Jika meter gated tidak sah, disable matched trial. Gain ini tidak disimpan dalam preset.

Stop, pagehide, tab hidden, context suspended/interrupted, perubahan output diketahui atau Fs mismatch → set master 0, batalkan automation dan source terjadual, disconnect nodes, tamat worker audio, invalid trial. Jangan auto-resume. Route detection mungkin tidak lengkap. Jika tidak boleh dipercayai, matikan calibration. Dispose terakhir close context, release PCM dan object URL. AudioWorklet hanya jika native gagal pada fungsi yang dibuktikan perlu dan benchmark menyokong. Tiada lock, I/O atau allocation berkala pada render thread.
