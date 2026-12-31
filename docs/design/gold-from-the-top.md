# Gold from the top

> **Parked, 31 December 2026.** Finished and checked, but the owner prefers the live design for now.
> Kept on `feat/gold-top` in case we come back to it. Not merged, not live.

The look of the whole app, built 2026-12-31 on `feat/gold-top`: Home, Standings and Stats first, then every other page.
It changes how pages look and move. Routes, data and saved information are the same.

## The idea

The old look put everything in outlined, shaded boxes with gradient buttons and small gold capitals, so nothing stood
out and it read as a template. Now each page has **one sheet of gold** coming down from the top, holding the one thing the
page is about. Everything else is plain rows on black.

| Page | What the gold holds | Shape of its edge |
| --- | --- | --- |
| Home | The live game's money, or who won last time | A flat table edge with the players' chips on it |
| Standings | Your place and how far off you are | The podium: three steps cut into the gold |
| Stats | Your lifetime profit | Your profit line, with your chip on it |
| Sessions | Nights played and money put in | The last eight nights as steps: taller step, bigger pot, winner on top |
| Live game, one-off live | Money on the table | Table edge with everyone still seated |
| Start a live game | The pot so far | Table edge; chips land as people are picked |
| New session, Cash out, Settle up | The running total and whether it balances | Table edge with the players |
| Recap | Who won and how much | Chips land last place first, the winner last |
| Players, Members | The title and a count | Table edge with the players |
| Invites | Your newest code, ready to share | Plain |
| Calculator, One-off games | The title and main buttons | Plain |
| Sign-in, welcome, joining, 404 | The heading, and the step you're on | Plain; the black sheet slides up |
| Landing, About, Privacy, public calculators | The headline | Plain |
| Admin (local only) | The totals | Plain |

## Rules

1. One gold sheet per page. If two things want it, one of them is a row.
2. The gold ends in a crisp edge. Never fade it to black: the middle turns brown.
3. No boxes, outlines or shadows around content below it. Space and type do the grouping.
4. Text on gold is ink. Green and red amounts only go on black, where they can be read.
5. Main buttons on gold are ink (`variant="ink"`); the second choice is `inkQuiet`.
6. Titles are Fraunces. Big money is Inter Bold.
7. No small gold capitals above headings.

## The dollar figure

It looked odd because it was set in Fraunces, a display serif: strokes go from thick to thin and the `$` sits tight
against the first digit. Big money is now Inter Bold with even-width digits.

- Headline money has commas, and cents only when there are some: `$700`, `+$30,135.75` (`src/lib/gold/money.ts`).
- Money in rows keeps two decimals so columns line up, and now has commas too: `+$12,665.75`. This is the shared
  formatter (`src/lib/settlement/format.ts`), so **commas now appear across the whole app**, not just these pages.

## Before and after

Left is the live app, right is this branch. All names and amounts are made up.

**Home, game running**
![Home with a live game, before and after](gold/home-live-before-after.webp)

**Home, no game running**
![Home with the last game, before and after](gold/home-last-before-after.webp)

**Standings**
![Standings, before and after](gold/standings-before-after.webp)

**Stats**
![Stats, before and after](gold/stats-before-after.webp)

**Sessions, Live game, Start a live game, New session** (top: before, bottom: after)
![Game pages, before and after](gold/games-before-after.webp)

**Players, Members, Invites, Calculator**
![People and tools, before and after](gold/people-before-after.webp)

**Landing, sign-in, settlement calculator, page not found**
![Pages outside the app, before and after](gold/outside-before-after.webp)

**After only:** recap (top and bottom), an open session, menu, head to head; one-off live, settle up, a saved one-off,
adding a player, cashing out
![More screens](gold/more-screens.webp)

**After only:** first run
![Welcome and setup](gold/first-run.webp)

## Motion

Frames taken during each move, left to right.

**Opening the app:** the gold comes down, the pot counts up, the chips drop onto the edge and dent it.
![Opening the app](gold/motion-opening.webp)

**Home to Standings:** the edge folds into the podium. Chips that are on both pages roll to their step.
![Home to Standings](gold/motion-standings.webp)

**Standings to Stats:** your chip draws your profit line as it rides along it, and the figure counts with it.
![Standings to Stats](gold/motion-stats.webp)

On Stats you can then drag along the line to see any past game. It also works with the arrow keys.
The animations play with Reduce Motion on, which is the owner's standing choice.

## Other cases

Losing overall, large amounts, dragging the line, another month, an empty week, a new homegame, an unclaimed player, a
phone with a notch:
![Eight other cases](gold/edge-cases.webp)

A narrow phone (360 wide):
![Narrow phone](gold/narrow-360.webp)

![Other pages on a narrow phone](gold/all-narrow-360.webp)

Desktop:
![Desktop](gold/desktop.webp)
![Other pages on desktop](gold/all-desktop.webp)

## How it works

- `GoldStage` (`src/components/gold/`) sits once in `MainLayout`, inside the scroll area, so it scrolls with the page and
  survives page changes.
- A page calls `useGoldScene(key, build, deps)`. `build` measures the page and returns where the gold ends and where chips
  sit. A new `key` animates to the new shape; the same `key` just lines it up again.
- `GoldEngine` (`src/lib/gold/engine.ts`) moves the edge and chips directly on the page, and stops when nothing moves.
- `shapes.ts` has the edge shapes. `StatsHero` is the draggable line.
- The header draws the same two lights as the page, so the two read as one sheet. The strip behind a phone's clock stays
  black because the clock is white.

- `GoldPage` and `GoldHeader` cover the usual case: a title, an optional row of chips, and anything else on the gold.
- `hopChip(id)` makes a player's chip jump, for example on a rebuy.
- Pages outside the app have no `GoldStage`. They use `GoldSheet` followed by `.black-sheet`; public pages use `PublicPage`.
- `.on-black` turns a black panel on the gold back to the normal dark colours.

For a new page, start with `GoldPage` and `GoldHeader`. Call `useGoldScene` yourself only if the edge needs its own shape.

## What was checked

Run on the finished code, with made-up data and the database replaced by a stand-in. Nothing touched live data.

| Check | Result |
| --- | --- |
| Types, lint, production build | Clean |
| Automated tests | 686 of 686 pass |
| 63 app screens each on Safari's engine (390 wide), Chrome (360) and desktop (1440) | 189 of 189: no errors, nothing wider than the screen or cut off at its edge |
| Public and sign-in pages, phone and desktop | 19 of 19 (Safari's engine) |
| Buttons, chips, time frames, menu, homegame switch, settle-up ticks, fast tab changes | 14 of 14 (Safari's engine) |
| Moves between Home, Standings and Stats | No slow frames; longest gap 28 ms (Safari's engine on a Mac) |
| The earlier screen-by-screen run, phone and desktop | 42 of 42 load without errors |

Found and fixed along the way:

- Chips could stay invisible after leaving a time frame and coming straight back.
- A faint line between the header and the page on phones with a notch.
- Large amounts broke onto two lines on narrow phones.
- In host setup, the "Who plays?" rows ran off the right edge of the phone.
- On the Players page, "This is me" squeezed names down to a letter on narrow phones. It now sits under the name.
- The save button on Settle up ran past the edge at 360 wide.
- Long page titles were cut off. They now take two lines.

## Not done

- **Not tried on a real iPhone.** Safari's engine on a Mac is close, not the same, especially for smoothness.
- `/badge-preview`, an old internal page nothing links to, only picks up the new header and tab bar.
- `app-screenshot.png`, `hero-bg.webp`, `features-bg.webp` and `cta-bg.webp` in `public/landing/` are no longer used by the
  landing page. They have been left in place.
- On Stats, a member who hasn't claimed a player can see a tip that repeats the headline. The live app does this too.
