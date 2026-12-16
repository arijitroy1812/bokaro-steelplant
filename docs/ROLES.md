# Roles & permissions

All checks run on the **API** (`requirePermission`, plant scoping in `utils/access.js`); the UI only hides what the API would refuse. Permissions are editable per role in *User Management → Roles & Permissions*. Super Admin always has everything.

| Permission | Super Admin | Admin | Supervisor | Operator | Viewer |
|---|:-:|:-:|:-:|:-:|:-:|
| dashboard.view | ✓ | ✓ | ✓ | ✓ | ✓ |
| plant.view | ✓ | ✓ | ✓ | ✓ | ✓ |
| plant.create (create/deactivate plants) | ✓ | | | | |
| plant.manage (edit assigned plants/users) | ✓ | ✓ | | | |
| equipment.view / equipment.manage | ✓ / ✓ | ✓ / ✓ | ✓ / – | ✓ / – | – |
| shift.view / shift.manage | ✓ / ✓ | ✓ / ✓ | ✓ / – | ✓ / – | – |
| logbook.create (own entries) | ✓ | | | ✓ | |
| logbook.view (all entries of assigned plants) | ✓ | ✓ | ✓ | | |
| logbook.view_own | ✓ | | | ✓ | |
| logbook.view_approved | ✓ | | | | ✓ |
| approval.review (approve/reject) | ✓ | | ✓ | | |
| approval.view (history) | ✓ | ✓ | ✓ | | |
| approval.amend (reopen approved entry) | ✓ | | | | |
| report.view / report.export | ✓ / ✓ | ✓ / ✓ | ✓ / ✓ | – | ✓ / – |
| user.view / user.manage | ✓ / ✓ | ✓ / ✓ | – | – | – |
| role.manage | ✓ | | | | |
| notification.view | ✓ | ✓ | ✓ | ✓ | ✓ |
| audit.view | ✓ | ✓ (own plants' users) | | | |
| settings.manage | ✓ | | | | |

Rules enforced regardless of permissions
- Non-Super-Admins only see/act on their **assigned plants**.
- Admins can only create/edit users in their plants and cannot assign Admin/Super Admin roles.
- A reviewer cannot approve or reject their **own** entry.
- Viewers only ever see **APPROVED** entries (including in reports and dashboards).
- You cannot deactivate your own account or change your own role.
