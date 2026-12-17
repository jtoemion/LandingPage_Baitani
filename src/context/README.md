# context

## Overview

Client-side portal authentication state for the GBI Baitani landing page. Provides a React context (`PortalAuthProvider`) that logs in through the server route `POST /api/portal/login` (WhatsApp number + PIN), hydrates the session through `GET /api/portal/session` using an HttpOnly cookie, and exposes it via `usePortalAuth`. No identity is stored in `localStorage`; there is no demo profile, no role switcher, and no credential data in the client bundle.

## Interface

- `PortalRole` — union type: `'Gembala' | 'Sekretariat' | 'Guru' | 'Jemaat'`
- `PortalAuthUser` — interface with `id`, `nama`, `role`, `no_whatsapp`, optional `kelas_asuhan`, `title`
- `PortalAuthProvider({ children })` — React context provider; hydrates `user` and `familyMembers` via `GET /api/portal/session` on mount
- `usePortalAuth()` — hook returning `PortalAuthContextType`; throws if used outside `PortalAuthProvider`
- Context value (`PortalAuthContextType`): `user`, `isLoadingAuth`, `login(phone, pin)`, `logout()`

## Invariants

- `login` posts `{ no_whatsapp, pin }` to `/api/portal/login` and only accepts `success: true` with a `user` object; the server message is surfaced verbatim on failure.
- The server owns session identity in an HttpOnly cookie; `GET /api/portal/session` returns the authenticated `user` and `familyMembers`. No identity is stored in `localStorage`.
- `logout` posts to `/api/portal/logout`, clears the server cookie, and resets local user and family state.
- `isLoadingAuth` is `true` until the session hydration request finishes, then `false`.
- `usePortalAuth` must only be called within `PortalAuthProvider`; otherwise it throws.
- No credential, PIN, or member data is hard-coded in this context.

## Side Effects

- Sends `GET /api/portal/session` once on provider mount with same-origin credentials and no-store caching; the browser supplies the HttpOnly session cookie, and no identity is read from or written to `localStorage`.
- One network request per login attempt: `POST /api/portal/login` (server route holds `PORTAL_API_URL` / `PORTAL_API_KEY`); logout sends `POST /api/portal/logout`.

## Verification

- Run: `npm run lint; npm run build (no test harness)`
