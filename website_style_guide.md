# Website Style Guide

## General Aesthetic
- Keep pages **clean, minimal, and uncluttered**. Let the visuals and typography carry the explanation.
- **Concise prose**: short, direct paragraphs; cut filler, redundant diagrams, and walls of caveats or disclaimers.
- **Frameless widgets**: place interactive plots directly on the page background with no bordered cards, panels, or boxes.
- **Quiet controls and direct labels**: prefer minimal inline text choices and thin sliders over bulky native dropdowns, radio fieldsets, or pill buttons; label curves directly on plots instead of adding separate legends or verbose status text.

## Specific Rules
- At the top of each webpage, do **not** include subtext above the page title with a back button embedded (no breadcrumb/back link above `<h1>`).
- Do **not** use em dashes (`—` or `&mdash;`). Use commas, colons, parentheses, or separate sentences instead.

## Widgets
- Do **not** include caption or helper text that states what is already clearly and obviously shown in the widget itself (or obvious slider/control instructions). Let the visual and interaction speak for themselves.
- Sliders should always start at the left (`min`, usually `0`) on page load; set `autocomplete="off"` and reset slider values on load / `pageshow` so browsers do not restore stale positions.
