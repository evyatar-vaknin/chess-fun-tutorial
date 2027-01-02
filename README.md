# chess-fun-tutorial
A Fun Way to Learn How To Play Chess

A browser game that teaches chess to young children, with the pieces and the foe the player chooses. The decisions are in [docs/PLAN.md](docs/PLAN.md).

## Structure

| Path | Content |
|---|---|
| `src/rules/levels.js` | The pieces, the foes and the steps of difficulty, data only |
| `src/rules/puzzles.js` | The checkmate puzzles of the advanced mode, data only |
| `src/rules/engine.js` | The rules, the levels' starts and the computer's replies, no screen |
| `src/rules/think.js` | How the computer looks ahead and chooses a move |
| `src/rules/guide.js` | How the computer plays the child's side in the demo |
| `src/web/` | The browser game |
| `src/web/app/` | What makes the game installable: manifest, icons and offline support |
| `build.mjs` | Builds the single HTML file and the installable app |
| `test/` | Tests for the rules, the levels and the single file |

## Running

Requires Node.js 22 or later. There are no packages to install.

```sh
npm run build   # creates dist/chess.html, one file that opens with a double click, and dist/site/, the installable app
npm test
```

`src/web/index.html` does not open with a double click, because browsers block modules in local files. To try the game, open `dist/chess.html`.

## Installing on a tablet or phone

Every change to `main` is tested and published to <https://evyatar-vaknin.github.io/chess-fun-tutorial/> by `.github/workflows/pages.yml`. This needs GitHub Pages turned on once, in the repository settings, with **GitHub Actions** as the source.

On Android, open the address in Chrome, then choose **Add to Home screen** and **Install** from the ⋮ menu. After the first opening the game works without internet. A new version arrives the next time the game is closed and opened with internet.
