# Software architecture · modular monolith

Satu aplikasi local-first, TypeScript + Vite + HTML semantik. Vanilla TS untuk MVP dengan reducer tunggal dan rendering patch kecil. React memberi ekosistem komponen tetapi memerlukan disiplin rerender, Svelte berpotensi mengurangkan glue melalui compile, Vue menyediakan reactivity. Tiada benchmark bundle untuk mewajarkan migrasi. Desktop/native hanya jika perlu integrasi audio sistem atau background yang gagal di web. Tiada backend. Browser memproses player sendiri.

## Susunan repo yang dicadangkan

|Folder di src/|API, pemilik state dan output|Jika gagal|
|---|---|---|
|ui/|render(view), dispatch(intent), focus dan open sheet sahaja|teks recovery dan stop kekal|
|app/|reduce(state,event), revision, history, jobs dan gate|abaikan message lapuk, rollback|
|domain/|parse(raw), compatible(M,R), align, compose, controls, calibration dan target. Pure functions|typed rejection, tiada mutation|
|dsp/|coefficients, response, quantize, fit, metrics. Pure arrays|infeasible atau diagnostics|
|workers/|analysis dan fit berasingan. Memiliki scratch serta chunk|cancel, terminate dan respawn|
|audio/|load, arm, compare, mute, dispose. Pemilik context, nodes dan PCM|mute, report fault|
|safety/|authorize(snapshot,checks) → token sementara, revoke|default deny|
|listening/|rank, lock, validate, perbandingan dan feature cache|manual loop|
|preference/|qualify, aggregate, materialize, fork. Snapshot opt-in|draf individu|
|adapters/|readTarget, encode, parse, verify. Profil versioned|export blocked|
|storage/|stage, transaction, recover, erase|RAM draft dan backup|
|validation/|independent checks, golden tests, evidence artifacts|status unknown menghalang gate|

Entry bootstrap menyuntik port ke app. UI→app→domain dan interface port. Adapter bergantung pada interface dan pure kernels. Domain tidak boleh import UI, DOM, IndexedDB atau worker. Tests di tests/{unit,golden,browser,e2e,fixtures}. Semua API asynchronous memulangkan result atau error code, reason dan recoverable action. [Wire](schemas/domain.ts).

## Concurrency

Revision bertambah bagi edit, undo, route, restore dan perubahan capability. Request UUID unik, epoch baharu semasa reload. Key = hash serialization kanonik versi measurement dan source bytes, reference dan transform, fit, rig, alignment, grid, Fs, channel, basis dan z, target, calibration, policy, bounds, solver/version, precision dan destination. Feature keys laporan 11. Jangan hash timestamp untuk reuse. Cache hanya hasil immutable, bukan approval. WorkerMessage membawa handles data yang telah dihantar ke worker store melalui buffers. Gunakan transfer ArrayBuffer salinan khas, bukan buffer yang masih digunakan audio. Stale walau key berulang jika revision atau UUID tidak sama.

Pointer drag mengemas kini graph ideal pada animation frame, coalesce fit maksimum setiap 80 ms sementara. Audio kekal pada snapshot terakhir berlabel sehingga preview feasible dan digital gate lulus. Pointer release jadual refine. Preview dan final ialah request berbeza. Final menutup hak preview. Final berlainan memerlukan audition semula. Cancel pada boundary setiap iterasi melalui chunk task yielding. Untuk synchronous solver yang tidak yield, terminate worker dan buang buffer. Timeout pilot 2 s preview, 10 s refine, tiada auto acceptance. Utamakan stop dan audio, kemudian fit, kemudian ranking. Jangan biar graph ideal dipersembahkan sebagai playback.

## Dependency

[Audit terkunci](../research/04_Open_Source_Audit.md) ialah manifest SHA, lesen, source path dan batas untuk AutoEq, CamillaDSP, EasyEffects, librosa, Essentia, Meyda, SciPy, web-audio-api-rs, web-audio-samples dan GitLab Octave. SciPy/NumPy dan Playwright hanya dependency ujian. Squiglink dua fungsi diperiksa secara terasing, tiada bundling. AutoEq untuk benchmark dan idea, CamillaDSP/Rust untuk rujukan, librosa/Meyda untuk perbandingan. Tiada port AGPL/GPL, mutex audio atau shelf Octave. Tiada suite upstream dijalankan di sini. Sebelum build kunci versi TypeScript/Vite dan dependency tree, license review, scan advisory dan ujian offline tanpa telemetry. Jangan lulus library atau hak data berdasarkan lesen repo sahaja.
