# CLAUDE.md

This file provides guidance to Claude Code when working with code in this repository.

## Project Overview

**LEA-frontend** is the LEA desk: staff sign in and read the mails law enforcement authorities send to the bank's LEA mailbox, with the mail screen's answer on each, and download the stored files.

One of three independent repos, no cross-repo imports: `LEA-backend` (REST API, port 3011) and `LEA-database` (Prisma schema). Split out of the Eyoris EDD frontend on 2026-12-22. The desk components are unchanged; the Eyoris dashboard, cases and investigation screens are left out.

## Tech Stack

- React 18 + TypeScript, Vite 5 (SWC), React Router 6
- Tailwind CSS 3 + a few shadcn/ui components (button, input, label, alert, sonner)
- lucide-react icons, date-fns, sonner toasts
- Port: 8081

## Layout

```
src/
├── App.tsx                         AuthProvider → Toaster → Router (/ and 404)
├── pages/Index.tsx                 LoginPage when signed out, LeaLayout when signed in
├── components/
│   ├── auth/LoginPage.tsx
│   ├── layout/LeaLayout.tsx        header (user, sign out) + access check + desk
│   ├── lea/LEADesk.tsx             mail list, status bar, refresh every 30 s
│   ├── lea/LEAMailDetail.tsx       one mail, downloads, and its reply panel
│   ├── lea/LeaReplyPanel.tsx       Prepare reply / Prepare again, the letter, Excel files, queries run
│   ├── lea/LeaThreadMailCard.tsx   another mail of the thread: collapsed; "Show mail" opens it in place, "Open" selects it
│   ├── lea/LeaReplyBadge.tsx       Reply needed / No reply · reason / Not checked
│   └── ui/                         shadcn/ui parts; do not edit
├── contexts/AuthContext.tsx        user + login/logout (tokens in localStorage)
├── services/
│   ├── api.ts                      apiFetch: Bearer token, refresh on TOKEN_EXPIRED
│   ├── auth.service.ts             /api/auth/login, logout
│   └── lea.service.ts              /api/lea/status, mails, mail, file download, prepareReply, reply file download
├── types/lea.ts                    User, roles, LEA types (same shapes as LEA-backend)
└── lib/                            config.ts (API base URL), utils.ts (cn)
```

## Rules

- Never open a mail or download a file without a click: each one adds a permanent audit row. The desk does not auto-select a mail, and React StrictMode must not double the request (see the `opening` ref in LEADesk).
- Which roles see the desk is decided by the backend (`GET /api/lea/status` → `canView`, from bank.config.json). LeaLayout shows a "no access" message otherwise.
- Keep `src/types/lea.ts` in step with LEA-backend's `src/types/lea.ts`.
- All API calls go through `apiFetch` (or the download helpers in lea.service, which add the token themselves).
- Threads: the detail shows earlier mails of the thread above the open mail and later ones below, collapsed with no body. Expanding one calls `openMail` (a recorded opening), once per card. List rows show "Follow-up" and the thread size.
- "Prepare reply" calls the model and records queries in the audit trail: only on a click, and "Prepare again" asks for confirmation first. Mails screened "no reply" have no reply panel. The panel is disabled with the reason when `/status` says `reply.ready` is false.
- Import alias `@/` → `src/`.

## Commands

```bash
npm install
npm run dev       # :8081, proxies /api to :3011
npm run build
npm run lint      # 3 known warnings (react-refresh on shadcn files and AuthContext)
```
