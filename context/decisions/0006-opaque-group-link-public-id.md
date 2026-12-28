# ADR-0006: Opaque group link — surrogate key + non-guessable public id

- **Date:** 2026-12-29
- **Status:** accepted
- **Role:** Architect
- **Task/Epic:** E2 `groups-people`

## Context
D1: a group is shared **by link, with no login** — knowing the link grants full edit access, and the
link is the **only** access control. The id in the URL must therefore be **non-guessable** (sequential
ids would let anyone enumerate every group). Separately, the persistence layer (ADR-0005) and E3
expenses want a stable, cheap foreign-key target, and Spring Data JDBC detects insert-vs-update most
simply from a DB-generated numeric key.

## Decision
**Every group row has an internal surrogate `BIGINT` primary key AND an opaque `public_id`; only the
`public_id` appears in URLs and the group-facing API.**
- `public_id` is generated **server-side** with `SecureRandom`, URL-safe, with **≥128 bits of entropy**
  (e.g. base64url-encoded random bytes; a UUIDv4 is an acceptable fallback). Stored in a `NOT NULL
  UNIQUE` column; regenerate-on-collision (astronomically rare) is handled by retry on the unique
  constraint.
- The internal `BIGINT` key is **never serialized** for groups and never appears in a URL; it is the FK
  target for `people.group_id` and (E3) expenses.
- Person ids: the internal `BIGINT` **is** exposed in person API paths/bodies. This leaks nothing beyond
  what the group link already grants (D1) — a person id is only usable inside an already-opened group —
  so people need no separate public id.

## Alternatives
- **Expose sequential group ids directly** — rejected: trivially enumerable, breaks D1's link-as-secret
  model.
- **Use the opaque id as the primary key (no surrogate)** — rejected: a non-generated string PK forces
  `Persistable`/`@Version` boilerplate for Spring Data JDBC new/update detection, and makes FKs wider;
  the surrogate keeps mapping trivial.
- **Opaque public ids for people too** — rejected as unnecessary complexity: the group link is already
  the access boundary (D1).

## Consequences
- Non-guessable share links satisfy D1 with no auth system.
- Lookup by link is one indexed `findByPublicId`; FKs stay narrow `BIGINT`s.
- Internal keys must be kept out of group-addressing URLs/responses — enforced in the mapping/DTO layer
  and covered by tests.
- The same surrogate-plus-public-id pattern is available to later epics if another entity ever needs a
  shareable link.
