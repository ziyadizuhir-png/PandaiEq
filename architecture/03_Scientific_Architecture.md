# Domain saintifik · satu sumber bagi setiap kesan

Pisahkan domain pengukuran, niat pengguna, anggaran dan realisasi. Input tidak berubah. Setiap objek membawa ID revision, hash dan links kepada parent. Hanya reducer boleh menukar pointer aktif. [Kontrak](schemas/domain.ts) dan [aliran](diagrams/flows.md).

|Lapisan|Pemilik dan output|Had penggunaan|
|---|---|---|
|1. Raw M|importer menyimpan bait dan channel|tiada penulisan semula|
|2. Transform|measurement menghasilkan M̂ dan mask|ordered history, bukan tekaan rig|
|3. Reference|registry menghasilkan R̂|satu revision aktif|
|4. Tilt|control mengira t−t₀|slope asas sudah dalam R̂|
|5. Correction|composer menghasilkan R̂−M̂|tiada slot fizikal|
|6. Calibration|map menghasilkan C khusus fit|hanya residual disahkan|
|7. Personal|editor menghasilkan vektor z sesi|tilt delta dan lima gain tambahan|
|8. Global|learner menghasilkan θ dan T|salin untuk memulakan z sekali|
|9. Ideal|composer menghasilkan D|nilai tidak diketahui dikekalkan missing|
|10. Realizable|solver menghasilkan F*, adapter menghasilkan Fq|kira semula selepas quantization|
|11. Actual|validator mengukur Fplay atau hardware|unknown sehingga diukur|

Target penuh ialah R̂+P(z), termasuk tilt dan shelf sedia ada melalui R̂. Gunakan satu laluan sama ada target materialized atau bina daripada basis. Calibration, preamp, A/B, bias peranti dan PEQ tidak pernah menjadi sebahagian target. Naturalness diukur sebagai kebolehpercayaan timbre, preference sebagai pilihan, accuracy sebagai residual relatif anchor. Magnitude IEM tidak menentukan phase akustik atau tekanan gegendang pengguna. [S20 dan protokol](../research/15_Naturalness_Validation_Protocol.md).
