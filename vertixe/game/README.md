# VertiXe game

Entry file: `index.html`. The game opens on a title screen, then Floor 1. VertiXe can run, jump, and punch. File cabinets open with a punch. One of them holds the Black Cube Gun. Gray Rookie Squares patrol, chase, and go back to pacing if they get stuck. A health bar shows hits and slow healing. Somewhere on the floor, a kitten is hiding.

The landing page Play button stays disabled. Leave `#play-vertixe` alone until the game is ready to be public.

## Try it locally

From the repo root:

```
python3 -m http.server 8080
```

Open `http://localhost:8080/vertixe/game/`.

The title screen has Start, How to Play, Settings, Leaderboard, and Credits. Arrow keys or W and S move. Enter or a click chooses. Esc goes back. Settings for music, sound effects, and touch controls are saved on this device and stay in step with the buttons during play.

Arrow keys or WASD run (W also jumps). Up, W, or Space jumps. Holding jump hops again each time VertiXe lands. Shift or F punches in the direction he is facing, and a punch also opens a file cabinet. Hold E to fire the Black Cube Gun once a cabinet has given it to him. P or Esc pauses. The pause menu can resume, restart from the checkpoint, or quit to the title. M mutes the blips. N turns the music on or off. There are pause, touch, music, and speaker buttons at the top right too.

A Rookie is worth 25 points. The Rookie Captain is worth 1000. The kitten's secret score counts in the total. The HUD shows that score and a 10:00 clock. The clock pauses while the game is paused. At 0:00, play continues and there is no time bonus. On Floor 1 Complete, each whole second still on the clock is worth 10 points. The results screen lists Rookies, the boss, the secret, the time bonus, and the total. A score in the top 10 can be saved on this device with a short name of letters and numbers.

A Rookie falls after three punches or two cube shots. Health refills at 1 point per second after the delay. Healing cabinets refill faster. The camera follows VertiXe through the lobby.

On a tablet, or in the browser's tablet mode, left and right buttons sit on the left. Jump sits on the right, and Punch sits in the slot just to its left. After the gun is found, Fire sits above Punch. Mouse clicks work on those buttons too.

Tuning knobs are the named constants at the top of `game.js`.

Story notes for builders live in `../docs/story-framework.md`. That file includes the ending. Keep those spoilers out of the game.
