# Portal Login

## Overview

Portal authentication route at `/portal/login`. Client component for WhatsApp + PIN login; the credentials are verified by the server route `POST /api/portal/login`, never in the browser.

## Interface
- `PortalLoginPage` (`page.tsx`) — default export for `/portal/login` route
- `usePortalAuth` — `user`, `isLoadingAuth`, `login(whatsapp, pin)`, `logout`
- Handlers: `handleLoginSubmit(e)`, `promptResetPin()`
- Local state: `whatsapp`, `pin`, `showPin`, `rememberMe`, `isLoading`, `errorMessage`

## Invariants
- Authenticated users are redirected to `/portal` via `router.replace` once `isLoadingAuth` is `false`.
- PIN input is constrained to 6 digits, numeric pattern `[0-9]{6}`, format `DDMMYY`.
- The server message (`message`) is displayed as-is; there is no client-side PIN acceptance path.
- PIN reset builds a `wa.me` URL with an encoded message; it does not reset credentials directly.
- No quick-access / demo role buttons exist on this page.

## Side Effects
- Client navigation: `router.replace('/portal')` on success, `router.push('/portal')` after login.
- `window.open` WhatsApp deep link for PIN reset.
- `setTimeout` delay (500 ms) before navigation.

## Verification
- Run: `npm run lint; npm run build (no test harness)`
