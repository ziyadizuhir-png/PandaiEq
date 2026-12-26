# Pandai EQ – JM-1 DF pilot v1

Dua eksport asal dibekalkan oleh pemilik projek pada 26 Disember 2026. Kedua-duanya mempunyai tilt −1 dB/oct dan bass shelf berlabel B105 +2 dB. Berdasarkan konvensyen pemilik projek, fail tanpa ∆ ialah untuk B&K 5128 dan fail ∆ ialah untuk 711.

| Rig yang dinyatakan | Fail |
|---|---|
| B&K 5128 | [jm1-df-5128-tilt-n1-b105-p2.txt](jm1-df-5128-tilt-n1-b105-p2.txt) |
| 711-type | [jm1-df-711-tilt-n1-b105-p2.txt](jm1-df-711-tilt-n1-b105-p2.txt) |

Setiap fail mengandungi 480 pasangan frekuensi dan magnitude. Frekuensi menaik daripada 20 hingga 20186.382308152035 Hz. Semua nilai finite. Bait asal dipelihara dan hash tersedia dalam [manifest](manifest.json).

**Default pilot** — Master Tilt −1 dB/oct dan Bass tambahan 0 dB kerana tilt −1 dan lift +2 dB sudah berada dalam fail. Warmth, Vocals, Clarity dan Air bermula pada 0 dB. Jangan menambah slope atau shelf yang sama kali kedua.

Label rig berasal daripada konvensyen pemilik, bukan pengesahan peralatan makmal. Sejarah compensation, normalisasi, definisi slope shelf dan sumber upstream tidak dibekalkan. Jangan anggap ∆ sebagai sasaran compensated tanpa bukti. Jangan campurkan kedua-dua curve. Auto-correction kekal tidak layak sehingga provenance dan padanan rig disahkan mengikut [architecture registry](../../architecture/05_IEM_Reference_Registry.md). Nilai melebihi 20 kHz dipelihara sebagai titik sumber, bukan jaminan ukuran sah.

Fail ini merupakan default calon Pandai EQ untuk prototaip, bukan target rasmi CrinEar. Pemilik memberi izin untuk upload ke repository ini. Lesen upstream belum didokumentasikan, jadi hak edaran lanjut perlu disemak sebelum bundling release.
