import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import {loadRegistry} from "../src/domain/registry.ts";
import {parseFR} from "../src/domain/fr.ts";
import {sevenBasis, sevenInitial, makeProfile, targetGrid} from "../src/domain/target.ts";
import type {Seven} from "../src/domain/target.ts";
import {inspectEnvironment} from "../src/domain/environment.ts";
import type {Environment, ManualSound} from "../src/domain/environment.ts";
import {ownerDraftAnchor} from "../src/domain/owner-draft.ts";
import {captureFit} from "../src/domain/realization.ts";
import {draftObservation} from "../src/domain/preference-learning.ts";
import {compose} from "../src/domain/target.ts";
import {fit} from "../src/dsp/optimizer.ts";
import {buildLearningDomains, computeLearningResult, compatibleSoundsForItem} from "../src/ui/learning.ts";
import {saveDraftTuning, loadDraftTuning, clearDraftTuning, saveLastIem, loadLastIem} from "../src/ui/drafts.ts";
import type {Item} from "../src/ui/library.ts";

function memStorage(): Storage {
  const m = new Map<string, string>();
  return {
    get length() { return m.size; },
    clear: () => m.clear(),
    getItem: (k: string) => m.get(k) ?? null,
    key: (i: number) => [...m.keys()][i] ?? null,
    removeItem: (k: string) => { m.delete(k); },
    setItem: (k: string, v: string) => { m.set(k, v); },
  };
}

async function makeItem(
  id: string,
  model: string,
  family: "5128" | "711",
  reg: Awaited<ReturnType<typeof loadRegistry>>,
  reviewed: boolean,
  offsetDb = 0,
): Promise<Item> {
  const ref = reg.find(r => r.family === family)!;
  const txt = targetGrid.map(f => `${f.toFixed(6)}\t${(offsetDb + Math.sin(Math.log2(f / 1000))).toFixed(3)}`).join("\n");
  const curve = await parseFR(txt);
  const rig = {family, fixture: "owner-" + family, calibration: "v1", representation: "raw" as const, baselineHash: null, transformHistory: "none"};
  const environment: Environment = {...rig, schema: 1, version: 1, standard: "IEC", simulator: "sim-" + family, pinna: "std", database: "local", procedure: "p1", operator: "owner", smoothing: "none", level: "94dB"};
  const measurement = {model, source: "local", rig, channel: "linked" as const, seal: "ok" as const, fit: "ok", curve, uncertainty: []};
  const review = reviewed ? {referenceId: ref.id, hash: ref.curve.hash, rig, note: "same rig", personalAttestation: true as const} : undefined;
  const c = await inspectEnvironment(environment, ref, measurement, review);
  const ownerDraft = {schema: 1 as const, family, raw: true as const, assumption: "owner-declared-compatible" as const, referenceHash: ref.curve.hash};
  const draftAnchor = await ownerDraftAnchor(id, ref, measurement, ownerDraft);
  return {id, measurement, environment, anchor: c.anchor, ownerDraft, draftAnchor, notes: "", review: c.anchor ? review : undefined, referenceId: ref.id, controls: sevenInitial, basis: sevenBasis, parent: null};
}

test("My Sound workflow: aggregates multiple same-rig reviewed IEMs with equal weight; keeps item-scoped drafts isolated", async () => {
  const reg = await loadRegistry(p => fs.readFile(p, "utf8"));
  const ref5128 = reg.find(r => r.family === "5128")!;
  const iemA = await makeItem("iem-a", "IEM Alpha", "5128", reg, true, 0);
  const iemB = await makeItem("iem-b", "IEM Beta", "5128", reg, true, 1);
  const iemDraft = await makeItem("iem-c", "IEM QuickDraft", "5128", reg, false, -1);

  const domains = buildLearningDomains([iemA, iemB, iemDraft], reg, true);
  assert.equal(domains.size, 2, "two reviewed same-rig IEMs share 1 domain; quick draft stays isolated");
  const sharedHash = iemA.anchor!.environmentHash;
  assert.equal(domains.get(sharedHash)?.iemCount, 2);
  assert.equal(domains.get(iemDraft.draftAnchor!.environmentHash)?.iemCount, 1);

  // Tune IEM A (+4 Bass) and IEM B (+2 Bass) -> equal-device median should be +3 Bass
  const zA: Seven = [-0.8, 4, 0, 0, 0, 0, 0];
  const zB: Seven = [-0.8, 2, 0, 0, 0, 0, 0];
  const rowsA = compose(ref5128, iemA.measurement, zA, sevenBasis, iemA.review, targetGrid);
  const rowsB = compose(ref5128, iemB.measurement, zB, sevenBasis, iemB.review, targetGrid);
  const fitA = fit(rowsA, rowsA, {fs: 48000, slots: 10, mixed: true, budget: 2000});
  const fitB = fit(rowsB, rowsB, {fs: 48000, slots: 10, mixed: true, budget: 2000});
  const realA = await captureFit({iemId: iemA.id, measurementHash: iemA.measurement.curve.hash, anchor: iemA.anchor!, basisVersion: sevenBasis.version, calibrationBinding: null, fs: 48000, requestId: "a"}, fitA, rowsA);
  const realB = await captureFit({iemId: iemB.id, measurementHash: iemB.measurement.curve.hash, anchor: iemB.anchor!, basisVersion: sevenBasis.version, calibrationBinding: null, fs: 48000, requestId: "b"}, fitB, rowsB);

  const obsA = await draftObservation(ref5128, zA, realA, {profileRevision: null, deviceGroup: "IEM Alpha", unitId: iemA.id, excerptHash: null, consent: true});
  const obsB = await draftObservation(ref5128, zB, realB, {profileRevision: null, deviceGroup: "IEM Beta", unitId: iemB.id, excerptHash: null, consent: true});

  const res = computeLearningResult(sharedHash, [iemA, iemB, iemDraft], [obsA, obsB], reg, true);
  assert.ok(res && res.estimate.status === "personal-candidate");
  assert.equal(res.estimate.groups, 2);
  assert.equal(res.estimate.candidate[1], 3, "equal-device median of +4 and +2 Bass should be +3 dB");
});

test("My Sound workflow: compatibleSoundsForItem blocks cross-rig application", async () => {
  const reg = await loadRegistry(p => fs.readFile(p, "utf8"));
  const ref5128 = reg.find(r => r.family === "5128")!;
  const ref711 = reg.find(r => r.family === "711")!;
  const iem5128 = await makeItem("iem-5128", "IEM 5128", "5128", reg, true);
  const iem711 = await makeItem("iem-711", "IEM 711", "711", reg, true);

  const p5128 = await makeProfile(ref5128, [-0.8, 3, 0, 0, 0, 0, 0], sevenBasis, null);
  const p711 = await makeProfile(ref711, [-0.8, 1, 0, 0, 0, 0, 0], sevenBasis, null);
  const sounds: ManualSound[] = [
    {name: "My 5128 Sound", profile: p5128, anchor: iem5128.anchor},
    {name: "My 711 Sound", profile: p711, anchor: iem711.anchor},
  ];

  const compat5128 = compatibleSoundsForItem(iem5128, sounds, reg, true);
  assert.deepEqual(compat5128.map(s => s.name), ["My 5128 Sound"]);
  const compat711 = compatibleSoundsForItem(iem711, sounds, reg, true);
  assert.deepEqual(compat711.map(s => s.name), ["My 711 Sound"]);
});

test("drafts.ts: autosave round-trip and corrupt storage resilience", () => {
  const st = memStorage();
  const z: Seven = [-1.0, 2.5, -0.5, 1.0, 0.5, 0, 1.5];
  saveDraftTuning("iem-1", z, sevenBasis, st);
  assert.deepEqual(loadDraftTuning("iem-1", sevenBasis, st), z);
  clearDraftTuning("iem-1", st);
  assert.equal(loadDraftTuning("iem-1", sevenBasis, st), null);

  st.setItem("pandai-autosave:bad", "{not-json");
  assert.equal(loadDraftTuning("bad", sevenBasis, st), null);

  saveLastIem("iem-1", st);
  assert.equal(loadLastIem(st), "iem-1");
  saveLastIem(null, st);
  assert.equal(loadLastIem(st), null);
});
