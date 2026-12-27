import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { loadRegistry } from "../src/domain/registry.ts";
import { compose, sevenBasis, sevenInitial, targetGrid } from "../src/domain/target.ts";
import { captureFit } from "../src/domain/realization.ts";
import { fit } from "../src/dsp/optimizer.ts";

import { draftObservation, estimatePersonalPreference } from "../src/domain/preference-learning.ts";
import type { Filter } from "../src/dsp/biquad.ts";

const refs = await loadRegistry(p => readFile(p, "utf8"));
const r = refs[0];
const m = {
  curve: r.curve,
  rig: { family: r.family, fixture: "", calibration: "", representation: "raw" as const, baselineHash: null, transformHistory: "" },
  model: "dup-test",
  source: "synthetic",
  channel: "linked" as const,
  seal: "ok" as const,
  fit: "declared",
  uncertainty: [],
};
const d = { schema: 1 as const, family: r.family, raw: true as const, assumption: "owner-declared-compatible" as const, referenceHash: r.curve.hash };
const anchor = { environmentHash: "a".repeat(64), referenceId: r.id, referenceHash: r.curve.hash };

test("Phase 2.4: identical tuning refitted with a different requestId keeps the same fit identity", async () => {
  const rows = compose(r, m, sevenInitial, sevenBasis, undefined, targetGrid, d);
  const f = fit(rows, rows, { fs: 48000, slots: 10, mixed: false, budget: 6500 });
  const a = await captureFit({ iemId: "x", measurementHash: r.curve.hash, anchor, basisVersion: sevenBasis.version, calibrationBinding: null, fs: 48000, requestId: "rev-1" }, f, rows);
  const b = await captureFit({ iemId: "x", measurementHash: r.curve.hash, anchor, basisVersion: sevenBasis.version, calibrationBinding: null, fs: 48000, requestId: "rev-2" }, f, rows);
  assert.equal(a.identity, b.identity, "identical tuning/bank should produce identical fitIdentity regardless of requestId");
});

test("Review #2: 4 fits of same IEM + controls with 4 different banks/fitIdentities deduplicate to 1 observation", async () => {
  const z = [-1, 1.5, 0, 0.5, 0, 0, 0] as const;
  const rows = compose(r, m, [...z], sevenBasis, undefined, targetGrid, d);
  const base = fit(rows, rows, { fs: 48000, slots: 10, mixed: false, budget: 6500 });
  const obs = [];
  const identities = new Set<string>();
  for (let i = 0; i < 4; i++) {
    const varied: Filter[] = [{ kind: "PK", fc: 1000 + i * 50, q: 1.0 + i * 0.1, g: 0.25 }];
    const fitRes = { ...base, filters: varied, feasible: true, triage: true };
    const snap = await captureFit({ iemId: "iem-1", measurementHash: r.curve.hash, anchor, basisVersion: sevenBasis.version, calibrationBinding: null, fs: 48000, requestId: "warm-" + i }, fitRes, rows);
    identities.add(snap.identity);
    obs.push(await draftObservation(r, [...z] as any, snap, { profileRevision: null, deviceGroup: "Model-A", unitId: "iem-1", excerptHash: null, consent: true }));
  }
  assert.equal(identities.size, 4, "expected 4 distinct fitIdentities from 4 different banks");
  const est = estimatePersonalPreference(r, anchor, obs, [{ unitId: "iem-1", measurementHash: r.curve.hash, anchor }]);
  assert.equal(est.count, 1, "expected 4 observations with same IEM + controls to deduplicate to 1");
  assert.equal(est.groups, 1);
});

test("Review #5: feasible approximate fit (triage=false) is not blocked from draftObservation", async () => {
  const rows = compose(r, m, sevenInitial, sevenBasis, undefined, targetGrid, d);
  const base = fit(rows, rows, { fs: 48000, slots: 10, mixed: false, budget: 6500 });
  const approx = { ...base, feasible: true, triage: false };
  const snap = await captureFit({ iemId: "iem-approx", measurementHash: r.curve.hash, anchor, basisVersion: sevenBasis.version, calibrationBinding: null, fs: 48000, requestId: "approx-1" }, approx, rows);
  const obs = await draftObservation(r, [...sevenInitial] as any, snap, { profileRevision: null, deviceGroup: "Approx", unitId: "iem-approx", excerptHash: null, consent: true });
  assert.equal(obs.unitId, "iem-approx");
  assert.equal(obs.qualified, false);
});

