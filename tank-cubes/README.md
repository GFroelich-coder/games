# Tank Cubes

Arcade tanks on a rooms-and-hallways map. Play solo against bots, or host an online room with a 6-character code.

## Play locally

From the repo root:

```
python3 -m http.server 8080
```

Open `http://localhost:8080/tank-cubes/`.

Play Solo is the offline match: pick 1–9 bots, a map or Random, and a 3, 5, or 10 minute timer. Maps are Classic Rooms, Combat Arena, Snowy Fort, Jungle Ruins, Space Station, and Candy Factory. Online, the host picks the map and the server builds that layout. Each tank starts with 10 cube bullets (max 20). Ammo crates give +5. Three hits are a knockout. After 2 seconds the tank respawns in its home room with a 2 second shield.

Cube bullets bounce off walls and blocks up to 4 times, then vanish on the next wall hit. After a bounce, a cube can hit the tank that fired it.

? cubes give a random prize: shield, speed boost, invisibility, repair, special ammo, mine, or decoy. Press E or the Power button to drop a stored mine or decoy.

## Online (local server)

In `tank-cubes-server/`:

```
npm install
npx wrangler dev --ip 127.0.0.1 --port 8787 --var ALLOW_DEBUG:1
```

Then open:

`http://localhost:8080/tank-cubes/?server=http://127.0.0.1:8787`

Host Online makes a room. The lobby shows the code, join link, and QR code. Friends use Join with Code. `?join=CODE` opens the join screen.

Reload or a dropped connection reconnects with the seat token. If a player drops mid-match, a bot drives that tank until they reclaim it. If the host drops, the longest-connected human becomes host. Players can send the 8 preset emoji reactions.

`tank-cubes/net-config.js` holds the Worker URL, and `?server=` overrides it. If that URL is still a placeholder, Host Online and Join with Code stay hidden and Play Solo still works.

Headless checks load `?test=1` and use `window.TankCubesTest`.
