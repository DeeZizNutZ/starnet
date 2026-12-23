# Specialist operations

StarNet treats external agent repositories as definition catalogs. A catalog supplies markdown definitions; StarNet owns the operating lifecycle.

`sidecar/specialist-catalog.js` discovers definitions from a directory or from a repository containing `specialist-source.json` with a `definitionDirs` array. Each definition becomes a candidate with an id, domain, source path, description, and original definition text.

`sidecar/specialist-operations.js` is the control-plane seam:

- `register` and `registerAll` add or refresh candidates.
- `hire` assigns a StarNet agent id and moves a candidate into the managed crew.
- `dispatch` creates a queued assignment, then starts one autonomous StarNet worker through the existing run host.
- The run host writes the worker's real run id, provider, model, cost, final text, and stamped outcome back to the assignment.
- `supervise` retains the state-management seam for explicit operator evidence; a specialist cannot receive a second assignment while one is active.
- `retire` removes a specialist from future hiring while retaining its history.

The operations store is intentionally independent of the worker engine. The next persistence or UI layer can serialize `snapshot()` and call the existing roster and dispatch APIs without coupling external repositories to StarNet runtime internals.

The sidecar exposes the same seam to the Recruitment Bay:

- `GET /api/specialists` lists imported definitions and current lifecycle state.
- `POST /api/specialists/hire` with `{ "specialistId": "..." }` hires one definition.
- `POST /api/specialists/dispatch` with `{ "specialistId": "...", "prompt": "..." }` queues work.
- `POST /api/specialists/supervise` with `{ "assignmentId": "...", "state": "running|completed|failed|cancelled" }` records worker evidence.
- `POST /api/specialists/retire` with `{ "specialistId": "...", "reason": "..." }` retires a definition.

`frontend/app/specialists.js` provides the browser client as `SpecialistStore`, so the existing Recruitment Bay can add a specialist shelf without learning filesystem or persistence details.
