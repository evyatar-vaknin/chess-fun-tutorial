# Game plan

This document describes the current decisions. When a decision changes, update it here in the same pull request that changes the code.

## Goal

A game that teaches chess to young children, around age 5. It is an addition to a real board, not a replacement. It teaches one piece at a time, and the child does not need to read in order to play.

## Game rules

- A regular 8×8 board. White and black play in turns, and white starts. Each side is played by a person or by the computer. At first the child plays white against the computer.
- The goal of every level: capture all the foes. Against a king the goal is checkmate.
- A chess piece, white or black, moves and captures only by the real rules.
- A cactus in a pot is a foe that stays still, because a plant cannot walk. It never captures.
- A black piece can always capture. The computer's black captures whenever it can, and a person who plays black may choose not to. There are black pawns, knights, bishops, rooks, queens and a king.
- A pawn, white or black, that reaches the last rank becomes a queen. There is no en passant, because a capture on an empty square would confuse a young child.
- In a match there is only ever one king on the board, a black one. In the puzzles each side has one, as in real chess. A king is never captured. It moves one step in any direction, never onto an attacked square, and must answer a check. It captures a piece next to it only when no other piece protects it.
- Draw: when the side to move has no legal move, such as a last pawn blocked by the child's piece, or a king that is not attacked and has nowhere to go. It is not a win and not a loss: the two sides shake hands, there is no star, and undo is offered. A board with only cacti is not a draw, because a cactus never moves.
- Loss: the child has no pieces left, or has only bishops that cannot reach the colour of a foe that always stays on the other colour. Against a king the game never ends because the pieces are too weak for checkmate. It goes on until checkmate, a draw, or no pieces left.

Exceptions to taking turns:

- A cactus never moves and never captures.
- When only a white knight and a black knight are left, the computer skips a turn that would make the capture impossible.

## Choosing a game

A game is a match: the child's pieces against one kind of foe. The menu asks one thing per screen.

1. **My pieces:** up to two rooks, two bishops, two knights, one queen and four pawns, in any mix. The pawns start on e2, d2, c2 and f2, in this order, so they are in the centre and leave the rooks' files open.
2. **The foe:** one kind of black piece, the king or a cactus, in this order. The game never adds pieces that the child did not choose, and every foe is open to any pieces, also the king. Checkmate can be forced only with a queen and any other piece, two rooks, or a rook and two other pieces. A pawn counts here as the queen it can become. With less, the child can play for as long as they like but cannot count on winning.
3. **The level.**

The first game, and the game after a reset, is one rook against black pawns, so the default is a real chess piece.

The menu opens on the levels of the current match, and the two pictures on top lead back to the other choices. The running game is replaced only when a level starts.

## Levels

- Every match has twenty levels, all open from the start. The star only marks a win.
- The computer plays with the same strength at every level. Only the start makes a level harder: how many foes there are, and where they stand. A foe can be free to capture on the first move, the foes can stand apart, or they can protect each other. Against a cactus only the number rises. Against the king the number never rises, and the king starts farther from the edge. From level 11 on it starts near the centre, on a different square each time while there are free ones, so these levels add variety more than difficulty.
- Black has goals: keep its pieces, capture the child's, bring a pawn to the last rank, and stop the child's pawns. It looks a few moves ahead and picks the move that serves them best. A piece that cannot be saved is left, and the turn goes to something useful. The king only runs, to where it has the most room.
- Black hunts: between equally good moves it prefers one that attacks a piece nothing protects, leaves the child fewer safe squares, or sets a trap, where a protected piece is offered and the child can capture it only at a loss. The square is marked in red like any risky square. The child can set traps too, because a foe that can capture always captures, by the real rules. When it has several captures it takes the best one, also on a careless turn.
- At every level, black is sometimes careless and moves at random: on 4 turns in 10 when the child attacks one of its pieces, and on 2 in 10 otherwise. A king is careless on 4 in 10. It still captures, and still protects a piece about to be captured for free. Without this a lone piece that runs away is never caught: in simulation a lone rook then never won against one bishop.
- More or stronger pieces for the child bring more foes, except against the king.
- From level 11 on a set without a rook or a queen gets fewer knights, bishops, rooks or queens against it, because in simulation it could almost never win against more. Against queens the number stays almost as at level 10, for the same reason, and the new levels are mostly different starts.
- After level 20 come random levels without end, at the difficulty of levels 5 to 20. The dice button opens one at any time.
- The steps are data in `src/rules/levels.js`. The engine places the foes, and the same match and level always give the same board. A start does not repeat an earlier level of the match, unless there is no other safe one.
- The engine avoids starts that cannot be won: a foe that a lone bishop can never reach, or pawns, alone or with bishops, that all stand behind a pawn or a cactus, or a start where a foe can capture whatever the child moves first.

## Puzzles

The advanced mode, for the same child later on. It is separate from the matches, in the same game. The pictures at the top of the menu, a pawn and a fallen king, lead from one mode to the other. The king appears twice, with the number 1 or 2: the moves to checkmate.

- Checkmate in one move: sixteen puzzles. There are eight ideas, with two puzzles each: two rooks, the back row, a queen protected by her king, a rook with its king, a pawn that becomes a queen, a queen protected by another piece, scholar's mate with all the pieces on the board, and a knight against a king shut in by its own pieces. All are open from the start.
- Checkmate in two moves: twenty puzzles, on eight ideas: two pieces against one guard of the back row, two rooks that chase the king, the king that comes closer before the queen or the rook gives checkmate, a pawn that becomes a queen, a queen that chases the king into its own pieces, and two ways of giving up the queen. After the first move black has only one reply, except in the chase, where the same move is checkmate after every reply. Checkmate in three moves or more is not planned, because at this age it would turn into guessing.
- No text. The first puzzle of each idea opens with a demonstration: inside a yellow frame, the computer plays the checkmate in another position. Then the puzzle appears, and the child's button hops. The eye button shows the demonstration again at any time.
- In a puzzle of two moves, black replies to a right first move and the child goes on. The puzzle is lost as soon as no checkmate is left in the remaining moves, and it starts again from the first move.
- Every puzzle has exactly one solution, and the tests check it.
- A wrong move loses the puzzle, also a stalemate. First black answers in a way that shows what was missed, such as the king getting away or capturing the piece. Then the loss is shown, without the fight, and the same puzzle starts again by itself. A tap starts it sooner. There is no limit on tries and no undo.
- The first time a puzzle is solved gives a star and an animal. Solving it again gives neither, because the answer is already known.
- A puzzle is always a person who plays white against the computer, so the two player buttons cannot be changed there.
- The positions are data in `src/rules/puzzles.js`.

## Players

- Two round buttons show who plays each side, a person or a computer. The black one is above the board and the white one below it, or at the top left and the bottom right in landscape. A tap changes the player, also in the middle of a game, and the game on the board goes on.
- Person and computer is the regular game, in either colour. Two people play on one device. Two computers are the demo.
- Whose turn it is: the player's button hops once, and stays larger with a yellow ring. Between two people the pieces of that side hop once too.
- Only a person who plays white against the computer from the first move to the last wins a star and an animal. In the other games a person who wins still gets confetti and a tune.
- Undo goes back to the last turn of a person. Between two people that is one move.
- The risky squares are marked for the side to move.
- The board does not turn around for black.
- The players are saved on the device. Reset brings back a person against the computer.
- The matches are made for white to win, so between two people they are usually not balanced.

## Demo

- Two computers are a demo: the computer plays both sides, and the child only watches. The pieces cannot be moved. Only a red stop button, the two players and the sound button are left on the screen, and the board has a yellow frame. Touching the board makes the stop button jump.
- The stop button brings back the players from before the demo. A tap on a player ends the demo too, and gives that side to a person and the other one to the computer.
- The demo plays the current match, starts at the level that is open, goes on level by level, and after the last one starts again from level 1.
- Watching gives no star and no animal, and changes nothing in the saved progress. The child's own game waits, and comes back exactly as it was when the demo stops. Leaving the window also stops it.
- White thinks with black's code, on a board that is turned around. It is not perfect and sometimes loses. Against a king it has its own plan, in `src/rules/guide.js`, and against cacti it goes to the nearest one.
- A game with no end after 30 moves, such as a lone knight against the king, is left, and the demo goes on to the next level.
- The device is asked to keep the screen on during the demo.

## Screen

- Two ways to move, always both on: touch a piece and then a square, or drag the piece to the square. A piece dropped on a square it cannot reach goes back.
- A green dot is a free square, and a green ring is a capture. When the marks are off, a bulb button shows them for one turn.
- Squares where a foe can capture are marked in red. Next to a king these are only the squares that no other piece protects.
- Check: the king's square glows red, an exclamation mark pops up and a sound plays. Checkmate: the king falls over, and the squares around it are crossed out for two seconds before the end. Stalemate crosses them out too.
- Every game ends with a short cartoon fight that shows who won without words: a white and a black piece, the ones from the last move, fight for two seconds inside a cloud of dust. Then the winner jumps with its arms up and the loser droops. In a draw both are equally tired and shake hands. A tap skips the fight. With the device's reduced-motion setting there is no fight, only the result.
- A win throws confetti, plays one of a few tunes, and gives one animal for the collection. A new animal comes as long as one of the 40 is missing, and after that they repeat and are counted. The animal button shows the last one and how many were won, and opens the collection, where missing animals are shadows. A win that is undone and repeated gives no second animal.
- One button opens the menu, on the mode that is being played, and a speaker button turns sounds on and off.
- Undo also takes back the computer's reply. Repeating the same move brings the same reply.
- Moves are recorded like `Ra1xa5`, with `+` for check and `#` for checkmate, and with replay.
- Parent settings open with a 3-second press: possible moves, risky squares, number of undos, and reset, which also empties the animal collection.
- Progress is saved on the device, with no server.
- The game is an app installed from Chrome, hosted on GitHub Pages. It opens full screen and works without internet. When there is internet, opening the game brings the latest version.
- The version number is shown small below the board, in the bottom left corner of the window, so a parent can check which version the device is running.
- It must work with touch and mouse, on phone, tablet and computer, in portrait and landscape.

## Versions

- The version is two numbers, such as `1.0`. The first one with a number on the screen is 1.0. Before it, versions were counted 1 to 22.
- Every pull request that changes the game raises the second number by one from the version on `main`: 1.1, 1.2, and after 1.9 comes 1.10. If `main` moved on before the merge, raise it again. A change only to documents or tests does not raise it.
- The first number changes only when the owner asks for it.
- The number is written once, in `src/web/index.html`. It is part of the game's single file, so an old saved copy always shows its own old number. Do not load it from another file.
- It is not the `version` in `src/web/game.js`, which is the format of the saved progress.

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
- How the sounds actually sound, and how a child copes with the difficulty. In simulation, knights alone against pawns or queens are the hardest, already from level 2, because a promoted pawn or a queen now hunts them. Against the king, two rooks alone are much harder than a queen and a rook.
- Whether a child understands the pictures for check and checkmate, and the handshake for a draw.

- Pawns with a child. In simulation a lone pawn is a fair game only against pawns and a cactus. After level 1 it almost never beats a bishop, a rook or a queen, it often ends without a win against a knight, and it cannot checkmate the king. Two pawns are still weak against those pieces, and four can win every match.
- A few random levels of pawns against pawns may have no win, because the pawns end up blocking each other. The twenty fixed levels were all won in simulation.

- Whether a child of 5 understands the demonstrations and the puzzles. Try these before building the next steps of the advanced mode.

## Later, not built

- The next steps of the advanced mode, in this order: tricks (fork, pin, discovered check), a full game from the regular start with castling, and only then openings.
- King as the child's piece.
- Voice recordings by the parent.
