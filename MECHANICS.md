# Combat and gear

How fighting and gear work in Vespergrave, as of version 0.1.0-pre.40: every skill, item type, element, keyword and modifier, and the formulas behind damage and damage reduction.

This describes what the code does. When the two disagree, the code is right and this file needs fixing. `CLAUDE.md` says when to update it.

1. [Terms and symbols](#terms-and-symbols)
2. [Elements](#elements)
3. [Keywords](#keywords)
4. [Damage you deal](#damage-you-deal)
5. [Damage over time](#damage-over-time)
6. [Allies](#allies)
7. [Damage you take](#damage-you-take)
8. [Life, mana and recovery](#life-mana-and-recovery)
9. [Attack speed, cooldowns, size and area](#attack-speed-cooldowns-size-and-area)
10. [Skills](#skills)
11. [Gear](#gear)
12. [Item types](#item-types)
13. [Modifiers](#modifiers)
14. [Relics, Sovereign and Infernal items](#relics-sovereign-and-infernal-items)
15. [Enemies](#enemies)
16. [Where this is in the code](#where-this-is-in-the-code)

## Terms and symbols

- **Weapon damage** is a random roll between the lowest and highest damage of your weapon, plus what your off hand and level add.
- **Points** are talent points in a skill. Skills you use take up to 10, passives fewer. Items can add levels to skills you use and have learned. Passives stay at the points you paid for.
- **Item level** is how strong an item was made. It is not the level you need to wear it.
- `clamp(v, a, b)` means v, but no lower than a and no higher than b. `^` is a power. `floor` rounds down.
- Distances are in metres. One floor tile is one metre.

## Elements

Every hit has one element. It decides which bonuses help it and which damage reduction works against it.

| Element | Where it comes from | Increased by | Reduced by |
|---|---|---|---|
| Physical | Melee and ranged weapons, melee abilities, arrows, traps, bleeding | X% increased physical damage | +X% physical damage reduction |
| Fire | Fire spells, burning, magic weapons made for fire | X% increased fire damage | +X% fire damage reduction |
| Lightning | Lightning spells, magic weapons made for lightning | X% increased lightning damage | +X% lightning damage reduction |
| Cold | Cold spells, magic weapons made for cold. Cold hits slow | X% increased cold damage | +X% cold damage reduction |
| Nature | Nature spells, the wolf, magic weapons made for nature | X% increased nature damage | +X% nature damage reduction |
| Shadow | Shadow spells, the risen dead, magic weapons made for shadow | X% increased shadow damage | +X% shadow damage reduction |

The basic attack has the element of the weapon: physical for melee weapons, bows and crossbows, and the element a wand or staff was made for. The Spider's Fang is the one melee weapon with an element: its Strike deals nature damage, but still counts as melee.

In the code lightning is called `storm` and shadow is called `grave`.

## Keywords

These words mean the same thing on every skill and item. Tooltips explain them.

| Keyword | Meaning |
|---|---|
| Burning | Takes fire damage every second. |
| Bleeding | Takes physical damage every second. Up to 3 wounds add together. |
| Slowed | Moves 45% slower, or 18% for bosses. |
| Frozen | Stunned by cold. |
| Stunned | Cannot move or attack. Bosses shake it off five times as fast. |
| Cursed | Takes more damage from you and your allies. |
| Marked | Takes more damage from you and your allies. |
| Cooldown recovery | 100% halves a cooldown, 200% leaves a third of it. There is no limit. |
| Increased | All increases that apply are added into one bonus. |
| More | All of these are added into a second bonus, which multiplies your damage after everything else. |
| Spell damage | Helps spells and the basic attack of magic weapons. |
| Base damage | Before your bonuses. It grows with the level of the spell. |
| Barrier | Takes damage before your life does. It comes back after 6 seconds without being hurt. |
| Dodge | A chance to take no damage from a hit, up to 50%. |
| Block | A chance to take no damage from a hit, up to 50%. Rolled after dodge. |
| Damage reduction | Adds up for each element, to 75% at most. Armor counts on top of it. |
| Ally | Anything you summon that fights for you. Your bonuses to damage help it too, unless they are for melee, ranged or spell damage. |

Details the tooltips leave out:

- **Slowed** enemies also attack slower, by the same share as they move. You move 40% slower while slowed, but attack at full speed.
- **Stunned**: a stun lasts 20% as long on bosses and 50% as long on champions. A new stun does not add to an old one; the longer one counts.
- **Burning**: only the strongest burn counts. A new burn makes it last longer, but does not add damage.
- **Cursed and marked** both count as "more" damage, and add together.
- **Curse and burning share one slot.** The shadow damage of Black Benediction is kept as a burn, so a cursed enemy counts as burning, and only the stronger of the two does damage.

## Damage you deal

### Increased and more

There are two kinds of damage bonus, and the word on the tooltip says which it is.

- **Increased**: everything that applies is added into one bonus.
- **More**: everything that applies is added into a second bonus, which multiplies the damage after everything else.

```
hit = weapon roll × skill share × critical × (1 + increased / 100) × (1 + more / 100)
```

A Stoneclad enemy takes 32% less from every hit, after all of this. Enemies have no other armor or damage reduction.

### Weapon damage

```
lowest  = weapon lowest  + off hand lowest  + 0.7 × your level
highest = weapon highest + off hand highest + 0.9 × your level
```

Your level stops counting at 100. Bare hands do 2 to 4. Every hit rolls between the two.

### Skill share

Abilities that use your weapon list a share of weapon damage, such as 173%.

Spells do not use your weapon's damage. Their base damage comes from the spell's level:

```
spell level = points + levels from items that add to skills + levels your weapon gives to spells of that element
S(L)        = (8.2 + 0.3 × your level) × 1.455 ^ (L − 1)
base damage = share of the spell × S(spell level)
```

Each spell level is worth 45.5% more than the one before. Your own level counts up to 100. For the two passives that deal damage, Cinderheart and Under Glass, each point counts as two levels. A spell still rolls between lowest and highest in the same proportion as your weapon, so "base damage" is the average.

| Spell level | 1 | 3 | 5 | 7 | 10 | 12 | 15 | 18 |
|---|---|---|---|---|---|---|---|---|
| Base damage S at level 1 | 9 | 18 | 38 | 81 | 248 | 526 | 1,620 | 4,990 |
| Base damage S at level 20 | 14 | 30 | 64 | 135 | 415 | 879 | 2,706 | 8,336 |
| Base damage S at level 40 | 20 | 43 | 91 | 192 | 590 | 1,250 | 3,850 | 11,858 |
| Base damage S at level 60 | 26 | 55 | 117 | 249 | 766 | 1,621 | 4,993 | 15,381 |
| Companion base life C at level 1 | 141 | 232 | 565 | 1,032 | 2,025 | 2,910 | 4,519 | 6,144 |
| Companion base life C at level 20 | 141 | 392 | 793 | 1,339 | 2,468 | 3,457 | 5,064 | 6,771 |
| Companion base life C at level 40 | 255 | 598 | 1,077 | 1,711 | 2,992 | 4,096 | 5,669 | 7,462 |
| Companion base life C at level 60 | 430 | 847 | 1,409 | 2,136 | 3,579 | 4,660 | 6,306 | 8,185 |

### What counts as increased

All of these are added together, if they apply to the hit:

1. "Increased damage" from gear and Dread Bellow.
2. The bonus for the way of fighting: melee, ranged or spell damage. A hit has one of these at most.
3. The bonus for the hit's element.
4. Passives: Brutality, No Lamp Lit, Behind the Gate (with a shield), Kindled Marrow (fire), Thunderhead (lightning), The Long Night (cold), All Weathers (fire, lightning and cold), Gathering Dark (spell damage), Thorned Earth (nature), Steady Hand (arrows), Long Grudge, Cold Trail and Blood Moon.
5. What depends on the enemy: Dead Weight (stunned), Dry Tinder (burning), Brittle (slowed or frozen), Hawk's Patience (more than 4m away) and Headsman's Due (below 40% life).
6. Item powers that say "increased".

| Way of fighting | What it covers |
|---|---|
| Melee | The basic attack of melee weapons, and physical abilities that are not arrows or traps |
| Ranged | The basic attack of bows and crossbows, arrows, and Iron Jaws |
| Spell | The basic attack of staves and wands, and everything with an element other than physical |

### What counts as more

All of these are added together, if they apply:

| Source | Bonus |
|---|---|
| A mastery for the hit's element, or First Huntsman | 20% |
| Off hand of the matching kind (second weapon, quiver or second wand), on abilities and spells but not on basic attacks | 15%, or 50% if an item makes the off hand strike as hard as the main hand |
| Cursed enemy (Black Benediction) | 25% + 3% for each level of the skill. The curse of What Casts No Shadow gives 30%; the stronger of the two counts |
| Marked enemy (Mark of the Hunt) | 22% + 3% for each level of the skill |
| Item powers that say "more" | As written on the item |

The off hand bonus needs an off hand that works with your weapon, and the ability has to be of that weapon's kind.

### Critical hits

```
critical chance = 5% + gear + 3% for each point of Executioner, 75% at most
critical bonus  = 50% + gear + 12% for each point of Executioner
critical        = 1 + critical bonus / 100
```

Conduit (lightning) and Steady Hand (arrows) add their chance after the 75% limit.

### Off hand

A second weapon, second wand or quiver follows each Strike with a second hit for 30% of the damage, or 100% with an item that says so. A second weapon or wand also adds its own damage to your weapon damage.

### Example

You use Red Harvest with 5 points (294%) and roll 1,000 weapon damage. You have 60% increased melee damage, 40% increased physical damage and 20% increased damage. You hold a second weapon (15% more), and the enemy is marked by 6 points of Mark of the Hunt (40% more).

```
increased = 60 + 40 + 20 = 120%
more      = 15 + 40 = 55%
hit       = 1,000 × 2.94 × (1 + 1.2) × (1 + 0.55) = 10,025
critical  = 10,025 × (1 + 0.5) = 15,038, with a critical bonus of 50%
```

### When you hit

- **Life return**: heals you for that share of the damage of the hit. The limit is 15% from gear and passives together. Burning, bleeding and allies do not heal you this way.
- **Mana**: each Strike that hits restores 3 mana.
- **Cold** hits slow for 2.4 seconds.
- **Thorns**: whoever hits you takes `thorns × (1 + increased damage / 200)`. Only the general "increased damage" bonus counts, at half strength. Nothing else raises it.

## Damage over time

Burning and bleeding tick twice a second. Both keep the "increased" and "more" bonuses of the hit that caused them. Curse, mark and your items' bonuses against frozen or bleeding enemies count as they are at each tick. They cannot be critical themselves, but where the table below says "of the hit", a critical hit causes a stronger one. Open Vein, Iron Jaws and Black Benediction are worked out from your average weapon damage or the spell's level instead, with only the bonuses for general, melee, ranged or spell damage and for the element. Bonuses that depend on the enemy or last a few seconds do not help those three.

```
burning per second  = base × (1 + (more of the hit + burning bonuses + curse + mark) / 100)
bleeding per second = base × (1 + (more of the hit + curse + mark) / 100)
```

"Burning bonuses" are The Last Pyre (100%) and First Fire (200%). "Increased bleeding damage" is added to the other increases of the hit.

| Source | Damage per second | Lasts |
|---|---|---|
| Kindled Marrow, on fire hits | 8% of the hit for each point | 3s |
| Funeral Tide | 12% of the hit | 3s |
| Fallen Star | 10% of the hit, and the ground hits for 9% of it twice a second | 3s |
| Pyre Wall | 6% of the hit | 3s |
| Under Glass | 50% of S(L), raised by fire and spell bonuses | 4s |
| Black Benediction | 32% of S(L), raised by shadow and spell bonuses | 6s |
| Hits that set enemies alight (The Noon That Stayed) | 14% of the hit | 3s |
| First Fire, on spell hits | 12% of the hit | 3s |
| Open Vein | 44% to 118% weapon damage (the total shown, over 5 seconds) | 5s |
| Iron Jaws | 12% of the snap | 4s |
| Wounds from melee hits (The Butcher's Daughter, Somebody Else's Knife) | 15% of the hit | 4s |
| Barbed arrows (Quiver of the Sand Sea) | 12.5% of the hit | 4s |
| Wounds from melee hits (The Weight of the First Stone) | 25% of the hit | 4s |
| The Far Side of the Door, on a block | 15% of the hit | 3s |

Bleeding adds up, to three times the newest wound at most. A weaker wound never lowers a stronger one. Every new wound also renews the time.

## Allies

An ally's base damage comes from the level of the spell that calls it, not from your weapon. Your damage bonuses then help it, as long as they are not for a way of fighting.

```
ally hit  = share of the spell × S(spell level) × (1 + increased / 100) × (1 + more / 100)
ally life = share of the spell × C(spell level) × (1 + 0.15 × points) × (1 + ally life / 100 + 0.3 with Lord of the Drowned)
```

| Helps allies | Does not |
|---|---|
| "Increased damage", from gear, Dread Bellow or a power | Melee, ranged and spell damage |
| Bonuses for the ally's element: shadow for the risen dead, nature for wolves, hornets and spiders | Bonuses for other elements |
| Passives for damage in general or for that element, such as No Lamp Lit, Thorned Earth, Long Grudge and Blood Moon | Steady Hand, and everything else about arrows |
| Bonuses against stunned, burning, slowed, frozen, bleeding, distant or badly hurt enemies | Your critical chance and critical damage |
| "More" from the mastery of that element, Lord of the Drowned, curse, mark, and powers for damage in general or that element | First Huntsman, the off hand, and powers for one kind of hit |

- "Increased" also holds the bonuses only allies have: ally damage from gear, Shepherd of the Dead (16% a point) for the risen dead and Alpha (20% a point) for wolves. All of it is one sum, as with your own hits.
- "Points" in the second line are points in Shepherd of the Dead or Alpha.
- `C(L) = P(x) × (1 + 0.6 × min(1, x / 55))` with `x = 4.5 × (L − 1) + 0.25 × your level − 5`, but at least 1. P is the formula under [Enemies](#enemies). C(L) is in the table under [Skill share](#skill-share).
- Allies have a 5% critical chance and a 50% critical bonus, whatever yours are.
- **Spirit wolves** (The Wild Hunt): the run itself is a spell hit of yours, so spell damage and your critical chance count. The wolves that stay are allies for 6 seconds. They get everything the old wolf gets, Alpha included, but each has a third of his life and about 30% of his bite, and restores a quarter as much life through Alpha. Anything that lets you keep one more companion adds a wolf to the run.
- **Grave Hornets** are an ally that enemies cannot see or hurt. Ally damage, nature damage, Lord of the Drowned and faster ally attacks help them, and they count wherever something counts your allies. Shepherd of the Dead and Alpha do not. Anything that lets you keep one more companion adds a swarm to each cast. They cannot take a blow for you.
- What an item does when you hit, dodge or block is set off by you, not by your allies.
- An ally takes 55% of the damage of an enemy's hit. Packed Earth lowers that for the risen dead. Your armor and damage reduction do not protect them.
- **The spiders of The Spider's Fang** are a nature summon without a skill. They count as spell level 10, plus whatever raises the level of your nature spells, the Fang itself included. Each has 18% companion base life and bites for 70% base nature damage. Everything in the table above helps them; Shepherd of the Dead and Alpha do not.

## Damage you take

An enemy's hit goes through these steps in order. If a step stops it, the rest do not happen.

1. **Untouchable**: during Headlong, Gravefall and Shallow Grave, and for a moment after Blink, nothing hits you. The Step He Never Took gives a second of this after a dodge, once every 4 seconds.
2. **Dodge**: a chance to take nothing. The limit is 50%.
3. **Block**: rolled only if you did not dodge. The limit is 50%, or 65% with The Shut Gate. It needs a shield.
4. **The Fifth Canopic Jar** swallows one hit every 8 seconds.
5. **Armor and damage reduction**, which multiply each other, and a random 12% either way:

```
taken = hit × (1 − armor share) × (1 − reduction / 100) × random(0.88 to 1.12)
```

6. **Skin of Ozrakh**: 35% less while you are below half life.
7. **Mother of the Pack**: 30% of what is left goes to an ally instead.
8. **Wall of Spite**: 33% less, and another 3% less for each level of the skill.
9. **Bone Ward** absorbs what it can.
10. **Barrier** absorbs what it can.
11. **Life** takes the rest.

Dodge, block and all the rest work against every element, and against spells, missiles and burning ground too.

### Armor

```
armor       = (armor on gear + 2 × your level) × (1 + armor bonuses / 100)
armor share = armor / (armor + 62 × 1.078 ^ level + 20), 78% at most
```

Your own level is used, not the enemy's, and it stops counting at 60 (in the first line at 100). Armor works against every element. Because of the formula, each point is worth a little less than the last, and the same armor protects you less as you gain levels.

| Your level | 1 | 10 | 20 | 30 | 40 | 50 | 60 |
|---|---|---|---|---|---|---|---|
| Armor for 25% less | 29 | 50 | 99 | 203 | 424 | 890 | 1,879 |
| Armor for 50% less | 87 | 151 | 298 | 610 | 1,271 | 2,671 | 5,637 |
| Armor for 75% less | 261 | 454 | 895 | 1,830 | 3,812 | 8,012 | 16,912 |

### Damage reduction

```
reduction = all damage reduction + reduction of the hit's element + passives, 75% at most
```

The passives are Scar Tissue, Smell of Rain, Ash in the Lungs (more against burning enemies) and Numb Fingers (against slowed enemies). They count toward the 75%.

### Barrier

Your barrier is the barrier on your gear, plus 6% of your maximum life for each point of Under Glass and 5% for each point of Cage of Ribs. It starts to come back after 6 seconds without being hurt and is full 3 seconds later. The Dark He Slept In makes that 3 seconds, and Cage of Ribs shortens it by 0.7 seconds a point. A hit that Bone Ward absorbs whole does not restart the wait. When a hit breaks your barrier, the rest of that hit still reaches your life, even if The Quiet Under the Snow brings half of it back.

### Example

You are level 60 with 6,000 armor, 10% damage reduction and 40% fire damage reduction, and a barrier of 200. A fire hit of 1,000 gets past your dodge and block.

```
armor share = 6,000 / (6,000 + 5,637) = 51.6%
reduction   = 10 + 40 = 50%
taken       = 1,000 × (1 − 0.516) × (1 − 0.5) = 242, give or take 12%
barrier takes 200, life takes 42
```

## Life, mana and recovery

```
maximum life = (92 + 13 × level + 0.4025 × level² + life on gear) × (1 + 0.07 × points of Stubborn Flesh)
maximum mana = (58 + 5 × level + mana on gear) × (1 + 0.09 × points of Unblinking Eye)
```

- Your level stops counting at 100. You get a talent point for each level up to 60, and one for each of the bounty hunter's three quests on every difficulty below Hell. That makes 72 in all.
- You recover 0.8 life and 2.2 mana a second, plus gear and passives.
- A life potion restores 50% of your life over 2 seconds and can be drunk every 6 seconds. A mana potion restores 55% over 2 seconds, every 3 seconds. You can carry 15 of each.

## Attack speed, cooldowns, size and area

```
attacks per second = weapon speed × (1 + attack speed / 100) / 0.62
cooldown           = base cooldown / (1 + cooldown recovery / 100)
```

- Attack speed sets the pace of Strike, Red Harvest and Open Vein. Other skills are cast in `0.46 / √(weapon speed × (1 + attack speed / 100))` seconds, but never faster than 0.26. Movement abilities other than Gravefall happen at once.
- Attack speed adds strikes to Widowmaker instead: one every `0.2 / (1 + attack speed / 100)` seconds. The weapon's own speed does not matter there.
- Mana costs are lowered by Smell of Rain (8% a point, for every skill), and then by The Abbot's Marginalia (25% less).
- Cooldown recovery has no limit. 100% halves a cooldown. Short Candle gives 4% a point. Skills tagged Movement also use "cooldown recovery for movement abilities".
- **Size of strikes and projectiles** sets the reach of melee hits and the width of your missiles. **Area of effect** sets the radius of everything that covers an area; Room to Burn gives 5% a point. Each stops at 75%.
- Movement speed is 3.85 metres a second. Bonuses stop at 60%. Run of the Stag multiplies the result.

## Skills

There are 104 skills in four trees, counting Strike, the basic attack.

- "Needs in tree" is how many points you need in that tree before you can learn the skill, and the skill it asks for, if any.
- Effects are given for 1 point and for the maximum number of points. Items can raise active skills beyond that.
- For spells, a percentage before "base damage" is a share of S(L), and one before "companion base life" is a share of C(L). Both are in the table under [Skill share](#skill-share). The game shows the finished number.
- You can have one mastery in total. It needs 30 points in its tree.

Skills that you use take up to 10 points. The first three can be spent as soon as the skill opens. After that, each point needs more points in the same tree, the skill's own included:

| Point | 1st to 3rd | 4th | 5th | 6th | 7th | 8th | 9th | 10th |
|---|---|---|---|---|---|---|---|---|
| Points needed in the tree | What the skill needs | 12 | 20 | 23 | 27 | 30 | 33 | 36 |

If the skill itself needs more than that, its own number counts. With every point in one tree, the 5th point comes at level 21 and the 10th at level 37. Passives have no such requirement.

**Strike** is the basic attack. Everybody has it, and it costs nothing. It deals 100% weapon damage, or 90% with a staff or wand. Each hit restores 3 mana.

### Steel

**Active skills**

| Skill | Kind | Tags | Needs in tree | Max points | Mana | Cooldown | Effect, from 1 point to the maximum |
|---|---|---|---|---|---|---|---|
| Red Harvest | Melee ability, Physical. Requires a melee weapon | Area | 0 | 10 | 8 | None | Sweep a wide arc toward the cursor. Deals 190% to 424% weapon damage. |
| Open Vein | Melee ability, Physical. Requires a melee weapon | Area | 0 | 10 | 7 | None | Slash the enemies in front of you. Deals 121% to 283% weapon damage and leaves them bleeding for 220% to 589% more over 5 seconds. |
| Headlong | Melee ability, Physical | Movement | 0 | 10 | 10 | 4s | Charge toward the cursor. Nothing can hurt you on the way. Deals 218% to 524% weapon damage to everything you run down and stuns it for 0.7 seconds. |
| Gravefall | Melee ability, Physical | Movement, Area | 4 | 10 | 14 | 5s | Leap to the cursor and slam down. Deals 225% to 513% weapon damage and stuns for 0.8 seconds. |
| Dread Bellow | Melee ability | Area, Buff | 4 | 10 | 12 | 16s | Knocks enemies back and stuns them for 0.7 seconds. For 10 seconds you have 20% to 47% increased damage and +28% to 64% armor. |
| The Long Arm | Melee ability, Physical. Requires a melee weapon | Projectile | 4 | 10 | 11 | 0.6s | Throw a spinning axe that comes back to you. Deals 129% to 309% weapon damage to everything it passes, once each way. |
| Wall of Spite | Melee ability, Physical | Buff | 10 | 10 | 16 | 14s | For 6 seconds you take 36% to 63% less damage, and whatever hurts you takes 88% to 241% weapon damage in return. |
| Widowmaker | Melee ability, Physical. Requires a melee weapon | Area | 18 | 10 | 22 | 1.5s | Spin toward the cursor for 1.6 seconds, striking everything around you 9 times. Each strike deals 83% to 191% weapon damage. Attack speed adds strikes. Hold the key to keep spinning for as long as your mana lasts. |
| Gravebreaker | Melee ability, Physical. Requires a melee weapon | Area | 18 | 10 | 24 | 5s | Split the ground toward the cursor. Deals 341% to 827% weapon damage along the crack and stuns for 1 second. |

**Passives**

| Passive | Needs in tree | Max points | Effect, from 1 point to the maximum |
|---|---|---|---|
| Brutality | 0 | 5 | 8% to 40% increased physical damage. |
| The Wide Swing | 2, and Red Harvest | 1 | Red Harvest, Gravefall and Widowmaker reach 20% further. |
| No Standing Still | 2, and Headlong | 3 | +3% to 9% movement speed. Headlong and The Long Arm have +15% to 45% cooldown recovery. |
| Iron Vigil | 4 | 5 | +12% to 60% armor. |
| Behind the Gate | 7 | 5 | While you hold a shield, +3% to 15% chance to block and 7% to 35% increased physical damage. |
| Scar Tissue | 7 | 3 | +3% to 9% damage reduction. |
| Dead Weight | 10 | 3 | 12% to 36% increased damage to stunned enemies. |
| Red Communion | 10 | 3 | 2% to 6% of the damage you deal returns to you as life. |
| Executioner | 10 | 5 | +3% to 15% critical chance and +12% to 60% critical damage. |
| Long Grudge | 14, and Wall of Spite | 3 | For 4 seconds after you are hurt, 8% to 24% increased damage. |
| Headsman's Due | 18 | 5 | 8% to 40% increased damage to enemies below 40% life. |
| Butcher's Rhythm | 18 | 3 | Each kill gives +5% to 15% attack speed and +2% to 6% movement speed for 5 seconds. Stacks 5 times. |

**Masteries**

| Mastery | Needs in tree | Effect |
|---|---|---|
| Colossus | 30 | With a two-handed melee weapon you have 20% more physical damage and +20% size of strikes and projectiles. |
| The Shut Gate | 30 | With a shield you have +15% chance to block, and your limit is 65%. Each block strikes everything within 3m for 300% weapon damage, up to twice a second. |

### Ash & Storm

**Active skills**

| Skill | Kind | Tags | Needs in tree | Max points | Mana | Cooldown | Effect, from 1 point to the maximum |
|---|---|---|---|---|---|---|---|
| Pyre Bolt | Spell, Fire | Projectile, Area | 0 | 10 | 10 | None | Hurl a ball of fire that bursts on the first enemy it hits. Deals 162% base fire damage. |
| Ember Wisps | Spell, Fire | Lasting | 0 | 10 | 18 | 10s | 3 to 6 embers circle you for 10 seconds. Each deals 46% base fire damage to what it touches, up to twice a second. |
| Skybrand | Spell, Lightning | Area | 0 | 10 | 14 | 0.7s | Lightning strikes the cursor. Deals 250% base lightning damage. |
| Static Halo | Spell, Lightning | Area | 0 | 10 | 12 | 2.5s | Lightning leaps from you to every enemy in reach. Deals 320% base lightning damage. |
| Funeral Tide | Spell, Fire | Area | 4 | 10 | 16 | 1.6s | A wave of fire rolls toward the cursor. Deals 150% base fire damage and leaves enemies burning. |
| Pyre Wall | Spell, Fire | Area, Lasting | 4 | 10 | 18 | 5s | Raise a wall of fire at the cursor for 5 seconds. Deals 62% base fire damage twice a second to anything in it. |
| Forked Tongue | Spell, Lightning | None | 4 | 10 | 13 | None | Lightning strikes the enemy nearest your aim for 170% base lightning damage, then leaps to 3 to 7 more, 10% weaker each time. |
| Wandering Star | Spell, Lightning | Projectile, Area, Lasting | 4 | 10 | 20 | 4s | Send a slow orb toward the cursor. About three times a second it strikes up to 3 enemies near it for 85% base lightning damage. |
| Burning Effigy | Spell, Fire | Lasting, Area | 10 | 10 | 22 | 8s | Plant a straw man at the cursor for 9 seconds. It throws fire at the nearest enemy that bursts for 87% base fire damage. |
| Blink | Spell, Lightning | Movement, Area | 10 | 10 | 12 | 3.8s to 1.6s | Turn into lightning and strike the cursor. Deals 95% base lightning damage around the place you leave and the place you land. Its base cooldown is 3.8 to 1.6 seconds. |
| Black Weather | Spell, Lightning | Lasting | 10 | 10 | 26 | 14s | A storm follows you for 8 seconds. Twice a second it strikes an enemy near you for 150% base lightning damage. |
| Fallen Star | Spell, Fire | Area | 18 | 10 | 32 | 7s | Call a burning star down on the cursor. Deals 445% base fire damage. The ground burns for 3 seconds. |

**Passives**

| Passive | Needs in tree | Max points | Effect, from 1 point to the maximum |
|---|---|---|---|
| Kindled Marrow | 2 | 5 | 12% to 60% increased fire damage. Your fire skills leave enemies burning for 8% to 40% of the hit every second. |
| Short Candle | 2 | 5 | +4% to 20% cooldown recovery. |
| Unblinking Eye | 2 | 5 | +9% to 45% maximum mana. You recover 0.3% to 1.5% of it every second. |
| The Far Fork | 2, and Static Halo | 3 | Static Halo, Forked Tongue, Wandering Star and Black Weather reach 12% to 36% further. |
| Under Glass | 7 | 5 | You have a barrier of 6% to 30% of your maximum life, on top of what your gear gives. Enemies that hit you burn for 4 seconds, taking 50% base fire damage every second. |
| Ash in the Lungs | 7 | 3 | +4% to 12% damage reduction, and another +6% to 18% against burning enemies. |
| Smell of Rain | 7 | 3 | Your skills cost 8% to 24% less mana, and +6% to 18% damage reduction. |
| Gathering Dark | 7 | 3 | Each lightning hit gives 2% to 6% increased spell damage for 4 seconds. Stacks 5 times. |
| Room to Burn | 10 | 5 | +5% to 25% area of effect. |
| Dry Tinder | 14 | 3 | 10% to 30% increased damage to burning enemies. |
| Banked Coals | 14 | 3 | Ember Wisps, Pyre Wall, Burning Effigy, Wandering Star and Black Weather last 13% to 39% longer. |
| All Weathers | 14 | 5 | 7% to 35% increased fire, lightning and cold damage. |
| Cinderheart | 18 | 5 | Enemies that die while burning burst for 60% base fire damage. |
| Thunderhead | 18 | 5 | 13% to 65% increased lightning damage. Lightning hits have a 5% to 25% chance to stun for 1 second. |
| Conduit | 18 | 3 | Lightning skills have +4% to 12% critical chance, and their critical hits restore 2 to 4 mana. |

**Masteries**

| Mastery | Needs in tree | Effect |
|---|---|---|
| The Last Pyre | 30 | 20% more fire damage. Burning enemies take 100% more burning damage. |
| Eye of the Storm | 30 | 20% more lightning damage. Your lightning hits have a 25% chance to leap to another enemy within 5m for 60% of the damage. |

### The Grave

**Active skills**

| Skill | Kind | Tags | Needs in tree | Max points | Mana | Cooldown | Effect, from 1 point to the maximum |
|---|---|---|---|---|---|---|---|
| Ossuary Lance | Spell, Shadow | Projectile | 0 | 10 | 11 | None | Throw a lance of bone that pierces every enemy in its way. Deals 205% base shadow damage. |
| Grave Bloom | Spell, Shadow | Area | 0 | 10 | 12 | 0.4s | Bursts up to 2 to 5 corpses near the cursor. Each deals 210% base shadow damage around it. |
| Rime Shards | Spell, Cold | Projectile | 0 | 10 | 11 | None | Throw 3 to 6 shards of ice in a fan that pass through enemies. Each deals 95% base cold damage and leaves the enemy slowed. |
| Raise the Drowned | Spell, Shadow | Summon | 0 | 10 | 26 | 8s | Summon up to 2 to 5 drowned men who fight for you until they fall. Each has 42% companion base life and hits for 245% base shadow damage. |
| Shallow Grave | Spell, Shadow | Movement, Area | 4 | 10 | 14 | 5s | Sink into the ground and dig to the cursor. Nothing can hurt you on the way. Where you come up you deal 170% base shadow damage around you and leave enemies slowed. |
| Winter's Breath | Spell, Cold | Area | 4 | 10 | 20 | 6s | Enemies around you are frozen for 1.4 to 2.3 seconds. Deals 220% base cold damage. |
| Bone Choir | Spell, Shadow | Summon | 4 | 10 | 24 | 8s | Summon up to 2 to 4 bone archers who stay behind you. Each has 28% companion base life and shoots for 238% base shadow damage. |
| Leech Rite | Spell, Shadow | Area | 10 | 10 | 12 | 1.2s | Tears blood from up to 5 enemies at the cursor. Deals 190% base shadow damage and heals you for a third of it. |
| Black Benediction | Spell, Shadow | Area, Lasting | 10 | 10 | 16 | 4s | Enemies at the cursor are cursed for 6 seconds. They are slowed, take 28% to 55% more damage and suffer 32% base shadow damage every second. |
| Bone Ward | Spell | Buff | 18 | 10 | 24 | 16s | Bones circle you and absorb damage equal to 30% to 48% of your maximum life. They last until they are broken. |
| Dead of Winter | Spell, Cold | Area, Lasting | 18 | 10 | 30 | 8s | Winter falls on the cursor for 5 seconds. Twice a second it deals 110% base cold damage and leaves enemies slowed. |
| The Unburied Templar | Spell, Shadow | Summon | 18 | 10 | 40 | 20s | Summon a fallen templar. Enemies turn on him first. He has 175% companion base life and hits for 737% base shadow damage. |

**Passives**

| Passive | Needs in tree | Max points | Effect, from 1 point to the maximum |
|---|---|---|---|
| No Lamp Lit | 2 | 5 | 11% to 55% increased shadow damage. |
| Pallbearer's Pace | 2 | 3 | +4% to 12% movement speed and +6% to 18% attack speed. |
| Brittle | 2, and Rime Shards | 3 | 10% to 30% increased damage to slowed and frozen enemies. |
| Packed Earth | 2, and Raise the Drowned | 3 | Your risen dead have +12% to 36% damage reduction. |
| Stubborn Flesh | 4 | 5 | +7% to 35% maximum life. You recover 0.2% to 1.0% of it every second. |
| Cage of Ribs | 7 | 3 | You have a barrier of 5% to 15% of your maximum life, on top of what your gear gives. Your barrier comes back 0.7 to 2.1 seconds sooner. |
| Cold Trail | 7 | 3 | For 4 seconds after you use a movement ability, 10% to 30% increased damage. |
| The Long Night | 7 | 5 | 14% to 70% increased cold damage. |
| Shepherd of the Dead | 10 | 5 | Your risen dead deal 16% to 80% increased damage, have +15% to 75% life and heal 1% to 5% of it every second. |
| Thick Marrow | 14, and Leech Rite | 3 | Leech Rite heals 13% to 39% more, and Bone Ward absorbs 13% to 39% more. |
| Numb Fingers | 14 | 3 | +5% to 15% damage reduction against slowed enemies. |
| Reaper's Due | 18 | 3 | Each kill restores 2% to 6% of your maximum life and mana. |

**Masteries**

| Mastery | Needs in tree | Effect |
|---|---|---|
| The Deep Cold | 30 | 20% more cold damage and 20% more shadow damage. Killing a slowed, frozen or cursed enemy restores 8% of your barrier and mana. |
| Lord of the Drowned | 30 | You can keep one more of every companion you summon. Your allies deal 20% more damage and have +30% life. |

### The Wild

**Active skills**

| Skill | Kind | Tags | Needs in tree | Max points | Mana | Cooldown | Effect, from 1 point to the maximum |
|---|---|---|---|---|---|---|---|
| Heartseeker | Ranged ability, Physical. Requires a bow or crossbow | Arrow, Projectile | 0 | 10 | 9 | None | Loose a heavy arrow toward the cursor. Deals 239% to 581% weapon damage. |
| Iron Jaws | Ranged ability, Physical | Area | 0 | 10 | 10 | 2.5s | Set a trap at the cursor. It snaps shut on the first enemy to step in it. Deals 275% to 671% weapon damage to everything close, and leaves it stunned for 1.6 seconds and bleeding. You can have 2 to 5 at once. |
| Grave Hornets | Spell, Nature | Summon, Area, Lasting | 0 | 10 | 18 | 6s | Summon a swarm that hunts for 7 seconds. Nothing can hurt it. It deals 130% base nature damage to what it settles on, five times every 2 seconds. |
| Grasping Roots | Spell, Nature | Area | 0 | 10 | 14 | 5s | Roots burst from the ground at the cursor. Deals 165% base nature damage and leaves enemies stunned for 1.4 to 2.5 seconds. |
| Scattered Flight | Ranged ability, Physical. Requires a bow or crossbow | Arrow, Projectile | 4 | 10 | 13 | None | Loose 4 to 9 arrows in a fan. Each deals 57% to 84% weapon damage. |
| Mark of the Hunt | Ranged ability | Lasting | 4 | 10 | 6 | 2s | The enemy nearest the cursor is marked for 10 seconds. It takes 25% to 52% more damage from you and your allies, and your wolves go for it first. |
| Rot Bloom | Spell, Nature | Area, Lasting | 4 | 10 | 18 | 5s | Mushrooms swell at the cursor and burst for 230% base nature damage. The cloud they leave lasts 5 seconds. Twice a second it deals 39.1% base nature damage, and enemies in it are slowed. |
| Run of the Stag | Spell | Movement, Buff | 10 | 10 | 12 | 12s | For 4 seconds you move 58% to 85% faster and cannot be slowed. |
| Call the Old Wolf | Spell, Nature | Summon | 10 | 10 | 30 | 14s | Summon a great wolf who hunts beside you until it falls. It has 120% companion base life and bites for 662% base nature damage. Casting again heals it. |
| Green Mercy | Spell | Area, Lasting | 10 | 10 | 24 | 18s | Grow a grove at the cursor for 7 seconds. You and your allies heal 3.6% to 7.2% of maximum life every second inside it, and enemies in it are slowed. |
| Black Rain | Ranged ability, Physical. Requires a bow or crossbow | Arrow, Area, Lasting | 18 | 10 | 26 | 9s | Arrows fall on the cursor for 4 seconds. They strike everything there ten times, each for 61% to 142% weapon damage. |
| The Wild Hunt | Spell, Nature | Summon, Area | 18 | 10 | 30 | 9s | 5 spirit wolves race past you toward the cursor. What they run into takes 640% base nature damage and is stunned for 0.8 seconds. A wolf that strikes something or comes to the end of its run stays for 6 seconds and fights as your ally. Each has 40% companion base life and bites for 192% base nature damage. |

**Passives**

| Passive | Needs in tree | Max points | Effect, from 1 point to the maximum |
|---|---|---|---|
| Grey Goose | 2, and Heartseeker | 3 | Your arrows have a 14% to 42% chance to pierce what they hit. |
| Barbed Iron | 2, and Iron Jaws | 3 | 14% to 42% increased bleeding damage. Iron Jaws stuns for 0.3 to 0.9 seconds longer. |
| Light on the Leaves | 2 | 5 | +2% to 10% chance to dodge. |
| Thorned Earth | 2 | 5 | 9% to 45% increased nature damage. |
| Barkskin | 4 | 3 | +6% to 18% armor. You recover 0.3% to 0.9% of your maximum life every second. |
| Hawk's Patience | 7 | 5 | 10% to 50% increased damage to enemies more than 4m away. |
| Long Season | 7 | 3 | Grave Hornets, Grasping Roots, Rot Bloom and Green Mercy last 13% to 39% longer. |
| Steady Hand | 10 | 5 | Your arrows deal 12% to 60% increased damage and have +3% to 15% critical chance. |
| Blood Moon | 14 | 3 | 8% to 24% increased damage while you have an ally. |
| Second Quarry | 18 | 3 | Arrows that hit have a 16% to 48% chance to leap to another enemy within 5.5m. |
| Alpha | 18, and Call the Old Wolf | 5 | Your wolves have 20% to 100% increased damage, +15% to 75% life and heal faster. Each bite of the old wolf restores 0.4% to 2.0% of your maximum life, and each bite of a spirit wolf 0.1% to 0.5%. |

**Masteries**

| Mastery | Needs in tree | Effect |
|---|---|---|
| First Huntsman | 30 | 20% more ranged damage while no enemy is within 3m of you. |
| Skin of the Beast | 30 | 20% more nature damage and +10% chance to dodge. Dodging heals you for 3% of your maximum life. |

## Gear

There are ten slots: helm, amulet, weapon, armor, off hand, gloves, belt, boots and two rings.

### How an item is made

1. **Item level**: for drops, the enemy's level, or one higher from champions and bosses. In Hell every enemy is level 55 and drops get 8 levels more. You need your own level to be at least the item level − 2, and never more than 60.
2. **Rarity** decides how many modifiers it has and how strong its base is.
3. **Base** decides the slot, the damage or armor, and what it can roll.
4. **Modifiers** are picked from what that base can roll, each at most once.

| Rarity | Weapon damage and armor | Random modifiers | Name |
|---|---|---|---|
| Common | ×1 | None | Base name |
| Magic | ×1.12 | 1 or 2 | Modifier names around the base name |
| Rare | ×1.25 | 3 or 4 | Two-word name |
| Relic | ×1.42 | Fixed set, often with a power | Own name |
| Sovereign | ×1.6 | Fixed set and a power. Act bosses only | Own name |
| Infernal | ×1.85 | Fixed set and a power. Perdition | Own name |

Rings and amulets are never common. They have at least one modifier.

### Damage and armor of an item

```
weapon average = 8 × 1.09 ^ (item level − 1) × 0.82 × damage factor × rarity × random(0.93 to 1.08)
weapon damage  = 75% to 125% of the average
off hand       = 8 × 1.09 ^ (item level − 1) × damage factor × rarity × random(0.93 to 1.08), also 75% to 125%
armor          = 6 × 1.08 ^ (item level − 1) × armor factor × rarity × random(0.92 to 1.1)
```

### Spell levels on magic weapons

Every staff, wand and rod is made for one element and raises the level of your spells of that element only:

```
levels = floor(4.2 × (item level − 1) / 59 + base bonus × min(1, item level / 20) + rarity bonus + luck − 0.5), at least 0
```

- The base bonus is 1 for staves and the rods of Act II, and 0.5 for wands.
- The rarity bonus is 0 for common, 0.2 magic, 0.4 rare, 0.7 relic, 1 Sovereign and 1.5 Infernal.
- Luck is rolled between 0 and 1.
- That makes about 2 levels at item level 20, 5 at item level 60, and 7 on the best Infernal weapons.
- The element is fire, lightning, cold, nature or shadow, each as likely. That goes for every ordinary staff, rod and wand. Some relics, Sovereign and Infernal items have a fixed element, which the lists below name after the type.
- The Spider's Fang raises nature spells in the same way as a wand.
- A magic weapon can only roll "to the level of your spells" for its own element.

### How rare drops are

Each dropped item is checked against these chances, rarest first:

```
k     = (1 + bonus chance of rare gear / 100) × (1 + luck of the enemy)
relic = 0.4% × k
rare or better  = 3% × k
magic or better = 36% × √k + 20% × luck of the enemy
```

The bonus chance is your gear plus the difficulty. Luck is 0 for normal enemies, 0.5 for chests, 1.4 for elites, 3 for champions and 5 for bosses. An elite's first item is at least magic. A champion's first item and a boss's first three are at least rare, and a boss's second item has a 35% chance to be a relic.

### Two hands and the off hand

- Two-handed weapons leave no room for an off hand. Their modifiers are 50% stronger, and those of two-handed relics 30% stronger.
- Bows and crossbows leave room for a quiver only.
- A second weapon needs a melee weapon and a second wand needs a staff or wand. In practice that means a wand, since staves take both hands.
- Shields, tomes and idols go with any one-handed weapon that is not a bow or crossbow.
- An off hand that does not work with your weapon gives you nothing.

## Item types

"Names, by level" shows the first and last of six names. The name changes every 6 item levels. "At X% strength" means the modifier is rolled like any other and then multiplied by that share.

### Weapons

| Base | Names, by level | Kind | Hands | Damage factor | Speed | Attacks a second | Always has | Found in |
|---|---|---|---|---|---|---|---|---|
| sword | Notched Sword to Reliquary Blade | Melee | One | 1 | 1.25 | 2.02 | None | Any act |
| axe | Woodcutter's Axe to Widow Axe | Melee | One | 1.25 | 1 | 1.61 | None | Any act |
| mace | Cudgel to Martyr's Star | Melee | One | 1.15 | 1.08 | 1.74 | +4% armor | Any act |
| greatsword | Rusted Greatsword to Sword of the Long Vigil | Melee | Two | 1.75 | 1.08 | 1.74 | None | Any act |
| greataxe | Timber Axe to Axe of the Last Widow | Melee | Two | 2.1 | 0.88 | 1.42 | None | Any act |
| fang | Fang | Melee | One | 0.92 | 1.4 | 2.26 | None. Its Strike is nature. Always made for nature spells | The Spider's Fang only |
| maul | Post Maul to Maul of the Saints | Melee | Two | 1.95 | 0.94 | 1.52 | +8% armor | Any act |
| halberd | Bill Hook to Halberd of the Gate | Melee | Two | 1.65 | 1.14 | 1.84 | size of strikes and projectiles at 80% strength | Any act |
| staff | Gnarled Staff to Staff of the Choir | Magic | Two | 1.05 | 1.05 | 1.69 | 12% increased spell damage | Any act |
| wand | Bone Wand to Saint's Femur | Magic | One | 0.82 | 1.4 | 2.26 | +1 mana per second | Any act |
| bow | Crooked Bow to Bow of the Vigil | Bow or crossbow | One, leaves room for a quiver only | 0.95 | 1.22 | 1.97 | +3% critical chance | Any act |
| flail | Sexton's Flail to Hollowmere Knell | Melee | One | 1.22 | 1.04 | 1.68 | cooldown recovery at 70% strength | Act I |
| crossbow | Poacher's Crossbow to The Last Argument | Bow or crossbow | One, leaves room for a quiver only | 1.32 | 0.92 | 1.48 | critical chance at 80% strength | Act I |
| khopesh | Bronze Khopesh to Khopesh of Kings | Melee | One | 1.06 | 1.2 | 1.94 | critical damage at 80% strength | Act II |
| sunrod | Reed Rod to Rod of the Nine Kings | Magic | Two | 1.08 | 1.06 | 1.71 | spell damage at 80% strength | Act II |
| hornbow | Goat-Horn Bow to Bow of the Nine Suns | Bow or crossbow | One, leaves room for a quiver only | 0.86 | 1.42 | 2.29 | attack speed at 80% strength | Act II |
| cleaver | Ice Axe to Cleaver of the North | Melee | One | 1.42 | 0.92 | 1.48 | life at 80% strength | Act III |
| icicle | Splinter Wand to Wand of the Pass | Magic | One | 0.84 | 1.42 | 2.29 | critical chance at 80% strength | Act III |
| greatbow | Driftwood Bow to Great Bow of the Ice | Bow or crossbow | One, leaves room for a quiver only | 1.42 | 0.86 | 1.39 | critical damage at 90% strength | Act III |

### Off hand

| Base | Names, by level | Kind | Works with | Armor factor | Damage factor | Always has | Strength of its modifiers | Can roll | Found in |
|---|---|---|---|---|---|---|---|---|---|
| shield | Plank Shield to Aegis of Bells | Shield | any one-handed weapon that is not a bow or crossbow | 1.2 | None | chance to block at 100% strength | 100% | the modifiers listed for shields | Any act |
| quiver | Bark Quiver to Quiver of the Vigil | Quiver | a bow or crossbow | None | None | +5% attack speed; ranged damage at 55% strength | 60% | ranged damage, damage, critical chance, critical damage, attack speed, movement speed, bleeding damage, size of strikes and projectiles, damage returned as life, life | Any act |
| dagger | Paring Knife to Widow's Needle | Off-hand weapon | a melee weapon | None | 0.27 | critical chance at 50% strength | 80% | melee damage, damage, critical chance, critical damage, attack speed, bleeding damage, damage returned as life, size of strikes and projectiles, life, thorns | Any act |
| offwand | Twig Wand to Candle-Bearer's Wand | Off-hand wand | a staff or wand | None | 0.22 | spell damage at 40% strength | 60% | spell damage, fire damage, lightning damage, cold damage, nature damage, shadow damage, critical chance, critical damage, attack speed, mana, mana per second, area of effect, cooldown recovery, size of strikes and projectiles | Any act |
| tome | Damp Hymnal to Canon of the Quiet | Tome | any one-handed weapon that is not a bow or crossbow | None | None | mana at 100% strength; cooldown recovery at 60% strength | 70% | spell damage, fire damage, lightning damage, cold damage, nature damage, shadow damage, mana, mana per second, cooldown recovery, area of effect, life, critical chance | Any act |
| idol | Carved Doll to Household God | Idol | any one-handed weapon that is not a bow or crossbow | None | None | damage and life for your allies at 100% strength; life per second at 60% strength | 80% | damage and life for your allies, life, life per second, mana, mana per second, cooldown recovery, armor, better chance of rare gear, area of effect | Any act |
| coffin | Coffin Lid to Lid of the Last Rite | Shield | any one-handed weapon that is not a bow or crossbow | 1.15 | None | chance to block at 100% strength; life at 70% strength | 100% | the modifiers listed for shields | Act I |

### Armor

Armor comes in three weights. Plate has the most armor, then leather, then cloth. The weight also decides what it can roll: only cloth can have barrier, only leather can have dodge, and block only comes on shields.

| Base | Names, by level | Slot | Weight | Armor factor | Always has | Found in |
|---|---|---|---|---|---|---|
| hood | Rag Hood to Hierophant Hood | Helm | Cloth | 0.45 | None | Any act |
| cap | Hide Cap to Nightstalker Cap | Helm | Leather | 0.65 | None | Any act |
| helm | Iron Cap to Crown of Horns | Helm | Plate | 0.9 | None | Any act |
| cloth | Traveler's Tunic to Hierophant Robe | Armor | Cloth | 0.75 | +10 mana | Any act |
| leather | Worn Leathers to Nightstalker Mail | Armor | Leather | 1.15 | None | Any act |
| plate | Battered Plate to Cathedral Plate | Armor | Plate | 1.7 | None | Any act, from item level 4 |
| wraps | Rag Wraps to Hierophant Gloves | Gloves | Cloth | 0.3 | None | Any act |
| hidegloves | Worn Gloves to Nightstalker Gloves | Gloves | Leather | 0.42 | None | Any act |
| gloves | Iron Gloves to Penitent's Hands | Gloves | Plate | 0.58 | None | Any act |
| shoes | Rag Shoes to Hierophant Shoes | Boots | Cloth | 0.3 | None | Any act |
| hideboots | Worn Boots to Nightstalker Boots | Boots | Leather | 0.42 | None | Any act |
| boots | Iron Boots to Gravewalkers | Boots | Plate | 0.58 | None | Any act |
| sash | Rope Belt to Hierophant Sash | Belt | Cloth | 0.22 | None | Any act |
| strap | Hide Belt to Nightstalker Belt | Belt | Leather | 0.33 | None | Any act |
| belt | Iron Belt to Hangman's Cinch | Belt | Plate | 0.45 | None | Any act |
| veil | Mourning Veil to Veil of the Quiet | Helm | Cloth | 0.5 | mana at 80% strength | Act I |
| mask | Clay Mask to Death Mask | Helm | Leather | 0.66 | critical chance at 80% strength | Act II |
| scale | Beaded Vest to Scale of the Nine Kings | Armor | Leather | 1.25 | attack speed at 70% strength | Act II |
| furs | Wolf Furs to Mantle of the Pass | Armor | Leather | 1.3 | life per second at 90% strength | Act III |
| wolf | Wolf Hood to Hood of the First Wolf | Helm | Leather | 0.75 | life at 70% strength | Act III |

### Rings and amulets

Neither has armor or a fixed modifier. What they can roll is in the table below.

## Modifiers

```
value = (base + per item level × item level) × random(0.75 to 1.1) × strength
```

- **Strength** is 1 for most gear, 1.5 for two-handed weapons, and the share in the off hand table for off hands.
- Values are rounded, to one decimal for life return and recovery per second, and to whole numbers for the rest. Whole numbers are never below 1.
- **Weight** is how often a modifier is picked next to the others that fit.
- If a base always has a modifier and also rolls it, the two add up.
- The same modifier on different items always adds up. What it adds to, and its limit, is in the sections above.
- A slot in the table applies to armor pieces only in the weights listed. Quivers, second weapons and wands, tomes and idols have their own lists under [Off hand](#off-hand-1).

| Modifier | Prefix | Suffix | Base + per item level | Roll at item level 60 | Weight | Slots | Armor weights |
|---|---|---|---|---|---|---|---|
| X% increased melee damage | Brutal | of the Butcher | 8 + 1.6 | 78 to 114 | 1 | weapon (melee), ring, helm, chest, gloves | plate |
| X% increased ranged damage | Far-Sighted | of the Hunt | 8 + 1.6 | 78 to 114 | 1 | weapon (bows), ring, helm, chest, gloves | leather |
| X% increased spell damage | Occult | of the Occult | 8 + 1.6 | 78 to 114 | 1 | weapon (magic), ring, amulet, helm, chest, gloves | cloth |
| X% increased physical damage | Heavy | of the Anvil | 10 + 1.9 | 93 to 136 | 0.6 | weapon (melee, bows), ring, amulet, helm, chest, gloves | leather, plate |
| X% increased fire damage | Smouldering | of Embers | 10 + 1.9 | 93 to 136 | 0.4 | weapon (magic), ring, amulet, helm, chest, gloves | cloth |
| X% increased lightning damage | Crackling | of Storms | 10 + 1.9 | 93 to 136 | 0.4 | weapon (magic), ring, amulet, helm, chest, gloves | cloth |
| X% increased cold damage | Frozen | of Winter | 10 + 1.9 | 93 to 136 | 0.4 | weapon (magic), ring, amulet, helm, chest, gloves | cloth |
| X% increased nature damage | Wild | of Thorn and Root | 10 + 1.9 | 93 to 136 | 0.4 | weapon (magic), ring, amulet, helm, chest, gloves | cloth |
| X% increased shadow damage | Dim | of Dusk | 10 + 1.9 | 93 to 136 | 0.4 | weapon (magic), ring, amulet, helm, chest, gloves | cloth |
| X% increased bleeding damage | Jagged | of Open Wounds | 12 + 1.4 | 72 to 106 | 1 | weapon (melee, bows), amulet, gloves, belt | leather, plate |
| X% increased damage and life for your allies | Shepherding | of the Pack | 6 + 0.7 | 36 to 53 | 1 | helm, amulet, belt, chest | cloth, leather |
| +X life | Hale | of the Ox | 8 + 3.4 | 159 to 233 | 1 | helm, chest, belt, shield, ring, amulet, boots, gloves | any |
| +X mana | Seeing | of the Well | 6 + 1.7 | 81 to 119 | 1 | helm, chest, belt, boots, ring, amulet, weapon | cloth |
| +X% armor | Warded | of the Wall | 6 + 0.7 | 36 to 53 | 1 | helm, chest, shield, gloves, boots, belt | leather, plate |
| X% increased damage | Cruel | of Slaughter | 5 + 1.1 | 53 to 78 | 0.35 | weapon, ring, amulet, gloves | any |
| +X% critical chance | Keen | of Piercing | 2 + 0.13 | 7 to 11 | 1 | weapon, ring, amulet, gloves | any |
| +X% critical damage | Vicious | of Ruin | 10 + 1.1 | 57 to 84 | 1 | weapon, ring, amulet | not on armor |
| +X% attack speed | Swift | of Haste | 4 + 0.3 | 17 to 24 | 1 | weapon, gloves, ring | cloth, leather |
| +X% movement speed | Fleet | of the Hare | 4 + 0.3 | 17 to 24 | 1 | boots, belt | any |
| X% of damage returned as life | Thirsting | of the Leech | 1.5 + 0.07 | 4.3 to 6.3 | 1 | weapon, ring, amulet, gloves | leather, plate |
| +X life per second | Mending | of Rest | 0.6 + 0.16 | 7.6 to 11.2 | 1 | belt, chest, amulet, ring, helm | any |
| +X mana per second | Quiet | of Stillness | 0.4 + 0.07 | 3.5 to 5.1 | 1 | helm, amulet, ring, weapon | cloth |
| +X barrier | Veiled | of the Veil | 8 + 4 | 186 to 273 | 1 | helm, chest, gloves, boots, belt | cloth |
| +X% chance to dodge | Slippery | of Smoke | 2 + 0.06 | 4 to 6 | 1 | helm, chest, gloves, boots, belt | leather |
| +X% chance to block | Stalwart | of the Gate | 9 + 0.1 | 11 to 17 | 1 | shield | not on armor |
| +X% damage reduction | Enduring | of Endurance | 2 + 0.07 | 5 to 7 | 0.3 | helm, chest, gloves, boots, belt, shield, amulet | any |
| +X% physical damage reduction | Tempered | of the Anvil Wall | 7 + 0.25 | 17 to 24 | 0.4 | helm, chest, gloves, boots, belt, shield, ring, amulet | any |
| +X% fire damage reduction | Sooted | of the Hearth | 7 + 0.25 | 17 to 24 | 0.28 | helm, chest, gloves, boots, belt, shield, ring, amulet | any |
| +X% lightning damage reduction | Grounded | of the Lightning Rod | 7 + 0.25 | 17 to 24 | 0.28 | helm, chest, gloves, boots, belt, shield, ring, amulet | any |
| +X% cold damage reduction | Lined | of the Long Fire | 7 + 0.25 | 17 to 24 | 0.28 | helm, chest, gloves, boots, belt, shield, ring, amulet | any |
| +X% nature damage reduction | Tanned | of the Antidote | 7 + 0.25 | 17 to 24 | 0.28 | helm, chest, gloves, boots, belt, shield, ring, amulet | any |
| +X% shadow damage reduction | Blessed | of the Lamp | 7 + 0.25 | 17 to 24 | 0.28 | helm, chest, gloves, boots, belt, shield, ring, amulet | any |
| +X% size of strikes and projectiles | Sweeping | of the Giant | 5 + 0.2 | 13 to 19 | 1 | weapon, gloves, ring, boots | leather, plate |
| +X% area of effect | Spreading | of the Flood | 4 + 0.17 | 11 to 16 | 1 | weapon, helm, amulet, belt | cloth |
| +X to the level of your fire spells | Pyric | of the Pyre | 0.7 + 0 | 1 to 1 | 0.2 | weapon (magic) | not on armor |
| +X to the level of your lightning spells | Thundering | of Thunder | 0.7 + 0 | 1 to 1 | 0.2 | weapon (magic) | not on armor |
| +X to the level of your cold spells | Rimed | of Rime | 0.7 + 0 | 1 to 1 | 0.2 | weapon (magic) | not on armor |
| +X to the level of your nature spells | Verdant | of the Green | 0.7 + 0 | 1 to 1 | 0.2 | weapon (magic) | not on armor |
| +X to the level of your shadow spells | Sepulchral | of the Grave | 0.7 + 0 | 1 to 1 | 0.2 | weapon (magic) | not on armor |
| +X% cooldown recovery for movement abilities | Restless | of the Road | 10 + 0.6 | 35 to 51 | 1 | boots | any |
| +X% cooldown recovery | Tireless | of the Hourglass | 4.5 + 0.375 | 20 to 30 | 1 | helm, amulet, belt, shield | any |
| Attackers take X damage | Barbed | of Thorns | 3 + 1.6 | 74 to 109 | 1 | chest, shield, helm | plate |
| +X% gold found | Miser's | of Greed | 10 + 1.2 | 62 to 90 | 1 | ring, amulet, belt, boots, gloves | any |
| +X% better chance of rare gear | Lucky | of Omens | 6 + 0.7 | 36 to 53 | 1 | ring, amulet, boots, helm | any |

### Limits

| Stat | Limit |
|---|---|
| Critical chance | 75%, before Conduit and Steady Hand |
| Damage returned as life | 15% |
| Dodge | 50% |
| Block | 50%, or 65% with The Shut Gate |
| Damage reduction for one element | 75% |
| Damage taken off by armor | 78% |
| Size of strikes and projectiles, area of effect | 75% each |
| Movement speed | 60%, before Run of the Stag |
| Attack speed, cooldown recovery, damage bonuses, critical damage, barrier | None |

## Relics, Sovereign and Infernal items

Every element and every way of fighting has at least one item of each of the three rarities.

These always have the same modifiers. The number after × is their strength next to a normal roll. What the base always has is added on top. A power counts once for each item that has it only where it adds skill levels or companions. Everything else works the same with one or two.

### Relics

A relic drops in one act, and in Perdition. The one marked "Hell only" is rarer than the rest.

| Item | Type | Where | Modifiers | Power |
|---|---|---|---|---|
| Mourning Star | Weapon (mace) | Act I | melee damage ×1.4, critical damage ×1.4, life ×1 | Slain enemies burst in black fire. |
| The Quiet Heir | Weapon (sword) | Act I | attack speed ×1.7, damage returned as life ×1.5, critical chance ×1.3 | None |
| Gallowmaid | Weapon (axe) | Act I | melee damage ×1.7, critical chance ×1.4, movement speed ×1 | None |
| Vigil's End | Weapon (staff) | Act I | spell damage ×2, mana ×1.5, mana per second ×1.5 | +1 to every castable skill you have learned. |
| Saint Orrin's Finger | Weapon (wand), lightning spells | Act I | spell damage ×1.6, attack speed ×1.4, cooldown recovery ×1.3 | Critical hits call down lightning. |
| The Hollow Crown | Helm (helm) | Act I | life ×1.4, melee damage ×1.5, cooldown recovery ×1.5 | +1 to every castable skill you have learned in Steel. |
| Bellringer's Shroud | Armor (cloth) | Act I | spell damage ×1.5, mana ×1.8, barrier ×1.6 | None |
| Hide of the Moor Beast | Armor (leather) | Act I | life ×1.7, life per second ×2, chance to dodge ×1.3 | None |
| Penance | Armor (plate) | Act I | life ×1.7, thorns ×3, armor ×1.6 | None |
| Hands of the Midwife | Gloves (wraps) | Act I | attack speed ×1.6, critical chance ×1.5, life ×1 | None |
| Fen Striders | Boots (hideboots) | Act I | movement speed ×2.1, chance to dodge ×1.4, better chance of rare gear ×1.5 | None |
| Hangman's Tithe | Belt (sash) | Act I | gold found ×2.5, life ×1.5, cooldown recovery ×1.3 | None |
| Oath of Vesper | Ring (ring) | Act I | damage ×2.2, critical chance ×1.2 | None |
| The Drowned Rosary | Amulet (amulet) | Act I | shadow damage ×1.5, life ×1.5, mana per second ×1.6 | +1 to every castable skill you have learned in The Grave. |
| An Apology in Iron | Weapon (flail) | Act I | melee damage ×1.4, life ×1.5, cooldown recovery ×1.3 | Slain enemies burst in black fire. |
| A Long Way from Home | Weapon (bow) | Act I | ranged damage ×1.4, critical chance ×1.4, movement speed ×1 | Your arrows pass through everything they hit. |
| The Butcher's Daughter | Weapon (axe) | Act I | melee damage ×1.6, bleeding damage ×1.8, physical damage ×1.2 | Your melee hits open wounds that bleed for 60% of the hit over 4 seconds. Three can add together. |
| Leechwife's Thread | Amulet (amulet) | Act I | bleeding damage ×2, life ×1.4, damage returned as life ×1.2 | Bleeding enemies feed you: you heal for 10% of the bleeding damage you deal. |
| The Shepherd's Bell | Helm (hood) | Act I | damage and life for your allies ×2, life ×1.4, mana ×1.3 | You can keep one more of every companion you summon. |
| Both Hands Full | Gloves (hidegloves) | Act I | ranged damage ×1.8, attack speed ×1.4, critical chance ×1.2 | Heartseeker splits in two on the first enemy it hits. |
| Ash of a Dead Star | Weapon (wand), fire spells | Act I | fire damage ×2, critical chance ×1.4, mana ×1.4 | Fallen Star brings two lesser stars down beside it. |
| The Sexton's Long Reach | Weapon (flail) | Act I | size of strikes and projectiles ×2, melee damage ×1.5, life ×1.3 | Every third swing of Strike, Red Harvest or Open Vein reaches 60% further. |
| Sermon to the Back Row | Weapon (staff) | Act I | spell damage ×1.7, area of effect ×2, mana per second ×1.5 | None |
| Hands Too Large | Gloves (gloves) | Act I | size of strikes and projectiles ×1.9, melee damage ×1.3, life ×1.3 | None |
| Somebody Else's Knife | Off-hand weapon (dagger) | Act I | melee damage ×1.1, bleeding damage ×1.4, critical chance ×0.8 | Your melee hits open wounds that bleed for 60% of the hit over 4 seconds. Three can add together. |
| The Abbot's Marginalia | Tome (tome) | Act I | spell damage ×1.2, mana ×1.6, mana per second ×1.3 | Your skills cost 25% less mana. |
| The Gallows' Share | Weapon (greataxe) | Act I | melee damage ×1.6, critical damage ×1.4, life ×1.2 | Your melee hits kill enemies below 15% life outright, unless they are champions or bosses. |
| The Door Held Shut | Shield (shield) | Act I | life ×1.6, armor ×1.5, physical damage reduction ×1.6 | Each block restores 4% of your maximum life. |
| Who Goes There | Helm (cap) | Act I | chance to dodge ×1.6, ranged damage ×1.5, critical chance ×1.2 | For 3 seconds after you dodge, you have 40% increased damage. |
| The Poacher's Alibi | Weapon (crossbow) | Act I | ranged damage ×1.6, critical chance ×1.3, life ×1.2 | Your arrows deal 25% more damage to enemies within 4m. |
| Crescent of Khet | Weapon (khopesh) | Act II | melee damage ×1.5, attack speed ×1.4, damage returned as life ×1 | Critical hits call down lightning. |
| Eye of the Sunless | Amulet (amulet) | Act II | critical chance ×1.7, critical damage ×1.6, mana ×1.2 | None |
| The Noon That Stayed | Weapon (sunrod), fire spells | Act II | spell damage ×1.6, fire damage ×1.8, mana ×1.4 | Your hits set enemies alight. |
| Mouth of the Dry Well | Helm (mask) | Act II | spell damage ×1.4, mana ×1.7, cooldown recovery ×1.6 | None |
| Wrappings of the First Priest | Armor (cloth) | Act II | spell damage ×1.7, barrier ×1.6, mana ×1.6 | +1 to every castable skill you have learned in Ash & Storm. |
| Scarab King's Shell | Shield (shield) | Act II | armor ×1.8, thorns ×3, life ×1.4 | None |
| The Jackal's Due | Gloves (hidegloves) | Act II | attack speed ×1.7, damage returned as life ×1.5, critical damage ×1.4 | None |
| Nine-League Dust | Boots (hideboots) | Act II | movement speed ×2.2, attack speed ×1.3, better chance of rare gear ×1.6 | None |
| Tomb-Robber's Luck | Ring (ring) | Act II | gold found ×2.4, better chance of rare gear ×2, critical chance ×1.4 | None |
| The Caravan's Last Word | Weapon (hornbow) | Act II | attack speed ×1.7, ranged damage ×1.3, damage returned as life ×1 | The farther your arrows fly, the more damage they deal, up to 40% more damage. |
| Ninety Small Cuts | Weapon (khopesh) | Act II | attack speed ×1.6, bleeding damage ×1.9, critical chance ×1.3 | You have 30% increased damage to bleeding enemies. |
| Quiver of the Sand Sea | Belt (strap) | Act II | ranged damage ×1.9, critical chance ×1.2, life ×1.4 | Your arrows are barbed. Enemies they hit bleed for 50% of the hit over 4 seconds. Three can add together. |
| The Unfinished Sentence | Weapon (sunrod) | Act II | spell damage ×1.9, cooldown recovery ×1.5, mana ×1.3 | One spell in five is cast a second time, for free. |
| Dervish's Face | Helm (mask) | Act II | melee damage ×1.8, damage returned as life ×1.2, attack speed ×1.2 | Widowmaker has no cooldown, reaches 30% further and spins for one second longer. |
| The Flood That Never Came | Amulet (amulet) | Act II | spell damage ×1.6, area of effect ×2, mana ×1.4 | One in four bursts from your area skills ripples outward, striking again 50% wider for 40% of the damage. |
| What the Horizon Keeps | Ring (ring) | Act II | size of strikes and projectiles ×1.7, area of effect ×1.7, critical chance ×1.2 | None |
| The Quiet Brother | Off-hand weapon (dagger) | Act II | attack speed ×1.1, melee damage ×0.9, damage returned as life ×0.9 | Your off hand strikes as hard as your main hand. |
| Second Opinion | Off-hand wand (offwand) | Act II | spell damage ×1.7, critical chance ×0.8 | Your off hand strikes as hard as your main hand. |
| The Gatekeeper's Reach | Weapon (halberd) | Act II | melee damage ×1.6, size of strikes and projectiles ×1.4, attack speed ×1.2 | Your melee abilities strike a second time for 30% of the damage. |
| Hands of Still Water | Gloves (wraps) | Act II | barrier ×1.8, spell damage ×1.5, mana ×1.2 | You have 25% increased damage while your barrier holds. |
| Seven Small Mercies | Ring (ring) | Act II | physical damage reduction ×0.9, fire damage reduction ×0.9, lightning damage reduction ×0.9, cold damage reduction ×0.9, nature damage reduction ×0.9, shadow damage reduction ×0.9, damage reduction ×0.9 | None |
| The Scribe's Thumb | Weapon (wand), shadow spells | Act II | shadow damage ×1.8, spell damage ×1.4, critical chance ×1.3 | You have 40% increased shadow damage to enemies below half life. |
| Winterwake | Shield (shield) | Act III | armor ×1.7, life ×1.6, thorns ×2 | Anything that strikes you is slowed. |
| Grandfather's Tooth | Weapon (cleaver) | Act III | melee damage ×1.5, life ×1.6, critical damage ×1.3 | Slain enemies burst in black fire. |
| Rimewalkers | Boots (boots) | Act III | movement speed ×1.9, armor ×1.7, cold damage reduction ×1.8 | Anything that strikes you is slowed. |
| The Last Ember | Ring (ring) | Act III | damage ×1.5, life per second ×1.8, life ×1.2 | +1 to every castable skill you have learned. |
| Hroald's Regret | Weapon (mace) | Act III | melee damage ×1.5, life ×1.4, critical damage ×1.5 | Your hits leave enemies slowed. |
| Needle of Old Yrsa | Weapon (icicle), cold spells | Act III | cold damage ×1.9, attack speed ×1.5, mana per second ×1.5 | Your hits leave enemies slowed. |
| What the Wolf Left | Helm (wolf) | Act III | critical chance ×1.6, life ×1.5, damage returned as life ×1.3 | None |
| Skin of the Pale Mother | Armor (furs) | Act III | life ×1.9, life per second ×2.2, chance to dodge ×1.2 | None |
| Fists of the Ninth Son | Gloves (gloves) | Act III | melee damage ×1.4, critical chance ×1.5, life ×1.2 | None |
| Belt of Nine Winters | Belt (belt) | Act III | life ×1.8, cold damage reduction ×2, life per second ×1.6 | None |
| A Breath, Held | Amulet (amulet) | Act III | cooldown recovery ×1.8, mana ×1.6, nature damage ×1.5 | +1 to every castable skill you have learned in The Wild. |
| Widow's Watch | Weapon (greatbow) | Act III | ranged damage ×1.5, critical damage ×1.6, life ×1.2 | Your hits leave enemies slowed. |
| The Red Thaw | Weapon (cleaver) | Act III | melee damage ×1.7, bleeding damage ×1.7, life ×1.3 | When a bleeding enemy dies, its wounds open on everything nearby. |
| Trapper's Locket | Amulet (amulet) | Act III | ranged damage ×1.7, critical chance ×1.4, life ×1.3 | Iron Jaws sets two traps at once, and you can keep twice as many. |
| Three Candles on the Ice | Ring (ring) | Act III | spell damage ×2.9, mana per second ×1.6 | A spell of a different element from your last one deals 35% more damage. |
| The Long Way Down | Boots (boots) | Act III | movement speed ×1.7, melee damage ×1.5, armor ×1.4 | Movement abilities have +100% cooldown recovery. |
| Mother of the Pack | Armor (furs) | Act III | damage and life for your allies ×1.9, life ×1.6, life per second ×1.6 | While you have an ally, it takes 30% of every blow meant for you. |
| A Drift, Left Alone | Helm (hood) | Act III | area of effect ×1.9, spell damage ×1.6, life ×1.3 | Black Rain, Dead of Winter, Rot Bloom and Green Mercy spread 10% wider each second, up to 40%. |
| The Harpooner's Promise | Weapon (greatbow) | Act III | size of strikes and projectiles ×2.1, ranged damage ×1.6, critical damage ×1.4 | Your arrows pass through everything they hit. |
| The Goose That Would Not Land | Quiver (quiver) | Act III | ranged damage ×1.1, critical damage ×1.1, attack speed ×0.9 | Scattered Flight looses three more arrows. |
| Small God of the Pass | Idol (idol) | Act III | damage and life for your allies ×2, life ×1.6, cooldown recovery ×1.4 | Your allies attack 35% faster. |
| What the Mountain Said | Weapon (maul) | Act III | melee damage ×1.6, armor ×1.6, life ×1.4 | Your stuns last 50% longer, and you have 30% increased damage to stunned enemies. |
| Slippers of the Sleepwalker | Boots (shoes) | Act III | cooldown recovery for movement abilities ×1.8, barrier ×1.5, movement speed ×1.3 | Movement abilities restore 20% of your barrier. |
| A Seed, Still Warm | Weapon (staff), nature spells | Act III | nature damage ×1.9, spell damage ×1.5, mana per second ×1.4 | Killing an enemy with a nature hit heals you and your allies for 3% of maximum life. |
| The Spider's Fang | Dagger (fang) | Hell only | damage and life for your allies ×2.2, nature damage ×1.6, attack speed ×1.1 | When an enemy dies, a spider eats its way out of the corpse and fights for you for 35 seconds. You can have 12. After that, a corpse feeds the spider with the least time left, and it starts again. Your spiders are a nature summon at spell level 10, raised by whatever raises the level of your nature spells. |

### Sovereign items

Each act boss carries his own. He leaves one the first time you kill him on a difficulty, and 20% of the time after that.

| Item | Type | Where | Modifiers | Power |
|---|---|---|---|---|
| The King's Last Order | Weapon (sword) | Malachar, the Hollow King | melee damage ×2, critical chance ×1.7, damage returned as life ×1.5 | Every fourth Strike or melee ability throws out a ring of bone lances. |
| Tongue of the Ninth Bell | Weapon (staff), shadow spells | Malachar, the Hollow King | spell damage ×2.4, mana ×1.7, cooldown recovery ×1.7 | One skill in four tolls the bell, stunning and wounding everything near you. |
| Malachar's Refusal | Helm (helm) | Malachar, the Hollow King | life ×2, damage ×2.2 | A killing blow leaves you standing with 40% life, untouchable for 3 seconds. Once every 60 seconds. |
| Regicide | Weapon (crossbow) | Malachar, the Hollow King | ranged damage ×2, critical chance ×1.8, critical damage ×1.6 | Your arrows pass through everything, and deal 25% more damage for each enemy they have passed through. |
| The Cupbearer's Apology | Off-hand weapon (dagger) | Malachar, the Hollow King | melee damage ×1.4, critical chance ×1.2, damage returned as life ×1.1 | Every third Strike or melee ability, your off hand cuts everything around you as hard as your main hand. |
| The Psalm He Struck Out | Tome (tome) | Malachar, the Hollow King | spell damage ×1.5, mana ×1.8, cooldown recovery ×1.4 | One skill in five costs no mana and can be used again at once, but never two in a row. |
| The Coffin He Would Not Lie In | Shield (coffin) | Malachar, the Hollow King | life ×1.9, armor ×1.7, thorns ×2.6 | Each block gives 8% more damage for 5 seconds. Stacks 5 times. |
| The Headsman's Apprentice | Weapon (greatsword) | Malachar, the Hollow King | melee damage ×1.9, bleeding damage ×2, critical damage ×1.6 | Critical melee hits on a bleeding enemy deal a second of its bleeding at once. |
| The Choir That Stayed | Idol (idol) | Malachar, the Hollow King | damage and life for your allies ×2.4, life ×1.8, cooldown recovery ×1.5 | You and your allies deal 4% more damage for each ally you have, up to 32%. |
| Sickle of the Buried Sun | Weapon (khopesh) | Khet-Amun, the Sunless Pharaoh | melee damage ×1.9, attack speed ×1.8, critical damage ×1.8 | One hit in eight drags a burning star down onto the enemy. |
| Scepter of Khet-Amun | Weapon (sunrod) | Khet-Amun, the Sunless Pharaoh | spell damage ×2.4, mana per second ×1.9, critical chance ×1.7 | Every projectile you throw is joined by two lesser ones. |
| The Fifth Canopic Jar | Amulet (amulet) | Khet-Amun, the Sunless Pharaoh | life ×1.8, damage ×2.4 | Every 8 seconds, sand swallows one hit whole and stuns everything near you. |
| The Long Noon | Weapon (hornbow) | Khet-Amun, the Sunless Pharaoh | ranged damage ×1.8, attack speed ×1.9, critical chance ×1.6 | Every fourth time you loose arrows, five shafts of sunlight follow them. |
| The Lesser Light | Off-hand wand (offwand) | Khet-Amun, the Sunless Pharaoh | spell damage ×1.7, critical chance ×1 | Your off hand throws three bolts instead of one, and does so after every third spell as well. |
| Twelve Hours of Dark | Quiver (quiver) | Khet-Amun, the Sunless Pharaoh | ranged damage ×1.4, physical damage ×0.9, attack speed ×1.1 | Your arrows burst on the first enemy they hit, burning everything near for 35% of the damage. |
| The Storm He Kept Below | Weapon (staff), lightning spells | Khet-Amun, the Sunless Pharaoh | spell damage ×2, lightning damage ×2.2, cooldown recovery ×1.6 | Every fifth lightning hit on an enemy bursts, striking everything within 2.5m for 150% of the damage. |
| Footprints Leading In | Boots (hideboots) | Khet-Amun, the Sunless Pharaoh | chance to dodge ×1.9, movement speed ×1.8, damage ×1.8 | After you dodge, your next hit is a critical hit and deals 100% more damage. |
| Avalanche | Weapon (cleaver) | Ymrath, the Winter That Walks | melee damage ×2, life ×1.9, critical chance ×1.6 | Your hits leave enemies slowed. Slowed enemies shatter into ice shards when they die. |
| The Eaves of Heaven | Weapon (icicle), cold spells | Ymrath, the Winter That Walks | spell damage ×1.6, cold damage ×1.8, attack speed ×1.6, critical damage ×1.7 | Your hits leave enemies slowed. You have 35% increased damage to slowed enemies. |
| Winterheart | Armor (furs) | Ymrath, the Winter That Walks | life ×2.2, armor ×1.9, life per second ×2 | A blizzard follows you, slowing and cutting everything it touches. |
| Antlers of the First Snow | Weapon (greatbow) | Ymrath, the Winter That Walks | ranged damage ×2, critical damage ×2, life ×1.6 | Critical hits with arrows freeze the enemy and burst into shards of ice. |
| A Splinter of the Pole | Off-hand weapon (dagger) | Ymrath, the Winter That Walks | melee damage ×1.3, critical damage ×1.4, attack speed ×1.1 | One in four cuts of your off hand and one in ten hits of your melee abilities freeze the enemy. Against stunned and frozen enemies your off hand deals 200% more damage, and your melee abilities have 40% increased damage. |
| The Book of Unmelted Names | Tome (tome) | Ymrath, the Winter That Walks | spell damage ×1.5, mana ×1.9, mana per second ×1.4 | The fuller your mana, the higher your spell damage, up to 30% increased spell damage. |
| What Grew in His Shadow | Weapon (staff), nature spells | Ymrath, the Winter That Walks | spell damage ×2, nature damage ×2.2, life per second ×2 | One nature hit in five leaps to 3 other enemies within 5m for 60% of the damage. |
| The Quiet Under the Snow | Armor (cloth) | Ymrath, the Winter That Walks | barrier ×2.2, spell damage ×1.9, mana ×1.7 | When your barrier breaks, everything within 4m is frozen for 2 seconds and half of your barrier comes back. Once every 15 seconds. |
| The Hole in the Ice | Gloves (hidegloves) | Ymrath, the Winter That Walks | ranged damage ×2, bleeding damage ×2, critical chance ×1.5 | Iron Jaws opens again after it snaps, twice. |

### Infernal items

These come from Ozrakh in Perdition. Other enemies there, and the elites that come out of a portal from Perdition in Hell, leave one rarely.

| Item | Type | Where | Modifiers | Power |
|---|---|---|---|---|
| The Door That Opened | Weapon (cleaver) | Ozrakh, Who Lit the First Fire | physical damage ×2.2, melee damage ×2.4, critical damage ×2.2, damage returned as life ×1.6 | Every fifth melee hit splits the ground, and fire runs out along the wound. |
| First Fire | Weapon (staff), fire spells | Ozrakh, Who Lit the First Fire | spell damage ×2.8, fire damage ×2.6, mana ×2, cooldown recovery ×1.8 | Your magic sets enemies alight. Burning deals 200% more damage and spreads to anything near. |
| What the Dark Drew Back | Weapon (greatbow) | Ozrakh, Who Lit the First Fire | physical damage ×2.1, ranged damage ×2.4, critical chance ×2, attack speed ×1.6 | Your arrows brand what they hit. Every sixth brings a pillar of fire down on everything branded. |
| Crown of the First Sinner | Helm (helm) | Ozrakh, Who Lit the First Fire | life ×2.4, armor ×2, cooldown recovery ×1.6 | +2 to every castable skill you have learned. |
| Skin of Ozrakh | Armor (plate) | Ozrakh, Who Lit the First Fire | life ×2.6, armor ×2.4, life per second ×2.6, thorns ×3.5 | Below half life you take 35% less damage and burn everything near you. |
| The Eye That Stayed Below | Ring (ring) | Ozrakh, Who Lit the First Fire | damage ×3, critical chance ×1.8, attack speed ×1.4 | Each kill gives 4% increased damage for 8 seconds, up to 60%. |
| What the Left Hand Did | Off-hand weapon (dagger) | Ozrakh, Who Lit the First Fire | melee damage ×1.7, physical damage ×1.2, critical chance ×1.3, damage returned as life ×1.2 | Your off hand strikes as hard as your main hand, and follows Red Harvest and Open Vein as well as Strike. |
| The Match | Off-hand wand (offwand) | Ozrakh, Who Lit the First Fire | spell damage ×1.8, critical damage ×1.1, critical chance ×1 | Your off hand throws bursting fire as hard as your main hand, and throws it after every spell as well as Strike. |
| Arrows That Were Never Loosed | Quiver (quiver) | Ozrakh, Who Lit the First Fire | ranged damage ×1.7, physical damage ×1.2, critical damage ×1.4, attack speed ×1.2 | Your arrows always leap on to another enemy, up to three times, 20% weaker each time. |
| His Own Account | Tome (tome) | Ozrakh, Who Lit the First Fire | spell damage ×2.6, cooldown recovery ×1.6, mana ×2.2 | One spell in three is cast a second time, for free. |
| The Silence Before Thunder | Weapon (wand), lightning spells | Ozrakh, Who Lit the First Fire | spell damage ×2.2, lightning damage ×2.5, critical chance ×1.9 | Critical hits with lightning strike the enemy again for 40% of the damage, up to twice. |
| The Cold Before Fire | Weapon (staff), cold spells | Ozrakh, Who Lit the First Fire | spell damage ×2.5, cold damage ×2.6, mana ×2 | One cold hit in four freezes the enemy for 1 second. You deal 40% more damage to frozen enemies. |
| The Root He Could Not Burn | Weapon (staff), nature spells | Ozrakh, Who Lit the First Fire | spell damage ×2.5, nature damage ×2.6, life per second ×2.4 | Each nature hit gives 2% more nature damage for 5 seconds, up to 50%. |
| What Casts No Shadow | Weapon (wand), shadow spells | Ozrakh, Who Lit the First Fire | spell damage ×2.2, shadow damage ×2.5, cooldown recovery ×1.7 | Your shadow hits leave enemies cursed for 4 seconds, taking 30% more damage. |
| The Weight of the First Stone | Weapon (maul) | Ozrakh, Who Lit the First Fire | melee damage ×2.2, bleeding damage ×2.4, physical damage ×2 | Your melee hits open wounds that bleed for 100% of the hit over 4 seconds. Three can add together. You deal 30% more damage to bleeding enemies. |
| The Far Side of the Door | Shield (shield) | Ozrakh, Who Lit the First Fire | life ×2.3, armor ×2.1, thorns ×3.2 | Each block strikes everything within 4m for 400% weapon damage as fire and leaves it burning, up to twice a second. |
| Those Who Followed Him Down | Idol (idol) | Ozrakh, Who Lit the First Fire | damage and life for your allies ×2.8, life ×2.2, cooldown recovery ×1.7 | You can keep two more of every companion you summon. |
| The Dark He Slept In | Helm (hood) | Ozrakh, Who Lit the First Fire | barrier ×2.4, spell damage ×2.2, mana ×2 | Your barrier comes back after 3 seconds without being hurt, instead of 6. You deal 20% more damage while it holds. |
| The Step He Never Took | Boots (hideboots) | Ozrakh, Who Lit the First Fire | chance to dodge ×2, movement speed ×2.1, damage ×2.2 | For 3 seconds after you dodge, you deal 30% more damage. Once every 4 seconds, a dodge also lets nothing hurt you for 1 second. |
| Where the Ground Bites | Weapon (crossbow) | Ozrakh, Who Lit the First Fire | ranged damage ×2.3, critical chance ×1.8, bleeding damage ×2.2 | Iron Jaws catches everything within 4m and deals 50% more damage. |

### Offerings

The way to Ozrakh opens for one offering from each act boss, and those only drop in Hell. Each act boss leaves one 40% of the time at Damnation 1, and 15% more often for each level after that. From Damnation 5 on one always drops, and the rest is the chance of a second:

| Damnation | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| First offering | 40% | 55% | 70% | 85% | 100% | 100% | 100% | 100% | 100% | 100% |
| Second offering | 0% | 0% | 0% | 0% | 0% | 15% | 30% | 45% | 60% | 75% |

### Corrupted items

The altar in the shack outside Hollowmere, which only opens in Hell, takes one Ember of the First Fire to corrupt an item. The item gets the base stats of an Infernal item of its own level:

- Damage and armor are multiplied by the Infernal rarity factor (1.85) divided by the item's own. That is ×1.85 for common, ×1.65 magic, ×1.48 rare, ×1.30 relic and ×1.16 Sovereign. How well the item rolled stays the same.
- The spell levels on a magic weapon become what an Infernal weapon of that level usually has, if that is more.
- Item level, modifiers, unique power and rarity do not change.
- An item can only be corrupted once, and Infernal items cannot be. Neither can items without damage, armor or spell levels, such as rings and amulets.

The bounty hunter's quest in Hell gives one ember. Ozrakh leaves one 20% of the time at Damnation 1, and 8% more often for each level after that, up to 92% at Damnation 10.

## Enemies

```
life   = 28 × 1.15 ^ (level − 1) × life factor × rank × difficulty × act × random(0.92 to 1.08)
damage = P(level) × min(0.155, 0.047 + 0.0036 × (level − 1)) × damage factor × rank × difficulty × act
P(l)   = 116 + 23.2 × l + 0.4 × l²
```

P is roughly the life of a normally equipped player of that level, so enemy damage is a share of your life. Every blow is a multiple of this damage, 1 for a normal attack. Enemies do not land critical hits.

| Rank | Life | Damage |
|---|---|---|
| Normal | ×1 | ×1 |
| Elite | ×3.2 | ×1.3 |
| Champion | ×7 | ×1.5 |

| Difficulty | Enemy life | Boss life | Enemy damage | Boss damage, on top | Bonus chance of rare gear | Act I life, damage | Act II | Act III |
|---|---|---|---|---|---|---|---|---|
| Normal | ×1 | ×1.00 | ×1 | ×0.88 | 0% | ×1.05, ×1.25 | ×1.45, ×1.5 | ×1.6, ×1.45 |
| Hard | ×1.15 | ×1.07 | ×1.1 | ×0.94 | 25% | ×1.4, ×1.35 | ×1.5, ×1.45 | ×1.55, ×1.38 |
| Merciless | ×1.4 | ×1.18 | ×1.25 | ×0.88 | 60% | ×1, ×1.4 | ×1.05, ×1.45 | ×1.15, ×1.42 |
| Nightmare | ×1.4 | ×1.18 | ×1.45 | ×0.82 | 100% | ×1.6, ×1.95 | ×1.7, ×2 | ×1.7, ×1.8 |
| Hell | ×6 | ×4.2 | ×4.6 | ×0.8 | 200% | Damnation instead | Damnation instead | Damnation instead |

Damnation multiplies Hell again: life by `1.25 × 1.23 ^ (n − 1)` and damage by `1.1 × 1.13 ^ (n − 1)` at Damnation n, up to 10. Each level also gives 10% better chance of rare gear. Enemies from random events have extra life and damage on top.

### Bounties

Each act has a side zone whose champion is a mini-boss: Jory Nine-Knots in Gallowfen, Ankhu in The Dry Cistern and Torvald Red-Snow in The Unburied Field. They are champions with more life still, about half of what an act boss has: Jory ×1.7, Ankhu ×4.6 and Torvald ×3.2, on top of a champion's ×7. At half life each calls enemies once, and from then on its own attack comes a quarter sooner:

| Mini-boss | Its own attack | Damage of each hit |
|---|---|---|
| Jory Nine-Knots | Every 6.5s the ground opens under you 4 times, 6 below half life. Physical | 60% |
| Ankhu | Every 6.5s a ring of fire missiles with two gaps, two rings below half life. Fire | 50% |
| Torvald Red-Snow | Every 7s a line of ice toward you, three lines below half life. Cold, and slows you | 65% |

### Kinds of elite

| Kind | What it does | Element of its blows |
|---|---|---|
| Swift | Moves and attacks 40% faster | Its own |
| Vampiric | Heals for the damage it does to you: 0.6, 1.2 or 1.8 times as much in Acts I to III on Normal, and 2.5 times on every other difficulty | Its own |
| Molten | Bursts 0.85 seconds after it dies, for 160% of its damage as fire | Fire |
| Stoneclad | Takes 32% less from hits. Burning and bleeding are not reduced | Its own |
| Stormbound | Each attack also throws four sparks for 45% of its damage as lightning | Lightning |
| Rimebound | Slows you for 1.4 seconds when it hits | Cold |

### Enemy table

"Attack time" is how long one attack takes. The missiles of elites keep the element of the missile.

| Enemy | Life factor | Damage factor | Element | Attacks at | Attack time |
|---|---|---|---|---|---|
| Ghoul | 1 | 1 | Physical | 1.15m | 0.9s |
| Barrow Hound | 0.65 | 0.8 | Physical | 1.25m | 0.7s |
| Risen Soldier | 1.15 | 1.15 | Physical | 1.35m | 0.95s |
| Bone Archer | 0.7 | 0.95 | Physical | 7.5m | 1.1s |
| Crypt Widow | 0.75 | 0.85 | Nature | 1.2m | 0.7s |
| Ashen Cultist | 0.85 | 1.25 | Shadow | 7m | 1.15s |
| Bell Wraith | 1.1 | 1.35 | Shadow | 1.6m | 1s |
| Fallen Templar | 2.8 | 1.9 | Physical | 1.7m | 1.25s |
| Shrouded One | 1.45 | 1.25 | Physical | 1.25m | 1.05s |
| Tomb Scarab | 0.55 | 0.75 | Physical | 1.2m | 0.65s |
| Jackal Guard | 1.3 | 1.35 | Physical | 1.5m | 0.95s |
| Priest of the Dead Sun | 0.85 | 1.25 | Fire | 7m | 1.15s |
| Rime Wolf | 0.75 | 0.9 | Physical | 1.25m | 0.7s |
| Frozen Revenant | 1.3 | 1.25 | Physical | 1.4m | 0.95s |
| Hoarfrost Witch | 0.9 | 1.2 | Cold | 7m | 1.15s |
| Pale Brute | 3 | 1.9 | Physical | 1.8m | 1.2s |
| Khet-Amun, the Sunless Pharaoh (boss) | 62 | 2.3 | Physical, special attacks differ | 2.7m | 1.25s |
| Ymrath, the Winter That Walks (boss) | 85 | 2.1 | Cold, special attacks differ | 3.1m | 1.35s |
| Malachar, the Hollow King (boss) | 67 | 1.95 | Physical, special attacks differ | 2.7m | 1.25s |
| Pit Fiend | 2.1 | 1.7 | Physical | 1.6m | 1s |
| Cinder Imp | 0.7 | 1.15 | Fire | 6.5m | 0.9s |
| Hound of Perdition | 1.05 | 1.15 | Fire | 1.35m | 0.65s |
| Ozrakh, Who Lit the First Fire (boss) | 260 | 2.8 | Fire, special attacks differ | 3.2m | 1.25s |
| Hired Knife | 3.4 | 2.3 | Physical | 1.3m | 0.62s |
| Mercenary Crossbowman | 4 | 2.9 | Physical | 8.2m | 1.15s |

## Where this is in the code

| Topic | Where |
|---|---|
| Elements, tags, ranges, spell levels, keywords | `js/rules.js`: `ELEM`, `SKILL_INFO`, `SPELL`, `slAt`, `KEYWORDS` |
| Skills, item types, modifiers, relics, enemies, difficulties, drop chances | `js/data.js`: `SKILLS`, `BASES`, `AFF`, `RELICS`, `SOVEREIGN`, `ENEMY`, `DIFFS`, `TOUGH`, `ODDS` |
| Making items, player stats, limits | `js/items.js`: `makeItem`, `calcStats`, `MASTER_MORE`, `AVOID_CAP`, `DR_CAP`, `BARRIER` |
| Hits, burning, bleeding, being hurt, cooldowns | `js/game.js`: `hitMul`, `moreOf`, `onFoe`, `strike`, `ignite`, `bleed`, `hurt`, `cdOf` |
| Damage reduction from passives, Bone Ward, companions | `js/arts.js`: `smallHit`, `smallOn`, `guard`, `artsGuard`, `callOf`; `js/wild.js`: `kin` |
| Hell relic, Infernal items | `js/hell.js`, `js/pit.js` |
| Mini-bosses of the side zones, corrupted items | `js/bounty.js`: `MARKS`, `CORRUPT`; `js/pit.js`: `emberChance` |
| What the items added in 0.1.0-pre.21 do when you hit, dodge, block or lose your barrier | `js/powers.js`: `hitPowers`, `powerMore`, `opener`, `avoided`, `barrierBroke` |
