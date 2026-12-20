# Christmas decoration: Higgsfield pictures + peeking Santa

Date: 2026-12-20 · Branch: `feat/christmas-decoration` · Status: approved

## Why

The current Christmas decoration (commit 368c117) is all drawn in code: a garland
under the header, falling snow and a greeting in the top bar. The owner wants it to
look better, using realistic AI pictures from Higgsfield, plus a Santa Claus.

## Goals

- Realistic pine-and-bauble decorations on the homepage video frame and on the
  "Намерете ни" photo.
- A small Santa that peeks up from the bottom-right corner on every public page,
  waves, then hides.
- Keep the cost low. Spent: 7.5 Higgsfield credits (4 decoration versions, then
  6 Santa versions after the owner asked for more to choose from).

## Non-goals

- No AI video and no edited station photo (options A and C were declined).
- The existing snow, garland, greeting and the admin panel stay as they are
  (owner: "do not remove the old decorations").

## Anti-goals

- Santa must never block a button or link for long, and must be easy to get rid
  of: since he repeats every 20 s (owner's choice), one tap stops him for the visit.
- The pictures must not make the site noticeably slower.

## Approaches considered

| Option | Trade-off | Decision |
|---|---|---|
| A. Edited Christmas photo of the station | 1.5 credits, but replaces a real photo with an AI one | declined |
| **B. Realistic cut-out decorations** | 3 credits; static pictures, so the moving parts stay in code | **picked** |
| C. Christmas hero video | 20–128 credits; AI may get the BG OIL sign wrong | declined |

For Santa there were three places: sitting on the homepage video, at the pump next to
the price board, or **peeking from the bottom corner on every page**. The owner
picked the corner.

## Design

**Pictures (Higgsfield, model picked by `auto` = Nano Banana 3, transparent PNG, 2k)**
- Corner clusters (fir branches, red and gold baubles, red bow, pine cones, warm
  lights), anchored in the top-left corner. Owner picked versions 3 and 4
  (jobs `30f1c47d…` and `0a7394aa…`).
- Santa: owner picked version 5, a 3D-style Santa holding a red fuel nozzle and
  waving (job `143432e9…`), cut off at the bottom edge.
- Trimmed by transparency, converted to WebP and stored in `public/christmas/`:
  `pine-corner-a.webp` (version 3), `pine-corner-b.webp` (version 4),
  `santa-fuel.webp`.
- Chosen by the owner from a mock-up preview with all versions in place.

**Santa (`components/site/christmas/PeekingSanta.tsx`)**
- Shown only during the season (`useChristmasSeason`: 15 Dec – 7 Jan, `?xmas=1/0`).
- Mounted in the public site layout, so it is on every public page and never in admin.
- 2 s after a page opens it slides up from the bottom-right corner, does a small
  wiggle, stays about 6 s, then slides back down. It then comes back every 20 s
  (start to start: 2 s, 22 s, 42 s, …) while the page is open, and the cycle restarts
  on each new page. (Owner change after seeing it: "pop up in every 20 sec".)
- Tapping it hides it at once, and then it stays hidden for the rest of the visit
  (sessionStorage), so it never nags. Smaller on phones.
- Sits above the snow and below the mobile menu.
- Not shown at all when the visitor prefers reduced motion.
- It is a still picture: the whole figure bobs and tilts, the arm does not move.

**Decorations**
- On the homepage video frame: version 3 on the top-left corner and version 4,
  mirrored, on the top-right corner (top corners, so the baubles hang down).
- On the "Намерете ни" photo: version 4 on its top-left corner. The photo frame
  clips its content, so the cluster sits in a wrapper next to it.
- Rendered only during the season, `pointer-events: none`, `aria-hidden`, lazy-loaded.

## Left to the builder

- Exact sizes, offsets and z-index of each piece, checked on desktop and phone.
