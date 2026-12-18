# Solvio.AI design direction

Solvio is an after-sales workbench for furniture parts. The operator should be able to identify the case, see what is blocking it, and take the next permitted action without hunting through widgets.

Direction: a warm timber workshop around a light operational ledger. Rich walnut material language from furniture references frames the work; evidence and records stay light like printed work orders. ENERGY 3 on entry, 2 in the workbench / RHYTHM 3 / MOTION 2.

- Canvas: light oak paper `#F1E2CB` with a subtle grain. Surface: `#FFFAF1`. Ink: `#2B1B12`. Walnut navigation and the login plate use layered CSS plank seams and grain (`--wood-dark`) so the wood texture feels rich without a heavy photo or hurting reading contrast. Texture never sits behind body text, tables, or evidence.
- Accent: kiln red `#9B3D2E` identifies the primary action. Olive `#4C612E` is reserved for supervisor approval, so approving reads differently from ordinary primary actions. Oak and brass are material tones, not competing semantic status colors. Amber, red, and green carry case semantics; KITO retains its original palette.
- Typography: Georgia is reserved for large work-order headlines because its printed forms recall furniture catalogues and shop tickets. Plus Jakarta Sans handles small labels and body copy, with tabular figures for case numbers, timestamps, and quantities.
- Identity: the existing KITO mascot takes the place of invented hero art, framed like a reference specimen on the login page. Sidebar destinations carry icons and only link to real pages; no placeholder menu items.
- Layout: the queue pairs an editorial heading with pill status shortcuts, a filter card, and a case register. The detail view is three section columns on wide screens: order/BOM context and evidence, KITO investigation checklist and timeline, then a sticky resolution column so the proposal and approval controls stay in reach. A sticky section nav (Ringkasan, Konteks & bukti, Investigasi KITO, Proposal, Riwayat) anchors within the page instead of hiding content behind tabs. On mobile, a pending decision moves first. Approval controls state their consequence before the buttons: approval creates a reservation/request, it does not ship or complete the case.
- Motion: the case file enters once, a changed status briefly settles in, and new timeline entries appear in place. Polling never restarts motion on unchanged content. Menus use a short reveal and controls give immediate press feedback. Reduced motion removes these effects, including smooth scrolling.
- Keep the current light theme so evidence, label text, and status treatments share a stable viewing context. Reserve strong shadows for overlays; cards use a soft warm shadow.

## Shared portal palette

Landing and workspace share `brand-paper` (#F7EFDF), `brand-walnut` (#352316), `brand-brass` (#E8C38C), and muted ink (#675541). Workspace retains its light-oak canvas (#F1E2CB) and ivory panels (#FFFAF1) for dense records. All neutral component colors use theme tokens instead of legacy cool-gray literals. KITO artwork is unchanged. Olive means success/approval; red and amber retain their error/warning meaning. Login reuses the generated showroom photo with a dark readability overlay. Desktop and mobile navigation both link back to WoodCraft.

## WoodCraft public entry

Landing `/` follows the supplied WoodCraft reference: walnut room, cream serif headline, linen surfaces, and warm brass links. ENERGY 3 / RHYTHM 3 / MOTION 2. The header overlaps the room illustration; the wave connects it to the material-benefits strip. These reference-requested shapes are intentional, not new workspace navigation.

The hero now uses locally stored, AI-generated photorealistic showroom imagery instead of the room SVG. It is not a photograph of actual inventory. Direction: natural walnut grain, linen upholstery, afternoon shadows, table center-right and chair right. Desktop overlay is concentrated behind the headline; mobile crop and overlay preserve text contrast. Modular furniture drawings remain local concept illustrations. Search filters the requested categories; cart states that checkout is unavailable. Care Hub is a labelled illustrative workflow, not a live agent dashboard. Unverified statistics and testimonials are omitted. Shipping and warranty reference copy is explicitly unconfirmed demo policy.

Only hero entry and control feedback animate. Existing reduced-motion rules cover the landing too. Workspace styles and the table scroll fix remain separate from `landing.css`.
