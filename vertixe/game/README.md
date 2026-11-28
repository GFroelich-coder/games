# VertiXe game

Entry file: `index.html`. This step is a movement test: VertiXe can run, fall, and jump on a small lab level. No enemies, health, or weapons yet.

The landing page Play button stays disabled. Leave `#play-vertixe` alone until the game is ready to be public.

## Try it locally

From the repo root:

```
python3 -m http.server 8080
```

Open `http://localhost:8080/vertixe/game/`.

Arrow keys or A and D run. Up, W, or Space jumps.

Tuning knobs are the named constants at the top of `game.js`.

Story notes for builders live in `../docs/story-framework.md`. That file includes the ending. Keep those spoilers out of the game.
