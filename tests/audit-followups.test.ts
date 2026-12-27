import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import {holdGain} from "../src/audio/player.ts";

test("Audit fix: holdGain falls back cleanly when cancelAndHoldAtTime is missing (Firefox)", () => {
  const calls: string[] = [];
  const firefoxParam = {
    value: 0.42,
    cancelScheduledValues(t: number) { calls.push(`cancel:${t}`); return this as unknown as AudioParam; },
    setValueAtTime(v: number, t: number) { calls.push(`set:${v}@${t}`); return this as unknown as AudioParam; },
  };
  holdGain(firefoxParam, 1.25);
  assert.deepEqual(calls, ["cancel:1.25", "set:0.42@1.25"]);
});

test("Audit fix: holdGain prefers native cancelAndHoldAtTime when available", () => {
  const calls: string[] = [];
  const chromiumParam = {
    value: 0.5,
    cancelAndHoldAtTime(t: number) { calls.push(`hold:${t}`); return this as unknown as AudioParam; },
    cancelScheduledValues(t: number) { calls.push(`cancel:${t}`); return this as unknown as AudioParam; },
    setValueAtTime(v: number, t: number) { calls.push(`set:${v}@${t}`); return this as unknown as AudioParam; },
  };
  holdGain(chromiumParam, 2.5);
  assert.deepEqual(calls, ["hold:2.5"]);
});

test("Audit fix: player.ts has no direct unguarded .cancelAndHoldAtTime( calls", async () => {
  const src = await fs.readFile("src/audio/player.ts", "utf8");
  const matches = src.match(/\.cancelAndHoldAtTime\(/g) ?? [];
  assert.equal(matches.length, 1, "only holdGain wrapper should call .cancelAndHoldAtTime(");
});

import {markerBlock} from "../src/ui/sweep.ts";
test("double-EQ guard: only markers from the current tuned fit may become corrections", () => {
  assert.equal(markerBlock({path: "tuned", fit: "a"}, "a"), null);
  assert.match(markerBlock({path: "neutral", fit: null}, "a")!, /EQ berganda/);
  assert.match(markerBlock({path: "tuned", fit: "a"}, "b")!, /fit lain/);
  assert.ok(markerBlock({path: "tuned", fit: null}, null));
});
