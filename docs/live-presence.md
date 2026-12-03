# Who is online and the bell

How the top bar knows who is here, and how the bell hears about new notifications. This app uses **a light timer**, not a WebSocket. The backend half is in its own repo: `docs/live-presence.md` there.

## What people see

- **Who is online** (top bar): everyone in the company with the app open, as *Online* or *Away*, with a plain line such as "Viewing ticket #4". It never shows ticket titles.
- **The bell**: new notifications appear within about 3 minutes while the tab is open.
- The badge in the panel says **Live** (the last check worked), **Paused** (it failed, and is trying again), **Connecting**, or **Offline** (signed out).

## How it works

```mermaid
sequenceDiagram
    participant T as Browser tab
    participant S as Server
    loop about every 45 s (60 s when hidden or idle)
        T->>S: POST /api/web/v1/presence/beat/ {tab, path, active}
        S-->>T: {users: [...]}
    end
    Note over T,S: Every 3 minutes in view, the bell is asked again
    T->>S: GET /api/web/v1/notifications/?per_page=10
```

The code is `src/layout/usePresence.ts`. The list is drawn by `src/layout/Online.tsx`.

## Before and after

| | Before (WebSocket) | After (timer) |
| --- | --- | --- |
| Connection | One socket per tab, `/ws/presence/` | One small POST per beat |
| Needs from the server | Daphne, nginx `Upgrade` headers, same host as the login cookie | Nothing special. Works on Vercel as it is |
| Online list | At once | Up to about a minute behind |
| New notification | Toast and desktop alert at once | In the bell within 3 minutes, no toast |
| Hidden tab | Stays connected, shown as away | Beats every 60 s, shown as away |
| Server trouble | Retry the socket with a growing wait | Wait doubles each time, up to 5 minutes |
| Signed out | Close code 4401, stop | 401 or 403, stop |
| Load per open tab | One idle connection | About 1.3 requests a minute |

## The rules the timer follows

| Rule | Value | Why |
| --- | --- | --- |
| Tab in use | every 45 s | Fresh, and under the server's 75 s limit |
| Hidden, or no input for 5 min | every 60 s | Stays listed as away at the lowest cost |
| Jitter | ±10% | Tabs do not all beat together |
| Minimum gap | 10 s | Quick page or tab switches cannot flood the server |
| Browser offline | no beats; one when it is back | No wasted requests |
| After a failure | wait doubles, up to 5 min | A struggling server gets room |
| 401, 403 | stop | The person is signed out |
| Same list again | no redraw | Less work in the browser |
| Bell | every 3 min, only in view | New notifications without a socket |

The server forgets a tab after **75 seconds** (`STALE_AFTER` in the backend), so the longest wait (60 s plus 10%) must stay under that.

## What was left out on purpose

- **One beat shared by several tabs.** It cannot know which tab you are looking at, so the activity line would often be wrong.
- **A cheaper "anything new?" call for the bell.** The only count the API has is `badges/`, which does more work, not less. A count-only endpoint would go in `API_REQUESTS.md`.
- **Toasts and desktop alerts for new notifications.** They came from the socket. `src/lib/desktopAlert.ts` is unused until something calls it again.

## Changing it

The numbers are constants at the top of `usePresence.ts`. Tests are in `src/app/batch10.test.tsx` (`who is online`); the test server (`src/test/server.ts`) answers the beat quietly so other tests do not count it.

## Going back to a socket

The backend still serves `/ws/presence/`, and the nginx block for it was added on the live server. To use it again, restore the socket version of `usePresence.ts` from git history (before the commit that added this file) and serve the app from the same host as the API, so the session cookie reaches the socket. See `LIVE_FEATURES.md`.
