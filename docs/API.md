# API reference (base path `/api`, JSON)

Auth: `Authorization: Bearer <accessToken>` (15 min). The refresh token is an httpOnly, SameSite=Strict cookie scoped to `/api/auth`; `POST /auth/refresh` rotates it (re-use of a rotated token revokes all sessions). Errors: `{ "message": "...", "details": [...] }` with 401/403/404/409/422.

| Method & path | Permission | Notes |
|---|---|---|
| POST `/auth/login` | – | `{identifier,password,remember}`; 5 failures lock the account 15 min |
| POST `/auth/refresh` · `/auth/logout` | cookie | Origin-checked |
| POST `/auth/forgot-password` · `/auth/reset-password` | – | 30-minute single-use token |
| GET/PUT `/auth/me` · POST `/auth/change-password` | signed in | |
| GET `/dashboard` | dashboard.view | Role-scoped KPIs, charts, lists |
| GET `/plants` `/plants/:id` · POST `/plants` · PUT `/plants/:id` · PUT `/plants/:id/users` · DELETE | plant.* | |
| GET/POST/PUT/DELETE `/equipment/categories` | equipment.view/manage | |
| GET `/equipment?plantId=` · GET/PUT/DELETE `/equipment/:id` · POST `/equipment` | equipment.* | |
| POST `/equipment/:id/parameters` · PUT/DELETE `/equipment/parameters/:pid` | equipment.manage | Parameters with readings are deactivated, not deleted |
| GET/POST/PUT `/shifts` · GET/POST/DELETE `/shifts/assignments` | shift.* | |
| GET `/logbooks` | logbook.view* | Filters: plantId, equipmentId, shiftId, operatorId, status, date, from, to, mine, search, page |
| GET `/logbooks/:id` | logbook.view* | Readings, remarks, approval history |
| POST `/logbooks` | logbook.create | Body: plantId, equipmentId, shiftId, logDate, readings[], remark, submit. 409 on duplicate plant/equipment/shift/date |
| PUT `/logbooks/:id` · DELETE (drafts) | logbook.create | Owner only; DRAFT or REJECTED only |
| POST `/approvals/:id/approve` · `/reject` (reason required) · `/amend` | approval.review / approval.amend | |
| GET `/approvals/pending-count` · `/approvals/history` | approval.* | |
| GET `/reports/filters` · `/reports/:type` · `/reports/:type/export?format=xlsx\|pdf` | report.view / report.export | Types: daily weekly monthly plant equipment shift operator approval missing rejected |
| GET/POST/PUT/PATCH/… `/users` | user.view / user.manage | `/users/:id/activity`, `/users/:id/status`, `/users/:id/reset-password` |
| GET/POST `/roles` · PUT `/roles/:id/permissions` · DELETE | role.manage | |
| GET `/notifications` · `/unread-count` · POST `/:id/read` · `/read-all` | notification.view | |
| GET `/audit-logs` | audit.view | Read-only; no write endpoints exist |
| GET `/settings/public` · GET/PUT `/settings` | signed in / settings.manage | |

## Logbook rules
- Out-of-range readings are **recorded and flagged** (not blocked — a real alarm value must still be loggable). Submitting with any out-of-range reading requires a remark and notifies reviewers (EQUIPMENT_ALERT).
- Submitting requires all *required* parameters to have a value.
- Approved entries are locked; correction needs `approval.amend` and returns the entry to the operator (history keeps every step).
