# Workflow · aliran dan recovery

Utamakan pemilihan destinasi sebelum fitting. Import muzik sebelum confirmation calibration kerana perlu pengesahan muzik. Tuning bebas urutan pada satu skrin. Simpan draf walaupun export belum dibenarkan. [Rajah 17–19](diagrams/flows.md).

1. Pilih IEM, mode dan destination atau offline research. Import M, semak rig, pilih R atau target sedia ada. Jika T dipilih, preload enam nilai sekali. Kira D dan solve baseline.
2. Sahkan mask, max tempatan, headroom, status, kemudian import muzik dan pilih manual atau candidate. Jika gate lulus audition actual Fq. Pilih calibration hanya jika C0. Jika calibration diterima, refit dan semak relatif.
3. Edit mana-mana control → compose semula → preview berlabel → final → audition → simpan peranti → export adapter jika layak. Consent berasingan untuk contribution kepada target. Buka Target untuk lihat, edit, fork, export, import, restore atau guna pada IEM baharu.

|Keadaan|Tindakan dan state seterusnya|
|---|---|
|M hilang, unknown rig, R invalid|lihat sahaja, betulkan metadata atau pilih semula. Tiada auto-correction|
|Fit berubah atau C gagal|stale map, C=0, revalidate baseline muted|
|Codec gagal, tiada kandungan sesuai|pilih fail lain atau loop manual jika PCM sah|
|Timeout atau stale|kekalkan revision sah berlabel atau mute, refine semula|
|Gain berlebihan atau meter gagal|Stop, turunkan output dan ulang gate|
|Export unsupported|simpan draf, pilih profil sah dan audition semula|
|Preference lemah|simpan individual, label target experimental, tiada auto-apply|
|Offline tiada reference|gunakan dependency tempatan sah atau tangguh import|
|Storage gagal|draf RAM, backup eksplisit, jangan paparkan saved|
|Undo / reset|cancel jobs, revision baharu, revoke audition. Reset tonal sahaja kecuali pengguna memilih padam peta|

```mermaid
sequenceDiagram
 participant U as Pengguna
 participant A as App
 participant W as Worker
 participant D as Audio
 U->>A: Pilih target dan IEM
 A->>W: Fit dengan revision dan bounds
 W-->>A: Fq dan residual
 alt Sah dan gate lulus
 A->>D: Arm snapshot muted
 U->>D: Dengar dengan izin
 D-->>A: Hash audition
 U->>A: Simpan atau eksport
 else Fault
 A->>D: Revoke dan mute
 A-->>U: Sebab dan pilihan pulih
 end
```
