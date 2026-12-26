# Design system, responsive layout and safety
Tokens [theme.css](tokens/theme.css). Dark #111210 background, #1b1d1a surface, #f3f3e9 text, #b5b7ad muted, #ff6860 signal; light #f5f4ed/#fffef7/#20221d/#555950/#b92b2b. Explicit warning text not color alone. STOP distinct filled accent and label. System sans, tabular numerals, mono identifiers and tiny dot mark, no borrowed font. Flat radius 16 (buttons 10), 12–16 gutters, 44px minimum ordinary target (48 preferred). 3px focus, 1px pressed state, reduced-motion media query. Native keyboard. No hover dependency.

| CSS width | Design intent (not verified layout) |
|---|---|
| 320 | 12px gutters, compact label and 48px value column; natural scroll |
| 360 | same compact treatment |
| 390 | 16px gutters, compact graph |
| 412/430 | same geometry, longer slider |
| Tablet/desktop | max 680 centered, no desktop equalizer |
Dynamic min-height 100dvh, viewport-fit cover, safe areas top/dock, bottom scroll padding. Long text wrap; portrait priority, larger fonts and landscape/keyboard must test. Touch 44–48 aim. WCAG 2.2 [Target Size](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html), [Focus Visible](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html) design guidelines, not certified compliance. Screen-reader labels/status, native keyboard; TalkBack/VoiceOver and actual contrast rendering not tested.

| Error | Action |
|---|---|
| Unknown rig | Explicit selection, no inference |
| Incompatible reference | Block cross-rig, return import |
| Invalid FR | Parser error, choose another file |
| Missing provenance/seal | Exact review required, no draft without attestation |
| Stale or failed fit | Clear old diagnostic, retry |
| Excess gain/residual | Draft status, no hardware export |
| Unsupported audio | Filename only, no fake decode |
| Interrupted | Stop cursor; future audio revoke and mute |
| Incomplete calibration | C=0, discard/revisit |
| No preference evidence | Manual target, zero qualified sessions |
| Storage error | Report failure, JSON backup |
| Unsupported export | Diagnostic only, no approved PEQ |
| Missing saved data | Restore verified JSON |

Mobile: no PWA service worker implemented. Local server offline with local assets, no external fonts/services. Android/Safari/standalone not assumed equal. Production tests: secure context, quota/eviction/migration, file export, decoder memory, screen lock/background, route, hardware. No system-wide EQ. Restore muted.
