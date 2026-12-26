# Information architecture and workflows

**Tune** owns current IEM, reference, manual target, fit status, six controls, graph, undo/reset and listening. **My IEMs** owns individual profiles. **My Sound** owns target revisions, export and future qualified evidence. Settings contextual header; export/backup contextual; focused calibration replaces nav with STOP. No account or backend.

| Entry / task | Flow | Recovery |
|---|---|---|
| First use | Tune → My IEMs → Import FR → rig + reference + source/fixture/transform/seal → review → fit draft | No file: target only; unknown/mismatch: fix metadata, never convert |
| Returning | Restore JSON/revision → choose IEM → review provenance/fit → tune | IEM list session only; re-import, no auto-resume |
| Quick tuning | Six controls → graph → calculate joint draft → save | Undo snapshot; reset tonal; clear old result |
| Listening | Filename → manual loop/candidate → lock → A/B → future audition | Simulation only; keep current loop |
| Calibration | Prep → guided/manual → mark → bracket → repeat/reseat → music → confirm/reject | Simulation, STOP, no correction |
| Save IEM | Save target, measurement and draft snapshot | Not qualified evidence; storage test pending |
| My Sound | Manual target → edit → revision → restore parent or export | Experimental, not learned; JSON metadata required |
| New IEM | Import compatible FR → select manual target → explicit apply → fit ≤10 → residual/headroom → future audition | Rig mismatch block; new reference resets explicitly |
| Export | Target TXT/CSV + JSON; PEQ separate | Bare curve loses provenance; adapter blocked |
| Backup | JSON download → validated restore | Target only; full library backup planned |

IEM profile data: model, raw curve/hash, source rig, fixture/calibration/transform, fit/seal, reference ID/hash, control vector, basis, notes/revision/draft; future calibration attached to fit. Session library add/select/delete (confirmation), apply manual target. Rename, duplicate tuning/revision comparison, durable per-IEM library planned. Deletion removes in-memory entry only, not previous persisted snapshots. IndexedDB existing snapshot, localStorage index up to 30 target revisions; separate failure modes.

Target full T(f) distinct from device PEQ. C stays device-specific. Manual/experimental now; learned and validated labels reserved for future evidence. Future qualified session explicit consent, save order/repeat/fit/level match, exclude rejected trials. No automatic transfer. TXT/CSV target portability parser-pinned only, sidecar JSON required to preserve proof. Upstream rights unresolved; personal use only. Target source reference anchor 1 kHz before controls, so target may not equal 0 at 1k after edits. No source music stored/uploaded.

Navigation: Tune/Library/Sound peers; contextual back. Hide nav in calibration, halt cursor on blur/visibility/page change. No auto resume. Status "manual", "fit sedang dikira", "draft", "blocked". Future technical plot distinguish desired, fitted, quantized, actual. No fictional certainty.
