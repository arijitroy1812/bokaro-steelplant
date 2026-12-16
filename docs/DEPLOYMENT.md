# Deployment guide

1. **MySQL 8**: create DB `shailja_chiller` and a dedicated user (SELECT/INSERT/UPDATE/DELETE + schema rights for migrations).
2. **Backend** (`backend/`): `npm ci --omit=dev`, set `.env` (`NODE_ENV=production`, `COOKIE_SECURE=true`, strong `JWT_ACCESS_SECRET`, `CLIENT_URL=https://your-domain`), then `npx prisma migrate deploy && npm run seed`. Run with `pm2 start src/server.js --name chiller-api` (or systemd/Docker).
3. Apply `database/audit_protection.sql` once.
4. **Frontend** (`frontend/`): set `BACKEND_URL`, `npm ci && npm run build && npm start` (pm2: `pm2 start npm --name chiller-web -- start`).
5. **Reverse proxy** (nginx/Caddy) terminating HTTPS, forwarding `/` to :3000. The browser only talks to the Next.js origin; `/api/*` is proxied to the API, so the refresh cookie stays same-site. Set `X-Forwarded-For` (the API trusts one proxy hop for rate limiting).
6. Back up MySQL daily; rotate `JWT_ACCESS_SECRET` only during a maintenance window (it signs out everyone).
7. First login: change the seeded admin password immediately, then create users, assign plants, configure equipment reading fields.
