# BidFlow

Frontend prototype for tracking government procurement opportunities.
No backend: all data lives in the browser's `localStorage`.

## Run
1. Extract the project folder.
2. Open `index.html` in a modern browser (Google Fonts and Chart.js load from a CDN, so internet is needed).

## Pages
- `index.html` — dashboard: metrics, charts, table and upcoming deadlines computed from the stored opportunities; can also add opportunities
- `opportunities.html` — create / edit / delete, search, filters, KPIs, CSV export
- `pipeline.html` — Kanban board: Identified, Under Review, Go / No-Go, In Proposal, Submitted, Tracking, Awarded, Lost (drag-and-drop or stage dropdown)
- `suppliers.html` — supplier directory with certifications and filters
- `calendar.html` — deadlines, meetings and follow-ups; opportunity deadlines appear automatically (read-only) and the "Related opportunity" field suggests stored opportunities
- `reports.html` — analytics over the stored opportunities, CSV export
- `settings.html` — workspace profile (name and admin shown in every sidebar), default view, backup export/import, reset

## Shared data
`js/store.js` also keeps the sidebar in sync on every page (admin name, workspace name, Opportunities/Suppliers counters) and applies the "default view" preference once per session.

`js/store.js` is the single source for the opportunities storage key
(`bidflow_opportunities_v1`), the list of pipeline stages, the sample data and
safe load/save. Opportunities, Pipeline and Reports all use it.

## Notes
- Sample data are fictional. Verify real solicitations against official sources.
- `localStorage` is browser-local and is not a secure multi-user database.
- A PHP + MySQL backend is planned for a later phase.
