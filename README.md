# chess-fun-tutorial
A Fun Way to Learn How To Play Chess

A browser game that teaches chess to young children, with the pieces and the foe the player chooses. The decisions are in [docs/PLAN.md](docs/PLAN.md).

## Structure

| Path | Content |
|---|---|
| `src/rules/levels.js` | The pieces, the foes and the steps of difficulty, data only |
| `src/rules/engine.js` | The rules and the computer's replies, no screen |
| `src/web/` | The browser game |
| `build.mjs` | Builds a single HTML file |
| `test/` | Tests for the rules, the levels and the single file |

## Running

Requires Node.js 22 or later. There are no packages to install.

```sh
npm run build   # creates dist/chess.html, one file that opens with a double click, no server
npm test
```

`src/web/index.html` does not open with a double click, because browsers block modules in local files. To try the game, open `dist/chess.html`.
