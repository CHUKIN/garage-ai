# UI review of driver-facing car apps

This is a short review done by a Claude Code sub-agent from App Store pages, manufacturer articles and Dribbble. The hex values are estimates, not official values.

| App | Theme | Accent | Status / warnings | Layout |
|---|---|---|---|---|
| Tesla | Dark, follows system | Blue | Banner with an icon and a sentence; amber/red used sparingly | Large car render and quick actions |
| Ford (2025) | Dark mode since 2025 | Ford blue | Alerts stacked by priority, most important first | Render, alert card, control grid |
| Volvo | Dark / light / system | Muted blue | Status banner with last-updated time | "At a glance" status |
| Rivian | Dark | Yellow-orange | Status icons along the top; a mascot | Key data "within five seconds" |
| Toyota | Light | Red | Yellow = important, red = act now | Cards |
| BMW / Mercedes | Dark, premium | Blue / silver | Same convention as the dashboard warning lamps | Render and a list |
| Carly (OBD) | Dark | — | Fault codes with a severity rating | Dashboard |

## What the project applies

1. **Dashboard convention:** green/teal = OK, amber = soon, red = now.
2. **Never colour alone:** colour always comes with an icon and a word, because red and green are hard to tell apart for colour-blind users.
3. **Accent stays separate:** the brand accent (coral at the time, indigo since session 2) is kept apart from the critical colour (crimson), so the CTA never looks like an error.
4. **Theme-aware status colours:** status colours are lighter in the dark theme and darker in the light theme, aiming for contrast of at least 4.5:1.
