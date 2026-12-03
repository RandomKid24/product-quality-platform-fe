# Who's online and notifications

> **Update 2026-12-03:** the app no longer uses the socket described below. It uses a light timer (`presence/beat/`); see [docs/live-presence.md](docs/live-presence.md). This page is kept for the socket design and the server setup, in case it comes back.

Both use one WebSocket (`/ws/presence/`): a connection that stays open between the app and the server.

```
App  ⇄  one open connection  ⇄  server
```

## Who's online

1. The app connects when you open it.
2. It tells the server which page you are on and whether you are active.
3. The server sends the team list back, and the top bar updates.

| When | What happens |
| --- | --- |
| You change page | The app tells the server |
| You switch to another tab or minimise the window | That tab counts as away straight away |
| No mouse, keyboard or touch for 5 minutes | That tab counts as away |
| You have several tabs open | You are online if any one of them is active |
| Every 25 seconds | The app sends "still here" over the same connection |
| The server hears nothing for 75 seconds | It drops that tab from the list |

## Notifications

1. Something happens, for example someone assigns you a ticket. You get nothing for your own actions, or for kinds you turned off in Profile.
2. The server saves the notification.
3. It sends it over the open connection: the bell updates and a popup shows in the app.
4. If web push is on, it also sends a desktop notification.

The bell loads once when the app opens. Opening a notification or marking it read is a normal API request.

The number beside Notifications in the side menu is not live. It updates when you change page or after some changes. The bell at the top is live.

## If the connection drops

- The app tries again, waiting longer each time, up to 30 seconds.
- Who's online and in-app notifications pause.
- When it reconnects, it asks once for missed notifications.
- Neither feature checks the API on a timer.

## Desktop alerts while the app is open

No keys or server setup. On **Profile**, press **Allow desktop alerts** (the button shows when the server has no push keys), and allow notifications for the browser in your computer's settings.

An alert shows when a new notification arrives and you are in another tab, window or app. Clicking it brings the app forward; the item is in the bell. It needs the app tab open and connected. A sleeping or discarded tab may miss it. To turn it off, block notifications for the site in the browser. Phones may not show these.

## Desktop notifications with the app closed (web push)

They can show on your desktop when the app's tab is closed. This needs all of these:

1. Push keys on the server.
2. HTTPS on the live site (`localhost` works for testing).
3. On each browser: **Profile**, turn on for this browser, then **Allow**.
4. Notifications allowed for the browser in your computer's settings.

| Situation | Desktop notification? |
| --- | --- |
| App open | Yes, as well as the popup in the app |
| Tab closed, browser running | Yes |
| Browser fully quit | Do not count on it. It depends on the browser. The server code sets no keep time for a push, and the library's default is none, so it may never arrive |
| Computer off, asleep or offline | May never arrive, for the same reason |
| Signed out in the app | No. Signing out turns push off for that browser |

A missed desktop notification is still saved and shows in the bell later.

Clicking a desktop notification opens the Notifications page, not the exact item.

iPhone and iPad need extra setup for web push. It has not been set up or tested.

## Server setup

```
npx web-push generate-vapid-keys
```

Set these on the server, then restart it. Keep the private key secret.

```
WEBPUSH_VAPID_PUBLIC_KEY=
WEBPUSH_VAPID_PRIVATE_KEY=
WEBPUSH_VAPID_SUBJECT=mailto:you@example.com
```

The settings read environment variables. Plain `runserver` does **not** read a `.env` file (Docker Compose does, through `env_file`). To use one locally, in the backend folder:

```
set -a; source .env; set +a
venv/bin/python manage.py runserver 8010
```

For the live connection:

- Run Django with an ASGI server (`daphne`).
- The proxy in front must forward `/ws/` with the `Upgrade` header. `vercel.json` does not forward `/ws/`.
- With more than one server process, set `REDIS_URL`.

## Tested

- Who's online: in a local browser, with one person.
- Instant notifications: automated tests only.
- Web push: not tested. It was off on the local backend (no key).
- Live server: not checked.

## Who is online on Vercel (2026-12-02)

Locally it works: the socket reaches Django through the Vite proxy (`/ws/presence/`). On Vercel it cannot: rewrites in `vercel.json` do not carry WebSockets, so `/ws/presence/` there returns the app page.

Fix, outside this repo: serve the socket from the Django host and set `VITE_WS_ORIGIN=wss://<django host>` for the Vercel build. The session cookie must reach that host (a shared parent domain, or the cookie set for it), and its host must be in `DJANGO_ALLOWED_HOSTS` (the socket checks the page's Origin against it). Without `VITE_WS_ORIGIN` the app keeps using its own address. There is still no polling.
