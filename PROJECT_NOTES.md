# Capture Sync Desk: project notes

## What the app is for
A back-office team keeps its own copy of supplier documents (invoices, purchase orders and contracts).
Each night the copy is meant to be pulled from the document vendor's API, so the team can search and report on it.

## Main screens
- **Home**: the app's front page with links to the three screens below.
- **Documents**: search the team's copy by title or supplier, filter by type.
- **Runs**: the sync runs, newest first: pages read, calls used, status and a note.
- **Vendor panel**: switch the vendor outage on or off, and edit the vendor's documents.

## API endpoints
- `GET /api/documents?q=&kind=`: the team's copy (search and type filter, up to 200 rows).
- `GET /api/runs`: the latest 20 sync runs.
- `GET /api/vendor`: the outage state and the vendor's documents.
- `PUT /api/vendor/outage`: body `{ "outage": true | false }`.
- `PUT /api/vendor/documents/{id}`: body `{ "kind", "title", "supplier", "amount" }`.

## Data
- `vendor_documents`: the vendor's side, edited on the Vendor panel.
- `documents`: the team's copy, filled from the vendor's documents (sample data only for now).
- `sync_runs`: one row per run (sample rows for now).
- `vendor_settings`: the single outage switch.
- Tables are created on the first request that needs them, with sample data filled once.

## Decisions so far
- App name: Capture Sync Desk.
- The nightly pull from the vendor is not built yet. The Runs screen shows sample history until it is.
- The database is only queried on user actions and page opens: no timers or background loops.
- When the database is over its monthly limit, the app shows the "resting" page.
