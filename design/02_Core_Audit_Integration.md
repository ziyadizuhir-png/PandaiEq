# Audit and integration · Phase 4
Baseline main e904f16a2bce8eff2703854bd4feef6d51bf916d; Git tree aaf51b08660cae21c031bea0424f46c003553a0c. 118 repository blobs compared: 118 equal. Research WP01–15, architecture 00–29 and references retained. Phase 3 README/STATUS and actual domain, DSP, audio, storage, worker, UI and tests inform interface. README describes vision, STATUS is readiness authority. No new research or DSP changes.

| Existing path | Prototype reuse | Constraint |
|---|---|---|
| domain/registry.ts | loadRegistry, compatibility | manual review only, autoCorrectionEligible=false |
| domain/fr.ts | parseFR, raw/compensated metadata | known rig and exact domain; linked, fit and seal |
| domain/target.ts | ranges, initial, pilot, target, targetGrid, compose, makeProfile, restoreProfile, renderText | six vector; calibration/global inactive |
| dsp/biquad.ts, optimizer.ts | via worker | quantized fit; max ten; not approved preset |
| workers/fit.ts | worker, 30 s timeout, cancel/revision | offline only |
| storage/profiles.ts | save, revision guard | immutable snapshot; separate localStorage target index, session library only |
| audio/offline.ts | verifyAudioGate only | no output, true peak/SPL not validated |
| ui/main.ts | original harness preserved | debug metadata at root |
| tests/core.test.ts | rerun nine tests | not physical/perceptual validation |

Invariants: tilt already -1, Bass +2 included, additional 0. Rig family does not prove fixture equivalence; reference provenance unresolved. Explicit attestation allows experimental offline fitting only. Existing <8k and 711 ≥100 Hz mask. No WP16, cross-rig pooling or conversion.

## Integration plan
1. Prototype separate design directory; build calls existing build then strips design TS. Original source untouched. UI state only: page, markers, revision, simulated loop. Actual model functions reused.
2. Before production: browser and owner review, then integrate presentation into src/ui. Implement authoritative IEM revision index, full backup/migration and transactional recovery, verified source data. Separate residual calibration and qualified observations.
3. Gate D: browser/destination response, quantization, actual sample rate, true peak, interruptions; then deliberate muted initiation, stop/watchdog, level matching. C0 requires baseline audition, fit, calibrated stimulus cap and time interlocks. UI cannot self-authorize. Never auto resume.
4. Smart Listening: validated real-music STFT ranking per architecture/11, explicit accept; no AI claims. Preference: qualified consent, same anchor, repeated sessions and held-out improvement before automatic transfer. No backend.
5. PWA and adapters after evidence.

COMPLETED: design files, baseline verification, build, syntax/static contract, core tests, visual drawings. PARTIAL: UI runtime wiring, session library, target backup/revision, manual import/fit, simulation. BLOCKED: browser execution, audible playback, true peak, calibration, hardware export, learned preference. NOT EXECUTED: mobile browser layout, touch/AT, usability/owner approval, real music, physical tests. No full TS compile or production readiness claim.
