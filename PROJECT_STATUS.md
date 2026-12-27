# Phase 6C–8 — partial MVP, independent software implemented
PR #7 baseline b22a2d6999dc13fa4e2731ca37c6e972a86f46fa; branch implementation/functional-mvp-cross-rig. No merge/release/deployment; Phase 9–12 not started.

- 6C: guarded default AudioContext owner factory, actual-rate fit identity, mute on invalidation/route, STOP, seek/loop and RMS diagnostic comparison (attenuation only). **Owner output remains blocked:** pilot provenance, real destination/device/transition and true-peak strategy, validated level matching and owner acceptance incomplete. Real-time silent sink and native numerical DSP pass CI, not physical output. No SPL claim.
- 7: IEM/environment/reference/fit-bound silent calibration drafts, digital half-gain shoulder/Q, cut-only ≤3 dB, simulated second bracket, persisted draft, paired joint ≤10-filter preview and preservation conflict diagnostics. Calibration contribution in active tuning and My Sound remains zero. Offline step/warble fixture only; no listening or tone validation.
- 8: local STFT Hann 4096/hop1024, fitted-response contrast, band coverage, silence/clipping rejection, crest/seam diagnostics, worker cancellation, diverse 6/12/20 s recommendations, explicit accept/lock/manual fallback. No vocal detector, masking, perception or owner efficacy claim. Synthetic analysis verified; physical phone and authorized real-music corpus not tested.
- Cross-rig restrictions unchanged. No calibration transfer, raw FR conversion, pooling, automatic preference or Phase 9.
- Build locally with Node 24, `npm run build && node scripts/serve.mjs`. CI shell artifact excludes reference files pending redistribution authorization. For phone use private trusted HTTPS and owner-held authorized exact reference files. No Pages deployment.
- Next: resolve gates (see owner procedure and Phase 6C–8 validation checkpoint), perform controlled device/owner tests before enabling output/calibration. Do not begin Phase 9 until reviewed.

Latest tested code: 100149a1cb1d384f98ce07c564b941958367d33d. [CI run](https://github.com/ziyadizuhir-png/PandaiEq/actions/runs/52029464952): 22/22 Node tests, 13 Chromium validation groups PASS, six smartphone widths plus desktop (emulated). WP16 regression checks pass locally. See actual metrics in phase checkpoint.

See [phase checkpoint](implementation/mvp/PHASE_6C_8.md), [owner procedure](implementation/mvp/OWNER_ACCEPTANCE_TEST.md), [prior validation matrix](implementation/mvp/VALIDATION.md).
