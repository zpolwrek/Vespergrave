# Vespergrave

A dark gothic action RPG that runs in the browser. Open `index.html` (double-click it); no install, server or internet connection needed. Progress saves automatically in that browser, with up to 12 named characters, each with their own save.

## The game
Three acts, each with its own town, zones and boss. Killing an act's boss opens the next act; killing the last one opens the next difficulty (Normal, Hard, Merciless, Nightmare, Hell). Hell is the endgame: every act and zone is open from the start, and all monsters are level 55. Damnation, a level from 1 to 10 picked at the Waystone, raises enemy life and damage in Hell by a growing amount each step, for more experience and slightly rarer gear (`DAMN` in `js/data.js`). In Hell the act bosses can drop offerings. One of each opens Perdition from the shack outside the north wall of Hollowmere, which can only be entered in Hell. Talent points stop at level 60, but levels do not: each one past it still adds life, mana, damage and armor. A zone stays as you left it until you change difficulty or Damnation level, reset zones at a Waystone, or restart the game. Waystones only go to the first and third zone of each act.

| Act | Town | Zones | Side zone | Boss |
|---|---|---|---|---|
| I, The Quiet Bells | Hollowmere | Weeping Moor, Blackthorn Wood, Drowned Catacombs, Ashen Cathedral | Gallowfen | Malachar |
| II, The Buried Sun | Ashkar | Scorched Reach, Nekhara, Valley of Silent Kings, Sunless Pyramid | The Dry Cistern | Khet-Amun |
| III, The Winter That Walks | Kaldra Refuge | Howling Pass, Glass Mere, Glacier's Throat, Mount Vharn | The Unburied Field | Ymrath |

Each townsperson has one quest: gather drops from a zone's enemies, find something lost in a zone, hunt a named champion, or kill the act's boss. They pay experience, gold and sometimes an item, and can be done again on every difficulty. Below Hell, the bounty hunter's quest leads to the mini-boss of the act's side zone and gives a talent point. In Hell he has one quest, in Hollowmere, which leads to Perdition.

The off hand can hold a shield, a tome, an idol, a second weapon (with a melee weapon) or a second wand (with a wand). Bows and crossbows only leave room for a quiver, and two-handed weapons (staves, greatswords, greataxes, mauls and halberds) leave room for nothing. A quiver, second weapon or second wand makes Strike hit twice, and makes abilities of its kind stronger.

Damage bonuses come in two kinds. All "increased" damage is added into one bonus. All "more" damage is added into a second one, which multiplies your damage after everything else.

There are four skill trees. What opens each row is the number of points in that tree, and a few passives also ask for the skill they improve. Skills you use take up to 10 points, and the later ones need more points in the same tree. Each tree ends in two masteries that need 30 points in it, and a character can have one mastery in total.

Armor is cloth, leather or plate. Cloth can roll barrier, leather can roll dodge, and shields block.

`MECHANICS.md` has the details: every skill, item type and modifier, and the formulas behind damage.

Every town has a training building with straw dummies that never break: one on its own, and three small ones together for area skills. A damage meter and a log of every hit show while you are inside.

Every town has a stash. Its first tab is free, and each new difficulty you unlock puts one more tab on sale (`STASH_COST` in `js/data.js`).

## Controls
| Input | Action |
|---|---|
| Left click / hold | Move (through enemies too), talk, pick up, go through a gate, door or portal |
| Right click / hold | Auto-attack an enemy until it falls; left click breaks away |
| 1-8 | Cast the bound skill at the cursor |
| Shift + right click | Attack without moving |
| Drag an item | Move it, wear it, store it, sell it to an open vendor, or drop it on the ground |
| Q / E | Life potion / mana potion |
| I, K, M | Inventory, skills, map |
| J | Journal of quests |
| L | List of every item and where it drops |
| Click / right-click a skill | Add a talent point, or take back one that is not confirmed yet. Points take effect when you press Confirm |
| Alt (hold) | Show gold labels, and items hidden by the loot filter. Over an item: the lowest and highest each number could have rolled |
| T | Return to town. A portal there leads back to where you were |
| Esc | Menu: settings (sound, map opacity, cooldown timers, shake on critical hits, controls), help, quit |
| F1 | Developer console: `level 30`, `reset skills`, `unlock`, `offerings`, `embers`, `event all`, `travel`, `spawn`, `refund`, `dance`, `help` |

Everything except left click, right click, Esc and F1 can be changed under **Controls**, on the title screen or in the Esc menu under Settings. These are the defaults.

## Where to change things
| File | What is in it |
|---|---|
| `js/rules.js` | What skills, gear and enemies share: elements, skill categories and tags, ranges in metres, and the words tooltips explain |
| `js/data.js` | Balance curves, how rare items are (`ODDS`, `LUCK`), how much tougher each act is (`TOUGH`), skills, item types, affixes, relics, enemies, difficulties, acts, zones, vendors, what items can do (`AFF`, `POWERS`), and what the bosses carry (`SOVEREIGN`) |
| `js/items.js` | Item rolling, prices, player stat formulas |
| `js/world.js` | Zone generation, the town layout, collision, pathfinding |
| `js/game.js` | Combat, abilities, enemy AI, loot, saving |
| `js/bosses.js` | How each act boss fights |
| `js/arts.js` | Skills that linger, and the dead you raise |
| `js/render.js` | Isometric drawing, lighting, effects |
| `js/ui.js` | Input, panels, HUD, tooltips |
| `js/saves.js` | Characters: listing, naming and storing them, and resetting skills that an update has made invalid (`mend`) |
| `js/codex.js` | The in-game item list, built from the item tables |
| `js/drag.js` | Dragging items between bag, body, stash, vendors and the ground |
| `js/wild.js` | The Wild skill tree: arrows, traps, roots and the wolf |
| `js/hell.js` | Relics that only drop in Hell, how rare they are (`HELL_ODDS`), and what they do |
| `js/powers.js` | What items do when you hit, dodge, block or lose your barrier, for the powers added after 0.1.0-pre.20 |
| `js/respec.js` | Respec at the priests: changing the trees freely, paid on confirming, and the loadouts each character can save |
| `js/emote.js` | The dance: the trinket that teaches it, how rare that is (`DANCE.odds`) and the key |
| `js/hits.js` | The damage numbers in skill tooltips, from the same formula as real hits |
| `js/pit.js` | Perdition: the offerings, the shack and its ritual circle, Ozrakh and the Infernal items |
| `js/training.js` | The training building: the dummies, the damage meter and log, and keeping track of which skill did the damage (`Game.cause`) |
| `js/events.js` | Random events: calling stones (Hard and up), hired blades (Merciless), corrupted enemies (Nightmare) and portals from Perdition (Hell). Their chances are in `EVENTS`. `RIFT` sets how long a portal pours and how strong its arrivals are |
| `js/quests.js` | The quests and how they work |
| `js/bounty.js` | The bounty hunter's marks: the mini-bosses of the side zones and what they do, his errand in Hell, and the corrupting altar |
| `js/console.js` | The developer console and its commands |
| `js/keys.js` | Key bindings and their defaults |

## Re-rendering the art
Every sprite is a 3D model rendered ahead of time by the C++ programs in `art-source/`. You only need this to change the art. It needs g++ with OpenMP, and Python with numpy, scipy, Pillow and opencv-python.

    cd art-source && mkdir -p out
    g++ -O3 -march=native -ffast-math -fopenmp chars.cpp -o chars && ./chars
    g++ -O3 -march=native -ffast-math -fopenmp world.cpp -o world && ./world
    python3 pack.py

The late-90s look comes from `pack.py`, which shrinks each render, sharpens it, cuts hard edges and dithers it into one 256-colour palette per act (saved as `palette.png`, `palette2.png` and `palette3.png`). `SHARP`, `CONTRAST`, `SATURATION` and `DITHER` near the top adjust it. `js/render.js` then draws the scene at about 600 lines and enlarges it.

`chars.cpp` holds the characters and their animation, `world.cpp` the buildings, props and ground, `lands.h` the desert and mountain scenery, `icons.h` the item and skill icons.

Fonts: Cardo and Crimson Text, both under the SIL Open Font License.
