# VertiXe game

Entry file: `index.html`. This step is a longer lobby test. VertiXe can run, jump, and punch. File cabinets open with a punch. One of them holds the Black Cube Gun. Gray Rookie Squares patrol, chase, and go back to pacing if they get stuck. A health bar shows hits and slow healing. Somewhere on the floor, a kitten is hiding.

The landing page Play button stays disabled. Leave `#play-vertixe` alone until the game is ready to be public.

## Try it locally

From the repo root:

```
python3 -m http.server 8080
```

Open `http://localhost:8080/vertixe/game/`.

Arrow keys or WASD run (W also jumps). Up, W, or Space jumps. Holding jump hops again each time VertiXe lands. Shift or F punches in the direction he is facing, and a punch also opens a file cabinet. Hold E to fire the Black Cube Gun once a cabinet has given it to him. P or Esc pauses. M mutes the blips. N turns the music on or off. There are pause, touch, music, and speaker buttons at the top right too.

A Rookie falls after three punches or three cube shots. Health refills at 1 point per second after the delay. Healing cabinets refill faster. The camera follows VertiXe through the lobby.

On a tablet, or in the browser's tablet mode, left and right buttons sit on the left. Jump sits on the right, and Punch sits in the slot just to its left. After the gun is found, Fire sits above Punch. Mouse clicks work on those buttons too.

Tuning knobs are the named constants at the top of `game.js`.

Story notes for builders live in `../docs/story-framework.md`. That file includes the ending. Keep those spoilers out of the game.
