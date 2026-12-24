# Vespergrave

Browser action RPG in plain JavaScript, with no build step. `README.md` says what each file does.

## Version control
- Every change gets its own git commit. Split unrelated changes into separate commits.
- Every commit gets a new version number. Go up by 0.0.1 from the latest tag. Change the minor or major number only when Zach asks.
- Commit message: `<version>: <brief description>`, for example `0.0.3: Fix potion cooldown display`.
- Tag each commit with an annotated tag, `v<version>`.
- Set `VERSION` at the top of `js/core.js` to the same number in the same commit. The game shows it in the top left corner.
- Add an entry for the new version at the top of `PATCH_NOTES.md` in the same commit: `## <version> (<date>)`, then short bullets saying what changed for the player. The newest version always comes first.
