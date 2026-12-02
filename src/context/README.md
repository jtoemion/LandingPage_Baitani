# context

## Overview

Client-side portal authentication state for the GBI Baitani landing page. Provides a React context (`PortalAuthProvider`) that logs in through the server route `POST /api/portal/login` (WhatsApp number + PIN), keeps the session in `localStorage`, and exposes it via `usePortalAuth`. There is no demo profile, no role switcher, and no credential data in the client bundle.

## Interface

- `PortalRole` — union type: `'Gembala' | 'Sekretariat' | 'Guru' | 'Jemaat'`
- `PortalAuthUser` — interface with `id`, `nama`, `role`, `no_whatsapp`, optional `kelas_asuhan`, `title`
- `PortalAuthProvider({ children })` — React context provider; hydrates `user` from `localStorage` key `gbi_baitani_portal_user` on mount
- `usePortalAuth()` — hook returning `PortalAuthContextType`; throws if used outside `PortalAuthProvider`
- Context value (`PortalAuthContextType`): `user`, `isLoadingAuth`, `login(phone, pin)`, `logout()`

## Invariants

- `login` posts `{ no_whatsapp, pin }` to `/api/portal/login` and only accepts `success: true` with a `user` object; the server message is surfaced verbatim on failure.
- The session persisted to `localStorage['gbi_baitani_portal_user']` contains only `id`, `nama`, `role`, `no_whatsapp`, `kelas_asuhan`, `title` — never `pin`, `pin_hash`, or `usersData` content.
- `logout` removes that key.
- `isLoadingAuth` is `true` until the stored session has been read, then `false`.
- `usePortalAuth` must only be called within `PortalAuthProvider`; otherwise it throws.
- No credential, PIN, or member data is hard-coded in this context.

## Side Effects

- Reads and writes browser `localStorage` under key `gbi_baitani_portal_user`.
- One network request per login attempt: `POST /api/portal/login` (server route holds `PORTAL_API_URL` / `PORTAL_API_KEY`).

## Verification

- Run: `npm run lint; npm run build (no test harness)`
