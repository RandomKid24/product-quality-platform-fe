# Who is online and the bell

Both use one WebSocket, `/ws/presence/`. There is no polling.

- The app sends a ping every 25 seconds, and its page and away state when they change.
- The server sends the online list on every change, and each new notification (bell, toast, desktop alert).
- If the socket drops, the app retries after 1, 2, 4 seconds, up to 30. Close codes 4401 (signed out) and 4403 (no company) stop it.

With `VITE_WS_URL` set (needed on Vercel, for example `wss://<backend>/ws/presence/`) the app connects straight to the backend, using a ticket from `POST presence/ticket/`. Without it, the socket uses the app's own address and the session cookie.

Code: `src/layout/usePresence.ts`. Check a server by hand on `/socket-test`.
