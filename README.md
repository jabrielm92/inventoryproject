# InvTrack — Foodhub Inventory Scan Tracker

A simple, cloud-hosted inventory tracking app for scanning cables, equipment, and
hardware in and out using a Bluetooth barcode scanner (desktop/office) or a phone
camera (field use), with one-way sync of counts into Zoho Inventory.

## Stack

- Next.js 16 (App Router), TypeScript
- PostgreSQL + Prisma ORM
- Auth.js (NextAuth v5) with credentials login
- Tailwind CSS
- `@zxing/browser` for camera-based barcode scanning

## Features

- Scan in / scan out / manual correction, all logged as auditable transactions
- Initial stock-take mode for the first full office count
- Bluetooth scanner support (acts as a keyboard) and phone camera scanning
- Dashboard with search/filter and low-stock highlighting
- Global transaction log with filters (user, date range, item, type)
- One-way manual sync of item counts into Zoho Inventory, with a sync history log

## Local development setup

### 1. Prerequisites

- Node.js 20+
- A PostgreSQL database (local install, Docker, or a hosted instance)

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Copy `.env.example` to `.env` and fill in the values:

```bash
cp .env.example .env
```

| Variable | Description |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string |
| `NEXTAUTH_SECRET` | Random secret used to sign session tokens. Generate with `openssl rand -base64 32` |
| `NEXTAUTH_URL` | Base URL of the app (e.g. `http://localhost:3000` locally) |
| `ZOHO_CLIENT_ID` / `ZOHO_CLIENT_SECRET` / `ZOHO_REFRESH_TOKEN` | Zoho Inventory OAuth2 self-client credentials (see below) |
| `ZOHO_ORGANIZATION_ID` | Your Zoho Inventory organization ID |
| `ZOHO_ACCOUNTS_BASE_URL` / `ZOHO_API_BASE_URL` | Zoho data-center base URLs (defaults to the `.com` data center — see below) |
| `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` | Credentials for the first (admin) user created by the seed script |
| `SEED_TECH_EMAIL` / `SEED_TECH_PASSWORD` | Credentials for the second (tech) user created by the seed script |

### 4. Set up the database

```bash
npx prisma migrate dev   # creates tables
npm run db:seed          # creates the 2 initial users from your .env
```

### 5. Run the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and log in with the seed
credentials.

## Getting Zoho Inventory API credentials

InvTrack uses Zoho's OAuth2 **self-client** flow, which is designed for
server-to-server integrations like this one (no interactive user login required
after the initial setup).

1. Go to the [Zoho API Console](https://api-console.zoho.com/) and sign in with
   the Zoho account that owns your Inventory organization.
2. Click **Add Client** → **Self Client**.
3. Under the **Generate Code** tab, enter the following scopes (comma-separated),
   set the time duration (e.g. 10 minutes is enough — you only need it once), and
   click **Create**:

   ```
   ZohoInventory.items.READ,ZohoInventory.inventoryadjustments.CREATE
   ```

4. Copy the generated **grant token/code**, then exchange it for a refresh token
   by calling:

   ```bash
   curl -X POST "https://accounts.zoho.com/oauth/v2/token" \
     -d "grant_type=authorization_code" \
     -d "client_id=YOUR_CLIENT_ID" \
     -d "client_secret=YOUR_CLIENT_SECRET" \
     -d "code=YOUR_GRANT_CODE"
   ```

   The response includes a `refresh_token` — this is a long-lived token that
   InvTrack uses to request short-lived access tokens automatically. Store it as
   `ZOHO_REFRESH_TOKEN`.
5. From the **Self Client** page, copy the **Client ID** and **Client Secret**
   into `ZOHO_CLIENT_ID` / `ZOHO_CLIENT_SECRET`.
6. Find your **Organization ID** in Zoho Inventory under **Settings → Organization
   Profile**, and set it as `ZOHO_ORGANIZATION_ID`.
7. If your Zoho account is not on the `.com` data center (e.g. `.eu`, `.in`,
   `.com.au`), update `ZOHO_ACCOUNTS_BASE_URL` and `ZOHO_API_BASE_URL` to match
   (e.g. `https://accounts.zoho.eu` and `https://www.zohoapis.eu`).

Required scopes:

- `ZohoInventory.items.READ` — search Zoho items for mapping, and read current
  stock levels before adjusting them
- `ZohoInventory.inventoryadjustments.CREATE` — write inventory adjustments so
  Zoho's quantity matches InvTrack's

Once configured, go to **Zoho Sync** in the app to map InvTrack items to Zoho
items and trigger a manual sync. Sync is one-way (InvTrack → Zoho) and only runs
when you click "Sync to Zoho" — it never runs automatically.

## Deploying to Railway

1. Create a new Railway project and add a **PostgreSQL** plugin/add-on.
2. Create a service from this repository (or push this repo to GitHub and deploy
   from there).
3. In the service's **Variables** tab, set:
   - `DATABASE_URL` — Railway will provide this automatically if you reference
     the Postgres plugin's `DATABASE_URL` variable
   - `NEXTAUTH_SECRET` — generate with `openssl rand -base64 32`
   - `NEXTAUTH_URL` — your Railway-provided domain, e.g.
     `https://invtrack.up.railway.app`
   - `ZOHO_CLIENT_ID`, `ZOHO_CLIENT_SECRET`, `ZOHO_REFRESH_TOKEN`,
     `ZOHO_ORGANIZATION_ID` (and the base URLs if not on the `.com` data center)
   - `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, `SEED_TECH_EMAIL`,
     `SEED_TECH_PASSWORD`
4. Set the **Build Command** to:

   ```bash
   npm run build
   ```

   Prisma Client is generated automatically as part of `npm install` (via the
   `postinstall` hook that Prisma adds), so no extra build step is required.
5. Set the **Start Command** to:

   ```bash
   npx prisma migrate deploy && npm run start
   ```

   `prisma migrate deploy` applies any pending migrations on every deploy without
   prompting, which is safe to run on every restart.
6. After the first deploy, run the seed script once (via Railway's shell/`railway
   run`, or a one-off job) to create the two initial users:

   ```bash
   railway run npm run db:seed
   ```
7. Visit your Railway domain and log in with the seeded credentials. Change the
   seed passwords (or add real users directly in the database) before handing
   the app to end users.

## Project structure

```
app/                     Next.js App Router pages
  scan-in/, scan-out/     Scan in / scan out flows
  stock-take/             Initial stock-take flow
  correction/             Manual correction flow
  items/[id]/             Item detail + transaction history
  transactions/           Global transaction log
  settings/zoho/          Zoho mapping + sync + sync history
components/
  scan/                   Reusable scan input (keyboard + camera) and scan flows
  zoho/                   Zoho mapping and sync UI
lib/
  actions/                Server actions (item mutations, Zoho sync)
  zoho.ts                 Zoho Inventory API client
  prisma.ts               Prisma client singleton
prisma/
  schema.prisma           Data model
  seed.ts                 Seeds the 2 initial users
```

## Useful scripts

```bash
npm run dev          # start dev server
npm run build         # production build
npm run start         # run production build
npm run db:migrate    # create/apply a new migration in development
npm run db:seed       # seed the 2 initial users
npm run db:studio     # open Prisma Studio to browse the database
```
