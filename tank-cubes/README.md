# Tank Cubes

Step 1 is an offline match: you versus Easy bot tanks on Map 1. Drive with WASD or arrows (8 directions). Space fires. Phones use the on-screen joystick and Fire button.

## Play locally

From the repo root:

```
python3 -m http.server 8080
```

Open `http://localhost:8080/tank-cubes/`.

Pick 1–9 bots and a 3, 5, or 10 minute timer. Each tank starts with 10 cube bullets (max 20). Ammo crates give +5. Three hits are a knockout. After 2 seconds the tank respawns in its home room with a 2 second shield.

The camera follows your tank, clamped to the map, and stays zoomed out enough to see nearby rooms and hallways. The whole map stays visible.

Cube bullets bounce off walls and blocks up to 2 times, then vanish on the next wall hit. After a bounce, a cube can hit the tank that fired it.

? cubes give a random prize: shield, speed boost, invisibility, repair, special ammo, mine, or decoy. Press E or the Power button to drop a stored mine or decoy.

How to Play opens from setup and also appears before the first match. Skip it, or check Don't show again.

On browsers that support it, Full Screen hides the browser bars and tries to lock landscape. The control stays hidden where fullscreen is unavailable.

Headless checks load `?test=1` and use `window.TankCubesTest`.
