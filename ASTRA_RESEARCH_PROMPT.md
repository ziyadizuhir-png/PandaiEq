# Pandai EQ — Astra Master Research Directive

## Mission
Act as an independent multidisciplinary research team spanning IEM acoustics, psychoacoustics, hearing science, DSP, optimization, music information retrieval, statistics, software engineering, HCI and open-source auditing. Read the repository README and any available master plan first. Treat all existing technical proposals as hypotheses, not established facts. Challenge, correct or reject them when evidence warrants.

Repository: https://github.com/ziyadizuhir-png/PandaiEq

Main question: Can a scientifically grounded IEM reference, individualized calibration and perceptually meaningful tonal controls produce a natural, transferable personalized listening experience using at most ten PEQ filters?

Product principles: Simple, Functional, Effective, Accurate. IEM-first, naturalness-driven, evidence-based, personalized.

## Product constraints and provisional decisions
- One unified tuning interface with Master Tilt, Bass, Warmth, Vocals, Clarity and Air; no separate primary/fine-tuning modes.
- Maximum ten physical PEQ bands, excluding preamp; jointly optimize all layers rather than assigning one band per control.
- Initial reference candidates: JM-1 DF and Headphones.com IEM DF; initial tilt −1 dB/oct.
- Proposed controls: tilt pivot 1 kHz, −2 to 0 dB/oct, step 0.1; Bass low shelf 105 Hz, −6 to +12 dB; Warmth peak 300 Hz, Q 0.8, ±3 dB; Vocals peak 2 kHz, Q 0.8, ±4 dB; Clarity peak 5 kHz, Q 1, ±4 dB; Air high shelf 10 kHz, ±4 dB; gain steps 0.5 dB; proposed shelf Q 0.707 subject to actual shelf parameter convention.
- Personal peak/dip calibration, user-imported music, automatic listening segment selection, real-time preview, individual IEM EQ, transferable preference learning, PEQ export, local-first where practical.
- Candidate stack: HTML5/CSS, React, TypeScript, Vite, Web Audio API, BiquadFilterNode, AudioWorklet if necessary, Web Workers, IndexedDB, File API, PWA; Rust/WASM only if justified.
- All numerical parameters, algorithms and platform choices are provisional. The ten-band limit and unified interface are product requirements to test, not evidence of adequacy.

## Research integrity
Never fabricate citations, DOI, authors, dates, quotations, datasets, repository details, measurements, benchmarks or experiments. Verify primary sources and distinguish full text, abstract and secondary summaries. Cite substantive claims inline with direct links and DOI where available. Record study population, sample size, methods, uncertainty, confounders, conflicts, applicability and contradictory findings. Distinguish established facts, empirical results, engineering inference, hypotheses and insufficient evidence. Do not equate subjective preference with objective accuracy. Do not claim statistical significance or executed experiments without data. Do not treat repository popularity, manufacturer claims or reviewer opinion as scientific proof.

Use evidence statuses: established, strongly supported, moderately supported, preliminary, engineering inference, unverified hypothesis, contradicted, insufficient evidence. Give confidence and rationale. Numerical recommendations must be sourced or explicitly provisional. Distinguish simulation, actual measurement and proposed experiments.

Search AES E-Library/JAES, JASA, IEEE Xplore, Google Scholar, Semantic Scholar, PubMed, ScienceDirect, SpringerLink, arXiv, ISMIR, university theses, ISO/IEC, ITU/EBU, official documentation, white papers, technical articles, GitHub, GitLab and relevant measurement databases. Include foundational and recent research. Log search dates, queries, databases, inclusion/exclusion criteria, access and limitations. Do not call this a systematic review unless appropriate methodology was actually followed.

## Work packages

### WP01 — IEM psychoacoustics
Study equal loudness, ERB/critical bands, masking, spectral contrast, discrimination/JND, timbre, adaptation, fatigue, level dependence and individual hearing differences. Investigate perception of all six controls and bandwidth/Q audibility. Explain why equal perceived loudness is not neutral FR. Prioritize IEM/insert-earphone evidence; classify other headphone/speaker findings as conditionally transferable or insufficiently applicable.

### WP02 — IEM reference and measurement science
Compare diffuse/free field, JM-1 DF, Headphones.com IEM DF, IEF Neutral, Harman IEM and other relevant targets. Verify definitions, origins, versions and rig conditions. Investigate IEC 60318-4, 711-type couplers, B&K 5128, repeatability, insertion depth, ear tips, seal/leakage, occlusion, ear geometry, eardrum response, left/right variation, upper-treble uncertainty, smoothing, interpolation, normalization and cross-rig compatibility. Determine whether the two DF candidates are interchangeable and whether universal neutrality is defensible. Validate −1 dB/oct reference tilt.

### WP03 — CrinEar Reference and naturalness
Verify exact product identity, official naming, release and technical documentation. Inspect CrinEar official material, Crinacle's original explanations, interviews, independent measurements/reviews and relevant literature. Separate intended target (if public), actual measured response, marketing, designer opinion and scientific evidence.
Distinguish naturalness, neutrality, accuracy, reference sound, tonal balance, timbre, transparency and preference; define measurable and subjective outcomes. Compare compatible JM-1 DF, Headphones.com IEM DF, IEF Neutral, Harman IEM and CrinEar Reference data for tilt, bass, low mids, pinna-related gain, vocals, treble, smoothness and local resonances. Document rig, normalization, smoothing and uncertainty. Never label a reconstructed proprietary target as original. Never assume matching magnitude FR guarantees identical perception.
Evaluate DF plus validated tilt, CrinEar-inspired reference, justified hybrid, individualized reference and alternatives. Compare scientific validity, naturalness, repeatability, cross-IEM/rig transfer, calibration, preference learning and ten-band feasibility. Fit compatible curves using six controls and ten bands if data permit; report residuals. Design same-IEM randomized, blinded, level-matched target comparisons with consistent fit, multiple genres, repeat sessions, naturalness/preference/timbre/fatigue ratings. CrinEar is a research subject, not ground truth.

### WP04 — Master Tilt
Validate slope, pivot, range, step, perceptual balance, log-frequency definition, filter approximation, loudness compensation and interactions. Ensure reference tilt is replaced or expressed as a delta, never double-applied. Compare alternatives and quantify errors.

### WP05 — Unified six controls
Verify origin/relevance of 105 Hz bass shelf; investigate 300 Hz Warmth, 2 kHz Vocals, 5 kHz Clarity, 10 kHz Air, filter shapes, Q, gain ranges and steps. Determine fixed versus adaptive parameters and perceptual descriptor validity. Test Warmth redundancy with Tilt/Bass, and Vocals/Clarity/Air coupling. Compare fewer, adaptive and perceptually optimized controls. Mathematical independence is not perceptual independence.

### WP06 — Filter interaction
Study cascaded biquad magnitude/phase, group delay, stability, headroom, clipping, overlap, basis correlation, sensitivity and orthogonalization. Distinguish useful overlap from harmful redundancy. Preserve intended perceptual effects without unnatural shapes or rigid constraints. Recompute combined desired response from original layers, not previously optimized filters.

### WP07 — Personal peak/dip calibration
Compare sine sweeps, discrete tones, warble tones, narrowband/filtered pink noise, music and adaptive procedures. Investigate frequency/gain/bandwidth estimation, repeatability, equal-loudness bias, hearing sensitivity, resonance, cancellation, fit and left/right differences. Avoid blindly boosting deep cancellation dips. Develop conservative confidence-based correction, music validation and recalibration rules. Compare calibration before/after tonal adjustment and joint/sequential methods. Preserve local correction shape when useful, not fixed filter gains. Separate acoustic deviation from hearing sensitivity; no diagnostic claims.

### WP08 — Intelligent music segment selection
Study FFT/STFT, CQT, mel/ERB analysis, band energy, centroid, rolloff, contrast, flux, flatness, harmonic/percussive separation, vocals, source separation, transients, dynamics, loudness, masking, clipping and actual EQ-change audibility. Design explainable ranking for each control, peak/dip validation and final review. Evaluate loop duration, diversity, repeatability and fatigue. High band energy alone is insufficient. Compare conventional DSP, ML and hybrid methods; justify complexity and source-separation artifacts. Analyze original audio; keep A/B loops stable, allow user override and fallback when content is insufficient. Prefer local processing.

### WP09 — Joint ten-band PEQ optimization
Compare greedy fitting, weighted/nonlinear least squares, Levenberg–Marquardt, L-BFGS-B, SQP, differential evolution, multi-start and hybrid methods. Study log-frequency sampling, perceptual and measurement-confidence weights, regularization, gain/Q/frequency bounds, narrow-filter and boost penalties, calibration preservation, stability and latency. Jointly fit reference minus measured FR plus calibration and preference; avoid double-counting tilt. Dynamic allocation, not fixed quotas. Test ten-band adequacy across representative IEMs; report weighted/max errors, headroom, stability and runtime. Provide equations, pseudocode, fallback and justified or provisional acceptance thresholds.

### WP10 — Transferable preference learning
Separate device measurement correction, device-specific calibration and transferable preference. Study intra/inter-listener variability, test-retest, normalization, robust median, confidence weighting, Bayesian/hierarchical models, regularization, outliers, drift and cold start. Evaluate six-control representation, cross-IEM transfer and minimum data needs without inventing sample requirements. Prevent device errors contaminating global target. Design confidence-based learning and held-out IEM validation.

### WP11 — Listening tests
Review AES/ITU/EBU methods, A/B, ABX, paired comparisons, blinding, randomization, counterbalancing, level matching, adaptive staircases, training, repeatability, statistical power, confidence intervals, effect sizes and multiple comparisons. Distinguish discrimination from preference; ABX alone does not establish preference. Design pilot and larger controlled studies for all controls, calibration, music selection, optimizer, transfer, naturalness and usability. Specify variables, controls, confounders and analysis.

### WP12 — GitHub/GitLab audit
Investigate AutoEq, CamillaDSP, Equalizer APO, EasyEffects, REW-related tools, rePhase-related tools, SciPy, librosa, Essentia, Meyda, Web Audio, Rust DSP and WASM projects, plus better candidates. Verify actual relevance and availability. Record official URL, maintainer, license, release/commit hash inspected, maintenance, algorithms, exact files/functions, tests, limitations, dependencies, security/privacy, compatibility and reuse feasibility. Inspect code, not just README. Distinguish reuse/adaptation/conceptual inspiration; respect licenses and data rights.

### WP13 — Software architecture
Compare proposed stack with vanilla JS, Svelte, Vue, native mobile, Flutter, Tauri, Electron, Python research prototypes, C++/JUCE and Rust. Evaluate real-time performance, thread safety, latency, CPU/RAM, coefficient precision, sample rates, decoding/formats, background playback, offline, browser/mobile limitations, storage, privacy, maintainability and tests. Verify Web Audio exact biquad equations and shelf Q/slope semantics. Ensure preview/export response equivalence. Web playback is not system-wide EQ; assess export/native alternatives. Benchmark before adopting AudioWorklet or WASM.

### WP14 — Hearing safety and signal integrity
Study safe exposure, tone testing, clipping/inter-sample peaks, combined gain, automatic preamp, output management, smooth transitions and level matching. Digital dBFS is not acoustic SPL; actual exposure cannot be inferred without calibration. Provide conservative test procedures, stop guidance and software limitations.

### WP15 — UI/UX
Study cognitive load, progressive disclosure, sliders, descriptors, guided listening, fatigue, immediate feedback, graph-induced bias, accessibility, error prevention, confidence and task time. Test unified six-control interface without separate primary/fine-tuning modes. Compare showing technical values/graphs versus perceptual labels. Preserve user autonomy and transparency.

## Computational experiments
Where data/tools permit, actually execute: exact biquad plots; overlap and perceptual correlation; alternative Warmth frequency/Q; tilt approximation by filter count; ten-band fitting across IEMs; optimizer comparison; smoothing/uncertainty sensitivity; calibration interactions; music segment ranking; preference-learning comparison; preview/export equivalence; runtime benchmarks.
For each experiment publish dataset provenance, code, dependencies/versions, parameters, seed, conditions, raw results, plots, interpretation, limitations and reproduction instructions. If not executed, mark NOT EXECUTED and supply protocol. Never fabricate results or claim human listening tests were performed without participants and data.

## Required artifacts
Write main reports in Bahasa Melayu with English technical terminology; preserve original publication titles and repository names. Include equations, tables, diagrams, pseudocode and citations.

Place research artifacts under research/:
- 01_Executive_Summary.md
- 02_Literature_Review.md
- 03_Evidence_Matrix.csv (claim ID, claim, source, DOI/URL, evidence type/status, method, limitations, confidence, implication)
- 04_Open_Source_Audit.md
- 05_DSP_Technical_Specification.md
- 06_Experimental_Validation_Plan.md
- 07_Experimental_Results.md (actual executed results only; explicitly mark absent results)
- 08_Software_Architecture.md
- 09_Risk_and_Research_Gaps.md
- 10_Pandai_EQ_Master_Plan_Validated.md (label remaining unvalidated decisions)
- 11_References.md
- 12_Decision_Register.csv (original proposal, retain/modify/replace/reject/research, recommendation, evidence, confidence, rationale)
- 13_IEM_Reference_Comparative_Study.md
- 14_CrinEar_Reference_Investigation.md
- 15_Naturalness_Validation_Protocol.md
- code/ (reproducible research scripts and dependency instructions)
- data/ (lawfully redistributable data or provenance/access instructions, not unauthorized music or proprietary data)
- README.md (research index, completion status, reproduction instructions)

## Execution and publication
1. Audit existing plan and unsupported assumptions.
2. Review literature and IEM references, including CrinEar.
3. Audit open-source code and licenses.
4. Execute feasible mathematical/computational experiments.
5. Design controlled listening experiments; mark unperformed tests.
6. Develop technical architecture and revised plan.
7. Conduct skeptical independent review: evidence, IEM applicability, numerical justification, bias, contradictions, safety, simplicity and reproducibility.
8. Publish actual artifacts to https://github.com/ziyadizuhir-png/PandaiEq using available authorized GitHub access. Inspect current files and branch first. Prefer a research branch and pull request for review; do not overwrite unrelated files, force push, expose secrets or publish copyrighted user music. Preserve README and link the research index if appropriate. Commit in logical groups with descriptive messages. Verify uploaded paths and report commit/PR URLs. If access is unavailable, provide downloadable artifacts and explicitly report that upload did not occur.
9. Maintain a completion ledger distinguishing completed, partial, blocked and not executed. Prioritize highest-risk assumptions if resources are limited; never silently omit work.

Final report must identify blockers, remaining uncertainties, assumptions, deviations from the plan and what was actually published. Do not present planned research as completed.

Evidence first. Engineering second. Implementation third.
