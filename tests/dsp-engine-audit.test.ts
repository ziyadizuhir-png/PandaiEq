import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import {loadRegistry, compatibility} from "../src/domain/registry.ts";
import {compose, targetGrid, sevenBasis, TARGET_TUNING, preference} from "../src/domain/target.ts";
import {fit, DEFAULT_FIT_CONFIG} from "../src/dsp/optimizer.ts";
import {response, logGrid} from "../src/dsp/biquad.ts";
import {parseFR} from "../src/domain/fr.ts";
import {supportedRates, validateNativeBank, candidateGain} from "../src/audio/native.ts";
import {measureLoudness, intersampleProxy} from "../src/audio/loudness.ts";

test("DSP audit: FitConfig centralizes optimizer bounds and allows +5 dB single-filter boost", () => {
  assert.equal(DEFAULT_FIT_CONFIG.maxGainDb, 6);
  const f = logGrid(241);
  const desired = response([{kind: "PK", fc: 2000, q: 1.5, g: 5}], f, 48000);
  const rows = f.map((x, i) => ({f: x, desired: desired[i], weight: 1, eligible: true, forbidden: false, p: desired[i]}));
  const res = fit(rows, rows, {fs: 48000, slots: 10, mixed: false, budget: 6500});
  assert.ok(res.filters.some(k => k.g > 3.5), "expected filter above old +3 dB hardcoded ceiling");
  assert.ok(res.filters.length <= 2, `expected <= 2 filters for pure +5 dB peak, got ${res.filters.length}`);
  assert.ok(res.metrics.max < 0.25, `expected max error < 0.25 dB, got ${res.metrics.max}`);

  const capped = fit(rows, rows, {fs: 48000, slots: 10, mixed: false, budget: 6500, config: {maxGainDb: 3}});
  assert.ok(capped.filters.every(k => k.g <= 3.001), "explicit config.maxGainDb=3 should cap filter gain");
});

test("DSP audit: mixed mode uses LS/HS shelves (S=1) for a pure shelf target", () => {
  const f = logGrid(241);
  const desired = response([{kind: "LS", fc: 105, s: 1, g: 4.5}], f, 48000);
  const rows = f.map((x, i) => ({f: x, desired: desired[i], weight: 1, eligible: true, forbidden: false, p: desired[i]}));
  const res = fit(rows, rows, {fs: 48000, slots: 10, mixed: true, budget: 6500});
  assert.ok(res.filters.some(k => k.kind === "LS" && k.s === 1), "expected LS S=1 shelf filter in mixed mode");
  assert.ok(res.filters.length <= 2, `expected <= 2 filters for pure LS target, got ${res.filters.length}`);
  assert.ok(res.metrics.max < 0.25, `expected max error < 0.25 dB, got ${res.metrics.max}`);
});

test("DSP audit: TARGET_TUNING exported and preference accepts optional fs (48000 default)", async () => {
  assert.equal(TARGET_TUNING.smoothStartHz, 7000);
  assert.equal(TARGET_TUNING.weightDropHz, 8000);
  assert.equal(TARGET_TUNING.rig711MinHz, 100);
  const reg = await loadRegistry(p => fs.readFile(p, "utf8"));
  const ref = reg.find(r => r.family === "5128")!;
  const pDefault = preference(ref, [-1, 2, 0, 0, 1, 0, 1], sevenBasis, targetGrid);
  const p48 = preference(ref, [-1, 2, 0, 0, 1, 0, 1], sevenBasis, targetGrid, 48000);
  assert.deepEqual(pDefault, p48);
  const p44 = preference(ref, [-1, 2, 0, 0, 1, 0, 1], sevenBasis, targetGrid, 44100);
  assert.equal(p44.length, targetGrid.length);
  assert.ok(p44.every(Number.isFinite));
});

test("DSP audit: registry compatibility aligns via 500-2000 Hz band average, not single 1 kHz point", async () => {
  const reg = await loadRegistry(p => fs.readFile(p, "utf8"));
  const ref = reg.find(r => r.family === "5128")!;
  const hz = [...targetGrid].filter(x => x < 920 || x > 1080); // gap around 1 kHz
  const txt = hz.map(x => `${x.toFixed(6)}\t0`).join("\n");
  const curve = await parseFR(txt);
  const rig = {family: "5128" as const, fixture: "owner-5128", calibration: "pilot", representation: "raw" as const, baselineHash: null, transformHistory: "none"};
  const m = {model: "Gap1k", source: "synthetic", rig, channel: "linked" as const, seal: "ok" as const, fit: "ok", curve, uncertainty: []};
  const review = {referenceId: ref.id, hash: ref.curve.hash, rig, note: "audit", personalAttestation: true as const};
  const compat = compatibility(ref, m, review);
  assert.equal(compat.eligible, true, compat.reason);
  const rows = compose(ref, m, [-1, 0, 0, 0, 0, 0, 0], sevenBasis, review, targetGrid);
  assert.ok(rows.some(r => r.eligible));
});

test("DSP audit: supportedRates includes 88.2, 176.4 and 192 kHz across native and loudness", () => {
  for (const rate of [44100, 48000, 88200, 96000, 176400, 192000]) {
    assert.ok((supportedRates as readonly number[]).includes(rate), `missing ${rate}`);
    const bank = [{kind: "PK" as const, fc: 1000, q: 1, g: 2}];
    assert.equal(validateNativeBank(bank, rate).length, 1);
    const plan = candidateGain(bank, rate);
    assert.ok(plan.gain > 0 && plan.gain <= 1);
  }
  const fs192 = 192000;
  const sig = new Float32Array(fs192);
  for (let i = 0; i < sig.length; i++) sig[i] = 0.2 * Math.sin(2 * Math.PI * 1000 * i / fs192);
  const lk = measureLoudness([sig], fs192);
  assert.ok(lk.lkfs !== null && Number.isFinite(lk.lkfs));
  const proxy = intersampleProxy(sig.subarray(0, 4096), fs192);
  assert.ok(proxy.proxyPeak > 0.19 && proxy.proxyPeak < 0.25);
});

test("DSP revamp: atom cache keeps repeated fits bit-identical", () => {
  const f = logGrid(241);
  const d = response([{kind: "LS", fc: 105, s: 1, g: 5}, {kind: "PK", fc: 3000, q: 2, g: -3}], f, 48000);
  const rows = f.map((x, i) => ({f: x, desired: d[i], weight: 1, eligible: true, forbidden: false, p: d[i]}));
  const a = fit(rows, rows, {fs: 48000, slots: 10, mixed: true, budget: 6500});
  const b = fit(rows, rows, {fs: 48000, slots: 10, mixed: true, budget: 6500});
  assert.deepEqual(a.filters, b.filters);
  const c = fit(rows, rows, {fs: 48000, slots: 10, mixed: false, budget: 6500});
  assert.ok(c.filters.every(k => k.kind === "PK"), "mixed=false must not reuse shelf atoms");
});
