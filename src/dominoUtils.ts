import type { Tile, BoardTile, GameState, AISuggestion } from './types';

// Generate standard Double-Six domino set (28 tiles)
export function generateAllTiles(): Tile[] {
  const tiles: Tile[] = [];
  for (let i = 0; i <= 6; i++) {
    for (let j = i; j <= 6; j++) {
      tiles.push({ val1: i, val2: j });
    }
  }
  return tiles;
}

// Check if two tiles are identical (ignoring order)
export function isTileEqual(t1: Tile, t2: Tile): boolean {
  return (
    (t1.val1 === t2.val1 && t1.val2 === t2.val2) ||
    (t1.val1 === t2.val2 && t1.val2 === t2.val1)
  );
}

// Get the active open ends of the board
export function getBoardEnds(board: BoardTile[]): { left: number | null; right: number | null } {
  if (board.length === 0) {
    return { left: null, right: null };
  }
  return {
    left: board[0].val1,
    right: board[board.length - 1].val2,
  };
}

// Check where a tile can be played on the board
export function getPlayableSides(tile: Tile, board: BoardTile[]): { left: boolean; right: boolean } {
  if (board.length === 0) {
    return { left: true, right: true };
  }
  const { left, right } = getBoardEnds(board);
  return {
    left: left !== null && (tile.val1 === left || tile.val2 === left),
    right: right !== null && (tile.val1 === right || tile.val2 === right),
  };
}

// Return the new board array after playing a tile on a specific side
export function playTile(tile: Tile, board: BoardTile[], side: 'left' | 'right'): BoardTile[] {
  if (board.length === 0) {
    return [{ val1: tile.val1, val2: tile.val2 }];
  }

  const { left, right } = getBoardEnds(board);
  const newBoard = [...board];

  if (side === 'left') {
    if (left === null) return newBoard;
    if (tile.val2 === left) {
      newBoard.unshift({ val1: tile.val1, val2: tile.val2 });
    } else if (tile.val1 === left) {
      newBoard.unshift({ val1: tile.val2, val2: tile.val1 });
    } else {
      throw new Error(`Tile [${tile.val1}|${tile.val2}] cannot be played on the left end (${left}).`);
    }
  } else {
    if (right === null) return newBoard;
    if (tile.val1 === right) {
      newBoard.push({ val1: tile.val1, val2: tile.val2 });
    } else if (tile.val2 === right) {
      newBoard.push({ val1: tile.val2, val2: tile.val1 });
    } else {
      throw new Error(`Tile [${tile.val1}|${tile.val2}] cannot be played on the right end (${right}).`);
    }
  }

  return newBoard;
}

// Estimate which tiles the opponent can or cannot have
export function estimateOpponentHand(gameState: GameState): { possible: Tile[]; impossible: Tile[] } {
  const allTiles = generateAllTiles();
  const { board, userHand, opponentConstraints } = gameState;

  // Filter out tiles that are already played or in the user's hand
  const isPlayedOrInUserHand = (t: Tile) => {
    const inUserHand = userHand.some(uh => isTileEqual(uh, t));
    const onBoard = board.some(bt => isTileEqual(bt, t));
    return inUserHand || onBoard;
  };

  const unknownTiles = allTiles.filter(t => !isPlayedOrInUserHand(t));

  const impossible: Tile[] = [];
  const possible: Tile[] = [];

  for (const tile of unknownTiles) {
    const isImpossible =
      opponentConstraints.includes(tile.val1) ||
      opponentConstraints.includes(tile.val2);

    if (isImpossible) {
      impossible.push(tile);
    } else {
      possible.push(tile);
    }
  }

  return { possible, impossible };
}

// Score a move for simulation heuristic
// Higher score is better. Prefers doubles, then higher values to dump heavy tiles
function scoreMove(tile: Tile): number {
  const totalPips = tile.val1 + tile.val2;
  const isDouble = tile.val1 === tile.val2;
  return totalPips + (isDouble ? 12 : 0);
}

// Run Monte Carlo simulation to suggest the best move
export function suggestBestMove(gameState: GameState, iterations: number = 800): AISuggestion | null {
  const { userHand, board, opponentHandSize, opponentConstraints, gameMode } = gameState;

  if (userHand.length === 0) return null;

  // Find all candidate moves for the user
  const candidates: { tile: Tile; side: 'left' | 'right' }[] = [];
  for (const tile of userHand) {
    const { left, right } = getPlayableSides(tile, board);
    if (board.length === 0) {
      // For empty board, we just propose playing left (which is same as playing right, orientation is symmetric)
      candidates.push({ tile, side: 'left' });
    } else {
      if (left) candidates.push({ tile, side: 'left' });
      if (right) candidates.push({ tile, side: 'right' });
    }
  }

  if (candidates.length === 0) {
    return null;
  }

  // If there's only one move, we can still simulate to find its win rate, or just return it
  const results = candidates.map(candidate => {
    let wins = 0;

    for (let iter = 0; iter < iterations; iter++) {
      // 1. Setup simulation state
      const simBoard = [...board];
      const simUserHand = userHand.filter(t => !isTileEqual(t, candidate.tile));
      
      // Perform user's first move
      let currentBoard = playTile(candidate.tile, simBoard, candidate.side);

      // Gather remaining unknown tiles
      const allTiles = generateAllTiles();
      const knownTiles = [
        ...currentBoard, // Tiles on board
        ...simUserHand   // Remaining tiles in user hand
      ];

      const unknownTiles = allTiles.filter(t => 
        !knownTiles.some(kt => isTileEqual(kt, t))
      );

      // Filter opponent's allowed tiles based on constraints
      let allowedOpponentTiles = unknownTiles.filter(t => 
        !opponentConstraints.includes(t.val1) && !opponentConstraints.includes(t.val2)
      );

      // Fallback if constraints are contradictory
      if (allowedOpponentTiles.length < opponentHandSize) {
        allowedOpponentTiles = [...unknownTiles];
      }

      // Shuffle allowed tiles to draw opponent hand
      const shuffledOpponentPool = [...allowedOpponentTiles].sort(() => Math.random() - 0.5);
      const simOpponentHand = shuffledOpponentPool.slice(0, opponentHandSize);

      // Boneyard consists of all unknown tiles NOT in opponent's hand
      const simBoneyard = unknownTiles.filter(t => 
        !simOpponentHand.some(oh => isTileEqual(oh, t))
      ).sort(() => Math.random() - 0.5);

      // Run game simulation
      let userHandState = [...simUserHand];
      let opponentHandState = [...simOpponentHand];
      let boneyardState = [...simBoneyard];
      let turn: 'opponent' | 'user' = 'opponent';
      let consecutivePasses = 0;
      let gameFinished = false;

      while (!gameFinished) {
        let activeHand = turn === 'user' ? userHandState : opponentHandState;
        
        // Find legal moves
        const legalMoves: { tile: Tile; side: 'left' | 'right' }[] = [];
        for (const tile of activeHand) {
          const { left, right } = getPlayableSides(tile, currentBoard);
          if (left) legalMoves.push({ tile, side: 'left' });
          if (right) legalMoves.push({ tile, side: 'right' });
        }

        if (legalMoves.length > 0) {
          // Choose best move using heuristic (highest scoreMove)
          let bestMove = legalMoves[0];
          let maxScore = scoreMove(bestMove.tile);
          for (let i = 1; i < legalMoves.length; i++) {
            const score = scoreMove(legalMoves[i].tile);
            if (score > maxScore) {
              maxScore = score;
              bestMove = legalMoves[i];
            }
          }

          // Apply move
          currentBoard = playTile(bestMove.tile, currentBoard, bestMove.side);
          if (turn === 'user') {
            userHandState = userHandState.filter(t => !isTileEqual(t, bestMove.tile));
          } else {
            opponentHandState = opponentHandState.filter(t => !isTileEqual(t, bestMove.tile));
          }
          consecutivePasses = 0;
        } else {
          // No legal moves
          if (gameMode === 'draw' && boneyardState.length > 0) {
            // Draw until playable or empty
            let drewPlayable = false;
            while (boneyardState.length > 0 && !drewPlayable) {
              const drawnTile = boneyardState.pop()!;
              activeHand.push(drawnTile);
              const { left, right } = getPlayableSides(drawnTile, currentBoard);
              if (left || right) {
                // Play immediately
                const side = left ? 'left' : 'right'; // Heuristic play on first valid side
                currentBoard = playTile(drawnTile, currentBoard, side);
                if (turn === 'user') {
                  userHandState = userHandState.filter(t => !isTileEqual(t, drawnTile));
                } else {
                  opponentHandState = opponentHandState.filter(t => !isTileEqual(t, drawnTile));
                }
                drewPlayable = true;
              }
            }
            consecutivePasses = drewPlayable ? 0 : consecutivePasses + 1;
          } else {
            // Block game or empty boneyard -> Pass
            consecutivePasses++;
          }
        }

        // Check end condition
        if (userHandState.length === 0) {
          wins++;
          gameFinished = true;
        } else if (opponentHandState.length === 0) {
          gameFinished = true;
        } else if (consecutivePasses >= 2) {
          // Blocked: lowest pip count wins
          const userPips = userHandState.reduce((sum, t) => sum + t.val1 + t.val2, 0);
          const oppPips = opponentHandState.reduce((sum, t) => sum + t.val1 + t.val2, 0);
          if (userPips < oppPips) {
            wins++;
          } else if (userPips === oppPips) {
            wins += 0.5; // Tie
          }
          gameFinished = true;
        }

        turn = turn === 'user' ? 'opponent' : 'user';
      }
    }

    return {
      tile: candidate.tile,
      side: candidate.side,
      winRate: wins / iterations,
    };
  });

  // Sort by win rate descending
  results.sort((a, b) => b.winRate - a.winRate);
  const best = results[0];

  // Dynamic explanation generation
  let reason = '';
  const totalVal = best.tile.val1 + best.tile.val2;
  const isDouble = best.tile.val1 === best.tile.val2;
  const { left: currentLeft, right: currentRight } = getBoardEnds(board);

  // Determine what open end this play leaves
  let leavesVal: number;
  if (best.side === 'left') {
    leavesVal = best.tile.val1 === currentLeft ? best.tile.val2 : best.tile.val1;
  } else {
    leavesVal = best.tile.val1 === currentRight ? best.tile.val2 : best.tile.val1;
  }

  const leavesOpponentBlocked = opponentConstraints.includes(leavesVal);

  if (isDouble) {
    reason = `Playing the double [${best.tile.val1}|${best.tile.val2}] gets rid of a high-priority matching double, preventing you from getting blocked with it later.`;
  } else if (leavesOpponentBlocked) {
    reason = `Playing [${best.tile.val1}|${best.tile.val2}] on the ${best.side} leaves a '${leavesVal}' open. The opponent previously passed on '${leavesVal}', which significantly blocks their potential moves.`;
  } else if (totalVal >= 9) {
    reason = `Playing the high-value [${best.tile.val1}|${best.tile.val2}] on the ${best.side} dumps ${totalVal} pips from your hand, reducing your risk if the game ends in a block.`;
  } else {
    reason = `Playing [${best.tile.val1}|${best.tile.val2}] on the ${best.side} maximizes your flexibility, maintaining a strong win-rate of ${(best.winRate * 100).toFixed(0)}% across simulated rollouts.`;
  }

  return {
    ...best,
    reason,
  };
}
