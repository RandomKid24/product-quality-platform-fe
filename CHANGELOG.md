# Changelog

Changes to the new web app. One version for each day: something new raises the middle number, only fixes raise the last.

## [1.9.0] - 2026-12-29

### New
- Several costs in one team trip: choose Team trip when adding an expense, list each cost and what it was for, and the total is worked out for you. It is saved as one expense, which shows every cost when you open it and can be edited row by row.
- Expenses can be sorted by date, newest first or oldest first. Needs backend 2.4.0.

### Better
- Who is online shows a check-in or check-out at once. Needs backend 2.4.0.
- A company holiday is a paid day off: Home and Attendance show it as a day off, with no Punch in button. If you had already checked in, you can still check out. Needs backend 2.3.0.
- Who is online and new notifications arrive at once over a live connection again, instead of on a timer.

## [1.8.1] - 2026-12-03

### Better
- Who is online and the bell now refresh on a light timer instead of a live connection, so they work on every address. The list can be up to a minute behind, and new notifications reach the bell within 3 minutes (no pop-up). A tab you are not using checks less often, a busy server is given more room, and signing out stops it.
- New guide, `docs/live-presence.md`, and a refreshed backend README.

## [1.8.0] - 2026-12-02

### New
- Reminders (in My work): repeat every day, weekday, week or month, for yourself or for teammates you pick. They arrive in notifications, and you can switch one off, edit it or leave one someone added you to.
- After a check-out by mistake you choose: "I am still working" (your check-out is removed once approved) or "I left, set the real time".

### Better
- Reminders is in the main menu (under Notifications) and Home has a Reminders card with your next ones. The DSR card is bigger, says how you are doing (On track, Keep going, Behind, Not submitted yet) and has a button to write or add to today's DSR.
- The To-dos card is compact (one box, then priority, day and Add on one line) and no longer grows as you add to-dos, so the cards beside it stay put.
- Email settings has its own header and a two-column layout: the mailbox on the left, sending numbers and recent mail on the right. A broken class name that squeezed the page is fixed.
- The Daily status report starts with "What did you work on?". The "From your tickets" box is gone, so the page is just the form, how much you logged, and your entries.
- Who is online says plainly when live updates are paused, with a Reload button.
- Home keeps its original grid, and cards in the same row are the same height so the edges line up.
- The page old addresses show (served by the backend) is light, with a small browser window that strikes out the old address, types the new one and fades the new CRM in.

### Fixed
- On Home, Approvals and Team today sit right under the top row (the new order applies even if you had saved your own; hidden widgets stay hidden), and Approvals is one slim line when nothing is waiting. Before, Team today and Approvals came before the DSR, and Error pulse is last. DSR says "Not submitted yet" with a button to write it, Approvals shows shortcuts when nothing waits, and Company adds who is in, late, on leave and not in yet.
- Long error titles on Home stay inside their box.
- Who is online can use a separate socket address on the live site (see `LIVE_FEATURES.md`).

## [1.7.1] - 2026-12-02

### Better
- The sign-in pass is fixed in place again. The swing and drag did not feel right, so it is gone.

## [1.7.0] - 2026-12-02

### New
- The entry pass on the sign-in page can be grabbed and swung. It hangs from its strap and swings back on its own.
- After you check out, a "Checked out by mistake?" button opens a correction request for today with the reason filled in.

## [1.6.0] - 2026-12-02

### New
- Customize Home. Drag widgets to move them, use the arrows, remove the ones you do not want and add them back. Each person's layout is kept in this browser.
- A DSR ring on Home shows today's DSR hours at a glance.

### Better
- Home uses charts instead of text: rings for leave, a line and bars for errors, and a donut for the team.
- Fixed a leave calendar test that depended on today's date.

## [1.5.1] - 2026-12-02

### Better
- The Install now button is always in the install popup. If the browser does not open its install box, the popup says so and shows the steps for your browser.

## [1.5.0] - 2026-12-02

### New
- Install the CRM as an app. An Install app button sits at the bottom of the sidebar and in the account menu. It opens a popup with an Install now button, or the steps for your browser when the browser does not offer install.
- The app now has a name, icons and a theme colour, so it opens in its own window once installed.

### Better
- The old website address now shows a page that points to the new CRM. The server only answers the app.

## [1.4.0] - 2026-12-01

### New
- Punch in and out right on Home. The first card looks like a time-clock slip: your IN and OUT times, hours worked today, your DSR hours and the time now.
- A green DONE stamp lands when you punch out.

### Better
- The Attendance page uses the same slip.
- The note for a punch is behind a small Note button.

## [1.3.0] - 2026-11-30

### New
- Checking out asks first, then shows your hours and check-out time.
- Adding an expense is a popup on the list, and the amount gets commas as you type.
- New date and time pickers on every form and filter.
- Who is online has a new list with Online and Away.
- New notifications arrive straight away, with a popup in the app.
- Optional desktop alerts while the app is open but you are looking elsewhere. No push keys needed.
- Version numbers in What's new start at 1.0.0, with one entry for each day.

### Better
- Who is online and notifications use only the live connection, with no checking on a timer.
- When the server cannot be reached, a clearer screen tries again by itself.
- A full screen for people who are not part of a company yet.
- My attendance says when there are no corrections, with a button to ask for one.
- What's new has no filter buttons and opens in a wider popup.
- Bigger tap areas on phones and tablets.
- New README.
- Setup for hosting on Vercel (not tested live; it does not forward the live connection).

### Fixed
- Opening the app now goes to Home instead of Tickets.
- No empty space below pages.
- Page buttons wrap instead of running off the screen.

## [1.2.0] - 2026-11-28

### New
- A clearer Home dashboard, with a greeting that talks about your day.
- Page headers, filter chips and tabs on list pages.
- Tooltips on icon buttons and the folded menu.
- What's new in the sidebar.

### Better
- A new font, and pages use the whole width.
- The same time format everywhere.

## [1.1.0] - 2026-11-27

### New
- Reports, products, projects, Home, search, notifications, DSR, leave, expenses, attendance, payroll, servers and platform screens.
- One kind of board for tickets, projects and leads.
- A grouped menu with counts, and Mark as read.
- Buttons and pages follow your permissions.
- API help and SDK guide pages.

### Fixed
- Easier to read colours in light and dark mode.
- Focus returns after a popup closes.

## [1.0.0] - 2026-11-26

### New
- First version: sign in and company switching.
- Tickets with list and board, errors, to-dos, profile, surveys, automation, leads, cost estimates and team.
