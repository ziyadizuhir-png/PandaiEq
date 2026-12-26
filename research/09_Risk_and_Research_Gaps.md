# WP14 · Risiko, containment dan semakan skeptikal

## Keselamatan pendengaran

[WHO](https://iris.who.int/bitstream/handle/10665/280085/9789241515276-eng.pdf) menerangkan risiko terkumpul mengikut masa dan aras. Contoh 80 dB selama 40 jam seminggu tidak menentukan tetapan telefon yang selamat. Sensitiviti IEM, output DAC, seal, volume OS dan sumber lain tidak diketahui. dBFS, dBTP dan LUFS tidak mengukur SPL telinga. Tiada status “selamat” berdasarkan nilai digital.

- Mulakan muted, minimumkan volume hardware, semak laluan pada bahan biasa dengan aras rendah. Tone hanya atas tindakan sedar, fade masuk/keluar, burst pendek dengan auto-stop dan jeda. Tiada sweep tanpa pengawasan. Jangan menaikkan aras untuk mengejar frekuensi yang tidak didengar.
- Lalukan tone, bypass, muzik dan comparison melalui master yang sama dengan had tambahan tone. Batalkan selepas route change, resume, tab tersembunyi atau kegagalan DSP. Kembali muted. Sediakan stop yang sentiasa boleh dicapai.
- Hentikan serta-merta jika sakit, tidak selesa, telinga berdengung atau pendengaran terasa berubah. Jangan sambung sesi jika simptom berterusan. Dapatkan penilaian profesional. Tiada fungsi diagnosis.

## Integriti isyarat

Peak sinus gabungan G=max(0,max F). Tetapkan preamp awal −G−margin, kemudian render PCM sebenar termasuk crossfade dan gain matching. Periksa [true peak](https://www.itu.int/rec/R-REC-BS.1770) dengan meter disahkan selepas resampling. Kurangkan kedua-dua laluan bersama jika perlu. Margin pilot 1 dB tidak menjamin bebas clipping. Norma maksimum response tidak membatasi semua peak transient. Limiter yang aktif boleh membocorkan identiti A/B, jadi batalkan trial dan render semula. Uji silence, impulse, noise, inter-sample overshoot, bypass dan state lama. Jangan eksport jika preamp wajib tidak boleh dipastikan tanpa amaran dan penyelesaian attenuation.

|Risiko|Bagaimana keputusan boleh salah|Tindakan atau syarat buka|
|---|---|---|
|Rig dan seal|LF leak menjadi taste, dip treble menjadi boost|sekat auto-fit, ulang L/R dan reseat|
|Overfit|WRMS kecil menyembunyikan residual 5 dB di band penting|lapor max tempatan dan penalti confidence|
|Solver|status had kelihatan seperti convergence|papar status, semak semula, rollback|
|Transfer|semua device berkongsi bias database|holdout database dan pengguna, asingkan rig|
|UI|graf mempengaruhi pilihan dan slider menyebabkan lompatan aras|blind comparison dan guard output|
|Lesen dan privasi|fail muzik atau FR menjadi aset awam|jangan commit sumber, sahkan hak penggunaan|
|Platform|decoder atau importer mentafsir Q berlainan|ukur loopback, sekat format belum disahkan|

## Semakan lawan hujah

Semakan ini dilakukan oleh penyelidik yang sama, belum peer review bebas. Kelebihan 10 band boleh berpunca daripada degree of freedom tambahan pada grid latihan. Ulang dengan reseat tertinggal dan grid lebih padat. Peak di sempadan 20 kHz dipengaruhi extrapolation hujung serta had Fc. Sebaliknya residual besar di bawah 8 kHz juga wujud. Weight 0.15, batas gain, normalisasi tunggal dan gain penalty boleh mengubah ranking. Oracle learning mengetahui label yang tiada dalam aplikasi. Bukti semasa tidak menyokong pelancaran sebagai kalibrasi saintifik pengguna.
