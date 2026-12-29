# Game plan

This document describes the current decisions. When a decision changes, update it here in the same pull request that changes the code.

## Goal

A game that teaches chess to young children, around age 5. It is an addition to a real board, not a replacement. It teaches one piece at a time, and the child does not need to read in order to play.

## Game rules

- A regular 8×8 board. The child plays the white pieces against the computer, in turns.
- The goal of every level: capture all the foes.
- A chess piece, white or black, moves and captures only by the real rules.
- A disc is a foe with no icon. It moves one step in any direction, and captures only if the player chose a disc that captures. A red ring marks a disc that captures.
- A cactus in a pot is a foe that stays still, because a plant cannot walk. It is a foe to choose, separate from the disc, and discs always move. One that captures has the same red ring, and it captures like a disc: one step in any direction, onto the captured piece's square.
- A black piece always captures. There are black pawns, knights, bishops, rooks and queens.
- A pawn that reaches the last rank becomes a queen.
- Kings are never captured, so there is no king on the board yet.
- Loss: the child has no pieces left, or has only bishops that cannot reach the colour of a foe that always stays on the other colour.

Exceptions to taking turns:

- A cactus does not move except to capture.
- When only a white knight and a black knight are left, the computer skips a turn that would make the capture impossible.

## Choosing a game

A game is a match: the child's pieces against one kind of foe. The menu asks one thing per screen.

1. **My pieces:** up to two rooks, two bishops, two knights and one queen, in any mix.
2. **The foe:** one kind of black piece, a disc or a cactus, in this order. Whether the foe captures is a choice only for discs and cactuses, because a black piece that does not capture would break the real rules. There is no black king.
3. **The level.**

The first game, and the game after a reset, is one rook against black pawns, so the default is a real chess piece.

The menu opens on the levels of the current match, and the two pictures on top lead back to the other choices. The running game is replaced only when a level starts.

## Levels

- Every match has ten levels, all open from the start. The star only marks a win.
- The levels rise by the number of foes and by how clever they are: moving at random, then fleeing. Every black piece and disc moves from the first level. Against a cactus only the number rises. The first levels against pawns start them on their home rank, the farthest from becoming a queen.
- A foe that can capture always captures. It never overlooks a capture, at any level, and it always captures by the real rules.
- More or stronger pieces for the child bring more foes.
- After level 10 come random levels without end, at the difficulty of levels 5 to 10. The dice button opens one at any time.
- The steps are data in `src/rules/levels.js`. The engine places the foes, and the same match and level always give the same board.
- The engine avoids starts that cannot be won: a foe that a lone bishop can never reach, and cactuses that guard each other.

## Screen

- Two ways to move, always both on: touch a piece and then a square, or drag the piece to the square. A piece dropped on a square it cannot reach goes back.
- A green dot is a free square, and a green ring is a capture. When the marks are off, a bulb button shows them for one turn.
- Squares attacked by a foe are marked in red.
- A win throws confetti, plays one of a few tunes, and gives one animal for the collection. A new animal comes as long as one of the 40 is missing, and after that they repeat and are counted. The animal button shows the last one and how many were won, and opens the collection, where missing animals are shadows. A win that is undone and repeated gives no second animal.
- One button opens the menu, and a speaker button turns sounds on and off.
- Undo also takes back the computer's reply. Repeating the same move brings the same reply.
- Moves are recorded like `Ra1xa5`, with replay.
- Parent settings open with a 3-second press: possible moves, risky squares, number of undos, and reset, which also empties the animal collection.
- Progress is saved on the device, with no server.
- The game is an app installed from Chrome, hosted on GitHub Pages. It opens full screen and works without internet. When there is internet, opening the game brings the latest version.
- It must work with touch and mouse, on phone, tablet and computer, in portrait and landscape.

## Code structure

This is a proposal and can still change.

- `src/rules`: the rules and levels, with no dependency on a screen. This is the shared module.
- `src/web`: the browser game, which uses the rules.
- `src/web/app`: what makes the browser game installable.
- An APK, only if it is ever needed, such as for Google Play: a wrapper around the browser game, not a separate implementation. A second implementation would duplicate the board, touch handling and animations, and every fix would be made twice.

## Language

Everything in the repository is in English: code, comments, tests, documents, commit messages, pull requests, and the text shown or read aloud by the game.

## Not verified yet

- A real Android phone or tablet, including installing the app.
- The fix for the game freezing after switching to another window. It was tested only in simulation.
- How dragging feels to a child's finger on a real tablet.
- How the sounds actually sound, and how a child copes with the difficulty. In simulation, two knights against queens in levels 9 and 10 were the hardest.

## Later, not built

- Levels with a king, to teach check and checkmate.
- Pawn and king as the child's pieces.
- Voice recordings by the parent.
