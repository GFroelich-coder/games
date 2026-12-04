# Froelich Education

Kids' learning games on the [G-Fro Games](https://games.gfroanalytics.com) hub. The landing page is `gfro-ed/index.html`. The hub card on the site root links here.

## Add a game

1. Put the game in its own folder under `gfro-ed/`, next to `hen-fish-harbor/`. Players open that folder's `index.html`.
2. If the game is a static export, build it with base path `/gfro-ed/<folder-name>/` (Hen-Fish Harbor is already exported that way). Copy the export in as-is. Do not rebuild or edit `hen-fish-harbor/`.
3. Save the card image in `gfro-ed/assets/`.
4. Add another `<li>` inside the shelf list in `gfro-ed/index.html`:

```html
<li>
  <article class="game-card">
    <img class="ed-card-art" src="assets/your-card.png" width="512" height="512" alt="Short description of the picture">
    <span class="badge">Subject</span>
    <h2>Game title</h2>
    <p class="card-copy">One or two sentences about who it is for and what you practice.</p>
    <a class="hub-play" href="your-folder/">Play now</a>
  </article>
</li>
```

Styles live in `assets/site.css`, `assets/hub.css`, and `assets/gfro-ed.css`. Reuse those classes so the new card matches the shelf.

GitHub Pages skips folders whose names start with `_` unless the repo root has a `.nojekyll` file. That file is already there, so an export that includes `_next` will be served.
