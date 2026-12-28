# Split Expenses — Requirements Brief (for the PO)

> Client input to hand to the Product Owner. Decisions are intentionally left open — the PO should
> resolve them with the client during refinement.

## Vision
A small group (friends, flat, trip) tracks shared expenses and sees **who owes whom**, and gets help
settling up with as little hassle as possible.

## Users
Small, informal groups. (Access model is open — see questions.)

## MVP — first flow
1. Create a group.
2. Add people.
3. Add an expense (who paid, amount, who it is shared among).
4. See balances — who owes whom.
5. Settle up.

## Core need (the brain)
- Balances are **derived** from expenses: per person, what they paid vs their share.
- An expense is **split among its participants**.
- The app **helps the group settle** the balances.

## Data (sketch)
Group, Person, Expense (payer, amount, participants), Balance (derived).

## Out of scope (MVP)
Payments integration, receipts/OCR, deployment (later phase) — confirm with the client.

## Open questions (for the PO to resolve with the client)
- **Split:** equal only, or also shares/percentages? How to handle the indivisible remainder?
- **Currency:** single currency or many? How are amounts stored (e.g. integer minor units)?
- **Access:** accounts/login, or group reached by link/id with people added by name?
- **Settlement:** just show balances, or suggest transfers (e.g. the fewest transfers)?
- **UI:** fidelity expected (wireframes vs clickable mockups)?
- **Tech stack:** any required frontend / backend / database?
