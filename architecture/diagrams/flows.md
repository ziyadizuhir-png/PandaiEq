# Rajah boleh sunting

Anak panah mengikut jenis pada tajuk. Cabang mewakili alternatif kecuali penjumlahan dan laluan audio serentak. Active dalam rajah 6 merangkumi setiap state aktif. Sebarang kegagalan gate pergi ke Fault. Rajah 11 sahaja membawa sampel audio.

## 1. Konteks sistem · data

```mermaid
flowchart TD
  n0["Pengguna"] --> n1["Pandai EQ"]
  n2["FR tempatan"] --> n1["Pandai EQ"]
  n3["Muzik tempatan"] --> n1["Pandai EQ"]
  n1["Pandai EQ"] --> n4["Target FR"]
  n1["Pandai EQ"] --> n5["Preset PEQ"]
  n1["Pandai EQ"] --> n6["Player"]
```

## 2. Lapisan saintifik · matematik

```mermaid
flowchart TD
  n0["Reference"] --> n1["Pembentukan T"]
  n2["Delta z"] --> n1["Pembentukan T"]
  n1["Pembentukan T"] --> n3["T tolak M"]
  n4["Ukuran M"] --> n3["T tolak M"]
  n3["T tolak M"] --> n5["Tambah residual C"]
  n5["Tambah residual C"] --> n6["Ideal D"]
```

## 3. Registry · keputusan

```mermaid
flowchart TD
  n0["Bytes dan metadata"] --> n1["Semak transform"]
  n1["Semak transform"] --> n2["Padan rig"]
  n2["Padan rig"] --> n3["Sah untuk pilot"]
  n2["Padan rig"] --> n4["Graf sahaja"]
```

## 4. Measurement · data

```mermaid
flowchart TD
  n0["Fail"] --> n1["Parse"]
  n1["Parse"] --> n2["Semak channel"]
  n2["Semak channel"] --> n3["Alignment"]
  n3["Alignment"] --> n4["Mask keyakinan"]
  n1["Parse"] --> n5["Raw immutable"]
```

## 5. Unified control · matematik

```mermaid
flowchart TD
  n0["Slope mutlak"] --> n1["Delta tilt"]
  n2["Tilt asal"] --> n1["Delta tilt"]
  n1["Delta tilt"] --> n3["P pada basis 48k"]
  n4["Lima gain tambahan"] --> n3["P pada basis 48k"]
  n3["P pada basis 48k"] --> n5["Target T"]
```

## 6. Calibration · state

```mermaid
flowchart TD
  n0["Disabled"] --> n1["ReadyMuted"]
  n1["ReadyMuted"] --> n2["Locate"]
  n2["Locate"] --> n3["Bracket"]
  n3["Bracket"] --> n4["Repeat"]
  n4["Repeat"] --> n5["Compare"]
  n5["Compare"] --> n6["MusicCheck"]
  n6["MusicCheck"] --> n7["Confirmed"]
  n6["MusicCheck"] --> n8["Rejected"]
  n7["Confirmed"] --> n9["Stale"]
  n9["Stale"] --> n1["ReadyMuted"]
  n10["AbortMuted"] --> n1["ReadyMuted"]
  n11["Active"] --> n10["AbortMuted"]
```

## 7. Preservation · matematik

```mermaid
flowchart TD
  n0["D tanpa C"] --> n1["Fit off"]
  n0["D tanpa C"] --> n2["D dengan C"]
  n3["Peta C"] --> n2["D dengan C"]
  n2["D dengan C"] --> n4["Fit on"]
  n1["Fit off"] --> n4["Fit on"]
  n1["Fit off"] --> n5["Delta setempat"]
  n4["Fit on"] --> n5["Delta setempat"]
```

## 8. Smart Listening · data

```mermaid
flowchart TD
  n0["PCM asal"] --> n1["STFT"]
  n1["STFT"] --> n2["Coverage"]
  n2["Coverage"] --> n3["Skor V"]
  n4["Delta Fq"] --> n3["Skor V"]
  n3["Skor V"] --> n5["Ranking"]
  n5["Ranking"] --> n6["Loop locked"]
  n7["Manual"] --> n6["Loop locked"]
```

## 9. Optimizer · pengiraan

```mermaid
flowchart TD
  n0["D"] --> n1["Greedy"]
  n2["Warm start"] --> n3["Refine"]
  n1["Greedy"] --> n3["Refine"]
  n3["Refine"] --> n4["Quantize"]
  n4["Quantize"] --> n5["Grid validation"]
  n5["Grid validation"] --> n6["Final"]
  n5["Grid validation"] --> n7["Draft"]
```

## 10. Canonical filter · data

```mermaid
flowchart TD
  n0["Capability"] --> n1["Parameter"]
  n1["Parameter"] --> n2["RBJ"]
  n2["RBJ"] --> n3["Pole"]
  n2["RBJ"] --> n4["Response"]
  n4["Response"] --> n5["Graf"]
  n4["Response"] --> n6["Headroom"]
```

## 11. Signal fizikal · PCM

```mermaid
flowchart TD
  n0["Source"] --> n1["Preamp A"]
  n0["Source"] --> n2["Preamp B"]
  n1["Preamp A"] --> n3["PEQ A"]
  n2["Preamp B"] --> n4["PEQ B"]
  n3["PEQ A"] --> n5["Trim A"]
  n4["PEQ B"] --> n6["Trim B"]
  n5["Trim A"] --> n7["Crossfade"]
  n6["Trim B"] --> n7["Crossfade"]
  n7["Crossfade"] --> n8["Master mute"]
  n8["Master mute"] --> n9["Output"]
```

## 12. Preview dan export · kawalan

```mermaid
flowchart TD
  n0["Quantized"] --> n1["Encode"]
  n1["Encode"] --> n2["Parse"]
  n2["Parse"] --> n3["Semak response"]
  n3["Semak response"] --> n4["Audition"]
  n4["Audition"] --> n5["Hash sama"]
  n5["Hash sama"] --> n6["Export bytes asal"]
  n7["Hash berubah"] --> n8["Refit"]
```

## 13. Preference · data

```mermaid
flowchart TD
  n0["Sesi opt in"] --> n1["Eligibility"]
  n1["Eligibility"] --> n2["Group device"]
  n2["Group device"] --> n3["Median"]
  n3["Median"] --> n4["Target draft"]
  n4["Target draft"] --> n5["Export eksperimen"]
  n4["Target draft"] --> n6["Holdout"]
  n6["Holdout"] --> n7["Review"]
```

## 14. Dependencies · kod

```mermaid
flowchart TD
  n0["UI"] --> n1["App"]
  n1["App"] --> n2["Domain"]
  n1["App"] --> n3["Port"]
  n4["Audio"] --> n3["Port"]
  n5["Worker"] --> n3["Port"]
  n6["Storage"] --> n3["Port"]
  n5["Worker"] --> n7["DSP"]
  n7["DSP"] --> n2["Domain"]
```

## 15. Worker · async

```mermaid
flowchart TD
  n0["Edit"] --> n1["Revision"]
  n1["Revision"] --> n2["Request"]
  n2["Request"] --> n3["Worker"]
  n3["Worker"] --> n4["Semak UUID dan key"]
  n4["Semak UUID dan key"] --> n5["Discard stale"]
  n4["Semak UUID dan key"] --> n6["Apply current"]
```

## 16. Model · persistent

```mermaid
flowchart TD
  n0["IEM"] --> n1["Measurement"]
  n1["Measurement"] --> n2["Calibration"]
  n3["Reference"] --> n4["Target"]
  n5["Preference"] --> n4["Target"]
  n4["Target"] --> n6["Preset"]
  n2["Calibration"] --> n6["Preset"]
  n1["Measurement"] --> n6["Preset"]
  n6["Preset"] --> n7["Validation"]
```

## 17. Workflow · state

```mermaid
flowchart TD
  n0["Select"] --> n1["Validate"]
  n1["Validate"] --> n2["Fit"]
  n2["Fit"] --> n3["Audition"]
  n3["Audition"] --> n4["Edit"]
  n4["Edit"] --> n2["Fit"]
  n3["Audition"] --> n5["Accept"]
  n5["Accept"] --> n6["Save"]
  n6["Save"] --> n7["Export"]
```

## 18. Recovery · kawalan

```mermaid
flowchart TD
  n0["Fault"] --> n1["Mute"]
  n1["Mute"] --> n2["Revoke"]
  n2["Revoke"] --> n3["Semak snapshot"]
  n3["Semak snapshot"] --> n4["Restore muted"]
  n3["Semak snapshot"] --> n5["Draft only"]
  n4["Restore muted"] --> n6["Revalidate"]
```

## 19. Safety · state

```mermaid
flowchart TD
  n0["Muted"] --> n1["Checking"]
  n1["Checking"] --> n2["Armed"]
  n2["Armed"] --> n3["Playing"]
  n3["Playing"] --> n0["Muted"]
  n1["Checking"] --> n4["Fault"]
  n3["Playing"] --> n4["Fault"]
  n2["Armed"] --> n4["Fault"]
  n4["Fault"] --> n0["Muted"]
```
