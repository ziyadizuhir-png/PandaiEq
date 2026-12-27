import test from "node:test";
import assert from "node:assert/strict";
import * as stim from "../src/audio/stimulus.ts";
import * as cal from "../src/domain/calibration.ts";

test("Sweep revamp: logSweep accepts explicit bounded cap (0.02) and rejects excessive cap", () => {
  const x = (stim as any).logSweep(200, 8000, 48000, 6, false, 0, 0.02);
  let peak = 0;
  for (const v of x) peak = Math.max(peak, Math.abs(v));
  assert.ok(peak > 0.015 && peak <= 0.020001, `expected peak near 0.02, got ${peak}`);
  assert.throws(() => (stim as any).logSweep(200, 8000, 48000, 6, false, 0, 0.5));
});

test("Sweep revamp: sweepDuration scales with octave span and speed (oct/s)", () => {
  assert.equal(typeof (stim as any).sweepDuration, "function");
  const fullSlow = (stim as any).sweepDuration(200, 8000, 0.25);
  const fullNorm = (stim as any).sweepDuration(200, 8000, 0.5);
  const narrowNorm = (stim as any).sweepDuration(2000, 4000, 0.5);
  assert.ok(fullSlow > fullNorm && fullNorm > narrowNorm);
  assert.ok(narrowNorm >= 1 && narrowNorm <= 4);
  assert.ok(fullSlow <= 22);
});

test("Sweep revamp: pairMarkers finds closest start/end by log frequency for both forward and reverse sweeps", () => {
  assert.equal(typeof (cal as any).pairMarkers, "function");
  const center = { id: "c", f: 3000, kind: "Peak" };
  // Reverse sweep order: end marked first, then peak, then start, plus an unrelated far start earlier
  const markers = [
    { id: "far-lo", f: 400, kind: "Peak start" },
    { id: "hi", f: 3600, kind: "Peak end" },
    center,
    { id: "lo", f: 2500, kind: "Peak start" },
    { id: "far-hi", f: 7000, kind: "Peak end" },
  ];
  const paired = (cal as any).pairMarkers(markers, center);
  assert.equal(paired.lo?.id, "lo");
  assert.equal(paired.hi?.id, "hi");
});
