# Vespergrave

Browser action RPG in plain JavaScript, with no build step. `README.md` says what each file does.

## Version control
- Every change gets its own git commit. Split unrelated changes into separate commits.
- Every commit gets a new version number.
- The work towards 0.1.0, an overhaul of gear and skills, happens on the branch `0.1.0`. Versions there are pre-releases, `0.1.0-pre.x`, and x goes up by 1 with each change. Zach says when 0.1.0 itself is released.
- `main` stays on 0.0.x and is what GitHub Pages shows. A change there goes up by 0.0.1 from its latest version.
- Change the minor or major number only when Zach asks.
- Commit message: `<version>: <brief description>`, for example `0.0.3: Fix potion cooldown display`.
- Tag each commit with an annotated tag, `v<version>`.
- Set `VERSION` at the top of `js/core.js` to the same number in the same commit. The game shows it in the top left corner.
- Add an entry for the new version at the top of `PATCH_NOTES.md` in the same commit: `## <version> (<date>)`, then short bullets saying what changed for the player. The newest version always comes first.

## Mechanics
- `MECHANICS.md` describes combat and gear: skills, item types, elements, keywords, modifiers, and the formulas for damage and damage reduction. It has to match the code.
- Update it in the same commit as any change to those things: a new, changed or removed skill, item, modifier, power, element or keyword, a formula, a limit, a drop chance, or the strength of enemies and difficulties.
- Take names and numbers from the code, not from memory, and work out the examples again when a formula changes. Change the version in its first paragraph to the new one.
- A change that touches none of this leaves the file alone.

## Saves
- Characters saved by earlier versions have to keep working where possible. When a change alters what a save holds, convert old ones as they load.
