# VertiXe: Escape from the Cube Conspiracy
Complete Story & Game Framework, Version 1.0

## Game Overview
- Genre: 2D Action Platformer Adventure
- Platform: Web browser (HTML5, Phaser), hosted on GitHub Pages. (Originally planned for Scratch; that's dropped.)
- Players: 1 Player Story Mode; Unlockable Multiplayer Mode
- Audience: Kids, Families, Casual Gamers

## The Premise
The world is populated by intelligent squares living peaceful lives. Among them are five siblings, known for their courage, teamwork, and unique talents.
One day, a brilliant scientist named Professor Cube becomes obsessed with creating the ultimate square army. He believes heroes are wasting their potential: instead of protecting others, powerful squares should rule.
To prove his theory, Professor Cube kidnaps VertiXe's siblings — three brothers and a sister — and begins transforming them into powerful evil super-squares inside his massive skyscraper laboratory.
Only one sibling escapes capture: VertiXe, a determined white square who refuses to abandon his family. Armed only with his fists, VertiXe infiltrates Professor Cube's skyscraper and climbs floor by floor to rescue his siblings before the transformation is complete.

## Main Characters
### VertiXe (hero)
- Appearance: White square
- Traits: Brave, Determined, Resourceful
- Role: Balanced character, uses all weapons effectively, main Story Mode character

### Professor Cube (villain)
- Appearance: Gray scientific square, lab coat, goggles
- Personality: Brilliant, arrogant, slightly goofy
- Goal: Transform VertiXe's siblings into the most powerful evil squares ever created
- Running gag: A genius but terrible at safety testing. Plans fail because machines are unfinished, buttons are mislabeled, robots malfunction, and escape devices break at the worst moments.

### The Siblings
Each rescued sibling increases Max Health for VertiXe and for every sibling already rescued, going into the next chapter. VertiXe still gets that health increase. The rescue also unlocks the next chapter, and that sibling becomes playable in Multiplayer.
- Blockster (red): Brother. Tank. High health, strong melee damage.
- Edge (yellow): Brother. Speed specialist. Very fast movement and fast attacks, but each hit does less damage because he is so fast. After 16 attacks he needs a 1.5-second cooldown. He starts with lower max health than the others.
- Quadra (green): Sister. Weapon expert. She has better ammo efficiency and weapon bonuses.
- Titan Square (purple): Brother. Heavy hitter. Massive damage, breakable wall access.

## The Skyscraper
Five major floors plus the final tower. Each floor is a stage of Professor Cube's experiments; the higher VertiXe climbs, the more dangerous the technology.

## Chapter Structure
Each chapter: Exploration Rooms (movement/platforming), Combat Rooms (enemies), Treasure Rooms (weapon chests), Puzzle Rooms (simple science puzzles), Mini-Boss Battle (Professor Cube is inside, driving it), Sibling Rescue.

Professor Cube does not get a separate fight at the end of a chapter. He is piloting that chapter's mini-boss. When VertiXe defeats the machine, Cube jumps out and escapes to the next floor with that chapter's invention: Rocket Boots, then the Teleporter, the Hover Platform, and the Mega Drill. On the Cube Citadel the escape fails. Cornered, he flees into the Transformation Core for the final fight.

| Ch | Floor | Theme | Sibling | Weapon | Mini-Boss | Final Ability (Cube copies it) | Cube's Escape |
|---|---|---|---|---|---|---|---|
| 1 | Lobby Laboratory | Public research facility; teaches basics | Blockster | Black Cube Gun | Cage Warden | Cage Trap | Rocket Boots |
| 2 | Factory Floor | Mass production of evil squares | Edge | Cube Boomerang | Dash Commander | Hyper Dash | Teleporter |
| 3 | Power Core | The tower's energy plant. Humming, sparking generators. Quadra is locked near them. Mostly Power Rookies and Juniors, with a few Gear Rookies. Electric floor panels (yellow pulse, rare red, and a green/blue wall button). Three power switches open her cell. | Quadra | Plasma Gun | Professor Cube on a Tesla coil | Short fixed arena laser on the landing spot (green 15 / blue 30). It fires only when the button matches. The laser's color flips after each repair. The coil takes the hit only while it is down. Yellow and red attacks reach the shelves. | Electric pogo stick that keeps zapping him |
| 4 | Mutation Facility | Experimental creatures | Titan Square | Energy Blade | Mutant Prime | Clone Creation | Mega Drill |
| 5 | Cube Citadel | Cube's private fortress | Final sibling rescue | Ultimate Weapon Upgrade | Titan Crusher | Ground Shockwave | Fails; cornered, he flees into the Transformation Core |

## Final Chapter: The Transformation Core
The transformation machine is complete and Professor Cube reveals his master plan.
Twist: he has secretly collected data from every mini-boss fight. His goal was never the mini-bosses; it was himself. He enters the Transformation Core, it overloads, and he emerges as Ultimate Professor Cube, a giant mechanical scientist square.
Final boss uses all mini-boss final powers: Cage Traps, Hyper Dash, Electric Cubes, Clones, Ground Shockwaves. The battle tests everything the player learned.

## Weapons
- Fists: starting weapon, unlimited
- Black Cube Gun (Ch 1): 16 ammo capacity, limited ammo, fast fire rate
- Cube Boomerang: returns after throwing
- Plasma Gun (Ch 3): found again in the Power Core. Unlimited yellow laser bolts, 60 damage, 2-second cooldown. Picking it up replaces the Black Cube Gun. It takes the place of the Lightning Launcher in this design.
- Energy Blade: short-range melee
- Upgrades Reset (called "a very important Henry rule" in the original doc): when a chapter ends, temporary upgrades and power-ups disappear. Players must find new upgrades on each floor, which keeps exploration important.

## Enemies
- Rookie Square (Ch 1): patrols and chases on its platform
- Gear Rookie (Ch 2): a charged melee swing
- Junior (Ch 2): a faster Rookie
- Power Rookie (Ch 3): same health as a Junior. Patrols with a White Cube Gun. The shot does less damage and less knockback than the Black Cube Gun, and it flies slower. After each shot the next one waits a random 0.5 to 2 seconds. It stops to shoot when it sees VertiXe, and backs away if he gets close, turning before spikes, panels, and pits.

## Floor 3, the Power Core
VertiXe starts with only his fists. Along the path he punches open file cabinets for the Black Cube Gun, then the Gear Ratchet, then the Plasma Gun. Yellow panels pulse and nick him while they are on. A few red panels are much harsher. One wall button swaps which of the green or blue panels are live. Hen-Fish hides in one of four spots, including a parkour climb like the earlier floors. Professor Cube rides a Tesla coil: three attacks, a repair on the ground, then he rises again. Fists and guns do not hurt the coil. A short laser stays low in the middle of the arena, aimed at the spot where the coil lands. It is green or blue, and that color flips on its own each time a repair ends. The arena button changes only when VertiXe punches it. The laser fires only when the two colors match, and it also hurts VertiXe if he stands in the beam. The coil takes that hit only during the 3 second repair. Green is 15 damage and blue is 30. The coil's yellow and red attacks reach the shelves, so standing up there is not safe.

16 is VertiXe's signature number, and it can be reused throughout the game. Edge's 16-attack limit matching the Black Cube Gun's 16 ammo was a coincidence, and Henry likes it. Examples so far: 16 ammo for the Black Cube Gun, and 16 attacks before Edge's cooldown.

## Multiplayer (unlocked gradually)
- After Ch 1: VertiXe, Blockster; Chapter 1
- After Ch 2: + Edge; Chapters 1-2
- After Ch 3: + Quadra; Chapters 1-3
- After Ch 4: + Titan Square; Chapters 1-4
- Sibling Mode: after the main story, replay unlocked chapters as any rescued sibling.

## Hidden Collectible: Hen-Fish
A black-and-white kitten hidden somewhere on every floor (in a box, on a poster, sleeping on equipment, paw prints, hidden room). He is never required.

## Ending
Professor Cube is defeated, the siblings are safe, the machine is destroyed. The heroes find a sealed blueprint on Cube's desk labeled PROJECT QB. It's never explained. Fade to black: "To Be Continued..."

## MVP (build first)
1. VertiXe movement
2. Gravity and jumping
3. Rookie Square enemy
4. Health system
5. Black Cube Gun
6. Ammo system (16 max)
7. Chest opening
8. Cage Warden mini-boss, driven by Professor Cube
9. Cube escapes with Rocket Boots
10. Blockster rescue
11. Chapter Complete screen
12. Unlock Blockster for multiplayer
