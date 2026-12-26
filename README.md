# Music Academy Manager

A web application to run a music school: students and their families, teachers, courses, rooms,
the calendar, attendance, invoices and messages.

## What it covers

- **People**: students, families and teachers, with the instruments they play or teach. Six
  roles: super admin, admin, receptionist, teacher, student and parent.
- **Courses**: enrolments, sessions, attendance, rooms, teachers' availability, school holidays
  and the academy's opening hours, in one calendar.
- **Billing**: subscription plans, pricing rules, family and instrument discounts, invoices and
  payments.
- **Events**: concerts and other events, with their participants and files.
- **Messages and notifications**, delivered live over WebSocket.
- **Reports** and a dashboard.

## Stack

| Part | Built with |
|---|---|
| `backend/` | NestJS, Prisma, PostgreSQL 16, Redis 7, Socket.IO |
| `frontend/` | React 18, TypeScript, Vite, Tailwind CSS |
| `nginx/` | One address for the site, the API and the uploads |
| `e2e/` | Playwright tests |

## Run it

The Compose file is a development setup: the code is mounted in the containers and reloads when
it changes. It uses the host's network, so ports 80, 3000, 4000, 5432 and 6379 must be free.

```bash
git clone https://github.com/yoda-jm/music-academy-manager.git
cd music-academy-manager
cp .env.example .env        # change the passwords and the JWT secrets
docker compose up -d --build
```

- The site: <http://localhost>
- The API and its documentation: <http://localhost/api/docs>

To fill the database with an invented academy (see [ACADEMY_SEED_DATA.md](ACADEMY_SEED_DATA.md)):

```bash
docker compose exec backend npm run prisma:seed
```

Use a new or test database for this. The seed creates accounts whose passwords are in this
repository: do not run it on a server that others can reach.

## Tests

```bash
docker compose --profile e2e run --rm playwright      # in a browser, on the seeded data
python3 scripts/smoke_test.py http://localhost        # the API, one account per role
```
