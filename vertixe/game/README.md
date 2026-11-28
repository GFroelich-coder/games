# VertiXe game

Entry file: `index.html`. This step is a lobby test: VertiXe can run and jump, gray Rookie Squares patrol and chase, and a health bar shows hits and healing. No weapons yet. On-screen buttons are for tablets.

The landing page Play button stays disabled. Leave `#play-vertixe` alone until the game is ready to be public.

## Try it locally

From the repo root:

```
python3 -m http.server 8080
```

Open `http://localhost:8080/vertixe/game/`.

Arrow keys or A and D run. Up, W, or Space jumps. Holding jump hops again each time VertiXe lands.

On a tablet, or in the browser's tablet mode, left and right buttons sit on the left and a jump button sits on the right. Mouse clicks work on those buttons too. The gap just left of jump is reserved for a later gun button.

Tuning knobs are the named constants at the top of `game.js`.

Story notes for builders live in `../docs/story-framework.md`. That file includes the ending. Keep those spoilers out of the game.
