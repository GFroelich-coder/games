# Games

Browser games from [G-Fro Analytics](https://gfroanalytics.com), published with GitHub Pages from the `main` branch at [games.gfroanalytics.com](https://games.gfroanalytics.com).

## Structure

- `index.html` — games hub. Add another card here when a new game or section is ready.
- `assets/` — shared styles (`site.css` plus a sheet per page) and the site icon.
- `vertixe/index.html` — landing page for **VertiXe: Escape from the Cube Conspiracy**.
- `vertixe/game/` — the playable HTML5 game, built with Phaser. Floors 1 through 4 are public. The landing page Play button (`#play-vertixe`) links to `game/`.
- `vertixe/docs/story-framework.md` — story and game framework for the people building VertiXe. It includes the ending, so keep those spoilers off the public page.
- `gfro-ed/index.html` — **Froelich Education**, a shelf of kids' learning games. See `gfro-ed/README.md` to add a game.
- `gfro-ed/hen-fish-harbor/` — Hen-Fish Harbor, a prebuilt static export. Leave that folder as it was exported.
- `CNAME` — the custom domain (`games.gfroanalytics.com`). Leave this file as it is.
- `.nojekyll` — tells GitHub Pages to serve folders such as `_next` instead of letting Jekyll skip names that start with `_`.

Pages are static HTML, CSS, and JS, with relative links, so they work on GitHub Pages and when opened locally. No build step.
