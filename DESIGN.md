# Design

How this app looks and why. Read it before building or changing a screen. Components and their
rules are in `AGENTS.md`; this file says how they are put together here.

Not to be confused with the backend's `design.md` (PDF documents). The backend's
`design-system.md` describes the old website: take roles, product access and ticket keys from it,
not the layout.

## What it is

A work tool a team keeps open all day. Calm, dense enough to scan, one accent colour. The content
is the loudest thing on a screen.

## Colour

Tokens live in `src/index.css`. Light values come from the CRM, dark from befui. Never type a
colour into a component.

| Token | Means |
|---|---|
| `primary`, `primary-soft` | the one accent: main action, links, focus, the current item |
| `success` | done, met, paid, working |
| `warning` (orange) | due soon, low, needs a look |
| `destructive` | overdue, failed, delete |
| `info` | neutral news |
| `muted`, `secondary` | quiet fills, tracks, hover |

- No yellow or amber. No gradients.
- Colour never carries a fact alone: put words beside it.
- Text must reach 4.5:1 in light and dark. Small text on `bg-primary-soft` uses `text-foreground`.
- One exception: the greeting banner on Home (`src/home/hero.css`), which copies the old website
  because the user asked for it.

## Type

- **Onest** (`@fontsource-variable/onest`) for text and headings. It has the rupee sign.
- **JetBrains Mono** for ticket keys, API keys and code.
- Both are bundled with the app, so no font is fetched from another site.

| Use | Classes |
|---|---|
| Page title | `text-2xl font-semibold tracking-tight` |
| Card title | `text-base font-semibold` |
| Body | `text-sm` |
| Second line, hints | `text-sm` or `text-xs text-muted-foreground` |
| Big figure | `text-2xl font-semibold` |

Weights are 400, 500 and 600. Sentence case everywhere. Numbers in lists and tables use
`tabular-nums`. A figure standing alone does not: Onest's equal-width 1 leaves a gap in "11".

## List pages

1. befui's `PageHeader` (`ui/app-shell`): the name, the counts under it, the main action on the right. No icon beside the title; a main action never gets a row of its own. A page with sub-pages puts `SubNav` (befui `stretch-nav`) under it.
2. One toolbar (`FilterBar`) straight on the page: search shaped like the top row's search, befui's `filter-bar` chips with "Add filter", then sort on the right. Date boxes sit in a second row.
3. The list on its own panel, then the pager. A chart with nothing in it says "None"; do not draw a flat line.

Big figures do not use tabular figures (in this font "11" reads as "1 1"); table columns do.

## Layout

- The shell is befui's floating shell: sidebar, top bar with search in the middle, then the page.
- **Pages start at the left and use the whole width.** Do not wrap a page in `mx-auto max-w-*`.
- A form or a page of one column of settings keeps a readable width (`max-w-xl` to `max-w-2xl`), still on the left. A settings page with a form and a status side by side uses `lg:grid-cols-[minmax(0,28rem)_minmax(0,1fr)]` (Email settings).
- Only the sign-in screen, "create a company" and the client quote (it is a sheet of paper) are centred.
- A wide table or board scrolls inside its own box. The page never scrolls sideways.
- Grids use `grid-cols-1` as the base so long content cannot widen a column. Long text in a flex row needs `min-w-0` on the text, or it spills out of its box.

### Spacing (4px grid)

| Where | Value |
| --- | --- |
| Between panels and cards | `gap-4` |
| Inside a panel | `p-4`, and `p-5` from the `nav` width up |
| Inside a panel, between its parts | `gap-3` (a form: `gap-4`) |
| Between a label and its box | `gap-1.5` |
| Between rows of a list | `py-2.5` to `py-3`; rows in a bordered list use `p-4` |
| Page title to content | `mb-4` on `PageHeader` |
| Icon and its words | `gap-2` |
| Touch screens | controls are 44px tall (`pointer-coarse:h-11`) |

Every page: `PageHeader`, then content. Never a bare `h1`. Check for typos in class names: a missing space silently drops both classes.

### Anatomy of a panel

Title row (icon tile, title, one link or action on the right), then content, then at most one quiet line. One panel does one job. A panel with nothing to show is one slim line with the next step (a button), not a tall empty box.

### Forms in a card

A card that holds a form must not grow when it is used. Keep the form to two short rows (the box, then the options with the main button on the same line), put labels on screen readers only when the box says what it is, and let the list below scroll (`max-h-56 overflow-y-auto`). Growing one card pushes the cards beside it.

Check every screen at 360, 768, 1440 and 1920px, in light and dark, and with the keyboard.

## Surfaces and shape

- Page `bg-background`; content sits on `glass` panels (solid) or `card`.
- Lists inside a panel sit on `rounded-lg border bg-card`.
- Radius: controls 8px, panels and cards 12 to 16px. Hairline borders, small shadows.
- Do not put a card in a card in a card.

## Home

In reading order:

1. Greeting banner with the main actions.
2. The Today card (check in or out, hours, DSR, the shift on the real clock; `src/attendance/Today.tsx`), then my open tickets and errors this week (`stat-card`). Punch stays at the top: the user's choice, for speed.
3. Things that need a person next: Approvals (owners and admins) and Team today, then My tickets and To-dos.
4. Then the DSR, This week, Leave, Company and Recent activity. Error pulse is last.

One grid for all the cards: one column on a phone, two from 768px, three from 1280px. The order on screen is the order in the code, so the keyboard follows it. Cards in a row are the same height (the card fills its cell). A long list scrolls inside its card; a card never grows with what is typed into it.

An empty Approvals card is one slim line across the row. An empty DSR says "Not submitted yet" and offers the button.

## Home widgets

Home is a grid of widgets the person arranges: Customize, then drag or use the arrows, remove, or add back. Widgets are one column wide, except This week and Company (two on a wide screen). Prefer a chart, ring or bar to a sentence; a widget has no paragraph of text.

The default order is in `WIDGETS` (`src/home/layout.ts`). When it changes, raise `VERSION` there so a saved order from before gives way once (hidden widgets stay hidden).

Tried and dropped (2026-12-02): auto-filling row spans, masonry columns and a bento grid with fixed tile sizes. Each looked wrong on real data, because card heights differ a lot. Do not try them again without real screenshots.

## Cards, rows and figures

- A dashboard card has an icon in a soft tile, a title, and one link or fact on the right
  (`Card` in `src/home/parts.tsx`).
- A figure gets context: what it is out of, how it changed, or a small ring or line. No flat
  chart when every value is zero.
- A row about a person starts with an `avatar`. A ticket row shows key, priority, title and
  status or due date.
- Show only what the server sends. Never work out pay, lateness or money here.

## Icons

befui's set only (`@/components/ui/icons`). 16px in buttons and card titles. Every text button
starts with an icon; every icon-only button has an `aria-label`. No emoji.

## Tooltips

befui's `tooltip`: a small dark label (`bg-foreground text-background`), 6px from the button.

- `Button` with an icon size adds it by itself from `aria-label`. Write a good label and nothing else.
- A plain `<button>` with only an icon is wrapped by hand: `<Tooltip content="Copy">`.
- The folded sidebar shows each name to the right.
- No `title=` on controls: it is slow and the keyboard never sees it.
- Touch screens show no tooltips, so nothing a person must know lives only in one.

## States

Every list has loading (a skeleton shaped like the content), empty (`empty-state` with the next
action) and error (`error-state` with "Try again"). A button that is saving is off and shows a
spinner.

## Words

Plain and short. Dates like `14 Oct 2026`. Money exactly as the server sends it. Say "1 day",
not "1 days". Show the server's `message` when it refuses something.

## Motion

Only to show cause and effect. Everything stops with reduced motion.
