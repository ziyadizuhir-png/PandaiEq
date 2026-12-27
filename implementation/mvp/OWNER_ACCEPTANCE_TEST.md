# Owner acceptance — Phase 6C–8 (silent)
Status: silent local MVP. No playback, sweep tones, audible A/B or loop is permitted. No subjective or owner test result is claimed.

## Open
- From the implementation branch with Node 24: `npm run build && node scripts/serve.mjs`. Open http://127.0.0.1:4173 on that computer. Use a trusted HTTPS static host to access the built application from a phone. Do not open index.html via file://.
- GitHub Actions → Browser validation (silent) → latest successful run → Artifacts → `pandai-mvp-shell` (seven-day retention). Reference files are excluded pending redistribution approval. For a complete private local build use the original authorized reference tree on your own computer, run the build above; shell-only requires the exact owner-held reference tree restored under references/ before app startup or service-worker installation. Do not transfer reference files to public hosting without rights approval.
- GitHub Pages is currently disabled. Repository is already public. If the owner approves public deployment and confirms reference redistribution rights, publish **only dist contents** plus an empty .nojekyll to a new owner-managed gh-pages branch. In repository Settings → Pages → Build and deployment → Deploy from a branch → gh-pages → /(root) → Save. Use the actual URL displayed by Pages after successful deployment, not a guessed URL. No deployment or visibility setting was changed in Phase 6C–8. [GitHub instructions](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site). For private use, serve the static assets on the owner's trusted HTTPS host instead. Storage is origin-specific, back up before changing origin.
- No user music or local measurement files should be committed to Git or uploaded to a host.

## Steps available now
1. On the S24 Ultra in portrait, check Tune / My IEMs / My Sound, six sliders, Master Tilt, default additional Bass 0, precision buttons, reset/undo, light and dark modes. Scroll last action above the dock.
2. Import personal FR with explicit Hz/dB, raw/compensated, rig, fixture, calibration/source/operator and documented fit. Unknown/incompatible stays graph-only. An owner-reviewed pilot reference permits an **offline numerical draft only**.
3. Tap Kira draf PEQ once. Change sliders rapidly; target updates immediately, old fit clears, new draft starts after coalescing. Inspect sample rate (48 kHz draft), local residual, maximum ten filters and separate preamp.
4. Save tuning, reload, restore profile, rename and delete only a disposable profile. Export library backup and restore it only from a trusted file. Backup includes current MVP FR/preferences, not legacy snapshots, fit history or audio.
5. Save manual My Sound, export TXT/CSV/JSON, import the profile again if not already saved, and explicitly apply a compatible revision to another reviewed native IEM. Raw TXT/CSV is graph-only. Do not use a target on an incompatible rig.
6. Optional cross-rig draft: restore saved reviewed My Sound, select another reviewed environment and explicitly consent. Verify experimental status and no automatic application.
7. Import local music to check decode/duration and manual loop markers. Play/A/B remain disabled. Sweep is a silent workflow only. No uploaded music.
8. Once shell is loaded and worker active, close/reopen offline from the same origin; verify local profiles, target export and numerical fit. Record phone/browser version, failures and notes. Do not confuse this with installation certification.

## After gate closure (not now)
Explicit owner-authorized and controlled output validation first. Then deliberate playback, STOP/no auto-resume, sample-rate refit, six-control audible changes, fixed-loop A/B, fit notes and repeat sessions. Use no claim of level matching or acoustic safety before appropriate independent validation. Phase 7–8 silent software has been implemented, but audible calibration and personal validation must remain locked until the relevant gates pass. Do not begin Phase 9 without review.

## Phase 7–8 independent offline checks
- In Tune, choose reviewed IEM and calculate fit. Personal Calibration → confirm silent preparation → locate marker → bracket lower/center/upper → enter simulated reseated bracket → review → Save silent draft. On Calibration page, preview paired fit and observe residual/conflict; it never changes active PEQ or Personal Target. Change controls and review again. Change IEM or fit conditions, do not reuse old calibration.
- Music / loop: import your own legally held music locally, ensure current fit, select control and duration, Find suitable excerpt. Check alternate, accept explicitly and lock markers or keep manual. Cancel makes obsolete results unusable. No sound.
- On Android Chrome, use a trusted private HTTPS host serving the complete local build; if browser offers Install app/Add to Home screen, install and reopen, then compare storage/origin and offline reload. Actual device installation not yet tested. Do not expose local personal file paths or share measurements.

## Master Phase 6C.2–10 owner checkpoint (supersedes earlier next-phase notes)
In [verified run 52047416357](https://github.com/ziyadizuhir-png/PandaiEq/actions/runs/52047416357), tested code a78b5bfb905a927ebaf227427b9e4e637f5d1b64, download [pandai-mvp-shell](https://github.com/ziyadizuhir-png/PandaiEq/actions/runs/52047416357/artifacts/17951346121) (7-day retention, 69,662 bytes). No TXT references in artifact; manifest and README are included. Extract to a private folder. `build-info.json` identifies CI commit. Do not share user FR/music or reference files on public hosting.
On Android Termux, one-time setup: `pkg install python unzip`; `termux-setup-storage` (grant storage if using Downloads). Extract shell to a private directory (not shared publicly). From that directory with owner-held *original* authorized reference files:

```sh
python owner-start.py --5128 "/path/to/original-5128.txt" --711 "/path/to/original-711.txt"
```

Names can differ, exact SHA-256 must match manifest; script copies only verified bytes to the expected reference paths. Later starts just `python owner-start.py`. Open http://127.0.0.1:4173/ locally on the same phone. No remote service, no account, no music upload. Chrome may offer install; installation and actual Android hardware still require owner test. Keep origin/port unchanged. Stop Termux server with Ctrl+C. Backup local data before clearing Chrome site data/cache/app, then remove extracted folder if no longer needed. Music not included in backup; retain originals.

### Senarai semak BM
- Import satu FR native dengan metadata rig yang benar. Unknown/mismatch mesti graph-only. Jangan isi data palsu untuk membuka gate.
- Tune: semak enam slider, default Tilt -1/Bass 0, undo/reset; fit draf, laras berulang, status realized delta vs requested. Semak Diagnostic JSON. Tiada bunyi.
- Simpan My Sound, eksport TXT/CSV/JSON. Import IEM native serasi, pilih Apply saved My Sound, sahkan draf; tunggu fit. Jangan gunakan calibration IEM lain. Generic PEQ JSON ialah diagnostik, bukan preset perkakasan.
- Import muzik sendiri secara lokal. Lock manual loop 3–20 s. Selepas dua fit sah, Prepare previous/current. Semak offline match residual, vote kekal disabled. Skip; jangan anggap hasil simulasi preference. Smart Listening cadangan hanya selepas fit.
- Personal Calibration: semak aliran cursor/bracket/reseat/paired preview; tiada audio.
- My Sound: save draft observation dengan consent dan group model/revision yang betul; semak 0 qualified; delete/undo. Backup/reload.
- Research Mid Body: 0, +1.5, -1.5 dB, fit dan periksa residual, save/delete/export revision. Enam slider produksi mesti tidak berubah. 
- Offline reopen; semak library/fit/export dan UI small screen. Simpan diagnostic JSON, versi Chrome/Android dan masalah; jangan kongsi muzik. 
- **Selepas gates sahaja:** randomized visible tuning order six vs Body, blind matched final targets, hidden repeats, pelbagai IEM dan sesi/reseat, naturalness/preference ratings, fatigue, duration/reversals, held-out IEM. C optimized six not implemented; see WP17 owner.md. Actual owner output, route, safe transitions and reference rights must be established first. Do not proceed to Phase 11.

## Owner Testing Mode — supersedes the historic silent-only instructions
The owner has explicitly authorized session-scoped audible testing, distinct
from production and scientific approval. Follow [OWNER_TESTING.md](OWNER_TESTING.md)
for the current local installation, activation, safety, listening and feedback checklist.
The current build/CI identity is in PROJECT_STATUS.md. Earlier artifact and silent
instructions above are historical; do not use them for the audible test.
