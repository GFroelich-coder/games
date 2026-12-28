# VertiXe game

Entry file: `index.html`. The game opens on a title screen, then Floor 1. VertiXe can run, jump, and punch. File cabinets open with a punch. One of them holds the Black Cube Gun. Gray Rookie Squares patrol, chase, and go back to pacing if they get stuck. A health bar shows hits and slow healing. Somewhere on the floor, a kitten is hiding.

The landing page Play button links to this game. Floors 1 through 6 are playable.

## Try it locally

From the repo root:

```
python3 -m http.server 8080
```

Open `http://localhost:8080/vertixe/game/`.

The title screen has Start, Level Select, How to Play, Settings, Leaderboard, and Credits. Start begins Floor 1. Level Select lists floors this device has reached. Floor 1 is always open. Beating Floor 1 unlocks Floor 2, the factory, and that unlock is saved on this device. Arrow keys or W and S move. Enter or a click chooses. Esc goes back. Settings for music, sound effects, and touch controls are saved on this device and stay in step with the buttons during play.

Arrow keys or WASD run (W also jumps). Up, W, or Space jumps once, and he can jump again after landing. Shift or F punches in the direction he is facing, and a punch also opens a file cabinet. On Floor 2 the Gear Ratchet replaces the fist: hold F to charge, release to swing. A full charge deals 25 damage. Hold E to fire the Black Cube Gun once a cabinet has given it to him. Floor 2 starts with fists only and 150 health. The third cabinet has the gun. The seventh has the ratchet. P or Esc pauses. The pause menu can resume, restart from the checkpoint, or quit to the title. M mutes the blips. N turns the music on or off. There are pause, touch, music, and speaker buttons at the top right too.

A Rookie is worth 25 points. The Rookie Captain is worth 1000. The kitten's secret score counts in the total. The HUD shows that score and a 10:00 clock. The clock pauses while the game is paused. At 0:00, play continues and there is no time bonus. On Floor 1 Complete, each whole second still on the clock is worth 10 points. The results screen lists Rookies, the boss, the secret, the time bonus, and the total. A score in the top 10 can be saved on this device with a short name of letters and numbers. Floor 1 Complete then offers Continue to Floor 2.

Floor 2 scores a Gear Rookie at 35, a Junior at 40, and the Gear Boss at 1250. The same clock pays 10 points a second on Floor 2 Complete. The results screen lists enemies, the boss, the secret, the time bonus, and the total. The leaderboard is one top 10. Each row is labeled Floor 1 or Floor 2. Older saved scores count as Floor 1.

A Rookie falls after three punches or two cube shots. Health refills at 1 point per second after the delay. Healing cabinets refill faster. The camera follows VertiXe through the lobby.

On a tablet, or in the browser's tablet mode, left and right buttons sit on the left. Jump sits on the right, and Punch sits in the slot just to its left. After the gun is found, Fire sits above Punch. Mouse clicks work on those buttons too.

Tuning knobs are the named constants in `config.js`. The page loads `config.js`, `audio.js`, `textures.js`, then the replay modules (`progress-save.js`, `medals.js`, `side-rooms.js`, `coins.js`, `juice.js`, `combo-callouts.js`, `intercom.js`, `trophy-room.js`, `features.js`), then `floor4.js`, `floor5.js`, `moving-platforms.js`, `searchlight.js`, `floor6-proving.js`, `floor6.js`, `test-hook.js`, `title.js`, `gamepad.js`, and `game.js`, in that order. `siblings.js` loads after `progress-save.js`. They share `window.VertiXe`. `cosmetics.js` loads after `progress-save.js`. `coop.js` and `net-coop.js` load after `siblings.js`. Cube Coins and medals are saved when a floor is completed. Settings includes Screen Shake. Level Select can start 2-Player Co-op on one couch or with a 6-letter room code. The title screen Cosmetics button opens 23 unlockable hats.

Story notes for builders live in `../docs/story-framework.md`. That file includes the ending. Keep those spoilers out of the game.
