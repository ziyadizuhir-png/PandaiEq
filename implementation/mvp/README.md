# Functional MVP
Baseline main 12d654c16c3181311260c55884271c5e5ff7c4df. Design PR5 open, its 88 design files reused, original prototype still available via node design/prototype/build.mjs. PR4/6 merged. Root app is maintained in src/ui/main.ts, index.html and style/theme CSS. No runtime library added.
~~~sh
npm test
npm run build
node scripts/serve.mjs
# second terminal (requires installed Playwright + supported Chromium)
python implementation/mvp/browser.py
node implementation/mvp/benchmark.ts
node research/cross_rig/tests/check.ts
python -B research/cross_rig/tests/qa.py
node scripts/squig.ts # requires pinned Squiglink sources as documented previously
~~~
Phase 6B browser test launches pinned Playwright Chromium, checks OfflineAudioContext and SciPy independent response/impulse at 44.1/48/96 kHz, stress PCM, real AudioContext lifecycle with a confirmed silent sink, actual UI/IndexedDB/target workflows, emulated touch, PWA reload and update. No owner output. 
```sh
python -m pip install playwright==1.62.0 numpy==2.3.5 scipy==1.17.0
python -m playwright install --with-deps chromium
# serve from a separate terminal, then:
PANDAI_ARTIFACTS=artifacts/browser-validation python implementation/mvp/browser.py
```
GitHub Actions workflow: `.github/workflows/browser-validation.yml`. Artifacts include runtime PNG screenshots, per-case metrics, summary and static dist. Locally generated evidence resides in ignored artifacts. Serve on localhost/HTTPS for storage and worker. Do not serve private music. See VALIDATION.md and OWNER_ACCEPTANCE_TEST.md.
