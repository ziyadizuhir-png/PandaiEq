# Algoritma transaksi

```text
edit(event):
  revision += 1
  revokeAudition()
  cancelOutstandingJobs()
  source = immutableSnapshot(event)
  if !compatible(source): mute(); return GRAPH_ONLY
  z = source.controls.delta            // seeded once on target selection
  T = alignedReference + basis(z)       // no further global layer
  if selectedTargetUnedited: assertEquivalent(T, storedTotal)
  Doff = maskedDifference(T, M)
  C = validatedEntries(source.fit, baselineHash)
  submit(requestUUID, revision, scientificHash, Doff, C, destination)

solve(request):
  if C: off = fitAndQuantize(Doff, noCalPenalty)
  for count in allowedCounts:
    for start in compatibleSeeds:
      stopIfCancelled()
      p = boundedFit(Doff+C, count, frozenOff=off if C else null)
      q = decode(encode(quantize(p)))
      checks = validateIndependentGridAndPoles(q)
      collect(p, q, checks, termination)
  return chooseFeasibleOrDiagnostic()

receive(message):
  if (UUID, revision, key) != active or phaseRegresses: release(); return
  if hardFault: mute(); recoverLastCompatibleData(); return
  if !quality or budgetReached: keepDraft(); return
  validateRenderedPCMIncludingTransitions()
  if gateOK: prepareMutedAndAwaitGesture()
  else: mute()

exportPreset():
  require current.final and audibleHash == hash(parsedPreset, route, Fs, preamp)
  require verifiedAdapter and validationCurrent and explicitAcceptance
  writeAlreadyCheckedBytes()

exportTarget():
  require derivationRights and validCoverage
  writeCurveAndManifestWithoutDeviceCorrection()
  markExperimentalUnlessValidated()
```

Lock trial pair by preset hashes, stimulus ID, interval and comparison trims separately. Comparison trims never enter preset hash. Any hard fault revokes authorization even if numeric bytes are unchanged.
