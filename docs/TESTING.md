# Testing

**Automated** (`cd backend && npm test`): unit tests for reading validation — range checks, boundaries, non-numeric input, time-based uniqueness, foreign-parameter rejection, required-field detection.
**Static**: `cd frontend && npm run typecheck && npm run build`.

**Manual acceptance checklist (run against a seeded database)**
1. Login lockout: 5 wrong passwords → locked; audit shows LOGIN_FAILED ×5.
2. Operator assigned to Plant 01 cannot see Plant 02 in any list; calling `/api/logbooks?plantId=<02>` returns 403.
3. Create equipment + 2 reading fields (one min/max, one time-based); operator saves a draft, reopens, edits, submits.
4. Duplicate plant/equipment/shift/date → 409 message with link to the existing entry.
5. Out-of-range value shows red, submission without remark is refused, supervisor gets an equipment alert.
6. Supervisor rejects without reason → refused; with reason → operator notified, edits, resubmits (history shows RESUBMITTED).
7. Supervisor cannot approve own entry; approved entry has no edit controls; Super Admin "reopen" returns it.
8. Viewer sees only approved entries in lists, dashboard and reports; no export buttons.
9. Reports: each of the 10 types renders; Excel has a *Readings* sheet; PDF has company name, filters, generated-by.
10. Audit logs are visible but `UPDATE/DELETE audit_logs` fails with the trigger installed.
