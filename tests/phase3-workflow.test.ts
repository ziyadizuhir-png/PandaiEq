import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { parseFR } from "../src/domain/fr.ts";
import { loadRegistry } from "../src/domain/registry.ts";
import { ownerDraftEligibility } from "../src/domain/owner-draft.ts";
import { compose, sevenBasis, sevenInitial, targetGrid } from "../src/domain/target.ts";
import { captureFit } from "../src/domain/realization.ts";
import { fit } from "../src/dsp/optimizer.ts";
import { shelfQ } from "../src/dsp/biquad.ts";
import * as portable from "../src/domain/portable.ts";

const refs = await loadRegistry(p => readFile(p, "utf8"));
const r = refs.find(x => x.family === "5128")!;

test("Phase 3.4: parser accepts 3-column REW, # comments, semicolons, and Frequency (Hz),SPL (dB)", async () => {
  const rew = "# REW export\nFrequency (Hz)\tSPL (dB)\tPhase (degrees)\n20\t90.1\t-12.3\n1000\t91.5\t0.0\n20000\t88.2\t15.4\n";
  const c1 = await parseFR(rew);
  assert.deepEqual(c1.hz, [20, 1000, 20000]);
  assert.deepEqual(c1.db, [90.1, 91.5, 88.2]);

  const semi = "# comment\nFrequency (Hz);SPL (dB)\n20;90\n1000;92\n20000;89\n";
  const c2 = await parseFR(semi);
  assert.deepEqual(c2.hz, [20, 1000, 20000]);
  assert.deepEqual(c2.db, [90, 92, 89]);

  const comma = "Frequency (Hz),SPL (dB)\n20,90\n1000,91\n20000,89\n";
  const c3 = await parseFR(comma);
  assert.deepEqual(c3.hz, [20, 1000, 20000]);

  await assert.rejects(() => parseFR("20 1 2 3\n21 2 3 4"));
  await assert.rejects(() => parseFR("20 1 phase\n21 2 phase"));
});

test("Phase 3.3: sparse FR (3 pts/oct) gives clear sparse-data reason instead of misleading metadata message", async () => {
  const hz = Array.from({ length: 30 }, (_, i) => 20 * 2 ** (i / 3));
  const raw = hz.map(f => `${f.toFixed(2)}\t90.0`).join("\n");
  const curve = await parseFR(raw);
  const m = {
    curve,
    rig: { family: "5128" as const, fixture: "", calibration: "", representation: "raw" as const, baselineHash: null, transformHistory: "" },
    model: "sparse",
    source: "synth",
    channel: "linked" as const,
    seal: "ok" as const,
    fit: "ok",
    uncertainty: [],
  };
  const d = { schema: 1 as const, family: "5128" as const, raw: true as const, assumption: "owner-declared-compatible" as const, referenceHash: r.curve.hash };
  const res = ownerDraftEligibility(r, m, d);
  assert.equal(res.eligible, false);
  assert.match(res.reason.toLowerCase(), /jarang|sparse|1\/6|jurang/);
});

test("Phase 3.1: Equalizer APO PEQ export uses combined EQ preamp and converts shelf S to Q", async () => {
  assert.equal(typeof (portable as any).equalizerAPO, "function", "equalizerAPO export helper should exist");
  const m = {
    curve: r.curve,
    rig: { family: "5128" as const, fixture: "", calibration: "", representation: "raw" as const, baselineHash: null, transformHistory: "" },
    model: "apo-test",
    source: "synth",
    channel: "linked" as const,
    seal: "ok" as const,
    fit: "ok",
    uncertainty: [],
  };
  const d = { schema: 1 as const, family: "5128" as const, raw: true as const, assumption: "owner-declared-compatible" as const, referenceHash: r.curve.hash };
  const anchor = { environmentHash: "a".repeat(64), referenceId: r.id, referenceHash: r.curve.hash };
  const rows = compose(r, m, sevenInitial, sevenBasis, undefined, targetGrid, d);
  const base = fit(rows, rows, { fs: 48000, slots: 10, mixed: false, budget: 6500 });
  const bank = [
    { kind: "LS" as const, fc: 105, g: 4, s: 0.7 },
    { kind: "PK" as const, fc: 3000, g: -2.5, q: 2.0 },
    { kind: "HS" as const, fc: 10000, g: 2, s: 0.8 },
  ];
  const snap = await captureFit({ iemId: "apo", measurementHash: r.curve.hash, anchor, basisVersion: sevenBasis.version, calibrationBinding: null, fs: 48000, requestId: "apo-1" }, { ...base, filters: bank, feasible: true, triage: false }, rows);
  const text: string = (portable as any).equalizerAPO(snap);
  assert.match(text, /experimental/i);
  assert.match(text, /^Preamp:\s+-\d+\.\d{2}\s+dB$/m);
  assert.match(text, /^Filter 1: ON LS Fc 105\.00 Hz Gain 4\.00 dB Q /m);
  assert.match(text, new RegExp(`Q ${shelfQ(4, 0.7).toFixed(2)}`));
  assert.match(text, /^Filter 2: ON PK Fc 3000\.00 Hz Gain -2\.50 dB Q 2\.00$/m);
  assert.match(text, new RegExp(`^Filter 3: ON HS Fc 10000\\.00 Hz Gain 2\\.00 dB Q ${shelfQ(2, 0.8).toFixed(2)}$`, "m"));
});
