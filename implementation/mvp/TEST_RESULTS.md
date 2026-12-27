# Phase 6B — executed validation (27 December 2026 MYT)
PR #7 baseline f08aab6b754a2c4ba5773e741b78a9646ad3f077. Local Chromium wrapper was missing its binary (exit 127); download unavailable (403). First remote run failed because pinned Playwright 1.51.1 was not on the runner index ([run](https://github.com/ziyadizuhir-png/PandaiEq/actions/runs/52023062701)). Updated pin to 1.62.0. Subsequent remote browser executions succeeded.

**Verified code run:** [52024692533](https://github.com/ziyadizuhir-png/PandaiEq/actions/runs/52024692533), commit 1608b729ad7af3701465b2197cfda43b7258f4ed. Ubuntu 24.04, Node 24.22.3, Python 3.12.16, NumPy 2.3.5, SciPy 1.17.0, Playwright 1.62.0, Chrome Headless Shell 151.0.7922.34. [Actual summary, metrics, and screenshots](evidence/RUN.md).

| Test | Executed outcome |
|---|---|
| Core Node tests | 14/14 pass, 0 skipped/fail (11 existing + 3 safety candidate) |
| WP16 | 122 control settings, max mathematical error 3.55e−15 dB; graph/profile checks and Python QA pass; retained research failures not recast as passes |
| Independent SciPy oracle | 9 cases; max 1.487e−10 dB, 6.168e−11 rad, 0 PCM. Same coefficients, independent response/render |
| Build & static IDs | Build pass. 131 unique static IDs, valid bindings/navigation |
| Chromium browser grouped tests | 11/11 groups PASS. 15 static DSP, 15 stereo stress, 3 offline transitions, 3 silent real-time lifecycle cases, plus UI/persistence etc. These are grouped checks, not 36 unrelated tests |
| Viewports | 7 widths × 3 pages, no horizontal overflow; last Tune action scrolls above dock. Minimum tested control or nav height 40 CSS px. Actual width 320–430 emulation + 1280 desktop, no physical phone |
| Touch/keyboard | All 6 input labels, arrow keys, emulated precision taps, bass default marker 1/3, reset/undo, graph expansion, theme |
| IndexedDB | Import, save, reload, restore, delete, library backup/restore, CAS abort and corruption fail-closed. Actual v1→v2 with old snapshot preserved, legacy anchor unknown |
| Cross-rig/target | Consent required, experimental target only. TXT graph-only, profile JSON roundtrip, explicit matching native draft; mismatches/unknown blocked. No automatic conversion |
| PWA | SW registration, offline reopening, profile fit + TXT export, waiting-worker update, old cache retired, offline after update. Installability on phone NOT EXECUTED |

## Browser DSP maxima
15 static cases include individual PK, LS S=1, HS S=1, mixed cascade, ten overlapping peaks at 44.1/48/96 kHz. Browser frequency response and impulse compared with canonical RBJ and SciPy independently. Tested thresholds **unchanged**:
| Metric | Measured max | Gate |
|---|---:|---:|
| Magnitude error dB | 8.5687381e−6 | ≤0.1 |
| Wrapped phase rad | 4.1602592e−7 | ≤0.02 |
| Absolute impulse PCM | 2.1319166e−7 | ≤1e−4 |

15 stress cases: silence, impulse, seeded noise, combined-gain sinusoid and near-Nyquist sinusoid, stereo at each rate. Sample peak max 0.05018362 full scale, 8× oversampled stress proxy max 0.05024840, fade transition proxy max 0.08823343. Candidate chain mute checked exactly; no PCM sample clipping observed in tested renders. This proxy and per-section bound are not a certified true-peak method, hardware or acoustic SPL evidence. Three silent sink lifecycle cases tested actual rate, revision, mute before play, pause/seek/loop/EOF, bank/A/B switching, STOP, simulated route and page exit events, obsolete transition cancellation. No real speaker/DAC output, no level matching, no physical route switch or long-session audible stability.

## Timings — CI desktop Chromium (390 CSS px emulation)
Synthetic pilot-as-FR, short silent WAV, measured in actual browser. Median and p95 exploratory small samples; UI timing includes Playwright overhead except graph dispatch. Does not represent smartphone hardware.
| Measurement | n | p50 ms | p95 ms |
|---|---:|---:|---:|
| Startup (to ready) | 10 | 81.50 | 101.67 |
| Slider synchronous graph dispatch | 20 | 7.05 | 8.45 |
| Explicit fit click → result | 10 | 136.20 | 198.08 |
| WAV file → decoded label | 10 | 27.53 | 30.58 |

Single coalesced slider → fit end observation: 316.27 ms including 180 ms debounce. Silent A/B change 16.0–22.1 ms, bank transition 33.2–46.3 ms (three rates, no p95 estimate). Existing Node benchmark remains in benchmark.json; no new physical phone CPU/battery/memory, real music decode/long playback measurement.
 
**Evidence:** [permanent JSON/log and selected actual PNGs](evidence/RUN.md); [all runtime screenshots and metrics](https://github.com/ziyadizuhir-png/PandaiEq/actions/runs/52024692533/artifacts/17941199323); [static test build](https://github.com/ziyadizuhir-png/PandaiEq/actions/runs/52024692533/artifacts/17942430257). CI artifacts expire after seven days.
 
**NOT EXECUTED / BLOCKED:** Safari, physical Android/iOS, owner listening, hardware route/sample-rate change and true-peak certification, physical output; storage quota/eviction, installed PWA, screen-reader/full WCAG validation; level matching and port-specific hardware export. No automatic learning/calibration/raw conversion. UI fits remain 48 kHz drafts. This is not a full audible MVP. See VALIDATION.md.

## Phase 6C.2–10 update
See [master checkpoint](MASTER_PHASE_10.md) for current tests and gates. Historical Phase 6B metrics above are unchanged. Audible output, tone, real blind votes and learned target approval remain blocked.

## Owner Testing — final verified code, 27 December 2026
Commit `6a46b823feebaadb3b2dc57aef73e5d36bcdac44`, [push run 52051595549](https://github.com/ziyadizuhir-png/PandaiEq/actions/runs/52051595549) and [PR run 52051600248](https://github.com/ziyadizuhir-png/PandaiEq/actions/runs/52051600248): SUCCESS. Node 36/36, Chromium 151.0.7922.34 browser 16/16. WP16 check 122 settings (max 3.55e-15 dB), Python QA, independent oracle, build/static checks passed. Local Chromium wrapper lacked executable; actual browser CI executed.

| Owner runtime check | 44.1 kHz | 48 kHz | 96 kHz |
|---|---:|---:|---:|
| Max magnitude dB | 8.61e-7 | 8.74e-7 | 8.41e-7 |
| Max wrapped phase rad | 4.85e-8 | 4.78e-8 | 4.85e-8 |
| Max impulse absolute PCM error | 2.02e-7 | 3.21e-7 | 1.28e-6 |
| Checked fitted bank stress peak | .06578 | .06537 | .06323 |
| Fitted stress intersample proxy | .12328 | .12295 | .12091 |
| Same excerpt match residual LU | 7.11e-15 | 0 | 1.42e-14 |
| A/B switch wall time ms | 23.6 | 28.9 | 17.9 |
| Joint calibration local residual dB | .01318 | .00837 | .01285 |

Neutral stress peak .125893, intersample proxy .246341 pre-volume. Tests use
actual native audio processing with a positively identified silent sink, not
the owner's DAC. DSP suite: 15 static + 15 stress + 3 transition checks,
max 8.57e-6 dB, 4.16e-7 rad, 2.13e-7 PCM; transition 8× proxy .08824.
Tone cap/duration/rest, revocation, stale fit, wrong sample rate, unsafe fit,
simulated route event, STOP race, no automatic resume, actual-rate UI
playback and slider update, matched A/B/loop, blind vote, calibration audition,
Smart Listening accepted loop, Body audition, compatible new-IEM Auto EQ,
feedback and reload consent all pass. No physical output or owner listening
assertion. Chromium emulated 320/360/375/390/412/430/1280 px (not hardware);
migration, deletion, backup, offline, cache update and previous tests pass.
Desktop emulation p50/p95 ms: startup 100.91/144.99, graph 6.65/9.75,
fit button to result 149.38/175.70, WAV decode 45.51/47.55.
Reference TXT not included in shell; verified exact CI ZIP identity in
PROJECT_STATUS.md. Runtime screenshots and numerical JSON in browser artifact.
