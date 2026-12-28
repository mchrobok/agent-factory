# T3 Test Plan: Angular scaffold + ping page + dev proxy

Epic E1 `foundation-run`, Issue #3, covers R-RUN. Refs: `../solution_design.md` §3-5 (incl. the
T3 "what & how" note), ADR-0003.

Goal: the page at `localhost:4200` shows a value fetched live from the backend through the dev
proxy, and shows an error when the call fails.

## 0. Toolchain notes (checked 2026-12-28)

- npm registry: `@angular/cli` 22.3.2, `@angular/core` 22.3.4. CLI engines `^22.22.3 || ^24.15.0 ||
  >=26.0.0`; local Node 22.22.3 is exactly the minimum of the 22 line.
- Default unit-test runner is **Vitest** (`ng test`, `@angular/build:unit-test`) in a Node DOM
  (`jsdom`, or `happy-dom` if installed). It is headless already: no Chrome, no `CHROME_BIN`.
- Headless one-shot run, from `frontend/`: `npm test -- --watch=false` (or `npx ng test --watch=false`).
- Do not switch to Karma. Only if the scaffold ends up on Karma: set
  `$env:CHROME_BIN = 'C:\Program Files\Google\Chrome\Application\chrome.exe'` and add
  `--browsers=ChromeHeadless`; the spec globals then are Jasmine instead of Vitest.
- Current Angular is zoneless: hold view state in signals, and in tests use
  `await fixture.whenStable()` after `flush`. Do not use `fakeAsync`/`tick`.

## 1. Unit tests (component)

Replace the generated spec (`src/app/app.spec.ts`), which asserts the placeholder template.

Setup:

```ts
TestBed.configureTestingModule({
  imports: [App],                       // standalone root component
  providers: [provideHttpClient(), provideHttpClientTesting()], // this order matters
});
const http = TestBed.inject(HttpTestingController);
const fixture = TestBed.createComponent(App);
await fixture.whenStable();             // runs ngOnInit
// afterEach: http.verify();
```

`provideHttpClient` is from `@angular/common/http`; the testing provider and controller are from
`@angular/common/http/testing`.

Selectors: the Developer should mark the elements `data-testid="status"`, `"time"`, `"error"`.

Stub body: `{ status: 'ok', service: 'split-expenses-backend', time: '2000-01-02T03:04:05Z' }`.

| ID | Case | Expected |
|---|---|---|
| U1 | Init | `http.expectOne('/api/ping')`: exactly one request, `method` `GET` |
| U2 | Same request, ADR-0003 | `req.request.url === '/api/ping'` (starts with `/`; no scheme, host or port) |
| U3 | Before the response | Heading present; no value, no error |
| U4 | `req.flush(stub)` | Status `ok` and the stub time rendered; no error element |
| U5 | Flush a second test with different `status`/`time` | New values rendered (not hard-coded) |
| U6 | `req.flush('fail', { status: 500, statusText: 'Internal Server Error' })` | Visible non-empty error; no status/time value |
| U7 | `req.error(new ProgressEvent('error'))` (network failure, status 0) | Same as U6; nothing thrown |

Time assertion: the raw ISO string is expected. If the Developer formats it, assert the formatted
output with a fixed time zone so the test does not depend on the machine.

A separate service is optional for this page. If one is added, U1-U7 still run through the component
with the real service (no mock).

## 2. Config checks (review)

| ID | Check | Expected |
|---|---|---|
| C1 | `frontend/src/proxy.conf.json` | Key `/api/**`, `target` `http://localhost:8080`; no `pathRewrite` (backend keeps the `/api` prefix) |
| C2 | `frontend/angular.json` | `serve` target (`@angular/build:dev-server`) has `proxyConfig: "src/proxy.conf.json"`, in `options` so the default configuration uses it |
| C3 | Search `frontend/src` excluding `proxy.conf.json` and specs | No `localhost`, `8080`, `http://`, `https://` in API calls |
| C4 | App config | `HttpClient` provided via `provideHttpClient()` |
| C5 | Backend diff | No CORS configuration added (ADR-0003) |
| C6 | `npx ng build` | Succeeds without errors |
| C7 | `git status` | `package-lock.json` committed; no `node_modules/`, `.angular/`, `dist/`; no nested `frontend/.git` |

## 3. Manual acceptance (Issue #3)

Prerequisite (since T2 the backend needs the DB): from the repo root `docker compose up -d --wait`,
then from `backend/` `.\mvnw.cmd spring-boot:run`. Frontend commands from `frontend/`.

| ID | Step | Expected |
|---|---|---|
| M1 | `npm start` (`ng serve`), open `http://localhost:4200` | Heading, `status` `ok`, a current time; no console errors |
| M2 | Reload after a few seconds | Time changes (value is live) |
| M3 | DevTools Network | `GET http://localhost:4200/api/ping` 200; no request to `:8080`, no preflight/CORS error |
| M4 | `curl.exe -i http://localhost:4200/api/ping` | 200 JSON with `service: split-expenses-backend` (proxy works) |
| M5 | Stop the backend, reload | Page still renders; visible error, no value; request is non-2xx |
| M6 | Start the backend again, reload (do not restart `ng serve`) | Live value returns |

## 4. Edge cases

| ID | Case | Expected / note |
|---|---|---|
| E1 | `proxy.conf.json` changed while serving | No effect until `ng serve` is restarted (ADR-0003 topology; design §3). Put in `RUN.md` |
| E2 | Backend down | Error state, app does not crash (U6, U7, M5); proxy log errors in the terminal are expected |
| E3 | Proxy not wired (C2 wrong) | Page shows the error state while unit tests still pass: only M1/M4 catch this |
| E4 | Port 4200 busy | `ng serve` asks for or fails on the port; note in `RUN.md` troubleshooting |
| E5 | DB down, backend up | Page still shows `ok`: ping does not read the DB (T2 M7). Not a T3 defect |

Out of scope: styling, routing, retry, polling, loading spinner, request timeout, e2e automation.

## 5. Definition of done

- [ ] Angular app in `frontend/`, standalone root component, unstyled, per the T3 note
- [ ] Relative `GET /api/ping` on init; `status` and `time` rendered; visible error state
- [ ] `npm test -- --watch=false` green, U1-U7 covered, no skipped tests
- [ ] C1-C7 checked
- [ ] M1-M6 pass
- [ ] Resolved Angular version, start and test commands, E1/E4 recorded in `RUN.md` (or handed to T4)
- [ ] Backend tests unaffected (no backend changes expected)
