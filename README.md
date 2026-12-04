# Games

Browser games from [G-Fro Analytics](https://gfroanalytics.com), published with GitHub Pages from the `main` branch at [games.gfroanalytics.com](https://games.gfroanalytics.com).

## Structure

- `index.html` — games hub. Add another card here when a new game is ready.
- `assets/` — shared styles (`site.css` plus a sheet per page) and the site icon.
- `vertixe/index.html` — landing page for **VertiXe: Escape from the Cube Conspiracy**.
- `vertixe/game/` — the playable HTML5 game, built with Phaser. Floors 1 and 2 are public. The landing page Play button (`#play-vertixe`) links to `game/`.
- `vertixe/docs/story-framework.md` — story and game framework for the people building VertiXe. It includes the ending, so keep those spoilers off the public page.
- `CNAME` — the custom domain (`games.gfroanalytics.com`). Leave this file as it is.

Pages are static HTML, CSS, and JS, with relative links, so they work on GitHub Pages and when opened locally. No build step.
