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
Browser test launches Chrome, checks viewports, renders only OfflineAudioContext impulses, evaluates 44.1/48/96 kHz and offline reload. No audible path. Serve on localhost/HTTPS for storage and worker. Do not serve private music.
