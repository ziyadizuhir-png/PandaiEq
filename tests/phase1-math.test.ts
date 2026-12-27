import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { loadRegistry } from "../src/domain/registry.ts";
import { parseFR, aligned } from "../src/domain/fr.ts";
import {
  compose,
  sevenBasis,
  sevenInitial,
  sevenRanges,
  target,
  targetGrid,
  trainingGrid,
  validationGrid,
  renderText,
} from "../src/domain/target.ts";
import type { Seven } from "../src/domain/target.ts";
import { fit } from "../src/dsp/optimizer.ts";
import { response, coefficients } from "../src/dsp/biquad.ts";
import { candidateGain } from "../src/audio/native.ts";

const refs = await loadRegistry(p => readFile(p, "utf8"));
const r5128 = refs[0];
const r711 = refs[1];
const fs = 48000;
const opts = { fs, slots: 10, mixed: false, budget: 6500 };

const bump = (f: number, fc: number, g: number, w: number) => g * Math.exp(-((Math.log2(f / fc) / w) ** 2));

function refVal(ref: typeof r5128, f: number): number {
  const v = aligned(ref.curve, f);
  if (v !== null) return v;
  return aligned(ref.curve, ref.curve.hz.at(-1)!)!;
}

async function makeIem(ref: typeof r5128, bumps: readonly [number, number, number][], name = "synthetic") {
  const db = targetGrid.map(f => bumps.reduce((s, [fc, g, w]) => s + bump(f, fc, g, w), refVal(ref, f)));
  const curve = await parseFR(renderText(targetGrid, db));
  const rig = { family: ref.family, fixture: "", calibration: "", representation: "raw" as const, baselineHash: null, transformHistory: "" };
  const ownerDraft = { schema: 1 as const, family: ref.family, raw: true as const, assumption: "owner-declared-compatible" as const, referenceHash: ref.curve.hash };
  const m = { curve, rig, model: name, source: "synthetic", channel: "linked" as const, seal: "ok" as const, fit: "declared", uncertainty: [] };
  return { m, ownerDraft };
}

function fitIem(ref: typeof r5128, iem: Awaited<ReturnType<typeof makeIem>>, z: Seven, extra: Partial<typeof opts> & { initialBank?: readonly any[] } = {}) {
  const rows = compose(ref, iem.m, z, sevenBasis, undefined, trainingGrid(), iem.ownerDraft);
  const dense = compose(ref, iem.m, z, sevenBasis, undefined, validationGrid(), iem.ownerDraft);
  return { res: fit(rows, dense, { ...opts, ...extra }), rows, dense };
}

const baseBumps: [number, number, number][] = [[60, 3, 1.5], [3000, 4, 0.5], [600, -2, 0.7]];
const highBumps: [number, number, number][] = [...baseBumps, [11000, 4, 0.5]];
const dipBumps: [number, number, number][] = [...baseBumps, [6500, -10, 0.1]];

test("Phase 1.1: narrow dip does not disable overall correction", async () => {
  const dip = await makeIem(r5128, dipBumps, "dip");
  const fDip = fitIem(r5128, dip, sevenInitial);
  assert(fDip.res.feasible, "dip case should be feasible");
  assert(fDip.res.filters.length > 0, `expected >0 filters on dip case, got ${fDip.res.filters.length}`);
  assert(fDip.res.metrics.wrms < 0.5, `expected WRMS < 0.5 dB on dip case, got ${fDip.res.metrics.wrms}`);

  const dip3k = await makeIem(r5128, [[3000, -10, 0.1]], "dip3k");
  const fDip3k = fitIem(r5128, dip3k, [-1, 0, 0, 0, -2, 0, 0]);
  assert(fDip3k.res.feasible, `3kHz dip + Vocals -2 should be feasible, got dipViolation=${fDip3k.res.metrics.dipViolation}`);
  assert(fDip3k.res.metrics.dipViolation <= 0.5, `dipViolation too large: ${fDip3k.res.metrics.dipViolation}`);
});

test("Phase 1.2: one slider step changes realized response within 0.2 dB", async () => {
  const base = await makeIem(r5128, baseBumps, "base");
  const f0 = fitIem(r5128, base, sevenInitial);
  const fMid = fitIem(r5128, base, [-1, 0, 0, 0.5, 0, 0, 0], { initialBank: f0.res.filters });
  const fVoc = fitIem(r5128, base, [-1, 0, 0, 0, 0.5, 0, 0], { initialBank: f0.res.filters });
  const dMid = response(fMid.res.filters, [800], fs)[0] - response(f0.res.filters, [800], fs)[0];
  const dVoc = response(fVoc.res.filters, [2000], fs)[0] - response(f0.res.filters, [2000], fs)[0];
  assert(Math.abs(dMid - 0.5) <= 0.2, `Mid Body +0.5 realized ${dMid.toFixed(3)} dB @ 800 Hz`);
  assert(Math.abs(dVoc - 0.5) <= 0.2, `Vocals +0.5 realized ${dVoc.toFixed(3)} dB @ 2 kHz`);
});

test("Phase 1.3: FR corrected smoothly above 8 kHz with no edge discontinuity", async () => {
  const high = await makeIem(r5128, highBumps, "high");
  const { res, dense } = fitIem(r5128, high, sevenInitial);
  // Check continuity across 8 kHz on dense desired curve
  for (let i = 1; i < dense.length; i++) {
    if (dense[i - 1].f < 8000 && dense[i].f >= 8000) {
      const jump = Math.abs(dense[i].desired - dense[i - 1].desired);
      assert(jump < 0.25, `desired jump at 8 kHz too large: ${jump.toFixed(3)} dB`);
    }
  }
  // Check high-band correction reduces 11 kHz / 14 kHz peak significantly
  const freqs = [11000, 14000];
  const eq = response(res.filters, freqs, fs);
  const tgt = target(r5128, sevenInitial, sevenBasis, freqs);
  freqs.forEach((f, i) => {
    const err = aligned(high.m.curve, f)! + eq[i] - tgt[i];
    assert(Math.abs(err) <= 1.2, `high-band residual @ ${f} Hz too large: ${err.toFixed(2)} dB`);
  });

  // Check 711 continuity across 100 Hz
  const iem711 = await makeIem(r711, [[60, 5, 0.8]], "711-bass");
  const d711 = compose(r711, iem711.m, sevenInitial, sevenBasis, undefined, validationGrid(), iem711.ownerDraft);
  for (let i = 1; i < d711.length; i++) {
    if (d711[i - 1].f < 100 && d711[i].f >= 100) {
      const jump = Math.abs(d711[i].desired - d711[i - 1].desired);
      assert(jump < 0.25, `711 desired jump at 100 Hz too large: ${jump.toFixed(3)} dB`);
    }
  }
});

test("Phase 1.4: base and high-band stay within 0.5 dB below 8 kHz across all sliders", async () => {
  const base = await makeIem(r5128, baseBumps, "base");
  const high = await makeIem(r5128, highBumps, "high");
  for (const iem of [base, high]) {
    const f0 = fitIem(r5128, iem, sevenInitial);
    for (let i = 0; i < 7; i++) {
      const vals = i === 0 ? [-2, -1, 0] : [Math.max(sevenRanges[i][0], -3), 0, Math.min(sevenRanges[i][1], 3)];
      for (const v of new Set(vals)) {
        const z = [...sevenInitial];
        z[i] = v;
        const { res } = fitIem(r5128, iem, z as unknown as Seven, { initialBank: f0.res.filters });
        const freqs = [60, 300, 800, 2000, 5000, 7500];
        const eq = response(res.filters, freqs, fs);
        const tgt = target(r5128, z as unknown as Seven, sevenBasis, freqs);
        freqs.forEach((f, j) => {
          const err = aligned(iem.m.curve, f)! + eq[j] - tgt[j];
          assert(Math.abs(err) <= 0.5, `${iem.m.model} slider ${i}=${v} @ ${f} Hz err=${err.toFixed(2)} dB`);
        });
      }
    }
  }
});

test("Phase 1.5: combined cascade L1 bound is tighter than product of per-section L1", () => {
  const bank = [
    { kind: "LS" as const, fc: 105, g: 3, s: 1 },
    { kind: "PK" as const, fc: 600, g: -2, q: 1 },
    { kind: "PK" as const, fc: 3000, g: -4, q: 1.5 },
    { kind: "PK" as const, fc: 11000, g: -4, q: 2 },
  ];
  const plan = candidateGain(bank, fs);
  let prod = 1;
  // Compute exact product baseline via individual 1-band calls
  for (const k of bank) prod *= candidateGain([k], fs).l1;
  assert(plan.l1 < prod * 0.9, `expected cascade L1 (${plan.l1.toFixed(2)}) tighter than product (${prod.toFixed(2)})`);
  // Verify bound still strictly >= finite impulse L1 norm
  let y = new Float64Array(8192);
  y[0] = 1;
  for (const k of plan.bank) {
    const a = coefficients(k, fs);
    const out = new Float64Array(8192);
    let s1 = 0, s2 = 0;
    for (let i = 0; i < 8192; i++) {
      const x = y[i], v = a[0] * x + s1;
      s1 = a[1] * x - a[4] * v + s2;
      s2 = a[2] * x - a[5] * v;
      out[i] = v;
    }
    y = out;
  }
  let emp = 0;
  for (let i = 0; i < y.length; i++) emp += Math.abs(y[i]);
  assert(plan.l1 >= emp, `cascade L1 (${plan.l1}) must bound empirical L1 (${emp})`);
});

test("Phase 1.7: narrow 1 kHz peak does not shift entire correction by 3 dB", async () => {
  const base = await makeIem(r5128, baseBumps, "base");
  const peak1k = await makeIem(r5128, [...baseBumps, [1000, 3, 0.08]], "peak1k");
  const dBase = compose(r5128, base.m, sevenInitial, sevenBasis, undefined, targetGrid, base.ownerDraft);
  const dPeak = compose(r5128, peak1k.m, sevenInitial, sevenBasis, undefined, targetGrid, peak1k.ownerDraft);
  const idx = targetGrid.findIndex(f => f >= 500);
  const shift = Math.abs(dPeak[idx].desired - dBase[idx].desired);
  assert(shift < 0.8, `narrow 1 kHz +3 dB peak shifted 500 Hz desired by ${shift.toFixed(2)} dB`);
});
