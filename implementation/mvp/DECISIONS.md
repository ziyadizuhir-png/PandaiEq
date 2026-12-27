# Decisions and limitations
- Reuse Design PR5 without closing it. Root uses adapted Phase 4 code; research and design prototype unchanged.
- Draft fit explicitly triggered by button. Slider redraws target immediately and invalidates old fit. Peak-only 48 kHz fit retained; no real-time refit or active filter path.
- Versioned environment identity includes raw-only, fixture, calibration, standard, simulator, pinna, database/operator, procedure, smoothing and level. Fingerprint is identity only. Owner review permits experimental calculation, not verified correspondence. Unknown measurement uncertainty retained. Unsupported regions handled by existing compose mask and spill diagnostics.
- Use separate versioned library in original IndexedDB; old snapshot store untouched. Current state saved atomically; manual preference revisions immutable except display name and removal. IEM tuning stores current selection, not full immutable per-IEM fit history; refit on reopen. Library backup excludes audio and historical legacy records. No storage migration browser evidence.
- Cross-rig preview uses destination reference, six controls and explicit consent. JSON includes target identity and typed sidecar, no source FR or calibration. Projection is exportable draft and not auto-applied. No empirical conversion or global learning. No producer license claims; existing pilot files unchanged.
- Audio decode limited to 32 MiB, ≤5 minutes, ≤2 channels; offline only. Disable simulated A/B and Smart Listening actions. Calibration UI retained as silent exercise. No true peak or playback certification.
- PWA asset caching generated at build using hash, no private music caching. Existing service worker version remains until lifecycle allows replacement. Installability and offline not tested.
- No framework or dependency added. Browser gate is substantive blocker. Full MVP remains PARTIAL and Phase 7 not ready for audible calibration.

## Phase 6B supersedes the earlier unexecuted-browser entries
- Resolve unavailable local Chromium through CI rather than installing a new application/runtime dependency. Playwright 1.51.1 was unavailable on the CI package index; pinned 1.62.0 with its browser revision and pinned SciPy/NumPy works.
- After first explicit eligible draft, slider edits coalesce for 180 ms. Worker owns composition and optimization. Requested target and latest numerical fit are separate; stale worker and obsolete decode are rejected. No active playback graph in UI.
- Native S=1 and PK path tested offline. Additional real-time player is silent-sink candidate, not available as an owner audio path. Select fade-through-zero with one bank, immutable PCM copy, ≥250 ms loop and input boundary fade. A/B uses same loop and cursor, no claimed level match. Conservative headroom scheme is provisional and does not certify DAC/SPL. Owner output and sweep remain blocked.
- CI validates current target export/re-import, experimental projection consent, browser storage/CAS/migration, cache replacement, touch and keyboard. Compact-width CSS correction only (unit wrapping, blank graph and dock clearance); original design retained.
- Static owner build is a CI artifact only. No public Pages deployment before owner authorization and reference licensing confirmation; no change in repository visibility.

### Owner-authorized testing (27 Dec 2026)
Session-scoped consent does not open the production scientific gate. Owner
draft anchor must be explicitly declared native raw same-family with hash-bound
reference; no inference of fixture equivalence. Default digital volume 25%,
maximum 50%, conservative -18 dBFS pre-volume input bound; deliberately quiet
and not an SPL limit. 0.75 s neutral test burst, 2 s minimum rest, 200–8000 Hz
local step/warble/one-octave sweep, no full-range auto sweep. Separate neutral
path; manual 3–20 s BS.1770-based excerpt match only, no perceptual claim.
Calibration paired fit continues refinement for the explicit local goal without
relaxing global triage, stability or max ten filters. Mid Body fit/audition is
explicit; no profile migration or global Brilliance. Feedback and blind votes
are unqualified, local and separately exportable; no estimator input.
Owner-dependent physical and subjective gates remain outstanding. For test
details see TEST_RESULTS.md and OWNER_TESTING.md.
