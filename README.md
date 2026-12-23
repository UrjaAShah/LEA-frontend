# LEA-frontend

The LEA desk: where bank staff sign in and read the mails that law enforcement authorities send to the LEA mailbox. Every mail is listed with the screen's answer ("Reply needed", "No reply" and why, or "Not checked"). Opening a mail shows its text and lets staff download the original mail (.eml) and its attachments.

For a mail that needs a reply, "Prepare reply" has the agent write a query for each item asked for; the results come back as Excel files, one per item, with a covering letter to review. The agent never sees the data, and nothing is sent from the desk yet.

Opening a mail or downloading a file is recorded in the audit trail, so nothing opens by itself.

The other two repos are `LEA-backend` (API, port 3011) and `LEA-database`.

## Setup

Needs Node.js 20+ and a running LEA-backend.

```bash
npm install
npm run dev       # http://localhost:8081
```

In development, Vite passes `/api/*` to LEA-backend at `http://localhost:3011`. Set `VITE_BACKEND_URL` in `.env` to use another address (see `.env.example`).

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | dev server on port 8081 |
| `npm run build` | production build into `dist/` |
| `npm run preview` | serve the production build |
| `npm run lint` | ESLint |

## Docker

The image serves the build with nginx on port 8081 and passes `/api/` to `BACKEND_HOST` (default `lea-backend:3011`).
