# Pandai EQ

**Your ears. Your sound.**

Local-first, zero-dependency in-ear monitor (IEM) EQ web app (PWA) built with TypeScript, Web Audio, Web Workers, and IndexedDB.

**[Open Pandai EQ PWA](https://ziyadizuhir-png.github.io/PandaiEq/)** · [Project status](PROJECT_STATUS.md) · [MVP guide](implementation/mvp/README.md) · [Engineering constraints](AGENTS.md)

## What it does

**Import FR → choose rig → tune with 7 sliders → audition live → export Equalizer APO PEQ.**

- **FR import & validation**: supports 2-column and 3-column REW-style files (`#`/`*` comments, commas, tabs, semicolons, `Frequency (Hz),SPL (dB)` headers). Requires an explicit rig choice (`5128`, `711`, or `Unknown (graph only)`). Unknown, compensated, mismatched, or sparse (`>1/6` octave gap around 1 kHz) FR stays graph-only.
- **Joint ≤10-band PEQ optimizer**: canonical RBJ filters, separate preamp, narrow-dip tolerance without chasing extreme nulls, smooth high-band deviation weighting up to 16 kHz, 500 Hz–2 kHz band-average alignment, and warm-started refits.
- **Live listening**: muted initialization, explicit Play/STOP, actual-rate DSP checks, proven combined cascade L1 headroom (`cascadeBound`), faded transitions, A/B comparison, and Smart Listening on demand.
- **Mobile-first Tune UI (360–390 px)**: sticky `±10 dB` auto-expanding graph with **Respons / Ralat** (error from target) toggle, centre-fill sliders, per-IEM auto-save drafts, unified player bar, and a **Lab** tab for calibration, preference learning, Mid Body research, feedback, and diagnostics.
- **Export**: primary **Equalizer APO** `.txt` export (`Preamp:` from combined EQ response; shelves converted from RBJ `S` to `Q`, labelled experimental), plus diagnostic JSON and target TXT/CSV/JSON.
- **Local-first storage**: IndexedDB library with integrity verification and fail-closed read-only recovery (never overwrites a corrupt library; offers raw JSON export). No tracking, accounts, or audio uploads.

## Quick start

Requires Node.js 22+ (with `stripTypeScriptTypes` support; CI uses Node 24).

```sh
npm test
npm run build
node scripts/serve.mjs
```

Open `http://127.0.0.1:4173`.

Type-check (matches CI):

```sh
npx -y -p typescript@5.8.3 tsc --noEmit
```

The public GitHub Pages shell excludes reference `.txt` bytes and fetches the pinned originals directly from this repository on first launch, verifying SHA-256 hashes locally before caching them offline.

## Tuning controls (`tune-seven-v1`)

| Control | Shape | Frequency | Range | Default |
| --- | --- | --- | --- | --- |
| Tilt | Spectral tilt | 1 kHz pivot | −2 to 0 dB/oct | −1.0 dB/oct |
| Bass | Low shelf (`S=1`) | 105 Hz | −6 to +12 dB | 0 dB |
| Warmth | Peak (`Q=0.8`) | 300 Hz | ±3 dB | 0 dB |
| Mid Body | Peak (`Q=1`) | 800 Hz | ±3 dB | 0 dB |
| Vocals | Peak (`Q=0.8`) | 2 kHz | ±4 dB | 0 dB |
| Clarity | Peak (`Q=1`) | 5 kHz | ±4 dB | 0 dB |
| Air | High shelf (`S=1`) | 10 kHz | ±4 dB | 0 dB |

Legacy `pilot-v1` (six controls) retains exact parity when `Mid Body = 0`.

## Repository layout

- `src/domain/` — FR parsing, target composition (`tune-seven-v1` / `pilot-v1`), environment/rig compatibility, Equalizer APO export, calibration, blind testing, and personal preference learning.
- `src/dsp/` — canonical RBJ biquads, joint ≤10-band optimizer, calibration fitting, and Smart Listening STFT ranking.
- `src/audio/` — native Web Audio player, proven cascade L1 headroom, bounded calibration tones, and offline rendering checks.
- `src/storage/` — IndexedDB persistence with compare-and-swap revisions.
- `src/ui/` — modular UI (`main.ts`, `dom.ts`, `graph.ts`, `library.ts`, `references.ts`, `style.css`, `theme.css`).
- `src/workers/` — Web Workers for fitting, A/B loudness matching, and Smart Listening.
- `tests/` — Node regression, DSP/math, workflow, and WP17 tests.
- `implementation/mvp/` — static checks, Chromium Playwright validation, and owner testing guides.
- `references/` — pinned `jm1-df-pilot-v1` reference curves and manifest.
- `architecture/`, `design/`, `research/` — historical research, specs, and independent verification scripts.

## Tech stack

- TypeScript (zero runtime dependencies; no React or Vite)
- Semantic HTML / CSS (dark & light themes)
- Web Audio API, Web Workers, IndexedDB, Service Worker (offline PWA)
- Node `stripTypeScriptTypes` build (`scripts/build.mjs`)

## Safety & limitations

- Digital amplitude is not acoustic SPL; actual listening level depends on hardware, DAC, and IEM fit. Start at low hardware volume.
- Exported PEQ presets are labelled experimental and are not hardware-validated.
- Scientific preference qualification, physical Android/DAC/SPL validation, raw cross-rig conversion, and independent left/right EQ remain out of scope or unverified.
- Personal preference learning requires explicit consent and (for blind tests) at least one hidden repeat; observations are deduplicated by IEM and control values and never auto-apply.

See [PROJECT_STATUS.md](PROJECT_STATUS.md) for current validation results and [OWNER_TESTING.md](implementation/mvp/OWNER_TESTING.md) for device testing notes.

## Contributing

Issues and pull requests are welcome. Please read [AGENTS.md](AGENTS.md) first, keep zero runtime dependencies, preserve reference files and provenance, and run `npm test`, `npm run build`, and `tsc --noEmit` before opening a PR.
