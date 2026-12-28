# Requirements

**Greenfield** — put the **project requirements document** here, in this `requirements/` folder at
the **repo root** (input for the Product Owner).
The factory (PO + Architect) splits it into epics, each with its own
`context/epics/<epic>/requirements.md`, listed in `context/epics/BACKLOG.md`. The PO owns
**coverage**: every project requirement maps to an epic, every epic requirement to a task.

**Legacy** — leave this empty. When you run `start-epic <name>`, the factory asks you to describe
that epic's requirements (Markdown); it is saved to `context/epics/<epic>/requirements.md`.

After intake, epic work is the same in both modes.
