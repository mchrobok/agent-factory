# E2 `groups-people` — UX design notes

Epic-level UX for **E2 (Groups & People)**. One mockup, referenced by all E2 tasks — the Developer
builds the Angular UI against it; individual tasks get a short "what & how" note, not a re-design.

- **Mockup:** `./mockups/index.html` — self-contained, clickable, open directly in a browser.
  The dark toolbar at the top is mockup-only (screen switcher); it is **not** part of the product UI.
- **Scope:** only what E2 covers — R1 (create group) and R2 (add / list / rename / remove people).
  **No expenses, balances or settlement** (later epics). **No login anywhere** (D1).
- **Styling:** neutral, modern, accessible product styling — intentionally **not** Future-Processing
  branded (this is an end-user product). Responsive down to ~360px.

## Screens & flows

1. **Create a group** (`screen-create`)
   - Single required field: **group name**. Primary action *Create group*.
2. **Group created** (`screen-created`)
   - Success state showing the **shareable link** with a **Copy link** button, plus *Open the group*.
   - Flow: Create group → this confirmation → open the group view.
3. **Group view — with people** (`screen-group`) — the main screen, opened via the share link:
   - Group header: name + the **copyable share link** (shown again here so a member can re-share).
   - **People** section: list with avatar (initials) + name; per row **Rename** and **Remove**.
   - **Add a person**: inline name field + *Add person* (also submits on Enter).
   - A dashed **"Expenses & balances — LATER"** placeholder reserves visual room so the group view
     can grow in later epics (it is not interactive and not part of E2 scope).
4. **Group view — empty** (`screen-empty`)
   - Empty state when a group has no people yet: friendly prompt + the add-person field.

## Key interactions & states

- **Create group** — name required; empty name blocks submit (inline validation).
- **Copy link** — copies the share URL; confirmation via a toast. Link shown on both the "created"
  screen and the group view.
- **Add person** — appends to the list, clears the field, toast confirmation; empty input is rejected
  with an inline hint.
- **Rename** — inline edit in place (Save / Cancel); empty name is rejected.
- **Remove** — confirmation modal ("can't be undone"); on confirm the row disappears with a toast.
- **Remove blocked (D4)** — in the mockup, "Maria" is flagged as having expenses to **preview** the
  blocked path: *Remove* opens a **blocked modal** explaining removal is refused while the person has
  expenses. **In E2 there are no expenses yet, so removal always succeeds** — this blocked state is
  designed here so E3+ can wire it in without a redesign. The Developer should keep remove able to
  surface a server-side "blocked" response as this modal/message later.
- **Duplicate names** — allowed (informal groups). A soft **"duplicate name"** badge marks rows that
  share a name, and adding a duplicate shows a soft note. See assumptions.
- **Toasts** for transient confirmations; **modals** for destructive/irreversible confirmation.
- **Accessibility** — labelled inputs, dialogs use `role="dialog"`/`aria-modal`, visible focus rings,
  text contrast on neutral surfaces, keyboard submit on the add field.

## Assumptions to confirm with the client

These are UX assumptions baked into the mockup — the PO should confirm them before the Architect
designs the solution:

1. **Group has a name, required at creation** — a simple free-text name (e.g. "Flat 3B", "Spain
   trip"). Assumed required; no description/other fields in MVP.
2. **Share link is a non-guessable id** — the group opens via a URL containing an opaque slug/UUID
   (mockup shows `…/g/7Qk3-ab9F2x`). Knowing the link = full edit access (D1); there is no other
   access control.
3. **Person names need not be unique** within a group — duplicates are **allowed** with only a soft
   visual warning (no hard block). Alternative, if the client prefers stricter behaviour: block or
   force-disambiguate duplicates.

## Notes for the Developer

- Mockups are UX only — **data model and endpoints are the Architect's job** (don't infer them from
  the markup). Field names/ids in the HTML are illustrative.
- Stack: Angular (standalone components, signals, relative `/api/**` paths per ADR-0003). Reproduce
  the layout/flows/states above; the inline CSS is reference styling, not required markup.
- Keep the group view **extensible** — the "LATER" placeholder marks where expenses/balances attach
  in E3/E4; don't build them now.
