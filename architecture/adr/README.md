# Architecture Decision Records · v1

Status ialah readiness cadangan. Keyakinan H/M/L merujuk kekuatan alasan reka bentuk, bukan keberkesanan manusia. Kod U merujuk ujian dalam matriks. Setiap rekod kekal proposed sehingga gate selesai. Lajur proposal termasuk risiko andaian yang dicabar, bukan semuanya spesifikasi README. Status bukti S dan N mengikut matriks asal. A1–A4 mengikut audit 02.

## D01 · IEM-first

Sokong semua rig sebagai sama → **Kunci rig dan channel** (retain). S5 S21 · [spesifikasi 03](../03_Scientific_Architecture.md). Cadangan kerja — Sahkan profile IE. Alternatif — tiada conversion atau salah alignment.

Asas — M berbeza load mengubah R−M. Tujuan — unknown → graph-only. Risiko — metadata tidak lengkap. Keyakinan H. U01 (unit/property) — Rig salah ditolak. READY FOR IMPLEMENTATION.

## D02 · Satu UI enam control

Dua mod → **Enam slider dengan butang alternatif** (retain). S18 N2 · [spesifikasi 21](../21_UI_UX_Architecture.md). Cadangan kerja — Satu halaman. Alternatif — lima control atau dua halaman.

Asas — residual Warmth bukan sifar. Tujuan — kekalkan autonomy dan undo. Risiko — beban kognitif. Keyakinan M. U02 (integration) — tugas keyboard dan TalkBack selesai. READY FOR LIMITED PROTOTYPE.

## D03 · Master Tilt

Tilt tetap −1 → **t mutlak dengan pivot 1k** (modify). N1 S0 · [spesifikasi 04](../04_Mathematical_Model.md). Cadangan kerja — Delta tunggal. Alternatif — tilt berganda atau shelf pair.

Asas — t−t₀=0 pada identity. Tujuan — jelas ketika reference berubah. Risiko — slope pilihan belum diketahui. Keyakinan H. U03 (unit/property) — R=M dan delta sifar beri sifar. READY FOR IMPLEMENTATION.

## D04 · Bass

105 Hz universal → **105 S=1 pilot** (Requires further research). N2 A2 · [spesifikasi 09](../09_Unified_Perceptual_Control_Engine.md). Cadangan kerja — uji 80 105 125. Alternatif — 80 atau 125.

Asas — B(Fc)=g/2. Tujuan — mudah dibanding. Risiko — seal. Keyakinan L. U04 (controlled listening) — uji flank dan preference buta. REQUIRES HUMAN LISTENING VALIDATION.

## D05 · Warmth

300 Q0.8 → **300 Q0.8 pilot** (retain). N2 · [spesifikasi 09](../09_Unified_Perceptual_Control_Engine.md). Cadangan kerja — uji lima vs enam. Alternatif — hapus atau ubah Q.

Asas — projection residual 0.117. Tujuan — label berasingan. Risiko — overlap. Keyakinan M. U05 (controlled listening) — uji tugas tanpa Warmth. REQUIRES HUMAN LISTENING VALIDATION.

## D06 · Vocals Clarity Air

label pasti → **PK2k PK5k HS10k** (Requires further research). N2 N4 S1 · [spesifikasi 09](../09_Unified_Perceptual_Control_Engine.md). Cadangan kerja — uji descriptor. Alternatif — adaptive atau fixed.

Asas — basis bertindih. Tujuan — elak peralihan centroid automatik. Risiko — masking treble. Keyakinan L. U06 (controlled listening) — ABX dan ketepatan label berasingan. REQUIRES HUMAN LISTENING VALIDATION.

## D07 · Reference identity

satu DF interchangeable → **multiple registry satu aktif** (modify). N3 S2 S14 · [spesifikasi 05](../05_IEM_Reference_Registry.md). Cadangan kerja — versioning. Alternatif — purata merentas rig.

Asas — delta maksimum 3.758. Tujuan — elak substitusi. Risiko — hak dataset. Keyakinan H. U07 (unit/property) — mismatch hash sekat fit. READY FOR IMPLEMENTATION.

## D08 · CrinEar proxy

anchor rasmi → **disabled default** (Requires further research). S0 S42 S20 · [spesifikasi 05](../05_IEM_Reference_Registry.md). Cadangan kerja — label proxy. Alternatif — JM sahaja.

Asas — LF bebas daripada tilt. Tujuan — tiada fail asal. Risiko — shelf sebenar unknown. Keyakinan L. U08 (controlled listening) — label proxy dan ujian naturalness. REQUIRES HUMAN LISTENING VALIDATION.

## D09 · FR import dan provenance

import dua kolum → **immutable bytes dan transforms** (retain). S8 S37 S5 · [spesifikasi 06](../06_Measurement_Engine.md). Cadangan kerja — audit metadata. Alternatif — in-place.

Asas — log-linear tepat untuk slope. Tujuan — replay tanpa kehilangan input. Risiko — seal tidak diketahui. Keyakinan H. U09 (unit/property) — NaN duplicate gap gagal. READY FOR IMPLEMENTATION.

## D10 · Correction IEM

inverse semua band → **intersection sah dan spill** (modify). S5 N7 · [spesifikasi 07](../07_Neutral_Correction_Engine.md). Cadangan kerja — weight dan mask. Alternatif — full reversal.

Asas — support terhad. Tujuan — trace kawasan gagal. Risiko — mask false negative. Keyakinan M. U10 (integration) — tiada boost correction pada dip dilarang. READY FOR LIMITED PROTOTYPE.

## D11 · Calibration pilihan

sweep menjadi correction → **cut opt-in selepas baseline** (modify). S6 S43 S19 · [spesifikasi 08](../08_Personal_Calibration_Engine.md). Cadangan kerja — residual berulang. Alternatif — boost atau skip.

Asas — Q seed dan half gain. Tujuan — gate C0. Risiko — sensitiviti. Keyakinan L. U11 (controlled listening) — reseat dan muzik mengesahkan. REQUIRES HUMAN LISTENING VALIDATION.

## D12 · Deep dip

boost automatik → **review sahaja** (reject). S5 N7 · [spesifikasi 07](../07_Neutral_Correction_Engine.md). Cadangan kerja — sekat. Alternatif — boost cap.

Asas — cancellation tidak dikenal pasti. Tujuan — elak risiko. Risiko — dip terlepas. Keyakinan H. U12 (unit/property) — uji cascade Fq−P tidak positif dalam mask. READY FOR IMPLEMENTATION.

## D13 · Calibration-aware

lindungi gain mutlak → **paired off/on** (modify). N1 · [spesifikasi 10](../10_Calibration_Aware_Interaction_Engine.md). Cadangan kerja — jaga local delta. Alternatif — local weighting.

Asas — eC=Fon−Foff−C. Tujuan — kos dua solve. Risiko — threshold sementara. Keyakinan M. U13 (numerical and platform) — cut −4 kekal dalam +3. REQUIRES COMPUTATIONAL VALIDATION.

## D14 · Import muzik sendiri

local import → **decode fail disokong** (retain). N4 S11 · [spesifikasi 11](../11_Smart_Listening_Engine.md). Cadangan kerja — bounded PCM. Alternatif — server.

Asas — Nframes×channels×4. Tujuan — privacy. Risiko — memory. Keyakinan M. U14 (integration) — codec salah kekal muted. READY FOR LIMITED PROTOTYPE.

## D15 · Smart Listening

energy sahaja → **V centered dan manual** (modify). N4 S23 · [spesifikasi 11](../11_Smart_Listening_Engine.md). Cadangan kerja — contrast. Alternatif — ML atau E.

Asas — V malar sifar. Tujuan — explainable. Risiko — belum ada muzik. Keyakinan L. U15 (controlled listening) — V shift invariant dan ABX muzik. REQUIRES HUMAN LISTENING VALIDATION.

## D16 · Manual loop dan A/B

loop bergerak → **sample frame sama** (retain). S11 S20 · [spesifikasi 14](../14_Real_Time_Audio_Engine.md). Cadangan kerja — lock. Alternatif — seek semula.

Asas — phase alignment. Tujuan — kurang bias. Risiko — crossfade null. Keyakinan M. U16 (integration) — tiada lompat masa atau aras. READY FOR LIMITED PROTOTYPE.

## D17 · ≤10 PEQ joint

sepuluh mencukupi → **peak TRF offline** (retain). N1 N7 A1 · [spesifikasi 12](../12_Unified_PEQ_Optimization_Engine.md). Cadangan kerja — residual wajib. Alternatif — mixed atau quotas.

Asas — bounded J. Tujuan — diagnostic dan rollback. Risiko — local minima. Keyakinan M. U17 (integration) — n≤10 dan residual dilapor. READY FOR LIMITED PROTOTYPE.

## D18 · Canonical shelf

shelf Q generic → **RBJ-1** (replace). S12 S13 A2 · [spesifikasi 13](../13_Canonical_Filter_Representation.md). Cadangan kerja — S eksplisit. Alternatif — salin Q.

Asas — alpha ikut slope. Tujuan — adapter keyed. Risiko — convention luar. Keyakinan H. U18 (unit/property) — shelf midpoint dan pole sah. READY FOR IMPLEMENTATION.

## D19 · Real-time preview

native assumed equivalent → **dual chain locked** (modify). N6 S12 · [spesifikasi 14](../14_Real_Time_Audio_Engine.md). Cadangan kerja — uji impulse. Alternatif — Worklet.

Asas — gain linear komplementari. Tujuan — native minimum. Risiko — browser tiada. Keyakinan M. U19 (numerical and platform) — cascade ≤0.1 dB sementara. REQUIRES COMPUTATIONAL VALIDATION.

## D20 · Hearing safety

volume app selamat → **interlock D C0** (modify). S7 S11 · [spesifikasi 15](../15_Headroom_and_Safety_Architecture.md). Cadangan kerja — mute dan stop. Alternatif — meter dBFS sahaja.

Asas — tiada peta SPL. Tujuan — tiada exposure claim. Risiko — laluan hardware. Keyakinan H. U20 (device lab) — fault mute dan watchdog. BLOCKED.

## D21 · Combined headroom

gain individu → **render selepas quantization** (modify). N7 A2 · [spesifikasi 15](../15_Headroom_and_Safety_Architecture.md). Cadangan kerja — preamp dan true peak. Alternatif — limiter sahaja.

Asas — max jumlah response. Tujuan — elak clip. Risiko — inter-sample peaks. Keyakinan H. U21 (numerical and platform) — meter reference dan fade lulus. REQUIRES COMPUTATIONAL VALIDATION.

## D22 · Individual profiles

preset per IEM → **snapshot atomik** (retain). N5 · [spesifikasi 19](../19_Data_and_Persistence_Architecture.md). Cadangan kerja — simpan berasingan. Alternatif — singleton.

Asas — revision immutable. Tujuan — recovery. Risiko — eviction. Keyakinan M. U22 (unit/property) — restore dan rollback tepat. READY FOR IMPLEMENTATION.

## D23 · Transfer preference

auto global → **theta opt-in median** (Requires further research). N5 S20 · [spesifikasi 16](../16_Global_Preference_Engine.md). Cadangan kerja — holdout. Alternatif — mean atau hierarchical.

Asas — device weighting. Tujuan — elak bias sesi. Risiko — nonidentifiable. Keyakinan L. U23 (controlled listening) — held-out advantage dan CI. REQUIRES HUMAN LISTENING VALIDATION.

## D24 · PEQ export

format umum → **encode parse refit** (modify). S33 S34 A4 · [spesifikasi 17](../17_PEQ_Export_Architecture.md). Cadangan kerja — semak destination. Alternatif — blind conversion.

Asas — post-round response. Tujuan — elak mismatch. Risiko — firmware. Keyakinan M. U24 (device lab) — import sebenar dan loopback. BLOCKED.

## D25 · Local-first

React tetap → **vanilla TS Vite** (retain). S12 · [spesifikasi 18](../18_Software_Architecture.md). Cadangan kerja — ukur dahulu. Alternatif — React Svelte Vue.

Asas — satu reducer. Tujuan — kurang dependency. Risiko — cache. Keyakinan M. U25 (integration) — boot dan offline diuji. READY FOR LIMITED PROTOTYPE.

## D26 · Graph playback export

graf ideal sahaja → **hash Fq dan Fplay** (modify). S12 N6 · [spesifikasi 13](../13_Canonical_Filter_Representation.md). Cadangan kerja — ukur actual. Alternatif — render ideal.

Asas — bezakan empat response. Tujuan — mesti dengar final. Risiko — adapter. Keyakinan M. U26 (numerical and platform) — hash berbeza blok export. REQUIRES COMPUTATIONAL VALIDATION.

## D27 · Immutable interaction

stack PEQ → **tepat satu z dan C** (retain). N1 A2 · [spesifikasi 04](../04_Mathematical_Model.md). Cadangan kerja — compose asal. Alternatif — reuse output.

Asas — D=T−M+C. Tujuan — deterministik. Risiko — metadata. Keyakinan H. U27 (unit/property) — uji ulang edit dan identity. READY FOR IMPLEMENTATION.

## D28 · Async cancellation

main thread fit → **UUID revision key** (modify). N7 · [spesifikasi 18](../18_Software_Architecture.md). Cadangan kerja — Worker. Alternatif — debounce sahaja.

Asas — urutan monotonik. Tujuan — cegah stale. Risiko — worker macet. Keyakinan H. U28 (unit/property) — A B A stale ditolak. READY FOR IMPLEMENTATION.

## D29 · Portable target penuh

PEQ sahaja → **T=R+P dengan enam delta** (modify). N5 A2 · [spesifikasi 16](../16_Global_Preference_Engine.md). Cadangan kerja — asingkan preference. Alternatif — average PEQ.

Asas — M dan C tidak masuk T. Tujuan — reusable. Risiko — belum diuji manusia. Keyakinan H. U29 (integration) — target tetap selepas C diubah. READY FOR LIMITED PROTOTYPE.

## D30 · Target export import

teks tanpa manifest → **TXT CSV JSON sidecar** (modify). A3 A4 · [spesifikasi 17](../17_PEQ_Export_Architecture.md). Cadangan kerja — kunci rig. Alternatif — angka tanpa metadata.

Asas — offset diketahui. Tujuan — interoperability. Risiko — deployment berbeza. Keyakinan M. U30 (integration) — parser pinned dan roundtrip. READY FOR LIMITED PROTOTYPE.

## D31 · Versi edit backup target

overwrite → **fork parent hash** (retain). A2 N5 · [spesifikasi 19](../19_Data_and_Persistence_Architecture.md). Cadangan kerja — snapshot. Alternatif — edit fail asal.

Asas — provenance DAG. Tujuan — undo dan consent. Risiko — hak sumber. Keyakinan M. U31 (integration) — restore dependency lengkap. READY FOR LIMITED PROTOTYPE.

## D32 · New IEM autofit

auto apply → **explicit target fit** (modify). N3 N7 A1 · [spesifikasi 16](../16_Global_Preference_Engine.md). Cadangan kerja — holdout dahulu. Alternatif — auto transfer.

Asas — T−Mbaru tanpa C lama. Tujuan — pengguna pilih. Risiko — bias rig. Keyakinan M. U32 (integration) — rig mismatch ditolak dan audition. READY FOR LIMITED PROTOTYPE.

## D33 · Scientific traceability

roadmap umum → **ADR dan gate** (retain). S10 S20 · [spesifikasi 23](../23_Testing_and_Validation_Architecture.md). Cadangan kerja — ledger. Alternatif — skor tunggal.

Asas — CI kesan. Tujuan — audit. Risiko — review bebas. Keyakinan H. U33 (unit/property) — semua requirement dipaut. READY FOR IMPLEMENTATION.

## D34 · Performance

WASM awal → **benchmark JS dahulu** (Requires further research). N7 · [spesifikasi 22](../22_Performance_Architecture.md). Cadangan kerja — ukur dahulu. Alternatif — Rust native.

Asas — memory per frame. Tujuan — tiada port pramatang. Risiko — peranti belum diuji. Keyakinan L. U34 (numerical and platform) — ukur p95 dan dropout. REQUIRES COMPUTATIONAL VALIDATION.
