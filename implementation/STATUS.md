# Implementation status — Phase 3

Baseline: 52ca23caae40461ad37681e0d0c27006f48a8c66.
Node v24.24.0. Research and architecture artefacts preserved. Refer to prior evidence and decision registers; new computational results below are not new perceptual evidence.

| Component | Status |
|---|---|
| Reference registry and measurement parsing | Limited prototype, hash/compatibility tests executed; fixture, normalization and licensing metadata remain unresolved |
| Canonical DSP / six-control / immutable layers | Numerical prototype, tested |
| Joint optimizer | Limited prototype; no export approval; coordinate method selected for simplicity, not proved superior to TRF |
| Portable manual target | TXT/CSV/JSON round trip tested; pinned Squiglink parser/interp tested, actual deployed UI/REW not executed |
| Local profiles | IndexedDB wiring implemented; browser transaction/eviction/migration not executed; backup currently profile only |
| Worker and rollback | Revision model tested; real browser worker lifecycle not executed |
| Audio | Offline PCM oracle validated; decode harness implemented but not exercised in browser; audible playback/mute/loop/A-B/smoothing intentionally blocked |
| Calibration and global learning | Interface/separate inactive layers only; not executed |
| Personal preference | Manual candidate, not transferable preference demonstrated |
| PWA/mobile/hardware | Not executed |

## Executed
- Node test runner: 9/9 tests, 0 failed. Tests aggregate several invariants per case.
- Build: success (native TS stripping, not full TS type check).
- SciPy 1.17.0 / NumPy 2.3.5 oracle: 9 cases (44.1/48/96 kHz); magnitude max 1.4870060738303437e-10 dB; phase max 6.167542171420237e-11 rad; PCM absolute max 0 with same SOS. See oracle.json. Analytic unit tests separately check shelf endpoints/Q and peak centers; group delay uses finite difference, not independently validated.
- Original pinned Python replay: all checks for original research numeric CSVs (except runtime) and SVGs completed. Dense grid median WRMS (5/100,10/100,10/500) 0.89869, 0.44482, 0.44447 dB; provisional gate 0/12,7/12,7/12. Dense max below 8 kHz 10.89392,5.32945,5.32444 dB. These differ from original coarse grid results by design.
- New core benchmark, 24 fits with 12 original traces in two modes, 48 kHz, 7000 nonlinear evaluations cap, 241/8193 point grids, intersection of measured frequency coverage, no extrapolation, 1 kHz alignment; equal cap is NOT equal computational effort (atom bank larger and early stop). No deep-dip/metadata eligibility gate here to isolate fitter, not an actionable correction preset. Peak median 0.470630 dB and worst local below 8k 4.746542 dB; mixed median 0.483327 dB and worst local 2.659364 dB. Both triage 8/12; no superiority claim. See core.csv for individual runtime, poles, boundary, upper residual, combined gain. Runtime is this Node execution, not Android/browser. Both fail 4 traces.
- Pinned actual Squiglink tsvParse/interp executed against both generated reference-based manual targets, 480 points, max error 4.988971014086019e-9 dB across TXT/CSV. No claim that all deployments, interpolation grid settings or normalization are identical. TXT loses metadata by design.

## Blocked / not executed
Playwright Chromium launch failed because executable not installed. WebAudio native equivalence, sample-rate route switching, actual PCM transient/inter-sample true peak, audio graph, integrated browser UI/IndexedDB, hardware PEQ export, real music and human listening remain unvalidated. Do not enable audible paths before safety gate. No dBFS-to-SPL conversion or acoustic safety claim. Reference upstream permission and transformation history unknown; original user-authorized repository copies retained but no additional external datasets are published. Full correction automatic eligibility is false.

## N-of-1 next step
1. Resolve exact rig/transformation evidence for chosen IEM and base reference; retain 711 and 5128 separate.
2. Run browser/OfflineAudioContext and impulse, cascade, shelf response, true peak and switching tests; compare quantized offline vs real audio, then cautiously enable manual playback, deliberately initiated by owner with stop/mute and hardware level control.
3. Add manual stable loops and level-matched randomized blind A/B; keep same excerpt and fit, repeat/reseat and record condition order. Record notes and preference deltas not final filters. Do not generalize to other listeners.
4. Validate target against held-out IEM and repeated sessions, including no-auto-transfer baseline; estimate test-retest and drift. No invented minimum number or universal threshold. Enable transfer only after personally meaningful improvement; preserve device calibration separately. Later add qualified session state, immutable full backup, calibrated cut-only residual, Smart Listening if useful.

Decisions independent of owner: lightweight no-build-dependency TS transpile instead of Vite, coordinate descent vs TRF (provisional), 48 kHz target basis convention, restricted live measurement bands and deep dip mask, only manual owner-attested offline fitting, no audible playback due to blocked gate, TXT import visualization only, partial local restore. All explicitly provisional and reversible. 

Static local server smoke: HTTP 200 for index, built UI JS, built Worker JS, registry manifest. Does not establish client-side browser execution. Benchmark peak-only runtime 83–310 ms, peak gain max 15.019 dB, upper residual max 9.924 dB; mixed runtime 58–267 ms, peak gain max 15.579 dB, upper residual max 7.325 dB. Max pole radius 0.998976 (peak) and 0.999024 (mixed). Combined gain exceeds per-filter +3 dB in both modes.
