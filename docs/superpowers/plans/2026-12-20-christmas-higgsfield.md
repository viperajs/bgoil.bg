# Christmas Higgsfield Decorations Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the owner's chosen Higgsfield pictures to the public site: two pine-corner clusters on the homepage video frame, one on the "Намерете ни" photo, and a Santa with a fuel nozzle who peeks up from the bottom-right corner on every public page.

**Architecture:** Two small client components in `components/site/christmas/`, both gated by the existing `useChristmasSeason()` hook, so nothing renders on the server or outside the season. Styles go in the existing `app/(site)/christmas.css`. Pictures are static WebP files in `public/christmas/`.

**Tech Stack:** Next.js (app router), React client components, plain CSS, `sharp` (already in `node_modules`) for the one-off image conversion.

**Spec:** `docs/superpowers/specs/2026-12-20-christmas-higgsfield-design.md`

## Global Constraints

- Keep the existing garland, snow, greeting and admin panel exactly as they are.
- Everything new renders only when `useChristmasSeason()` is true (15 Dec – 7 Jan; `?xmas=1` / `?xmas=0` force it).
- Decorations: `pointer-events: none`, `aria-hidden="true"`, `alt=""`, `loading="lazy"`.
- Santa: not shown when `prefers-reduced-motion: reduce`; above the snow (`z-index: 45`), below the mobile menu (`z-index: 60`).
- Pictures under `public/` are served `Cache-Control: immutable, 1 year` (`next.config.mjs`): a replaced picture must get a new file name.
- `next build` ignores type errors (`ignoreBuildErrors: true`), so run `npx tsc --noEmit` separately. There is no test runner and no ESLint config; verification is type check + production build + screenshots.
- Preview on a production build on a fresh port, never the dev server (the browser caches dev CSS as immutable).
- Commit only when the owner asks.

## Review Focus

- Tapping Santa: he leaves at once and does not come back on later pages in the same tab (sessionStorage `xm-santa-off`). Checked in Task 3, step 4.
- Navigating between pages inside the site: Santa pops up again on the new page (unless tapped away), and a pending timer from the old page never fires late. Checked in Task 3, step 4.
- Phone width (390 px): Santa is smaller, corner clusters don't cover the price board or overflow the screen sideways. Checked in Task 4.
- Outside the season (`?xmas=0`): no new element in the page, and the "Намерете ни" layout is unchanged. Checked in Task 4.
- Mobile menu open while Santa is up: the menu covers Santa. Checked in Task 4.

---

### Task 1: Picture files

**Files:**
- Create: `public/christmas/pine-corner-a.webp` (from version 3: `…/scratchpad/hf-xmas/deco-2.png`)
- Create: `public/christmas/pine-corner-b.webp` (from version 4: `…/scratchpad/hf-xmas/deco-3.png`)
- Create: `public/christmas/santa-fuel.webp` (from version 5: `…/scratchpad/hf-xmas/santa-5.png`)

(`…/scratchpad` = `/private/tmp/claude-501/s/243427528214/scratchpad`. If it was cleared, re-download from the Higgsfield jobs `30f1c47d-6499-45ac-889d-130999c2b602`, `0a7394aa-a8cf-4daf-a39f-8fa286ffff9a`, `143432e9-16ab-4978-b371-a3f0856007b2`.)

**Interfaces:**
- Produces: the three URLs `/christmas/pine-corner-a.webp`, `/christmas/pine-corner-b.webp`, `/christmas/santa-fuel.webp`.

- [ ] **Step 1: Convert with a one-off sharp script kept in the scratchpad (not in the repo).** Trim by alpha > 12 (as `scratchpad/scripts/alphatrim.js` does). Pine corners: width 600 px. Santa: height 440 px. WebP quality 82, alphaQuality 90, effort 6.
- [ ] **Step 2: Check the output.** Run `file public/christmas/*.webp && ls -l public/christmas`. Expected: 3 WebP files with alpha, pine corners 600 px wide, Santa 440 px tall, each under 120 KB.

### Task 2: Pine corners on the video frame and the station photo

**Files:**
- Create: `components/site/christmas/PineCorner.tsx`
- Modify: `components/Hero.tsx` (inside `.s-hero__media`, before `.s-hero__video`)
- Modify: `app/(site)/page.tsx` (wrap the `.s-find__photo` div)
- Modify: `app/(site)/christmas.css` (new "Елхови ъгли" block)

**Interfaces:**
- Produces: `export default function PineCorner(props: { pic: "a" | "b"; corner: "tl" | "tr" }): JSX.Element | null`. It renders `<img className={"xm-corner xm-corner--" + corner} src={"/christmas/pine-corner-" + pic + ".webp"} …>` when the season is on, otherwise `null`.

- [ ] **Step 1: Write `PineCorner.tsx`** (`"use client"`, Bulgarian comment like the sibling files). Give the `<img>` `width={600} height={450}` (matches the 4:3 file, avoids layout shift).
- [ ] **Step 2: Hero.** Add `<PineCorner pic="a" corner="tl" />` and `<PineCorner pic="b" corner="tr" />` as the first children of `.s-hero__media`.
- [ ] **Step 3: "Намерете ни".** Wrap the existing `.s-find__photo` div (keep its `data-rv` and inline style on it) in `<div className="xm-photo">`. Put `<PineCorner pic="b" corner="tl" />` inside the wrapper, before the photo.
- [ ] **Step 4: CSS.** `.xm-photo { position: relative; }` (always on, harmless). `.xm-corner`: absolute, `z-index: 3`, `pointer-events: none`, `height: auto`, `drop-shadow(0 6px 8px rgba(40, 0, 6, 0.28))`, `xm-in` entrance animation. Values from the approved preview: in `.s-hero__media` → `width: 42%; top: -9%`, `--tl { left: -7% }`, `--tr { right: -7%; transform: scaleX(-1) }`. In `.xm-photo` → `width: 46%; top: -8%; left: -9%`. Make sure `xm-in` doesn't wipe the `scaleX(-1)` (put the mirror on the element and animate opacity only, or use a separate keyframe).
- [ ] **Step 5: Type check.** Run `npx tsc --noEmit`. Expected: no new errors in the touched files.

### Task 3: Peeking Santa

**Files:**
- Create: `components/site/christmas/PeekingSanta.tsx`
- Modify: `app/(site)/layout.tsx` (render `<PeekingSanta />` right after `<Snowfall />`)
- Modify: `app/(site)/christmas.css` (new "Дядо Коледа" block)

**Interfaces:**
- Consumes: `useChristmasSeason()` from `./useChristmasSeason`, `usePathname()` from `next/navigation`, `/christmas/santa-fuel.webp` (Task 1).
- Produces: `export default function PeekingSanta(): JSX.Element | null`.

- [ ] **Step 1: Write `PeekingSanta.tsx`.** State `phase: "down" | "up" | "bye"`. An effect keyed on `[on, pathname]`: reset to `"down"`; return early if not `on`, if `matchMedia("(prefers-reduced-motion: reduce)").matches`, or if `sessionStorage.getItem("xm-santa-off") === "1"` (wrap sessionStorage in try/catch: private mode can throw). Otherwise `setTimeout(() => setPhase("up"), 2000)`, cleared in the effect cleanup. `onAnimationEnd` → `"down"`. Click → `"bye"` + `sessionStorage.setItem("xm-santa-off", "1")`. Render `null` when not `on`. Markup: `<div className="xm-santa" data-phase={phase} aria-hidden="true"><img src="/christmas/santa-fuel.webp" alt="" width={571} height={440} draggable={false} onClick=… onAnimationEnd=… /></div>`. Use the real width/height of the Task 1 file.
- [ ] **Step 2: CSS.** `.xm-santa`: `position: fixed; right: 22px; bottom: 0; z-index: 55; pointer-events: none; transform: translateY(110%)`. Image `height: 200px; width: auto`, `transform-origin: 50% 100%`, soft drop shadow `0 -4px 14px rgba(19, 19, 22, 0.18)`. `[data-phase="up"] img`: `pointer-events: auto; cursor: pointer; animation: xm-peek 7s var(--ease) both`, using the preview's keyframes (up by 11–14%, wiggle −5° / 4° / −3° to 34%, small bob at 55%, back down 86→100%). `[data-phase="bye"] img`: `animation: xm-santa-bye 0.45s ease-in both`. Animate the `img`, not the wrapper, so the click target moves with him. `@media (max-width: 640px)`: `right: 10px`, image `height: 120px`. Add `.xm-santa` to the existing reduced-motion block as `display: none`.
- [ ] **Step 3: Type check.** Run `npx tsc --noEmit`. Expected: no new errors.
- [ ] **Step 4: Behaviour check** (production server from Task 4, real Chrome): open `/?xmas=1` → Santa rises after ~2 s, wiggles, leaves by ~9 s. Click a nav link → he rises again on the new page. Click him → he drops at once. Open another page → he does not come back. New tab → he comes back.

### Task 4: Build and look at it

- [ ] **Step 1: Build.** Run `npm run build`. Expected: build succeeds.
- [ ] **Step 2: Serve on a fresh port.** Run `npx next start -p 3217` in the background.
- [ ] **Step 3: Screenshots** at 1400×1000 and 390×844 of `/?xmas=1`, plus the "Намерете ни" section. Expected: clusters on both top corners of the video frame and on the photo's top-left corner, price board not covered, no sideways scroll on the phone, old garland/snow/greeting still there. Open the mobile menu while Santa is up: the menu covers him.
- [ ] **Step 4: Out of season.** `/?xmas=0`: no `.xm-corner` or `.xm-santa` in the page, "Намерете ни" looks like before.
- [ ] **Step 5: Stop the server** (by its own process id) and show the owner the screenshots. Ask before committing.
