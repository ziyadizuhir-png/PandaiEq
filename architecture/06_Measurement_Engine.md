# Measurement Engine

Fail teks UTF-8 BOM pilihan, titik perpuluhan, delimiter tunggal pilihan tab, comma atau whitespace. Header eksplisit Hz,dB atau komen baris * dibenarkan. Format lain guna adapter berasingan. Baca sebagai teks, jangan eval atau percaya extension. Had pilot 4 MiB dan 100000 baris FR sebelum parse. Simpan bytes asal berhash di stor tempatan dengan izin, asing daripada array diproses. Batal import tidak mengubah measurement aktif.

1. Pastikan setiap baris dua nombor decimal finite, f>0 menaik ketat, tiada duplicate. Laporkan baris dan sebab bagi NaN/Inf, mismatch unit, baris separa atau encoding rosak. Jangan senyap sort atau merge. Channel L/R dipilih eksplisit. Mono bukan andaian kiri.
2. Catat operator/source, unit, rig, fixture, calibration, channel, tips, depth, seal, ANC, firmware, smoothing dan transform. Data unknown boleh dilihat sebagai trace sahaja. Ketidakpadanan keadaan antara L/R memutus pasangan. Jangan mirror atau isi channel hilang.
3. Ambil intersection support asal sebelum resample. Label setiap gap >1/6 octave sebagai missing untuk pilot. Tiada extrapolation. Uji log-linear pada garis log tepat. Normalize melalui A dalam laporan 04. Raw kekal immutable. Default tanpa smoothing. Eksperimen Gaussian σ=2 bin pada grid baseline hanya dalam interval sah dengan kernel ±3σ dinormalkan semula. Banding residual terhadap raw.
4. Untuk reseat gunakan median setiap bin selepas alignment dan MAD=median|x−median x|. Tanda leakage LF melalui perubahan bentuk selepas reseat dan sahkan seal dahulu. Tiada inference diagnosis daripada imbalance. Jika anchor tidak stabil banding median 500–1500 sebagai analysis alternatif, minta review, jangan tukar anchor automatik.
5. IEC 60318-4 menyatakan 100–10000 Hz (S5). Gunakan intersection skop dan metadata, hadkan correction automatik pilot lagi kepada <8 kHz. 5128 memerlukan uncertainty sendiri. Depth dan beban kanal menjejaskan transfer. [Batas bukti](../research/13_IEM_Reference_Comparative_Study.md).

Ujian failure menyuntik duplicate, missing anchor, compensated salah dan perbezaan fit. Expected import batal atau graph-only tanpa mengubah hash preset aktif.
