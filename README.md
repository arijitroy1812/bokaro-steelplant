# Shailja Chiller Log Sheet Management System

Digital logbook platform for 8 chiller plants: role-based access, configurable equipment reading fields, operator → supervisor approval workflow, notifications, 10 report types with Excel/PDF export, user management and a tamper-resistant audit trail.

```
backend/    Node.js + Express REST API, Prisma ORM (MySQL 8)
frontend/   Next.js 14 (App Router) + TypeScript + Tailwind + Recharts
database/   audit_protection.sql (append-only audit triggers)
docs/       API, roles, deployment, testing, user manual
```

## Quick start (development)

Requirements: Node.js 20+, MySQL 8 (or `docker compose up -d` for a local one).

```bash
# 1. Backend
cd backend
cp .env.example .env          # set DATABASE_URL and a long random JWT_ACCESS_SECRET
npm install
npx prisma migrate dev --name init   # creates all 20 tables
npm run seed                         # roles, permissions, 8 plants, shifts, first Super Admin
mysql -u root -p shailja_chiller < ../database/audit_protection.sql   # optional but recommended
npm run dev                          # API on :4000

# 2. Frontend (new terminal)
cd frontend
cp .env.example .env.local
npm install
npm run dev                          # app on http://localhost:3000
```

Sign in with the seeded admin (`SEED_ADMIN_*` in `.env`, default `admin` / `ChangeMe@123`). You are forced to change the password on first login.

## What is deliberately NOT pre-filled

- **Equipment and reading parameters.** None are invented. After login: *Plant Management → Equipment Management → Add equipment → Reading fields*, and enter the fields, units, min/max and "time-based" flags exactly as in the plants' paper logbooks.
- **Shifts.** Shift A/B/C (06–14, 14–22, 22–06) are placeholders; edit under *Shift Management → Configuration*.
- **Plants.** Created as `Plant 01`…`Plant 08`; rename them under *Plants*.
- **Email delivery.** Password-reset links are printed to the API log (and shown in the UI outside production). Add SMTP in `backend/src/modules/auth.js` (`forgot-password`).

## Theme
Default is the navy palette from the spec. Set `NEXT_PUBLIC_THEME=green` in `frontend/.env.local` to follow the green reference mockup.

See `docs/` for the API reference, role matrix, deployment guide, tests and user manual.
