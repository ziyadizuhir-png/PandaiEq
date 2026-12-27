# Component contract
Semantic HTML/CSS and native inputs, no component library.
| Component | Behavior/state |
|---|---|
| Button / nav | default, pressed, selected aria-current/pressed, disabled, focus |
| Range / precision | core bounds, value aria-valuetext, marker, ±/reset on expansion |
| Log cursor | label, exact Hz, guide/manual, paused/STOP |
| Graph | compact/expanded; dashed reference solid target; numeric export |
| Player / loop / AB | playback blocked, locked loop, A/B selected, blind identity demo |
| Marker / progress | unconfirmed, review/revisit/remove, stage, empty list |
| STOP | persistent bottom throughout calibration, timer stop |
| IEM list | empty/imported/selected, confirm delete, explicit apply, rig conflict |
| Import / details | native file and source metadata; invalid review status |
| Export / revision | target formats, diagnostic only, restore/empty |
| Notice / toast | actionable and ARIA status, non-color cue |
| Bottom sheet/dialog | unnecessary now; future modal focus/escape/return; never hide STOP |
Loading text only; stale invalidation. All states need real browser and AT testing.
