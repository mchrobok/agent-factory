# E2 T2: Test Plan (frontend: create group, group view, people)

Stage: test-design. Sources: `../solution_design.md` (sections 5-8), `../design/README.md` and
`../design/mockups/index.html`, `../requirements.md` (R1, R2), ADR-0003/0006/0007, the T1 controllers
and `NameRequest`. Result: **not yet verified**. Baseline on `main`: 7/7 frontend tests green.

## 1. Setup and conventions

- Runner: `npm test -- --watch=false` in `frontend/` (`@angular/build:unit-test`, Vitest 5, jsdom,
  zoneless). No Karma or browser.
- Providers: `provideHttpClient()`, `provideHttpClientTesting()`, `provideRouter(routes,
  withComponentInputBinding())`. Every spec ends with `HttpTestingController.verify()`.
- Settle with `await fixture.whenStable()` (as in `app.spec.ts`); do not use `fakeAsync`/`tick`.
- Routed input: component specs use `TestBed.createComponent(GroupView, { bindings:
  [inputBinding('id', idSignal)] })`; one route-level spec uses `RouterTestingHarness.navigateByUrl`.
- Query by `data-testid` (section 6). Drive the DOM (input, submit, click), not protected members.
- Clipboard: jsdom has none. Stub with `vi.stubGlobal('navigator', ...)` or define
  `navigator.clipboard`; restore after each test (`vi.unstubAllGlobals()`).
- Toast timing, if asserted: `vi.useFakeTimers()` + `advanceTimersByTimeAsync`; restore real timers.
- `@angular/router` and `@angular/forms` are **not in `package.json`** today; T2 must add them at the
  same 22.3 line as `@angular/core`.
- T2 replaces the ping page, so `app.spec.ts` U1-U7 are removed with it. Replace with R1-R3. Keep the
  backend `/api/ping`: `run.ps1`/`run.sh` use it for `READY`.

Fixtures: group id `7Qk3-ab9F2xLmNpQrStUvWx`; people `{id:1,name:'Ava'}`, `{id:2,name:'Maria'}`.
ProblemDetail: `{title, status, detail}`, plus `code` on the 409. The backend's 400 carries no usable
field message, so the UI shows its own text.

## 2. Service: `GroupApiService`

For every call assert method, exact relative URL, body, and the emitted value.

| ID | Call | Method and URL | Body | Response |
|---|---|---|---|---|
| S1 | `createGroup('Spain trip')` | POST `/api/groups` | `{name}` | 201 `{id,name,shareUrl,createdAt}` |
| S2 | `getGroup(id)` | GET `/api/groups/{id}` | none | 200 with `people[]` |
| S3 | `listPeople(id)` | GET `/api/groups/{id}/people` | none | 200 array |
| S4 | `addPerson(id,'Anna')` | POST `/api/groups/{id}/people` | `{name}` | 201 person |
| S5 | `renamePerson(id,1,'Ania')` | PATCH `/api/groups/{id}/people/1` | `{name}` | 200 person |
| S6 | `removePerson(id,1)` | DELETE `/api/groups/{id}/people/1` | none | 204, completes without error |

| ID | Error mapping | Expected |
|---|---|---|
| S7 | 400 on create, add, rename | error reaches the caller with `status` 400 and the ProblemDetail body |
| S8 | 404 on get, add, rename, delete | `status` 404 preserved |
| S9 | 409 `code:'PERSON_HAS_EXPENSES'` on delete | `status` and `code` preserved |
| S10 | network error (`req.error(...)`) | error emitted, not swallowed, no retry |

## 3. Component: CreateGroup (`''`)

| ID | Case | Expected |
|---|---|---|
| C1 | initial render | labelled empty name field, no created panel, no request |
| C2 | submit `""` (button and Enter) | blocked, inline error or disabled button, no request |
| C3 | submit `"   "` | same as C2 (backend strips; `Validators.required` alone accepts spaces) |
| C4 | submit `"  Trip  "` | body `{name:'Trip'}` |
| C5 | length 100 / 101 | 100 accepted; 101 cannot be submitted |
| C6 | double click or Enter while pending | exactly one POST; button disabled |
| C7 | 201 | created panel: group name, **absolute** link `${location.origin}/g/{id}` (the API's `shareUrl` is relative), Copy link, Open the group |
| C8 | Copy link | `writeText` called once with that absolute URL; success toast only after it resolves |
| C9 | `writeText` rejects, or `navigator.clipboard` undefined (plain http on a LAN IP) | no unhandled error, no success toast, failure message, link stays selectable |
| C10 | Open the group | navigates to `/g/{id}` |
| C11 | 400, 500, network error | error shown, name kept, button re-enabled, retry sends a new POST |

## 4. Component: GroupView (`g/:id`)

### Load
| ID | Case | Expected |
|---|---|---|
| G1 | init | one GET `/api/groups/{id}`; loading state; no empty state and no "not found" before the response |
| G2 | 200 with people | name, absolute share link, rows in server order with initials, count pill |
| G3 | `people: []` | empty state, add field present, count 0 |
| G4 | 404 | "group not found" state; no add form, no share link |
| G5 | 500 / network error | error state distinct from "not found" |
| G6 | input `id` changes (`/g/a` to `/g/b`) | reloads b; old people, edit row and dialog cleared; a late response for a does not overwrite b |
| G7 | name `<img src=x onerror=alert(1)>` | rendered as text |
| G8 | Copy link in header | as C8 and C9 |

### Add
| ID | Case | Expected |
|---|---|---|
| A1 | click Add | one POST with trimmed name; on 201 row appended, field cleared, toast, count +1 |
| A2 | Enter in the field | same as A1, exactly one POST |
| A3 | blank or spaces | no request; inline hint |
| A4 | first person | empty state disappears |
| A5 | rapid second Enter while pending | one POST |
| A6 | after success | focus stays in the add field |
| A7 | 400 / 500 | no row added, typed text kept, error shown |
| A8 | name already present | add succeeds; soft duplicate note |

### Rename
| ID | Case | Expected |
|---|---|---|
| N1 | click Rename | that row becomes an input with the current name, focused and selected; one row in edit at a time |
| N2 | Save (and Enter) | PATCH trimmed name; on 200 row updates in place, same position, toast |
| N3 | Cancel (and Escape) | no request, original name |
| N4 | blank or spaces | rejected, no request, stays in edit |
| N5 | 400 / 500 | old name remains in the model, error shown, editor keeps the text |
| N6 | 404 (removed elsewhere) | message and list reload; no ghost row |

### Remove
| ID | Case | Expected |
|---|---|---|
| D1 | click Remove | confirm dialog naming the person; **no request yet** |
| D2 | Cancel, Escape, backdrop click | dialog closes, no request, row stays |
| D3 | Confirm | one DELETE for that person id; row removed only after 204; toast; count -1 |
| D4 | double click Confirm | one DELETE |
| D5 | remove one of two same-named people | only that id is removed; badge disappears from the other |
| D6 | remove the last person | empty state |
| D7 | **409 `PERSON_HAS_EXPENSES`** | confirm dialog closes, blocked dialog with the person's name, row stays, no success toast; Close dismisses |
| D8 | 409 with another or no `code` | error toast, not the blocked dialog; row stays |
| D9 | 500 / network error | error toast, row stays, Remove usable again |
| D10 | 404 | message and list reload |

### Duplicate badge (`computed`)
| ID | Case | Expected |
|---|---|---|
| B1 | `Ava`, `Maria`, `ava ` | both Ava rows badged (case-insensitive, trimmed, as in the mockup); Maria not |
| B2 | add a matching name | badge appears on both without reload |
| B3 | rename to match, then rename away | badge appears on both, then disappears from both |

## 5. Routing and app shell

| ID | Case | Expected |
|---|---|---|
| R1 | navigate `/` | CreateGroup |
| R2 | navigate `/g/abc` (harness, real route config) | GroupView receives `id='abc'`, requests `/api/groups/abc` |
| R3 | app config | router provided with `withComponentInputBinding()` (covered by R2 only if the spec uses the app's providers) |

An unknown path (e.g. `/x`) is not specified in the design; it must not render a blank page (redirect
to `''` is enough).

## 6. Accessibility and UX

Proposed `data-testid`s (Developer may rename; keep one per element): `group-name-input`,
`create-submit`, `create-error`, `share-link`, `copy-link`, `open-group`, `group-title`, `loading`,
`not-found`, `load-error`, `people-list`, `person-row`, `person-name`, `dup-badge`, `people-count`,
`empty-state`, `add-input`, `add-submit`, `add-hint`, `rename-button`, `rename-input`, `rename-save`,
`rename-cancel`, `remove-button`, `confirm-dialog`, `confirm-ok`, `confirm-cancel`, `blocked-dialog`,
`blocked-close`, `toast`.

| ID | Check | Level |
|---|---|---|
| X1 | every input has a label or `aria-label` | unit |
| X2 | dialogs: `role="dialog"`, `aria-modal="true"`, `aria-labelledby` resolving to the title | unit |
| X3 | opening a dialog moves focus inside (Cancel preferred); Escape closes; focus returns to the trigger, or to the add field if the row is gone | unit |
| X4 | focus is trapped inside an open dialog | manual |
| X5 | Rename/Cancel/Save keep focus sensible (back to that row's Rename button) | unit |
| X6 | toast and inline errors are announced (`role="status"` / `role="alert"`) | unit |
| X7 | row buttons have accessible names that include the person | unit |
| X8 | 360px width: no horizontal scroll, add row stacks; visible focus rings | manual |
| X9 | layout and copy match the four mockup screens; no mockup toolbar; no fake "hasExpenses" flag | manual |

Loading, error and "not found" states are not in the mockup; plain text in the same card style is
enough.

## 7. Manual acceptance (real backend, `run.ps1` / `run.sh`)

| ID | Given / When / Then |
|---|---|
| M1 | Given the app is running, when I create `Spain trip`, then I see a full link and can copy it |
| M2 | Given the copied link, when I open it in a private window, then I see the same group (deep link loads) |
| M3 | Given a new group, when I add `Ava`, `Maria`, `Ava`, then three rows and two duplicate badges |
| M4 | When I rename a person and reload, then the new name persists |
| M5 | When I remove a person, confirm and reload, then they are gone |
| M6 | When I open `/g/doesnotexist`, then "group not found" |
| M7 | When the backend is stopped and I add a person, then an error appears and the typed name is kept |
| M8 | Network tab: all calls go to `localhost:4200/api/**` |

The 409 path cannot be produced by the real backend in E2: D7 is its only coverage (with the T1 web
test on the server side).

## 8. Definition of done

- [ ] User creates a group, sees and copies the link (S1, C1-C11, M1)
- [ ] Group opens via its link (S2, G1-G6, R2, M2, M6)
- [ ] People: list, add, rename, remove, empty state, as in the mockups (A, N, D sections; G3; M3-M5)
- [ ] Duplicate badge (B1-B3); blocked dialog wired to 409 (D7, D8)
- [ ] Only relative `/api` calls; no host or port in `frontend/src` outside `proxy.conf.json` (S1-S6, M8)
- [ ] Accessibility checks X1-X9
- [ ] `npm test -- --watch=false` green, no skipped or focused tests
- [ ] `npm run build` clean: no errors, no budget warnings (component styles warn at 4 kB)
- [ ] `RUN.md` text updated (it still describes the ping page); `docs/user-manual.md` and
  `docs/STATUS.md` updated at the document stage

## 9. Interpretations (not in the design; confirm in review)

These are testable defaults chosen here, not domain decisions: Enter/Escape in rename (N2, N3);
list reload on 404 during rename/remove (N6, D10); redirect for unknown paths (section 5);
"Open the group" is a user click, with no automatic redirect (follows the mockup).
