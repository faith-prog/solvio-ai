# Shared WoodCraft portal theme

Scope: login, queue, intake, case record, evidence, proposal, action, history, shared error banner and status labels. No API contracts, auth decisions, or case mutations changed.

- Shared palette: legacy cold text/border/background literals migrated to Tailwind theme tokens. Landing aliases use shared brand tokens. Primary action stays kiln red; approval/success stays olive; warning and failure colors remain semantic. KITO SVG unchanged.
- Login: same generated showroom asset as landing with a dark overlay. Portal and login retain existing serif/sans families. Added home links without changing existing route names.
- Browser evidence: Supervisor demo login reached queue; CASE-2026-0102 opened proposal/detail view; intake loaded ORD-2026-88412 and its form. Desktop screenshots reviewed for login, case record, and intake. Mobile at 390px: intake/detail had no document horizontal overflow; menu opened/closed and home link was visible. Console showed no warnings/errors.
- Automated evidence: production TypeScript/Vite build passed; 11 contract/redirect/image tests passed. No real Core service was available for a live end-to-end test. Live detail inherits the same shell, record and panel classes; that path was source-reviewed, not claimed as tested against Core.

No new assets or animations introduced. Existing hero source is reused locally, dimensions/crop remain unchanged. Existing table scroll containment preserved. No new dependencies. Remote deployment not changed by this local theme update.
