# Consolidated Owner Testing checkpoint
## Bug ledger
| Defect | Reproduction / root cause | Change / evidence |
|---|---|---|
| Guided sweep silent | Timer moved cursor without generating audio | Bounded logarithmic PCM, shared canonical native bank, audio-clock cursor, explicit neutral choice; PCM tests, browser sweep regression |
| EQ interrupts music | change() fades to zero, detaches and restarts source | Persistent source, serialized parallel native banks, complementary ramps and latest submitted revision checks; browser source start counter |
| EOF stops | source.loop tied to excerpt | Full track loop after explicit Play, edge taper; browser wrap regression |
| Neutral-only calibration | tone path connected to unprocessed destination | Checked tuned chain default, explicit neutral; no acoustic SPL claim |
| Body hidden | pilot-v1 six registry, separate research UI | tune-seven-v1, legacy zero parity, new revision basis |
| Missing metadata | readable file and draft eligibility coupled | unknown/mismatch graph-only, explicit owner-scope raw choice, advanced optional, filename suggestion |
| Manual smart analysis | worker requested only on Find | Auto batch seven fitted contrasts and cache; manual fallback, no claims of vocal detection |
| Loop markers stop audio | editing called STOP and clear loop | marker draft separate from active clip; explicit loop application (can restart) |
| 32 MB / 5 min input limit | fixed limit in decode and player | 128 MiB compressed, 256 MiB decoded mono/stereo limits with visible failure (memory not phone benchmark) |
| Blind prepare race | async switching and preparation overlap | disable prepare while busy, report failure on blind screen |
| Shell omitted reference assets but SW required them | incomplete artifact | separate public build, persistent hash-checked local reference imports; SW lists actual shell |
| Only SVG icon | not enough Android icon coverage | original generated 192/512 maskable PNG |
## Methods
Owliophile (https://owliophile.com/, reviewed 2026-12-27): documents selectable sweep interval/direction, markers, alternate tones, bandpass pink noise and Bluetooth delay compensation. DMS EQ by Ear (https://github.com/DMS3tv/eqbyear, README inspected): slow sine exploration, three-point marks, RBJ and eight-band output; Apache 2.0 source, branding excluded. No code/logos copied. Pandai instead preserves joint 10-band optimizer; no claim that subjective marks are measured half-gain points. Current digital shoulder estimator fits both observed shoulders, records mismatch and repeatability. Gain feedback moves at most 0.5 dB per explicit choice; uncertain/dip abstains. The physical route delay is not measured; audio-clock display reflects generated signal, not Bluetooth arrival.
## Release / install
Experimental only. CI validates source then builds with PANDAI_PUBLIC_SHELL=1 npm run build; public artifact excludes reference TXT, music, measurements and private profile data. Pages job requires repository Pages to be enabled for Actions and environment permissions. If blocked, do not publish untested or rights-restricted build. On a verified HTTPS deployment use Chrome > Install app. First setup supply both unmodified original 5128 and 711 pilot TXT files; hashes checked locally and persisted on origin. No Termux in hosted path. Clearing site data clears local profiles/references: backup first.
## Explicit limitations
Full track taper is not a true gapless arbitrary seam; marker edits do not stop music, applying clip/seek may restart with fade. Actual phone/DAC audible click/pop, hardware route delay, drift, acoustic SPL, real track recommendations, subjective calibration and repeatability need owner testing. Current auto-analysis ranks a fitted snapshot and may abstain; does not dynamically switch excerpts on every slider or guarantee perceptual relevance. Gain feedback is a proposal and repeated local music verification is required; no exact inferred correction or automatic deep-dip boost. Candidate correction comparison via matched music, not a separately validated sweep condition. No automatic scientific Body or cross-rig pooling. Hardware-specific export remains unvalidated. Public shell setup requires authorized original files; no redistributed pilot curves.
