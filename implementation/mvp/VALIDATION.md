## Personal learning update
Personal candidates now use seven-control observations within a matching native binding, equal device-group weighting, dispersion and holdout diagnostics; candidate acceptance is explicit. Blind A/B choices from two distinct checked fits may contribute, but ties/skips and calibrated or incompatible evidence do not. Scientific qualification and physical validation are unchanged. Verified [Chromium CI run 52083257568](https://github.com/ziyadizuhir-png/PandaiEq/actions/runs/52083257568): 41/41 Node tests and 16/16 browser suites passed, including blind personal learning, saved candidate reload, Auto EQ, seven slider drag with 8 updates and 1 source start in 1.518 s, six mobile widths, offline reload and update. Silent-sink tests are not physical playback validation.

## Audio availability clarification
Normal audio and neutral playback are enabled. Actual runtime DSP checks remain mandatory; scientific preference qualification and physical/acoustic validation remain independent. No static production-locked flag controls ordinary Play. Historical results below describe their own checkpoints.

## Direct listening update
Normal Play/Start no longer requires Owner Testing activation. Runtime audio checks and explicit playback remain mandatory; scientific and physical qualification have not been changed. FR raw matching selected rig/reference uses an item-scoped draft; unknown/incompatible stays graph-only. New browser regression checks absence of activation screen, no autoplay, one-tap checked playback/neutral playback, STOP and feedback persistence. See current Actions for executed results; historical gate records below describe their own checkpoints.

# Phase 6B — Validation matrix
| Gate | Implementation and evidence | Status |
|---|---|---|
| 1 Domain | Core and Chromium FR import; unknown/mismatch blocked, review and environment fingerprint, target roundtrip | PARTIAL: pilot provenance and fixture correspondence unresolved, offline drafts only |
| 2 DSP | Core and browser native S=1 PK/LS/HS, ≤10 filters, quantized cascade, independent SciPy, stale results and local residuals | COMPLETED for tested numerical path; UI optimizer remains peak-only at 48 kHz, provisional triage |
| 3 Browser DSP | 15 static cases at 44.1/48/96 kHz; magnitude, phase and PCM under unchanged gates | COMPLETED for specified Chromium/native path; not Safari or all devices |
| 4 Safety | Muted native chain, conservative sample-bound candidate, 15 stress + 3 transition cases, 3 real-time silent-sink lifecycle cases | PARTIAL. True peak is an 8× resampling proxy, not a certificate. Physical route, DAC, output lifecycle and owner graph integration BLOCKED |
| 5 Interaction | Actual manual target graph, coalesced worker draft, import and save, offline decode, loop markers | PARTIAL. No audible UI, no active EQ or level matching |
| 6 Persistence | Actual IndexedDB v1→v2 migration, CAS abort, integrity check, save/restore/delete, JSON backup | PARTIAL. Real quota exhaustion, disk/OS eviction, multi-device migration not executed |
| 7 Cross-rig | Explicit experimental projection and native target roundtrip, no auto apply, no calibration or raw conversion | COMPLETED for scientific restrictions; perceptual transfer unvalidated |
| 8 Smartphone | 320/360/375/390/412/430 px and 1280 px emulation, screenshot evidence, touch/keyboard | PARTIAL. No physical Android/iOS, assistive tech or ergonomic owner test |
| 9 Offline | Actual registration, offline reload/profile/fit/export, update and old-cache retirement | COMPLETED for tested Chromium; installed PWA on Android/iOS NOT EXECUTED |
| 10 Listening | Owner acceptance procedure | NOT EXECUTED |

**Release decision: PARTIAL / no audible playback.** Unchanged static numerical criteria: magnitude ≤0.1 dB, wrapped phase ≤0.02 rad, impulse absolute PCM ≤1e-4. These are laboratory criteria, not perceptual or safety limits. Native shelf S=1 only; no Web Audio shelf Q mapping. No level-matching claim.

Candidate `native.ts` evaluates a conservative bounded-input sample gain using per-section absolute impulse sum plus a state-matrix norm tail bound and numerical margin. It combines this with sampled headroom and a provisional −18 dBFS sample bound; this may be substantially quieter than nominal PEQ preamp. The 8× polyphase peak proxy measures test signals, not an arbitrary DAC or complete true-peak certification. Real-time `player.ts` only creates an AudioContext whose sinkId positively reports `{type:"none"}`. It validates rate/bank/revision and PCM, starts muted, uses a 20 ms fade-through-zero transition (no extra concurrent EQ bank), and stops on simulated route event/background or interruption. No owner output path is connected. No override flag.

Next gate: resolve reference/measurement eligibility for experimental audition without certifying unknown rigs. Validate actual owner destination and route interruption/resample behavior on phone/DAC (controlled electrical loopback or suitable measurement path, no unsafe acoustic tests), true-peak strategy and real-time transitions. Wire owner playback to fit at actual context rate, atomic applied-state identity, and safe stop/rollback. Retest all device/audio paths before unlocking. No sweep or calibration audio.

## Phase 6C.2–10 update
See [master checkpoint](MASTER_PHASE_10.md) for current tests and gates. Historical Phase 6B metrics above are unchanged. Audible output, tone, real blind votes and learned target approval remain blocked.

## Controlled Owner Testing — separate experimental activation gate
This supersedes the historical silent-only owner decision. **Production remains
blocked**; experimental audition does not require completed owner listening
evidence or certified reference provenance. Explicit session consent, documented
raw matching-domain declaration, current fit feasibility, actual sample rate and
runtime bank checks are separately required. Unknown/mismatch remains graph-only;
neutral music diagnostic is explicitly selected and has no FR dependency.
A/B matches a 3–20 s same excerpt offline with separate attenuation; no validated
short-excerpt perceptual loudness claim. Only experimental votes and local
feedback can be saved; no scientific pooling or automatic target acceptance.
See [OWNER_TESTING.md](OWNER_TESTING.md) and PROJECT_STATUS.md for validation.

### Consolidated checkpoint
First CI on 7f91109: 14/16 groups passed; two failures recorded in PROJECT_STATUS.md, next run required. All 39 Node tests passed locally at checkpoint. Subsequent public-shell + local calibration changes must pass fresh CI. Physical Android playback, true acoustic SPL, subjective validity, installability / HTTPS smoke remain separate; not certified. Experimental Owner Testing runtime gates remain mandatory.

## Consolidated seven-control owner testing (supersedes historical interaction locks)
[Verified checkpoint CI](https://github.com/ziyadizuhir-png/PandaiEq/actions/runs/52075996981) at 8686abb: 40 Node tests, 16/16 Chromium groups, WP16 122 checks, Python QA, build/static/oracle pass. Public-safe shell reference setup and offline reload passed. Max static errors magnitude 8.569e-6 dB, phase 4.161e-7 rad, PCM 2.132e-7; stress 8× peak proxy 0.05025; transition 0.08823. Native silent-sink switches 69.2–80.2 ms, AB 65.8–74.2 ms. Worker fitting p50/p95 101.35/124.67 ms and graph 4.25/5.32 ms, desktop runner only. Physical audio and true-peak certification not executed. Seven Tune sliders, exact legacy zero-Body parity, audited raw matching-domain experimental auditions, bounded audio-clock sweep and paired local calibration, full-track loop, reusable seven-control analysis, native target and offline storage. No public production qualification, cross-rig raw conversion or automatic learning. Pages source was disabled; subsequently saved GitHub Actions as source. Deployment status requires confirmed run plus live HTTPS inspection. 

**Released code 911a3cc:** [CI validation and deployment](https://github.com/ziyadizuhir-png/PandaiEq/actions/runs/52076679755) passed 40/40 Node, 16/16 Chromium, public shell setup and offline reload. Continuous input: 7 distinct applied fit identities in 1529.3 ms with exactly one source start. No physical listening claim. GitHub Pages HTTPS smoke and live browser bootstrap/build identity verified. Owner physical install/route/acoustic and scientific qualification remain open. See TEST_RESULTS.md and CONSOLIDATED_RELEASE.md.
