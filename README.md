# Pandai EQ

**Your ears. Your sound.**

IEM-first · Naturalness-driven · Evidence-based · Personalized

Pandai EQ is a research-driven project for intelligent, personalized in-ear monitor (IEM) equalization. Its goal is to make accurate and meaningful sound adjustments accessible without requiring users to understand parametric filters, frequency response or DSP.

> **Project status:** Consolidated Owner Testing in [PR #7](https://github.com/ziyadizuhir-png/PandaiEq/pull/7): seven controls including Mid Body, checked persistent native EQ, default full-track loop, bounded residual sweep, experimental local calibration, native target/Auto EQ and offline PWA. Physical output, listening and scientific qualification remain pending; no raw cross-rig conversion or automatic qualified learning. See [PROJECT_STATUS.md](PROJECT_STATUS.md) and [MVP instructions](implementation/mvp/README.md).

```sh
npm test
npm run build
node scripts/serve.mjs
```

Open http://127.0.0.1:4173 locally. **[Open the verified Owner Testing PWA](https://ziyadizuhir-png.github.io/PandaiEq/).** The public-safe Owner Testing shell retrieves the original fixture-specific reference files directly from their existing pinned repository location and verifies them locally (see [owner testing](implementation/mvp/OWNER_TESTING.md)); the GitHub Pages deployment is gated by CI. No reference TXT or owner data is part of that shell. The future features below remain planned.

## Product philosophy

Simple · Functional · Effective · Accurate

One tuning interface, seven intuitive controls, and a maximum of ten exported PEQ bands. Technical complexity belongs in the engine, not in the user's workflow.

## Planned workflow

1. Select an IEM and import its frequency response (FR).
2. Validate measurement rig, normalization and reference compatibility.
3. Generate an initial neutral correction.
4. Optionally perform guided personal peak/dip calibration and validate it with music.
5. Import personal music and automatically select suitable listening segments.
6. Adjust the six tonal controls with real-time, level-matched preview.
7. Jointly optimize the desired response into at most ten PEQ bands, with separate preamp.
8. Validate the final sound, save the individual IEM profile and export PEQ.
9. Learn transferable personal preferences from qualified sessions and apply them to other compatible IEMs.

## Unified tuning controls

All six controls are available in one interface. Master Tilt governs overall tonal balance; the remaining controls provide local tonal adjustments.

| Control | Proposed shape | Proposed frequency | Proposed range |
| --- | --- | --- | --- |
| Master Tilt | Spectral tilt | 1 kHz pivot | −2 to 0 dB/oct |
| Bass | Low shelf | 105 Hz | −6 to +12 dB |
| Warmth | Peak | 300 Hz | ±3 dB |
| Vocals | Peak | 2 kHz | ±4 dB |
| Clarity | Peak | 5 kHz | ±4 dB |
| Air | High shelf | 10 kHz | ±4 dB |

Initial reference tilt: −1 dB/oct. The 105 Hz bass shelf and six-control interface are current design choices; their scientific basis, filter bandwidths, shelf conventions, ranges and perceptual independence still require validation. Tilt must not be applied twice.

Warmth is intended to adjust local low-mid body rather than overall tonal slope. Its redundancy with Bass and Master Tilt is a specific research question.

## Planned engines

### Neutral Reference Engine
Investigate JM-1 DF, Headphones.com IEM DF, IEF Neutral, Harman IEM and other relevant references. Validate measurement compatibility, insertion depth, seal, normalization and upper-treble uncertainty before fitting corrections.

### Personal Calibration Engine
Investigate sine sweeps, narrowband noise and music-based validation for individual peaks and dips. Avoid treating equal perceived loudness as a flat acoustic response. Use conservative correction, confidence estimates and recalibration when necessary; avoid blindly boosting deep cancellation dips.

### Smart Listening Engine
Analyze user-imported music locally where practical. Rank segments using spectral content, masking, dynamics, loudness and the estimated audibility of the selected adjustment. Keep comparison loops consistent and allow the user to retain a loop or choose another track. Validate segment selection experimentally rather than assuming band energy alone is sufficient.

### Unified EQ Engine
Recompute the combined desired response from original layers rather than stacking previously optimized filters. Manage overlap, calibration preservation, headroom, stability and approximation error. Jointly allocate no more than ten PEQ bands; controls do not each require a dedicated physical filter. Verify that playback preview and exported filters match.

### Preference Learning Engine
Keep IEM-specific measurement correction, individual calibration and transferable preference separate. Learn from qualified sessions with confidence and repeatability checks. Cross-IEM transferability and the learning algorithm remain research questions.

## Research agenda

**Main question:** Can a scientifically grounded IEM reference, individualized calibration and perceptually meaningful tonal controls produce a natural, transferable personalized listening experience using no more than ten PEQ filters?

Research is IEM-first. Findings from loudspeakers and over-ear headphones must not be generalized without justification.

| Work package | Focus |
| --- | --- |
| 01 | Psychoacoustics, masking, equal loudness and audibility |
| 02 | IEM targets, measurement rigs, fit and uncertainty |
| 03 | Master Tilt and spectral balance |
| 04 | Six-control perceptual validity and Warmth redundancy |
| 05 | Filter overlap, stability and headroom |
| 06 | Peak/dip calibration and repeatability |
| 07 | Music information retrieval and segment ranking |
| 08 | Constrained ten-band PEQ optimization |
| 09 | Global personal preference and cross-IEM transfer |
| 10 | Controlled listening tests and statistical validation |
| 11 | GitHub/GitLab source-code and license audits |
| 12 | DSP implementation and software architecture |
| 13 | Hearing safety and signal integrity |
| 14 | UI/UX and cognitive load |
| 15 | CrinEar Reference and perceived naturalness |

### CrinEar Reference and naturalness

Investigate CrinEar Reference as a potential source of design insight, not a predetermined ground truth. Verify the product identity, official tuning philosophy, independent measurements and any published target. Compare with compatible JM-1 DF, Headphones.com IEM DF, IEF Neutral and Harman IEM data.

Distinguish naturalness, neutrality, accuracy and preference. Do not treat manufacturer claims or reviewer opinions as scientific proof, or reconstruct a proprietary target from a product measurement and label it as the original target.

## Evidence and reproducibility policy

- Prioritize relevant peer-reviewed studies, technical standards, white papers, theses and primary technical documentation.
- Verify citations, DOIs, source accessibility and measurement provenance.
- Inspect actual open-source code, commits, tests and licenses; repository popularity is not validation.
- Separate established evidence, engineering inference, hypotheses and contradictory or insufficient evidence.
- Publish reproducible methods, code, parameters, datasets or lawful access instructions, and actual results where available.
- Never fabricate citations, benchmarks, listening tests or numerical thresholds.
- Revise or reject design assumptions when evidence contradicts them.

Initial open-source investigation candidates include AutoEq, CamillaDSP, Equalizer APO, EasyEffects, SciPy, librosa, Essentia and Meyda. Their relevance, implementation and licensing must be verified before reuse.

## Proposed technology stack

| Layer | Candidate |
| --- | --- |
| Interface | HTML5, CSS, React, TypeScript |
| Build | Vite |
| Playback and EQ | Web Audio API, BiquadFilterNode; AudioWorklet if needed |
| Analysis and optimization | TypeScript DSP, Web Workers |
| Performance escalation | Rust/WebAssembly if justified by benchmarks |
| Storage | IndexedDB |
| Music import | File API |
| Distribution | Local-first PWA |

The current prototype uses dependency-free TypeScript, semantic HTML/CSS, Node 24 strip-types build, Web Worker and IndexedDB (no React or Vite). The above candidates are historical. Verify exact biquad and shelf parameter semantics, numerical precision, sample rates, browser compatibility and preview/export equivalence. A web app can process its own playback; system-wide EQ requires a separate platform-specific solution or compatible PEQ export.

## Development roadmap

- [ ] Literature review, evidence matrix and decision register
- [ ] IEM reference and CrinEar naturalness investigation
- [ ] Open-source and licensing audit
- [ ] Reproducible DSP experiments and listening-test protocols
- [ ] Playback, six controls and level-matched comparison prototype
- [ ] FR import and constrained PEQ optimizer
- [ ] Intelligent music segment selection
- [ ] Personal calibration and overlap management
- [ ] Global preference learning and cross-IEM validation
- [ ] Export verification, offline support and usability testing

## Safety and limitations

Digital signal level is not acoustic SPL. Actual listening exposure depends on hardware and fit. Calibration must use conservative levels, avoid excessive boosts and include safe stopping guidance. No claim of hearing diagnosis, universal neutrality or guaranteed preference is made.

## Contributions

Research references, reproducible experiments, measurement data with clear provenance, algorithm comparisons and constructive technical criticism are welcome through repository issues or pull requests. Respect the licenses of all third-party code and datasets.

---

**Evidence first. Engineering second. Implementation third.**

## Phase 6B — Functional MVP (partial)
Run with Node 24+ from repository root.
~~~sh
npm test
npm run dev
~~~
Open http://127.0.0.1:4173/. The root app adopts the Phase 4 smartphone layout. Import FR and explicitly supply measurement environment and review; unknown or incompatible data are graph-only. Save manual preferences, generate experimental rig-specific drafts, export targets and local backup. Chromium browser numerical DSP, UI, IndexedDB and offline tests have executed; owner destination, reference eligibility and acoustic/hardware safety gates remain blocked. No audio output, calibration tones, automatic conversion, Smart Listening or automatic preference learning. See [PROJECT_STATUS.md](PROJECT_STATUS.md) and [MVP documentation](implementation/mvp/README.md).

## Owner Testing Mode (private experimental build)
The development branch now provides explicit session-scoped Owner Testing,
with actual-rate runtime native DSP checks, conservative digital headroom,
persistent STOP, manual A/B and local feedback. Production, hardware/SPL
certification, automatic cross-rig transfer and qualified preference learning
remain gated. See [owner testing instructions](implementation/mvp/OWNER_TESTING.md)
and [current validation / build identity](PROJECT_STATUS.md). No public deployment.
