# Personal listening & local feedback
The ordinary Tune and Listening screens offer direct personal listening without activation; this is an experimental build, not a scientifically qualified production release. The static shell may be served on HTTPS without distributing pilot curves or owner data.
It separates the **digital audio gate** from scientific and reference-provenance
approval. Normal audio and neutral playback are enabled independently of scientific qualification. There is no automatic learning
from these tests, no cross-rig conversion/pooling, no calibration transfer and
no automatic target application. No user data is uploaded.

## Android / Chrome hosted PWA (preferred once deployment is verified)
- Open the verified experimental PWA: https://ziyadizuhir-png.github.io/PandaiEq/ (semak build-info.json untuk versi sebenar). Chrome menu → Install app when offered, then launch from Home.
- On first online launch the app automatically retrieves both already-hosted originals from the pinned public GitHub repository revision, verifies their exact hashes and stores them locally. No Termux or manual reference selection is normally needed. If download fails, retry or select only the missing original file(s). Never edit the file or bypass hash verification.
- Backup first before clearing site data, or migrating from the old loopback origin; installed HTTPS and localhost have separate storage. Reference curves and music are not in public assets or public service-worker caches. Updates are offered explicitly.
- The following loopback procedure is fallback only.

## Android / Chrome local loopback
1. Download the successful CI artifact `pandai-mvp-shell` from the exact run in
   PROJECT_STATUS.md; extract one folder in Termux-accessible storage. The archive
   deliberately omits restricted reference TXT bytes. Keep both authorized
   original pilot TXT files in an accessible directory (e.g. Downloads).
2. One-time Termux setup: `pkg install python`, then `termux-setup-storage`.
3. In the extracted shell directory run:
   ```sh
   python owner-start.py --reference-dir ~/storage/downloads
   ```
   The script finds the exact original bytes by manifest SHA-256, not filenames.
   Alternatively supply `--5128 /path/file.txt --711 /path/file.txt`.
   It rejects mismatches and binds only to 127.0.0.1:4173. Once both originals
   are installed, subsequent starts only need `python owner-start.py`.
4. Open http://127.0.0.1:4173/ in Chrome. Install via browser menu if supported.
   Use the same origin/port to preserve IndexedDB. Do not expose the server
   to LAN or internet. Do not use an older cached build; close other tabs and
   reopen, check build-info.json if necessary.
5. For cleanup STOP; Ctrl+C in Termux. Export My Sound/library
   plus the separate feedback report before clearing browser site data.

## Owner checklist (BM)
- Mulakan dengan volume hardware rendah dan hentikan EQ luaran bagi mengelakkan
  EQ bertindih. Buka Pandai EQ; tiada mode atau pengaktifan tambahan.
- Import FR raw; isi nama, rig, units Hz/dB, pilih reference sepadan, tandakan
  deklarasi fit/seal jika benar. Advanced hanya untuk bukti domain terperinci.
  Draf keluarga rig bukan bukti fixture setara.
- Import muzik sendiri (mono/stereo; max 128 MiB compressed, 256 MiB decoded; no silent truncation). Full Track Loop default. Tekan Play sekali untuk siapkan actual-rate fit dan mula selepas semakan. Tanpa FR serasi, Play menggunakan neutral diagnostic; tiada correction tidak serasi. STOP membatalkan persediaan. Laraskan tujuh slider termasuk Mid Body dan semak
  fitted/applied distinction; jika fit failed, jangan paksa.
- Uji STOP, pause, seek, loop, bypass, DAC attach/detach, screen lock/background.
  Jangan naikkan volume mendadak: digital cap bukan SPL. Jika senyap,
  semak status, route, hardware volume; jangan mengejar volume tinggi.
- Lock 3–20 s muzik. Prepare matched A/B (Original/current, previous/current,
  calibration off/on atau Mid Body/six). A/B kekalkan excerpt; attenuation
  sementara, offline BS.1770-based match, bukan perceptual certification.
- Untuk blind: buat dua fit berbeza, lock loop, Prepare previous/current, dengar
  A dan B, vote/tie/skip. Hidden repeat; tidak boleh vote jika actual banks sama.
  Hanya owner experimental vote, tidak qualified.
- Smart Listening: analysis automatically prepares seven rankings; pilih control, accept Smart Loop atau manual loop, jangan bertukar automatik semasa A/B. Laporkan kegunaan sebenar.
- Calibration: confirm fit, pilih region 200–8000 Hz, stepped, warble atau
  sweep logaritma sebenar (maksimum 6 s, 200–8000 Hz, forward/reverse); Current Tuned EQ default, Neutral Diagnostic explicit. Play short signal memerlukan tap setiap kali; stepped/warble 0.75 s, minimum rest 2 s, no automatic repeats. Mark suspected anomaly,
  repeat/reseat, refine. No diagnosis, no dip boost, no equal-loudness flattening.
  Simpan draft, Preview paired fit, pilih calibration A/B untuk music validation.
  Jangan anggap cadangan cut disahkan sebelum listening verification.
- Mid Body ialah slider keempat pada Tune, 800 Hz Q1 ±3 dB. Old six-control profiles load with Mid Body=0 and unchanged target. New seven-control basis remains scientifically experimental; optional research comparison remains separate.
- My Sound → save manual revision; import another native IEM with matching
  reference; Apply saved My Sound with explicit manual consent; listen only
  after independent fit checks. Unknown rig, compensated/mismatch/leak cases
  remain graph-only. No automatic cross-rig use.
- Settings → Feedback & diagnostics → pilih fungsi → Pass / Fail / Unsure + comment optional.
  Download validation report. Review comments before sharing. No audio,
  FR, music hashes, or IEM names in diagnostic report. The feedback journal is
  separate from IndexedDB My Sound and from scientifically qualified observations.

## Digital safeguards
Actual context 44.1/48/96 kHz only; quantized ≤10 RBJ PEQ, stable poles,
S=1 shelves, optimizer feasibility/deep-dip protection. Every owner bank is checked
against native response (≤0.1 dB, ≤0.02 rad) and canonical impulse (≤1e-4 PCM)
plus bounded sample gain and rendered stress proxy.
The combined L1 impulse bound constrains input-normalized sample magnitude to
≤−18 dBFS before capped owner volume and comparison attenuation. Native chain
starts muted, ordinary EQ swaps preserve the source and use 25 ms bank priming plus 35 ms complementary crossfade. Two independently bounded banks coexist briefly; at most ten settled physical filters. Stop, seek, loop application and safety interruptions can use fades. Volume defaults 25%, capped 50%. Short tones cap 0.02 and guided sweep cap 0.005 before volume,
raised-cosine edge ramps, cutoff/rest and persistent STOP. True peak proxy is not
a complete DAC reconstruction certificate; no SPL or acoustic safety claim.
Supported browser sink/device/state/visibility/pagehide events mute; route
events invalidate the bank. Some hardware changes are not surfaced by mobile
browsers, so physical-device validation remains necessary. No automatic audible
resume after interruption or reload. No hardware export validation.

### Consolidated build
Seven visible Tune sliders, Full Track Loop by default. Owner Testing still requires explicit session activation, then low hardware volume and deliberate Play. On hosted shell, the original 5128 and 711 pilot files load automatically from their existing repository location; manual selection is fallback only, wrong hashes fail closed. No reference bytes are part of the public shell. Select rig explicitly; unknown/mismatch is graph-only. For residual testing use Current Tuned EQ, confirm fit/seal, keep hardware volume low, stop at discomfort, use short sweep and rest. Mark start, center, end, refine conservative gain/Q, reseat and repeat. Preview ON/OFF with matched music; accept explicitly only if useful. Download feedback; no private files uploaded. See CONSOLIDATED_RELEASE.md.
