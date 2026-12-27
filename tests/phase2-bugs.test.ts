import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { loadRegistry } from "../src/domain/registry.ts";
import { compose, sevenBasis, sevenInitial, targetGrid } from "../src/domain/target.ts";
import { captureFit } from "../src/domain/realization.ts";
import { fit } from "../src/dsp/optimizer.ts";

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
