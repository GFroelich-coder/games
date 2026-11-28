# VertiXe game

This folder is the mount point for the playable game.

The game will be HTML5, built with Phaser, and dropped in here when it is ready. Expected entry file: `index.html`.

On the landing page, `#play-vertixe` is disabled and labeled **Coming soon**. It carries `data-game-src="game/index.html"`. To hook the game up:

1. Add the Phaser build to this folder so `index.html` boots the game.
2. Remove `disabled` from `#play-vertixe` in `../index.html`.
3. On click, send the player to `game/index.html`.

Story and systems notes for builders live in `../docs/story-framework.md`. That file includes the ending. Keep those spoilers off the public landing page.
