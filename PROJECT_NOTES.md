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
- `POST /api/runs/sync`: starts a sync run now (from page 1, pages of 4); answers when the run has finished or stopped.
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
- Step 1 (paging and stopping): a run always starts again from page 1, never from a saved page. Copying is an upsert, so repeated pages change nothing.
- Sync now (Runs screen) starts a run. Switching the vendor outage on stops a run that is going, after its current page. A stopped run is recorded as "Stopped".
- The vendor is a mock inside the app: it serves the vendor documents in pages of 4, with a short pause per page.
- Step 2 (429 "too many requests"): a page answered with 429 is tried again after 1 second, up to 3 retries. After the 3rd retry still failing, the run is Failed. Runs that finish normally are shown as Completed.
- Every try is recorded (page, try number, response, wait, calls made today). The daily quota of 50 calls is shown on the Runs page; it does not stop a run yet.
- On the Vendor panel, "Too many requests" makes the vendor answer 429 for one page, a set number of times in a row, to test retries.
- Step 3 (expired login token): the vendor's access token lasts 20 seconds. A page answered 401 "token expired" gets one refresh (refresh endpoint in the mock vendor) and one more try. A refused refresh (revoked login) stops the run with "Reconnect required"; the Runs page shows a red banner and the Reconnect button (token endpoint in the mock vendor).
- Decision (user): a page still refused with 401 after a fresh token is skipped, and the run continues. The run ends as "Partly done" and the message names the skipped pages. The reason given: one blocked folder should not stop the other documents. This also applies to a page the login may not see when no refresh was needed.
- A refused refresh (revoked login) still stops the run with "Reconnect required".
- Connection card on the Runs page: the access token countdown and the refreshes used in the latest run. The Vendor panel's Login card revokes the refresh token and sets a page the login may not see.
- Step 4 (failure tests): the Failure Lab screen runs six fault scenarios against the sync job through a scripted vendor (practice data: 24 documents D-201 to D-224, 4 a page). Three broken build switches swap faulty behaviour into the job. Each scenario run is saved in test_runs. The same six run as .NET tests (Tests folder).
- Decision (user): a scenario passes only when every document from the vendor's list is in the copy exactly once, with no extra copies. Calls used (budget 8) are shown for information and are not part of the pass rule.
- Scenario runs copy into lab_documents (a scratch table) and never change the practice rows, the runs list or the tries log.
- Decision (user, closing step): a checkpointed job with backoff. Each copied page saves a checkpoint on the run. After a run that stopped or failed partway, the next run continues from the page after its checkpoint, not from page 1. A 429 retry waits 1, 2, then 4 seconds. Known hole: pages before the checkpoint are not read again, so a change made there waits for the next full run.
- The nightly pull from the vendor is not scheduled yet. The Runs screen shows sample history plus any runs started with Sync now.
- The database is only queried on user actions and page opens: no timers or background loops.
- When the database is over its monthly limit, the app shows the "resting" page.
