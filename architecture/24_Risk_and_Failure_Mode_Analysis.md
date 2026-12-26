# FMEA · operasi dan residual risk

Kritikal bermakna risiko output tidak terkawal atau pendedahan data. Tinggi menggagalkan kesahan saintifik, data atau release. Sederhana memburukkan tugas dengan fallback tersedia. Tiada probability dianggarkan. Setiap baris ialah fault injection yang perlu diuji dengan semakan output dan state pemulihan. U merujuk matriks 27. Semua ujian integrasi ini masih terbuka.

|ID dan punca|Kesan|Tahap|Pengesanan|Pencegahan|Pemulihan|Baki risiko|Ujian|
|---|---|---|---|---|---|---|---|
|F01 label rig salah|EQ salah|Tinggi|semak ID calibration|allowlist|graph only|metadata palsu|U07 tukar fixture|
|F02 offset anchor hilang|gain bias|Tinggi|identity dan anchor|A sekali|reimport|notch anchor|U03 offset +10|
|F03 transform tidak diketahui|duplicate shelf|Tinggi|chain hash|manifest wajib|sekat auto|versi vendor|U07 kosongkan bass|
|F04 treble berubah selepas reseat|peak palsu|Tinggi|MAD|mask|ulang fit|anatomi|U10 ubah HF|
|F05 cancellation dip|boost berisiko|Kritikal|flag dan Fq−P|larang boost|bypass|dip tidak dikesan|U12 notch dalam|
|F06 stack +gain|overload|Kritikal|max cascade|preamp|mute dan refit|internal overflow|U21 sepuluh +3|
|F07 slope dua kali|imbangan berubah|Tinggi|R=M|delta tunggal|reset z|t₀ salah|U03 edit berulang|
|F08 calibration duplicate|cut berlebihan|Tinggi|ID dan overlap|set unik|rollback|dua nama|U27 duplicate|
|F09 θ ditambah dua kali|taste bias|Tinggi|compare stored T|seed sekali|fork semula|import legacy|U29 reload|
|F10 pole luar circle|output tidak stabil|Kritikal|Jury dan roots|validate setiap encoding|mute|finite precision|U18 pole unity|
|F11 rounding Q|response meleset|Tinggi|delta max|round trip|refit|DSP tersembunyi|U26 steps kasar|
|F12 inter-sample peak|clipping|Kritikal|true peak selepas render|guard gain|mute dan batal|downstream gain|U21 overshoot|
|F13 solver timeout|fit separa|Tinggi|status dan residual|budget eksplisit|draft|local minima|U17 hentikan awal|
|F14 race worker|audio lama|Tinggi|revision UUID|revoke|discard|buffer leak|U28 susunan songsang|
|F15 map rosak|cut salah|Tinggi|hash bracket|FK dan session|C=0|fit berubah|U11 H<T|
|F16 bias device|transfer salah|Tinggi|holdout|group dan consent|quarantine|bias sepunya|U23 salin sesi|
|F17 riff dipilih|vokal tiada|Sederhana|laporan pengguna|coverage dan manual|tukar loop|masking|U15 riff only|
|F18 hash export berbeza|bunyi lain|Tinggi|parse semula|hash audition|audition semula|vendor DSP|U26 tukar Fs|
|F19 unsupported S|shelf salah|Tinggi|capability|deny unknown|profil lain|firmware baharu|U24 S tiada|
|F20 context suspended|trial tidak sah|Kritikal|statechange|watchdog|muted|event lewat|U19 background|
|F21 route berubah|aras berubah|Kritikal|route event|interlock|re-arm manual|API tak lengkap|U20 cabut DAC|
|F22 decode besar|OOM|Tinggi|preflight|limit chunk|fail pendek|codec buffer|U14 fail besar|
|F23 quota atau eviction|hilang target|Tinggi|transaction abort|backup|restore fork|tiada backup|U31 simulasi quota|
|F24 upload tanpa izin|privasi|Kritikal|network audit|local only|henti dan maklum|salinan luar|U25 inspect requests|
|F25 lesen salah|agihan tidak sah|Tinggi|license review|rights gate|recipe sahaja|derived rights|U30 rights unknown|
|F26 sidecar salah|auto-fit silang rig|Tinggi|hash teks|gate import|view only|sidecar palsu|U32 tukar hash|
|F27 mapping graph bocor|blind bias|Sederhana|reader audit|hide labels|ulang block|ingatan peserta|U02 TalkBack|
|F28 klik stop tersekat|tone berterusan|Kritikal|watchdog|scheduled stop|revoke|hardware fault|U20 block UI|
