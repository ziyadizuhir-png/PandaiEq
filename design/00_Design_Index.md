# Pandai EQ · Phase 4 · design index

**Baseline verified:** e904f16a2bce8eff2703854bd4feef6d51bf916d (118/118 local blob hashes identical to GitHub main). Limited silent prototype. Existing core remains unchanged.

## Launch (Node 24, no runtime dependencies)
~~~sh
node design/prototype/build.mjs
node scripts/serve.mjs
~~~
Open http://127.0.0.1:4173/design/prototype/index.html . Original core harness remains at /. No audio output, no external service, no new dependencies. Source TS is stripped by Node, not full typechecked. Browser execution pending.

## Consolidation map
| Requested deliverable | Authoritative file |
|---|---|
| 00 index | This file |
| 01 philosophy; 03 strategy; 14 visual direction; 20 comparison; 26 identity | [01_Design_Direction.md](01_Design_Direction.md) |
| 02 audit; 22 integration; 28 readiness | [02_Core_Audit_Integration.md](02_Core_Audit_Integration.md) |
| 04 IA; 05 flows; 11 library; 12 preference; 13 new IEM/export | [03_Product_Flows.md](03_Product_Flows.md) |
| 06 interaction; 07 six-control; 08 listening/A/B; 09 Smart Listening; 10 calibration; 25 Sweep | [04_Interaction_Spec.md](04_Interaction_Spec.md) |
| 15 system; 16 responsive; 17 accessibility; 18 mobile/PWA; 19 errors | [05_Design_System_and_Safety.md](05_Design_System_and_Safety.md) |
| 21 usability protocol; 27 test results | [06_Validation.md](06_Validation.md) |
| 23 decision register | [23_Design_Decision_Register.csv](23_Design_Decision_Register.csv) |
| 24 complete spec | All six linked specs, [component contract](components/README.md), diagram and prototype |
| Wireframes and mockups | [wireframes](wireframes/README.md), [mockups](mockups/README.md) |
| Prototype and tokens | [prototype](prototype/README.md), [theme.css](tokens/theme.css) |
| Screenshots | [status](screenshots/README.md) — no screenshot fabricated |
| Tests | [static.py](tests/static.py), [browser.py](tests/browser.py) |

COMPLETED = artefact created; PARTIAL = prototype/validation incomplete; BLOCKED = prerequisite unavailable; NOT EXECUTED = test not run.
