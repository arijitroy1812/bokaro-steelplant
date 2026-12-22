
# Shailja Chiller Log Sheet: Demo Application

Same UI layout as the full application, but **not connected to any backend or database**.
All data is sample data generated in the browser and stored in this browser's localStorage.

## Run it

Requires Node.js 18 or newer.

```bash
cd frontend
npm install
npm run dev          # http://localhost:3000
```

For a production-style run: `npm run build && npm start`.

## Demo logins

| Role | Username | Password | Sees |
|---|---|---|---|
| Operator | operator | operator123 | Caster + BOF; fills logbooks |
| Supervisor | supervisor | super123 | Caster + BOF; approves / rejects |
| Administration | admin | shailja123 | All 8 plants; manages users, plants, equipment |
| BSL Viewer | bslviewer | bsl123 | All 8 plants; approved records and reports; no fill, approve or download |

Extra plant-wise users (password `operator123` / `super123`): `supervisor2`, `pltcm.operator`,
`tlil.operator`, `ccs.operator`, `ac.operator`, `hdgl.operator`.
The login page has tap-to-fill buttons for the four main roles.

## Demo data

- 8 plants: Caster, BOF, PLTCM, HDGL, TLIL, CCS, Package AC, Central AC, with the equipment
  configuration from the project summary.
- Shifts A (07-15), B (15-23), C (23-07) with 2-hourly readings.
- About 6 days of logbook entries for Caster and BOF, 2 days for the other plants, in Draft,
  Pending, Approved and Rejected states, plus a few out-of-range readings.
- Create, edit, submit, approve, reject, users, roles, shifts, notifications, audit logs and reports all
  work and are saved in the browser. Reports download as Excel (.xls).
- **Reset demo data** (login page) restores the original sample data. Clearing site data does the same.

## Where to change the demo data

- `frontend/src/lib/mock/seed.ts`: plants, equipment, readings, users and logbook entries
- `frontend/src/lib/api.ts`: the in-browser replacement for the backend API

To connect a real backend later, replace `frontend/src/lib/api.ts` with a client that calls your API.
All screens use only the `api()` and `downloadFile()` functions from that file.

# bokarosteelplant

