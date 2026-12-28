# Game plan

This document describes the current decisions. When a decision changes, update it here in the same pull request that changes the code.

## Goal

A game that teaches chess to young children, around age 5. It is an addition to a real board, not a replacement. It teaches one piece at a time, and the child does not need to read in order to play.

## Game rules

- A regular 8×8 board. The child plays the white pieces against the computer, in turns.
- The goal of every level: capture all the foes.
- A chess piece, white or black, moves and captures only by the real rules.
- A disc is a foe with no icon. It moves one step in any direction, and captures only in levels that say so. A red ring marks a disc that captures.
- A black piece always captures. There are black pawns, knights, bishops, rooks and queens.
- A pawn that reaches the last rank becomes a queen.
- Kings are never captured, so there is no king on the board yet.
- Loss: the child has no pieces left, or has only bishops that cannot reach the colour of a foe that always stays on the other colour.

Exceptions to taking turns:

- A foe set to stay still does not move. A still pawn does capture diagonally.
- When only a white knight and a black knight are left, the computer skips a turn that would make the capture impossible.

## Levels

Six chapters with ten levels each: rook, bishop, knight, queen, black pawns, and several pieces together. All levels are open from the start, and the star only marks a win.

| Levels | Foes |
|---|---|
| 1–5 | Discs that do not capture: first still, then moving and fleeing |
| 6–7 | Discs that capture. In the combined chapter a black knight already appears in level 7 |
| 8–10 | Black pieces too |

The pawn chapter is the easy one and is built differently: in levels 1–5 the pawns stay still, and in levels 6–10 they advance. They capture from level 1, because that is how pawns work.

In a custom level the player chooses the child's pieces and the foes, and the game chooses where to place the foes.

## Screen

- Touch a piece, then a square. A green dot is a free square, and a green ring is a capture. When the marks are off, a bulb button shows them for one turn.
- Squares attacked by a foe are marked in red.
- One button opens the level menu, and a speaker button turns sounds on and off.
- Undo also takes back the computer's reply. Repeating the same move brings the same reply.
- Moves are recorded like `Ra1xa5`, with replay.
- Parent settings open with a 3-second press: possible moves, risky squares, number of undos, and reset.
- Progress is saved on the device, with no server.
- It must work with touch and mouse, on phone, tablet and computer, in portrait and landscape.

## Code structure

This is a proposal and can still change.

- `src/rules`: the rules and levels, with no dependency on a screen. This is the shared module.
- `src/web`: the browser game, which uses the rules.
- Android, if needed: a wrapper around the browser game, not a separate implementation. A second implementation would duplicate the board, touch handling and animations, and every fix would be made twice.

## Language

Everything in the repository is in English: code, comments, tests, documents, commit messages and pull requests. The only exception is text shown or read aloud by the game itself, which is in Hebrew.

## Not verified yet

- A real Android phone or tablet.
- The fix for the game freezing after switching to another window. It was tested only in simulation.
- How the sounds actually sound, and how a child copes with the difficulty.

## Later, not built

- Levels with a king, to teach check and checkmate.
- Pawn and king as the child's pieces.
- Installing as an app, and hosting on GitHub Pages.
- Voice recordings by the parent.
