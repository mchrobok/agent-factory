# Fabryka Agentów — Propozycja Rozwiązania

> Dokument do **akceptacji**. Opisuje *co* i *jak* zbudujemy, zanim powstanie jakikolwiek kod.
> Data: 2026-12-27 · Wersja: 3 (ustalenia z klientem) · Status: **do zatwierdzenia**

---

## 1. Cel i założenia

Budujemy **reużywalny framework** symulujący pracę zespołu software'owego złożonego z agentów AI
(Product Owner, Architekt, DevOps, Developer, Tester), który realizuje projekty epik po epiku,
zadanie po zadaniu.

Twarde wymagania (z rozmowy):

| # | Wymaganie | Jak spełniamy |
|---|---|---|
| R1 | Klient rozmawia **tylko z Product Ownerem** | Sesja = persona PO (orkiestrator); deleguje do pozostałych i wraca prostym językiem |
| R2 | Szczegóły techniczne ukryte, chyba że klient narzuci (np. technologia) | PO filtruje; narzucone decyzje trafiają do konfiguracji projektu |
| R3 | Nowy projekt zaczyna się od **dokumentu wymagań** do analizy | Własny intake PO → analiza (niezależny od 10x) |
| R4 | Wątpliwości są **dyskutowane**, nic nie jest zmyślane | Rejestr Open Questions + eskalacja przez PO |
| R5 | Praca **epikami i zadaniami**, proces **konfigurowalny** | Maszyna stanów sterowana plikiem konfiguracji |
| R6 | **Darmowe narzędzia**, ale **konfigurowalne** | Adaptery: GitHub/GitLab + Issues/Jira + Actions/GitLab CI (sek. 6) |
| R7 | Klient widzi **postęp** (epiki, zadania, stan) | Tablica (GitHub Projects / Jira) + `STATUS.md`; docelowo **dashboard UI** |
| R8 | Każde zadanie **dopisuje do user-manuala** i **zapisuje decyzje** | `docs/user-manual.md` + `context/decisions/` (ADR) |
| R9 | **Zdeployowany inkrement** — na żywo | DevOps-agent → darmowy hosting; deploy opcjonalny, na poziomie epiku, **od Fazy 1.5** (w MVP: weryfikacja lokalna) |

Decyzje podjęte w rozmowie:

- **Ścieżka:** start **Wariant A** (natywnie w Claude Code) → docelowo **własny orkiestrator + dashboard** (silnik: framework **B** i/lub triggery zdarzeniowe **C**). Zasoby przenośne, bez przepisywania agentów.
- **Narzędzia konfigurowalne**: per projekt — raz GitHub + Actions + Issues, raz GitLab + Jira (adaptery, sek. 6).
- **Deploy** opcjonalny, na poziomie epiku; **wchodzi dopiero w Fazie 1.5** (nie w MVP) — po pierwszym twardnieniu, przed orkiestratorem.
- **Dashboard** docelowo (**Faza 3**): graficzne „wyklikanie" procesów i agentów + status projektu z UI.
- **Niezależność** od skilli `10x-*` (własny intake, własna struktura).
- **Bramki akceptacji:** konfigurowalne (per epik / typ zadania).
- **Stack docelowych projektów:** Angular (front) + Spring Boot (backend).
- **Rozliczenie:** Claude Code **Team (~$20)** → praca w sesji idzie z subskrypcji, nie z puli API.
- **Reużywalność:** framework kierowany na dowolne repo/projekt.
- **Równoległość:** konfigurowalna (start: 1 developer + 1 tester, sekwencyjnie).
- **Ustalenia operacyjne:** narzędzie w MVP = **GitHub**, repo **publiczne**; pilotaż = **„Dzielenie wydatków"** (2 epiki); credentiale podasz na prośbę przy podłączaniu. (Pełna tabela: sek. 15.)

---

## 2. Warianty docelowe i wybór ścieżki

Trzy sposoby uruchamiania zespołu agentów:

| | **A — natywnie w Claude Code** | **B — zewnętrzny framework** | **C — event-driven** |
|---|---|---|---|
| Czym jest | Subagenci + konfiguracja w sesji | Silnik orkiestracji (LangGraph / CrewAI / AutoGen) jako osobna aplikacja | Zdarzenia Git (issue/label/komentarz) → agenci |
| Skąd koszt | **Subskrypcja Team** | **Pula tokenów API** | **Pula tokenów API** |
| Co trzeba zbudować | Mało | Silnik + hosting + integracje | CI, triggery, idempotencja |
| UI / dashboard | — | Naturalne miejsce na backend pod dashboard | Brak (steruje Git) |
| Autonomia w tle | Ograniczona | Pełna | Pełna |

### Kluczowa teza (koszt wariantu B)

**„B vs C" to nie wybór rozłączny.** Twój **dashboard** (Faza 3) przesądza, że docelowo i tak budujesz
**własną aplikację‑orkiestrator** — w **Twoim stacku**: Angular (dashboard) + Spring Boot (backend‑orkiestrator wołający Claude API). W jej środku:

- **silnikiem** może być framework (**B**) albo własny prosty orkiestrator,
- **wyzwalanie** może być ręczne z UI i/lub **zdarzeniowe (C)**.

Więc B i C to **dwa składniki tego samego celu**, nie konkurenci.

**Czy B jest kosztowne?** Umiarkowanie — i nie tam, gdzie się wydaje:

- **Agentów NIE przepisujesz.** Persony (prompty) i proces (dane/konfiguracja) są przenośne z A.
- Płacisz za: naukę frameworka + zbudowanie i hosting silnika orkiestracji, oraz **tokeny API** per uruchomienie.
- Względem C: C używa Gita jako „magistrali" (tańszy w budowie, ale **bez UI**). Skoro i tak chcesz UI,
  backend‑orkiestrator powstanie tak czy inaczej — framework (B) staje się naturalnym silnikiem dashboardu, a C to dodatek (triggery).
- **Najdroższy pojedynczy element to dashboard**, nie agenci.

**Wniosek:** zaczynamy od **A** (tanio, na subskrypcji, pełna kontrola nad tokenami). Wczesne fazy dają realną wartość
i **trzymają zasoby przenośne** (persony, proces, adaptery, artefakty) — **nie płacisz za dashboard ani silnik B/C, dopóki ich nie zechcesz**. Roadmapa: sekcja 13.

---

## 3. Role agentów i charakterystyki

Każda rola to osobna persona z własnym promptem, zakresem narzędzi i **modelem dobranym pod koszt**.

| Rola | Odpowiedzialność | Charakterystyka | Model (domyślny, konfigurowalny) |
|---|---|---|---|
| **Product Owner** | Jedyny interfejs do klienta; tłumaczy biznes na zadania; pilnuje jasności | Bardzo dobra znajomość biznesu i opcji konfiguracyjnych; prosty, czytelny przekaz | Opus 5.6 |
| **Architekt** | Analiza epików; podejście do testów; decyzje techniczne | Łączy wiedzę biznesową i techniczną całości projektu | Opus 5.6 |
| **Developer** | Implementacja wg analizy architekta; **review wg soczewek** | Soczewki konfigurowalne: *security / architektura / spójność / clean code* | Sonnet 5.6 |
| **Tester** | Projekt i pisanie testów; weryfikacja poprawności | Myśli przypadkami brzegowymi, pokryciem, regresją | Sonnet 5.6 |
| **DevOps** | Infrastruktura i deployment (od Fazy 1.5) | CI/CD, środowiska, darmowy hosting | Sonnet 5.6 / Haiku 5.5 |
| *(pomocniczo)* **Scribe** | Aktualizacja tablicy, `STATUS.md`, user-manuala | Zadania mechaniczne, tanie | Haiku 5.5 |

> „Reviewer" **nie jest osobnym agentem** — to tryb Developera z wybranymi soczewkami.
> Ceny orientacyjne (za 1M tok.): Haiku 5.5 ~$0.10/$0.50 · Sonnet 5.6 ~$2/$10 · Opus 5.6 ~$4/$20.
> W Wariancie A koszt idzie z subskrypcji Team; model per rola zacznie realnie liczyć się w B/C.

**Jak działa „tylko PO" (Wariant A):** sesja, z którą rozmawiasz, to **PO-orkiestrator** — przyjmuje polecenie,
uruchamia odpowiednich subagentów, zbiera wyniki i odpowiada Ci **językiem biznesowym**.

---

## 4. Proces pracy (konfigurowalny)

### Poziom zadania — domyślny przepływ

```
Backlog
  → [PO] Doprecyzowanie zadania
  → [Architekt] Analiza + podejście do testów
  → ⟨BRAMKA: akceptacja podejścia?⟩        (konfigurowalna)
  → [Tester] Projekt testów
  → [Developer] Implementacja
  → [Developer] Self-review wg soczewek      (konfigurowalne)
  → [Tester] Weryfikacja
  → [PO/Scribe] Aktualizacja: tablica + user-manual + log decyzji
  → Done (gotowe do złożenia w inkrement epiku)
```

### Poziom epiku

```
Intake dokumentu wymagań
  → [PO] Wstępna analiza + pytania do klienta
  → [Architekt] Analiza epiku (zakres, ryzyka, podejście do testów)
  → ⟨BRAMKA: akceptacja epiku?⟩
  → Podział na zadania (Issues/Jira)
  → Iteracja zadań (przepływ wyżej)
  → [DevOps] DEPLOY INKREMENTU EPIKU        (opcjonalny — od Fazy 1.5)
  → ⟨BRAMKA: akceptacja inkrementu?⟩         (konfigurowalna)
  → [PO] Przegląd epiku + podsumowanie dla klienta
  → Epik Done
```

> **Deploy jest na poziomie epiku i opcjonalny.** W MVP (Faza 0) jest **wyłączony** — inkrement weryfikujesz lokalnie; deploy włączamy w **Fazie 1.5**.

### Co jest konfigurowalne

- **Które kroki** i w jakiej **kolejności**,
- **Które bramki** są aktywne (per epik / typ zadania),
- **Soczewki review** Developera,
- **Model i effort** per rola,
- **Deploy**: włączony/wyłączony i na jakim poziomie (epik/zadanie),
- **Narzędzia** (adaptery — sek. 6),
- **Równoległość**: liczba developerów/testerów naraz (start 1+1).

---

## 5. Konfiguracja — `factory.config.yaml`

Szkic ilustracyjny (nie implementacja) — pokazuje *zakres* konfigurowalności:

```yaml
project:
  name: "dzielenie-wydatkow"
  stack: { frontend: angular, backend: spring-boot, db: postgres }

# Adaptery narzędzi — wymienne per projekt
tools:
  vcs:    { provider: github }            # github | gitlab
  board:  { provider: github-projects }   # github-projects | jira
  ci:     { provider: github-actions }    # github-actions | gitlab-ci | none
  deploy: { enabled: false, level: epic } # MVP: wyłączony; włączymy w Fazie 1.5

team:
  product_owner: { model: opus-5.6 }
  architect:     { model: opus-5.6 }
  developer:     { model: sonnet-5.6, instances: 1,
                   review_lenses: [security, architecture, consistency, clean-code] }
  tester:        { model: sonnet-5.6, instances: 1 }
  devops:        { model: sonnet-5.6 }

process:
  default:
    steps: [po-refine, architect-analysis, test-design, implement, self-review, verify, document]
    gates: { approve-approach: required, approve-increment: optional }
  epic:
    deploy-step: false           # true dopiero od Fazy 1.5
    gates: { approve-increment: required }

# aktywne dopiero gdy tools.deploy.enabled = true (Faza 1.5)
deployment:
  frontend: { target: netlify }   # netlify | cloudflare-pages | github-pages
  backend:  { target: render }    # render | fly | koyeb
  db:       { provider: neon }    # neon | supabase

ambiguity:
  on_question: block             # block = wstrzymaj do odpowiedzi | assume = idź dalej z oznaczonym założeniem
```

---

## 6. Adaptery narzędzi (konfigurowalne, darmowe)

Fabryka nie zna „GitHuba na sztywno" — rozmawia z narzędziami przez **adaptery**. Projekt wybiera dostawcę w konfiguracji.

| Warstwa | Dostawca A | Dostawca B | Koszt |
|---|---|---|---|
| **Repo / VCS** | GitHub | GitLab | free |
| **Zadania + tablica** | GitHub Issues + Projects | **Jira** (+ ew. GitLab Issues) | free tier (Jira free do 10 os.) |
| **CI/CD** | GitHub Actions | GitLab CI | free (limity minut) |
| **Deploy front** | Netlify / Cloudflare Pages / GitHub Pages | — | free |
| **Deploy backend** | Render / Fly.io / Koyeb | — | free tier |
| **Baza** | Neon / Supabase (Postgres) | — | free tier |

- **Wspólny interfejs** („utwórz zadanie", „zmień stan", „dodaj komentarz", „podnieś pytanie do klienta")
  ma implementacje per dostawca. Dodanie kolejnego (np. Azure DevOps) = nowy adapter, bez zmian w procesie ani agentach.
- **MVP:** używamy adaptera **GitHub**. Pozostałe (GitLab, Jira) dokładamy w Fazie 1.

---

## 7. Artefakty i struktura plików (niezależne od 10x)

W repozytorium **docelowego projektu**:

```
.agent-factory/
  config/factory.config.yaml      # zespół, proces, adaptery narzędzi
  agents/                         # persony: po, architect, developer, tester, devops, scribe
  process/                        # definicje przepływów (maszyny stanów)
  adapters/                       # implementacje: github/, gitlab/, jira/ ...
context/
  requirements/                   # wejściowy dokument wymagań (input od klienta)
  epics/                          # analizy epików (architekt)
  decisions/                      # LOG DECYZJI (ADR) — input do kolejnych zadań  [R8]
  OPEN-QUESTIONS.md               # rejestr wątpliwości do klienta              [R4]
docs/
  user-manual.md                  # wzbogacany po każdym zadaniu                 [R8]
  STATUS.md                       # dashboard postępu w pliku (generowany)       [R7]
```

- **Log decyzji (ADR)** = krótkie „co i dlaczego zdecydowano"; **kontekst wejściowy** kolejnych zadań.
- Struktura **samodzielna** — nic nie wymaga skilli `10x-*`.

---

## 8. Widoczność postępu dla klienta  [R7]

- **Teraz:** tablica dostawcy (GitHub Projects) + generowany `docs/STATUS.md`
  (epiki z % ukończenia, zadania wg stanu, co w toku, co zablokowane, linki do żywych inkrementów od Fazy 1.5).
- **Docelowo:** **dashboard UI** (sekcja 11) — status projektu z poziomu interfejsu graficznego.

---

## 9. Obsługa wątpliwości  [R4]

- Agent trafiający na niejasność **nie zgaduje** — zgłasza ją.
- PO formułuje pytanie **prostym językiem**, zapisuje w `context/OPEN-QUESTIONS.md` i oznacza zadanie
  (label `needs-client-input`).
- Zachowanie konfigurowalne (`ambiguity.on_question`): **block** (wstrzymaj) lub **assume** (idź dalej z oznaczonym założeniem).

---

## 10. Deploy inkrementu — opcjonalny, na poziomie epiku, od Fazy 1.5  [R9]

- **Kiedy:** deploy **wchodzi w Fazie 1.5** (po Fazie 1 „Twardnienie", przed Fazą 2 „Orkiestrator"). W MVP (Faza 0) inkrement weryfikujesz **lokalnie**. W pilotażu: **po Epiku 1, przed Epikiem 2**.
- **Granulacja:** deploy **po zamknięciu epiku** (nie po każdym zadaniu) — mniej redeployów, czytelny „inkrement na żywo".
- **Opcjonalność:** `tools.deploy.enabled: false` → fabryka nie zajmuje się deployem (np. projekt wdrażany gdzie indziej).
- **Gdy włączony (Angular + Spring Boot, free):**
  - Angular → build statyczny → Netlify / Cloudflare Pages / GitHub Pages (zawsze „na żywo", bez zimnego startu),
  - Spring Boot → kontener → Render / Fly.io / Koyeb (jedna darmowa instancja), baza Neon / Supabase.
- **Decyzja do podjęcia na wejściu w Fazę 1.5:** wybór hostingu backendu i akceptacja **zimnego startu** (darmowy backend usypia; pierwsze wejście po przerwie czeka kilka–kilkanaście s). Zawsze‑włączony backend = plan płatny.

---

## 11. Dashboard — docelowa wizja (Faza 3)

Interfejs graficzny do obsługi fabryki „z klikania", zbudowany w **Twoim stacku** (Angular + Spring Boot):

- **Projektant procesu** — wizualne układanie kroków i bramek (drag & drop), zapisywane do tej samej konfiguracji co `factory.config.yaml`.
- **Konfiguracja agentów** — role, modele, soczewki review, adaptery narzędzi — z UI zamiast z pliku.
- **Status projektu na żywo** — epiki/zadania, stany, otwarte pytania, linki do inkrementów.
- **Uruchamianie zespołu** — start epiku/zadania, podgląd przebiegu, akceptacja bramek.

**Architektura docelowa dashboardu:** Angular (UI) → Spring Boot (orkiestrator) → Claude API (agenci),
z silnikiem procesu własnym lub na frameworku (**B**) i opcjonalnymi triggerami zdarzeń (**C**).
To **największy element** całości — dlatego w roadmapie jest **ostatni**, a wcześniejsze fazy działają bez niego.

---

## 12. Model kosztów i oszczędzanie tokenów

- **Wariant A (teraz):** praca w sesji → **plan Team (~$20)**; pula API prawie nietknięta (ogranicza limit planu Team, nie $/token).
- **B/C (docelowo):** liczy się każdy token API. Dźwignie wbudowane od początku:
  - **Model per rola** (Haiku do mechaniki, Sonnet do dev/test, Opus do osądu),
  - **Niski `effort`** dla prostych kroków, **prompt caching** wspólnego kontekstu,
  - **Małe, wąskie zadania** + log decyzji zamiast wielkiej historii,
  - **Twarde budżety** (task/session) i **tani model do triage** zdarzeń w C.

---

## 13. Roadmapa (fazy)

| Faza | Co powstaje | Wariant | Koszt |
|---|---|---|---|
| **0 — MVP** | Persony, domyślny proces, adapter **GitHub**, `STATUS.md`, sekwencyjnie, **bez deployu** (weryfikacja lokalna) | A | subskrypcja Team |
| **1 — Twardnienie** | Kolejne adaptery (GitLab + Jira), profile procesu, bramki, log decyzji, równoległość | A | subskrypcja Team |
| **1.5 — Deploy** | Adapter deployu: Angular na statyczny hosting + Spring Boot na free tier; inkrement epiku **na żywo** | A | subskrypcja Team (+ hosting free) |
| **2 — Orkiestrator** | Silnik poza sesją (własny lub framework **B**); opcjonalne triggery zdarzeniowe (**C**) | B/C | pula API + dźwignie |
| **3 — Dashboard** | Angular + Spring Boot: wizualne procesy/agenci + status + uruchamianie | B/C + UI | pula API + hosting |

Zasoby **przenośne** między fazami: persony, proces (jako dane), adaptery narzędzi, artefakty kontekstu.

---

## 14. Zakres MVP (Faza 0) i pilotaż

**MVP (Faza 0):**
- Wariant A, sekwencyjnie (1 dev + 1 tester),
- 5 person + Scribe, jeden domyślny proces z 1–2 bramkami,
- Intake dokumentu wymagań → epik → zadania,
- Adapter **GitHub** (repo publiczne): Issues + Projects + Actions,
- `STATUS.md`, log decyzji, user-manual,
- **Bez deployu** — inkrement weryfikowany lokalnie (deploy wchodzi w Fazie 1.5).

**Pilotaż — „Dzielenie wydatków" (Angular + Spring Boot + Postgres):**
- **Epik 1 — Grupy i wydatki:** osoby + wydatki w grupie → **saldo per osoba** (kto na plusie/minusie). *Reguła: obliczanie sald.*
- *(Faza 1.5 — deploy: Epik 1 na żywo)*
- **Epik 2 — Rozliczenie:** **minimalny zestaw przelewów** „kto komu ile" + widok podsumowania. *Reguła: optymalizacja rozliczeń.*
- Prawdziwa reguła domenowa (nie puste CRUD) → poprawność łatwo sprawdzisz ręcznie; dotyka frontu + backendu + bazy + testów.

**Później:** profile procesu i pełna konfiguracja, równoległość, orkiestrator (B/C), dashboard.

---

## 15. Ustalone decyzje

| # | Pytanie | Decyzja |
|---|---|---|
| 1 | Narzędzie w MVP | **GitHub** (Issues + Projects + Actions) |
| 2 | Repo | **Publiczne** (CI bez limitu) |
| 3 | Deploy w MVP | **Nie** — deploy wchodzi w **Fazie 1.5** (po Fazie 1, przed Fazą 2) |
| 4 | Backend na żywo / zimny start | Decyzja **odłożona do Fazy 1.5** (wraz z wyborem hostingu backendu) |
| 5 | Credentiale | Klient poda **na prośbę**, na etapie podłączania (bez sekretów w czacie) |
| 6 | Pilotaż | **„Dzielenie wydatków"**, 2 epiki (sek. 14) |
| 7 | Dashboard | **Faza 3** |

Do ustalenia dopiero przy Fazie 1.5: wybór hostingu backendu i akceptacja zimnego startu.

---

## 16. Co dalej (po Twojej akceptacji)

1. Zatwierdzasz propozycję (lub zgłaszasz kolejne zmiany).
2. Budujemy **szkielet frameworka** (persony, konfiguracja, domyślny proces, adapter GitHub) — dopiero wtedy powstaje kod.
3. Uruchamiamy pilotaż „Dzielenie wydatków": Epik 1 → *(Faza 1.5: deploy)* → Epik 2, i iterujemy.
