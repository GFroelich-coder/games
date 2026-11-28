# VertiXe game

Entry file: `index.html`. This step is a lobby test: VertiXe can run, jump, and punch. Gray Rookie Squares patrol and chase, and a health bar shows hits and slow healing. Fists are his only attack. On-screen buttons are for tablets.

The landing page Play button stays disabled. Leave `#play-vertixe` alone until the game is ready to be public.

## Try it locally

From the repo root:

```
python3 -m http.server 8080
```

Open `http://localhost:8080/vertixe/game/`.

Arrow keys or A and D run. Up, W, or Space jumps. Holding jump hops again each time VertiXe lands. Shift or F punches in the direction he is facing. A Rookie falls after three punches. Health refills at 3 points per second after the delay.

On a tablet, or in the browser's tablet mode, left and right buttons sit on the left. Jump sits on the right, and Punch sits in the slot just to its left. Mouse clicks work on those buttons too.

Tuning knobs are the named constants at the top of `game.js`.

Story notes for builders live in `../docs/story-framework.md`. That file includes the ending. Keep those spoilers out of the game.
