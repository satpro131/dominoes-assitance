import React, { useState } from 'react';
import type { Tile, BoardTile, GameMode, GameHistoryEntry } from './types';
import { generateAllTiles, isTileEqual, playTile, getBoardEnds, getPlayableSides } from './dominoUtils';
import { HandSelector } from './components/HandSelector';
import { TileView } from './components/TileView';
import { BoardView } from './components/BoardView';
import { AISuggestionPanel } from './components/AISuggestionPanel';
import { CardEstimator } from './components/CardEstimator';

export const App: React.FC = () => {
  // Game state
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [userHand, setUserHand] = useState<Tile[]>([]);
  const [opponentHandSize, setOpponentHandSize] = useState<number>(7);
  const [boneyardSize, setBoneyardSize] = useState<number>(14);
  const [board, setBoard] = useState<BoardTile[]>([]);
  const [opponentConstraints, setOpponentConstraints] = useState<number[]>([]);
  const [gameMode, setGameMode] = useState<GameMode>('draw');

  // Match and Turn tracking
  const [activeTurn, setActiveTurn] = useState<'user' | 'opponent'>('user');
  const [userScore, setUserScore] = useState<number>(0);
  const [opponentScore, setOpponentScore] = useState<number>(0);
  const [targetScore, setTargetScore] = useState<number | null>(100);
  const [consecutivePasses, setConsecutivePasses] = useState<number>(0);

  // Round / Match Over states
  const [roundOver, setRoundOver] = useState<boolean>(false);
  const [roundWinner, setRoundWinner] = useState<'user' | 'opponent' | 'tie' | null>(null);
  const [roundPoints, setRoundPoints] = useState<number>(0);
  const [matchWinner, setMatchWinner] = useState<'user' | 'opponent' | null>(null);
  const [endReason, setEndReason] = useState<'domino' | 'block' | 'draw_block' | null>(null);

  // States for recording opponent plays
  const [opponentPlayTile, setOpponentPlayTile] = useState<Tile | null>(null);
  const [isRecordingOpponentPlay, setIsRecordingOpponentPlay] = useState<boolean>(false);

  // States for drawing cards
  const [isDrawing, setIsDrawing] = useState<boolean>(false);
  const [sessionDrawnTiles, setSessionDrawnTiles] = useState<Tile[]>([]);
  const [moveLog, setMoveLog] = useState<string[]>([]);

  // States for score resolution modal
  const [isOpponentPipsModalOpen, setIsOpponentPipsModalOpen] = useState<boolean>(false);
  const [pendingEndType, setPendingEndType] = useState<'user_domino' | 'block' | 'draw_block' | null>(null);
  const [opponentPipsInput, setOpponentPipsInput] = useState<string>('0');

  // Interactive UI states
  const [selectedHandTile, setSelectedHandTile] = useState<Tile | null>(null);
  const [typedDigit, setTypedDigit] = useState<string | null>(null);

  // History for Undo
  const [history, setHistory] = useState<GameHistoryEntry[]>([]);

  // Initialize a new game match from scratch
  const handleStartGame = (
    initialHand: Tile[],
    mode: GameMode,
    oppHandSize: number,
    firstMove: 'user' | 'opponent',
    target: number | null
  ) => {
    const totalTiles = 28;
    const remainingInBY = totalTiles - initialHand.length - oppHandSize;

    setUserHand(initialHand);
    setOpponentHandSize(oppHandSize);
    setBoneyardSize(remainingInBY);
    setBoard([]);
    setOpponentConstraints([]);
    setGameMode(mode);

    setActiveTurn(firstMove);
    setTargetScore(target);
    setUserScore(0);
    setOpponentScore(0);
    setConsecutivePasses(0);

    setRoundOver(false);
    setRoundWinner(null);
    setRoundPoints(0);
    setMatchWinner(null);
    setEndReason(null);
    setIsOpponentPipsModalOpen(false);
    setPendingEndType(null);

    setIsPlaying(true);
    setSelectedHandTile(null);
    setOpponentPlayTile(null);
    setIsRecordingOpponentPlay(false);
    setIsDrawing(false);

    const startMsg = `Match started! Target Score: ${target === null ? 'Single Round' : `${target} pts`}. ${mode === 'draw' ? 'Draw' : 'Block'} game. Opponent: ${oppHandSize}. First Turn: ${firstMove === 'user' ? 'Me' : 'Opponent'}.`;
    setMoveLog([startMsg]);
    setHistory([]);
  };

  // Start the next round of an ongoing match
  const handleStartNextRound = (
    initialHand: Tile[],
    _mode: GameMode, // Will match current match setting, locked in UI
    oppHandSize: number,
    firstMove: 'user' | 'opponent'
  ) => {
    const totalTiles = 28;
    const remainingInBY = totalTiles - initialHand.length - oppHandSize;

    setUserHand(initialHand);
    setOpponentHandSize(oppHandSize);
    setBoneyardSize(remainingInBY);
    setBoard([]);
    setOpponentConstraints([]);
    // mode and targetScore are retained from match setup

    setActiveTurn(firstMove);
    setConsecutivePasses(0);

    setRoundOver(false);
    setRoundWinner(null);
    setRoundPoints(0);
    setEndReason(null);
    setIsOpponentPipsModalOpen(false);
    setPendingEndType(null);

    setIsPlaying(true);
    setSelectedHandTile(null);
    setOpponentPlayTile(null);
    setIsRecordingOpponentPlay(false);
    setIsDrawing(false);

    const roundIndex = history.length + 2; // Estimates round number based on action history or default
    const startMsg = `Round ${roundIndex} started! First Turn: ${firstMove === 'user' ? 'Me' : 'Opponent'}. Score: User ${userScore} - Opponent ${opponentScore}.`;
    setMoveLog(prev => [startMsg, ...prev]);
    setHistory([]);
  };

  // Push current state snapshot to undo history
  const pushToHistory = (
    customLogMsg?: string,
    nextUserHand = userHand,
    nextOppSize = opponentHandSize,
    nextBYSize = boneyardSize,
    nextBoard = board,
    nextConstraints = opponentConstraints,
    nextActiveTurn = activeTurn
  ) => {
    const snapshot: GameHistoryEntry = {
      userHand: [...nextUserHand],
      opponentHandSize: nextOppSize,
      boneyardSize: nextBYSize,
      board: [...nextBoard],
      opponentConstraints: [...nextConstraints],
      activeTurn: nextActiveTurn,
    };
    setHistory(prev => [...prev, snapshot]);

    if (customLogMsg) {
      setMoveLog(prev => [customLogMsg, ...prev]);
    }
  };

  // Perform Undo
  const handleUndo = () => {
    if (history.length === 0) return;

    const previous = history[history.length - 1];
    setHistory(prev => prev.slice(0, -1));

    setUserHand(previous.userHand);
    setOpponentHandSize(previous.opponentHandSize);
    setBoneyardSize(previous.boneyardSize);
    setBoard(previous.board);
    setOpponentConstraints(previous.opponentConstraints);
    setActiveTurn(previous.activeTurn);

     setSelectedHandTile(null);
    setOpponentPlayTile(null);
    setIsRecordingOpponentPlay(false);
    setIsDrawing(false);

    setMoveLog(prev => [`[Undo] Reverted last action.`, ...prev]);
  };

  // Reset Game
  const handleReset = () => {
    if (window.confirm("Are you sure you want to reset and start a new match?")) {
      setIsPlaying(false);
      setHistory([]);
      setMoveLog([]);
      setUserScore(0);
      setOpponentScore(0);
      setRoundOver(false);
      setMatchWinner(null);
      setEndReason(null);
    }
  };

  // Play User Card
  const handlePlayUserTile = (side: 'left' | 'right') => {
    if (!selectedHandTile) return;
    if (activeTurn !== 'user') {
      alert("It is not your turn!");
      return;
    }

    try {
      const newBoard = playTile(selectedHandTile, board, side);
      const newUserHand = userHand.filter(t => !isTileEqual(t, selectedHandTile));

      if (newUserHand.length === 0) {
        // Round ends - user dominoes!
        pushToHistory(
          `You played [${selectedHandTile.val1}|${selectedHandTile.val2}] and DOMINOED!`,
          newUserHand,
          opponentHandSize,
          boneyardSize,
          newBoard,
          opponentConstraints,
          'user'
        );
        setBoard(newBoard);
        setUserHand(newUserHand);
        setSelectedHandTile(null);

        // Open modal for opponent's final pip count
        setEndReason('domino');
        setPendingEndType('user_domino');
        setOpponentPipsInput('0');
        setIsOpponentPipsModalOpen(true);
      } else {
        pushToHistory(
          `You played [${selectedHandTile.val1}|${selectedHandTile.val2}] on the ${side}.`,
          newUserHand,
          opponentHandSize,
          boneyardSize,
          newBoard,
          opponentConstraints,
          'opponent'
        );

        setBoard(newBoard);
        setUserHand(newUserHand);
        setActiveTurn('opponent');
        setConsecutivePasses(0);
        setSelectedHandTile(null);
      }
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Start Drawing (User)
  const handleStartUserDraw = () => {
    if (boneyardSize <= 0) {
      alert("Boneyard is empty! Cannot draw.");
      return;
    }
    setSessionDrawnTiles([]);
    setIsDrawing(true);
  };

  // Toggle drawn tile selection in the active session
  const handleToggleDrawnTile = (tile: Tile) => {
    setSessionDrawnTiles(prev => {
      const exists = prev.some(t => isTileEqual(t, tile));
      if (exists) {
        return prev.filter(t => !isTileEqual(t, tile));
      } else {
        const remainingInBY = boneyardSize - prev.length;
        if (remainingInBY <= 0) {
          alert("Boneyard is empty! Cannot draw more.");
          return prev;
        }
        return [...prev, tile];
      }
    });
  };

  // Commit the current draw session to the user hand and decrement boneyard count
  const handleCommitDrawnTiles = () => {
    if (sessionDrawnTiles.length === 0) {
      setIsDrawing(false);
      return;
    }

    const newUserHand = [...userHand, ...sessionDrawnTiles];
    const newBY = Math.max(0, boneyardSize - sessionDrawnTiles.length);
    const tilesStr = sessionDrawnTiles.map(t => `[${t.val1}|${t.val2}]`).join(', ');

    pushToHistory(
      `You drew ${sessionDrawnTiles.length} tile(s) from boneyard: ${tilesStr}.`,
      newUserHand,
      opponentHandSize,
      newBY,
      board,
      opponentConstraints,
      'user'
    );

    setUserHand(newUserHand);
    setBoneyardSize(newBY);
    setIsDrawing(false);
    setSessionDrawnTiles([]);
  };

  // User Pass Turn
  const handleUserPass = () => {
    const newPasses = consecutivePasses + 1;
    const logMsg = `You passed your turn.`;

    if (newPasses === 2) {
      // Blocked!
      pushToHistory(
        `${logMsg} Game is BLOCKED!`,
        userHand,
        opponentHandSize,
        boneyardSize,
        board,
        opponentConstraints,
        'user'
      );
      setConsecutivePasses(newPasses);

      setEndReason('block');
      setPendingEndType('block');
      setOpponentPipsInput('0');
      setIsOpponentPipsModalOpen(true);
    } else {
      pushToHistory(
        logMsg,
        userHand,
        opponentHandSize,
        boneyardSize,
        board,
        opponentConstraints,
        'opponent'
      );
      setConsecutivePasses(newPasses);
      setActiveTurn('opponent');
    }
  };

  // Opponent Pass
  const handleOpponentPass = () => {
    const { left, right } = getBoardEnds(board);
    if (left === null || right === null) {
      alert("Cannot pass when the board is empty!");
      return;
    }

    const updatedConstraints = [...opponentConstraints];
    let changed = false;

    if (!updatedConstraints.includes(left)) {
      updatedConstraints.push(left);
      changed = true;
    }
    if (!updatedConstraints.includes(right) && left !== right) {
      updatedConstraints.push(right);
      changed = true;
    }

    const newPasses = consecutivePasses + 1;
    const logMsg = changed
      ? `Opponent passed. Learned opponent has no values: ${[left, right].join(', ')}.`
      : `Opponent passed.`;

    if (newPasses === 2) {
      // Blocked!
      pushToHistory(
        `${logMsg} Game is BLOCKED!`,
        userHand,
        opponentHandSize,
        boneyardSize,
        board,
        updatedConstraints,
        'opponent'
      );
      setOpponentConstraints(updatedConstraints);
      setConsecutivePasses(newPasses);

      setEndReason('block');
      setPendingEndType('block');
      setOpponentPipsInput('0');
      setIsOpponentPipsModalOpen(true);
    } else {
      pushToHistory(
        logMsg,
        userHand,
        opponentHandSize,
        boneyardSize,
        board,
        updatedConstraints,
        'user'
      );
      setOpponentConstraints(updatedConstraints);
      setConsecutivePasses(newPasses);
      setActiveTurn('user');
    }
  };

  // Opponent Draw
  const handleOpponentDraw = () => {
    if (boneyardSize <= 0) {
      alert("Boneyard is empty! Opponent cannot draw.");
      return;
    }

    const newOppHand = opponentHandSize + 1;
    const newBY = boneyardSize - 1;
    const clearedConstraints: number[] = [];

    pushToHistory(
      `Opponent drew from boneyard (+1 card in hand, cleared constraints).`,
      userHand,
      newOppHand,
      newBY,
      board,
      clearedConstraints,
      'opponent'
    );

    setOpponentHandSize(newOppHand);
    setBoneyardSize(newBY);
    setOpponentConstraints(clearedConstraints);
  };

  // Select Tile for Opponent Play
  const handleSelectOpponentPlayTile = (tile: Tile) => {
    setOpponentPlayTile(tile);
  };

  // Play Opponent Card
  const handleConfirmOpponentPlay = (side: 'left' | 'right') => {
    if (!opponentPlayTile) return;

    try {
      const newBoard = playTile(opponentPlayTile, board, side);
      const newOppSize = Math.max(0, opponentHandSize - 1);

      if (newOppSize === 0) {
        // Opponent Dominoes! Round over. Calculate score
        const userPips = userHand.reduce((sum, t) => sum + t.val1 + t.val2, 0);
        const newOppScore = opponentScore + userPips;

        pushToHistory(
          `Opponent played [${opponentPlayTile.val1}|${opponentPlayTile.val2}] and DOMINOED! Earned ${userPips} pts.`,
          userHand,
          0,
          boneyardSize,
          newBoard,
          opponentConstraints,
          'opponent'
        );

        setBoard(newBoard);
        setOpponentHandSize(0);
        setOpponentPlayTile(null);
        setIsRecordingOpponentPlay(false);

        // Record round changes
        setOpponentScore(newOppScore);
        setRoundWinner('opponent');
        setRoundPoints(userPips);
        setEndReason('domino');
        setRoundOver(true);

        if (targetScore !== null && newOppScore >= targetScore) {
          setMatchWinner('opponent');
        }
      } else {
        pushToHistory(
          `Opponent played [${opponentPlayTile.val1}|${opponentPlayTile.val2}] on the ${side}.`,
          userHand,
          newOppSize,
          boneyardSize,
          newBoard,
          opponentConstraints,
          'user'
        );

        setBoard(newBoard);
        setOpponentHandSize(newOppSize);
        setOpponentPlayTile(null);
        setIsRecordingOpponentPlay(false);
        setActiveTurn('user');
        setConsecutivePasses(0);
      }
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Play Opponent Card (Quick 1-Click Action from Board)
  const handleConfirmOpponentPlayQuick = (tile: Tile, side: 'left' | 'right') => {
    try {
      const newBoard = playTile(tile, board, side);
      const newOppSize = Math.max(0, opponentHandSize - 1);

      if (newOppSize === 0) {
        // Opponent Dominoes! Round over. Calculate score
        const userPips = userHand.reduce((sum, t) => sum + t.val1 + t.val2, 0);
        const newOppScore = opponentScore + userPips;

        pushToHistory(
          `Opponent played [${tile.val1}|${tile.val2}] and DOMINOED! Earned ${userPips} pts.`,
          userHand,
          0,
          boneyardSize,
          newBoard,
          opponentConstraints,
          'opponent'
        );

        setBoard(newBoard);
        setOpponentHandSize(0);
        setOpponentScore(newOppScore);
        setRoundWinner('opponent');
        setRoundPoints(userPips);
        setEndReason('domino');
        setRoundOver(true);

        if (targetScore !== null && newOppScore >= targetScore) {
          setMatchWinner('opponent');
        }
      } else {
        pushToHistory(
          `Opponent played [${tile.val1}|${tile.val2}] on the ${side}.`,
          userHand,
          newOppSize,
          boneyardSize,
          newBoard,
          opponentConstraints,
          'user'
        );

        setBoard(newBoard);
        setOpponentHandSize(newOppSize);
        setActiveTurn('user');
        setConsecutivePasses(0);
      }
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Resolve Opponent Remaining pips from Modal
  const handleResolveOpponentPips = (oppPips: number) => {
    setIsOpponentPipsModalOpen(false);

    if (pendingEndType === 'user_domino') {
      const newUserScore = userScore + oppPips;
      setUserScore(newUserScore);
      setRoundWinner('user');
      setRoundPoints(oppPips);
      setRoundOver(true);

      if (targetScore !== null && newUserScore >= targetScore) {
        setMatchWinner('user');
      }
    } else if (pendingEndType === 'block') {
      const userPips = userHand.reduce((sum, t) => sum + t.val1 + t.val2, 0);

      if (userPips < oppPips) {
        // User wins block
        const diff = oppPips - userPips;
        const newUserScore = userScore + diff;
        setUserScore(newUserScore);
        setRoundWinner('user');
        setRoundPoints(diff);
        setRoundOver(true);

        if (targetScore !== null && newUserScore >= targetScore) {
          setMatchWinner('user');
        }
      } else if (oppPips < userPips) {
        // Opponent wins block
        const diff = userPips - oppPips;
        const newOppScore = opponentScore + diff;
        setOpponentScore(newOppScore);
        setRoundWinner('opponent');
        setRoundPoints(diff);
        setRoundOver(true);

        if (targetScore !== null && newOppScore >= targetScore) {
          setMatchWinner('opponent');
        }
      } else {
        // Tie
        setRoundWinner('tie');
        setRoundPoints(0);
        setRoundOver(true);
      }
    } else if (pendingEndType === 'draw_block') {
      const userOriginalPips = userHand.reduce((sum, t) => sum + t.val1 + t.val2, 0);
      const boardPips = board.reduce((sum, t) => sum + t.val1 + t.val2, 0);
      
      // Calculate boneyard pips mathematically
      // Total pips = 168. boardPips + userOriginalPips + oppPips + boneyardPips = 168
      const boneyardPips = Math.max(0, 168 - boardPips - userOriginalPips - oppPips);

      // Determine final card counts and pips based on activeTurn
      let userFinalCardCount = userHand.length;
      let opponentFinalCardCount = opponentHandSize;
      let userFinalPips = userOriginalPips;
      let opponentFinalPips = oppPips;

      if (activeTurn === 'user') {
        userFinalCardCount += boneyardSize;
        userFinalPips += boneyardPips;
      } else {
        opponentFinalCardCount += boneyardSize;
        opponentFinalPips += boneyardPips;
      }

      // Determine winner: player with fewer cards wins (maximum card loses)
      let winner: 'user' | 'opponent' | 'tie' = 'tie';
      let points = 0;

      if (userFinalCardCount < opponentFinalCardCount) {
        winner = 'user';
        points = Math.max(0, opponentFinalPips - userFinalPips);
      } else if (opponentFinalCardCount < userFinalCardCount) {
        winner = 'opponent';
        points = Math.max(0, userFinalPips - opponentFinalPips);
      } else {
        // Tie breaker using pips
        if (userFinalPips < opponentFinalPips) {
          winner = 'user';
          points = Math.max(0, opponentFinalPips - userFinalPips);
        } else if (opponentFinalPips < userFinalPips) {
          winner = 'opponent';
          points = Math.max(0, userFinalPips - opponentFinalPips);
        } else {
          winner = 'tie';
          points = 0;
        }
      }

      // Update state for scores and winner
      if (winner === 'user') {
        const newUserScore = userScore + points;
        setUserScore(newUserScore);
        setRoundWinner('user');
        setRoundPoints(points);
        if (targetScore !== null && newUserScore >= targetScore) {
          setMatchWinner('user');
        }
      } else if (winner === 'opponent') {
        const newOppScore = opponentScore + points;
        setOpponentScore(newOppScore);
        setRoundWinner('opponent');
        setRoundPoints(points);
        if (targetScore !== null && newOppScore >= targetScore) {
          setMatchWinner('opponent');
        }
      } else {
        setRoundWinner('tie');
        setRoundPoints(0);
      }

      // Fetch the boneyard cards in the UI state
      if (activeTurn === 'opponent') {
        setOpponentHandSize(opponentHandSize + boneyardSize);
      }
      setBoneyardSize(0);
      
      // Set round over
      setRoundOver(true);
    }

    setPendingEndType(null);
  };

  // Get available tiles that can be selected for draw or opponent play
  const getUnknownTiles = (): Tile[] => {
    const all = generateAllTiles();
    return all.filter(t =>
      !userHand.some(uh => isTileEqual(uh, t)) &&
      !board.some(bt => isTileEqual(bt, t))
    );
  };

  const unknownTiles = getUnknownTiles();

  // Helper check to see if user has playable moves in hand
  const hasPlayableMoves = userHand.some(tile => {
    const { left, right } = getPlayableSides(tile, board);
    return board.length === 0 || left || right;
  });

  // Automatically check for draw block condition
  React.useEffect(() => {
    if (!isPlaying || roundOver || matchWinner || gameMode !== 'draw' || board.length === 0 || isOpponentPipsModalOpen || pendingEndType === 'draw_block') {
      return;
    }

    const { left, right } = getBoardEnds(board);
    if (left === null || right === null) return;

    const hasPlayableRemaining = (tile: Tile) => {
      return tile.val1 === left || tile.val2 === left || tile.val1 === right || tile.val2 === right;
    };

    const userHasPlayable = userHand.some(hasPlayableRemaining);

    // Compute unknown tiles directly here to avoid array reference comparison issue
    const allTiles = generateAllTiles();
    const unknownTilesLocal = allTiles.filter(t =>
      !userHand.some(uh => isTileEqual(uh, t)) &&
      !board.some(bt => isTileEqual(bt, t))
    );
    const unknownHasPlayable = unknownTilesLocal.some(hasPlayableRemaining);

    if (!userHasPlayable && !unknownHasPlayable) {
      // Game is blocked instantly under the draw game rule!
      pushToHistory(
        `No moves possible from either side. Game is BLOCKED!`,
        userHand,
        opponentHandSize,
        boneyardSize,
        board,
        opponentConstraints,
        activeTurn
      );
      setEndReason('draw_block');
      setPendingEndType('draw_block');
      setOpponentPipsInput('0');
      setIsOpponentPipsModalOpen(true);
    }
  }, [
    isPlaying,
    roundOver,
    matchWinner,
    gameMode,
    board,
    userHand,
    opponentHandSize,
    boneyardSize,
    opponentConstraints,
    activeTurn,
    isOpponentPipsModalOpen,
    pendingEndType
  ]);

  // Automatically open drawing mode when user has no playable moves in a draw game
  React.useEffect(() => {
    if (isPlaying && activeTurn === 'user' && !roundOver && !matchWinner) {
      if (!hasPlayableMoves && gameMode === 'draw' && boneyardSize > 0 && !isDrawing) {
        setIsDrawing(true);
        setSessionDrawnTiles([]);
      }
    }
  }, [
    isPlaying,
    activeTurn,
    roundOver,
    matchWinner,
    hasPlayableMoves,
    gameMode,
    boneyardSize,
    isDrawing
  ]);

  // Automatically pass turn when a player has no playable moves and cannot draw
  React.useEffect(() => {
    if (!isPlaying || roundOver || matchWinner || isOpponentPipsModalOpen || pendingEndType) {
      return;
    }

    if (activeTurn === 'user') {
      const cannotDraw = gameMode === 'block' || boneyardSize === 0;
      if (!hasPlayableMoves && cannotDraw) {
        handleUserPass();
      }
    } else if (activeTurn === 'opponent') {
      if (board.length > 0) {
        const { left, right } = getBoardEnds(board);
        if (left !== null && right !== null) {
          const cannotDraw = gameMode === 'block' || boneyardSize === 0;
          const leftConstrained = opponentConstraints.includes(left);
          const rightConstrained = opponentConstraints.includes(right);
          if (leftConstrained && rightConstrained && cannotDraw) {
            handleOpponentPass();
          }
        }
      }
    }
  }, [
    isPlaying,
    activeTurn,
    roundOver,
    matchWinner,
    isOpponentPipsModalOpen,
    pendingEndType,
    hasPlayableMoves,
    gameMode,
    boneyardSize,
    board,
    opponentConstraints
  ]);

  // Global Keyboard Accessibility Event Listener
  React.useEffect(() => {
    let keyBuffer = '';
    let timeoutId: any = null;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore gameplay shortcuts if not actively playing or user is typing in inputs
      if (
        !isPlaying ||
        document.activeElement?.tagName === 'INPUT' ||
        document.activeElement?.tagName === 'TEXTAREA' ||
        document.activeElement?.tagName === 'SELECT' ||
        isOpponentPipsModalOpen
      ) {
        return;
      }

      const key = e.key;

      // 0. Shortcuts when drawing from boneyard
      if (isDrawing) {
        if (key === 'Enter') {
          handleCommitDrawnTiles();
          e.preventDefault();
          return;
        }
        if (key === 'Escape') {
          setIsDrawing(false);
          setSessionDrawnTiles([]);
          e.preventDefault();
          return;
        }
      }

      // 1. Direct hand index selection (1-9, 0)
      const indexKeys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];
      if (indexKeys.includes(key) && !isDrawing && !isRecordingOpponentPlay && activeTurn === 'user') {
        let index = indexKeys.indexOf(key);
        if (index === 9) index = 9; // '0' is 10th card
        if (index < userHand.length) {
          const tile = userHand[index];
          const isSelected = selectedHandTile ? isTileEqual(selectedHandTile, tile) : false;
          setSelectedHandTile(isSelected ? null : tile);
          e.preventDefault();
          return;
        }
      }

      // 2. Play on left/right using ArrowLeft/ArrowRight or L/R keys
      if (selectedHandTile && activeTurn === 'user' && !isDrawing) {
        const playable = getPlayableSides(selectedHandTile, board);
        if (key === 'ArrowLeft' || key.toLowerCase() === 'l') {
          if (playable.left || board.length === 0) {
            handlePlayUserTile('left');
            e.preventDefault();
            return;
          }
        } else if (key === 'ArrowRight' || key.toLowerCase() === 'r') {
          if (playable.right || board.length === 0) {
            handlePlayUserTile('right');
            e.preventDefault();
            return;
          }
        }
      }

      // 3. Draw/Pass shortcuts
      if (activeTurn === 'user' && !isDrawing) {
        if (key.toLowerCase() === 'd' && gameMode === 'draw' && boneyardSize > 0) {
          handleStartUserDraw();
          e.preventDefault();
          return;
        }
        if (key.toLowerCase() === 'p' && !hasPlayableMoves && (gameMode === 'block' || boneyardSize === 0)) {
          handleUserPass();
          e.preventDefault();
          return;
        }
      }

      // 4. Two-digit tile selection (0-6)
      if (['0', '1', '2', '3', '4', '5', '6'].includes(key)) {
        if (timeoutId) clearTimeout(timeoutId);

        if (keyBuffer === '') {
          keyBuffer = key;
          setTypedDigit(key);
          timeoutId = setTimeout(() => {
            keyBuffer = '';
            setTypedDigit(null);
          }, 1000);
        } else {
          const digit1 = parseInt(keyBuffer);
          const digit2 = parseInt(key);
          keyBuffer = '';
          setTypedDigit(null);

          const tile = {
            val1: Math.min(digit1, digit2),
            val2: Math.max(digit1, digit2),
          };

          if (isDrawing) {
            // Check if the tile is in unknownTiles so they can toggle it
            if (unknownTiles.some(t => isTileEqual(t, tile))) {
              handleToggleDrawnTile(tile);
            }
          } else if (isRecordingOpponentPlay) {
            // Check if in unknownTiles
            if (unknownTiles.some(t => isTileEqual(t, tile))) {
              handleSelectOpponentPlayTile(tile);
            }
          } else if (activeTurn === 'user') {
            // Toggle in user hand
            const hasTile = userHand.some(uh => isTileEqual(uh, tile));
            if (hasTile) {
              const isSelected = selectedHandTile ? isTileEqual(selectedHandTile, tile) : false;
              setSelectedHandTile(isSelected ? null : tile);
            }
          }
          e.preventDefault();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [
    isPlaying,
    userHand,
    selectedHandTile,
    activeTurn,
    board,
    boneyardSize,
    gameMode,
    hasPlayableMoves,
    isDrawing,
    isRecordingOpponentPlay,
    isOpponentPipsModalOpen,
    unknownTiles,
    sessionDrawnTiles
  ]);

  // Show starting screen if not playing
  if (!isPlaying) {
    const isNextRound = (userScore > 0 || opponentScore > 0) && !matchWinner;
    return (
      <div style={{ padding: '2rem 1.5rem' }}>
        <HandSelector
          onStartGame={isNextRound ? handleStartNextRound : handleStartGame}
          isNextRound={isNextRound}
          currentScores={isNextRound ? { user: userScore, opponent: opponentScore, target: targetScore } : null}
        />
      </div>
    );
  }

  return (
    <div className="app-container">
      {typedDigit !== null && (
        <div className="keyboard-buffer-toast font-mono">
          Typed: <span className="highlight-cyan font-bold">{typedDigit}</span>, press next digit (0-6) to toggle tile...
        </div>
      )}
      {/* HEADER SECTION */}
      <header className="app-header">
        <div className="app-title-area">
          <span className="app-logo">🀽</span>
          <div>
            <h1 className="app-title">Dominoes Play Assistant</h1>
            <p className="app-subtitle">Real-Time Game State & Recommendation Engine</p>
          </div>
        </div>

        <div className="header-controls">
          <div className="scoreboard-header font-mono">
            MATCH SCORE: <span className="score-val user">{userScore}</span> - <span className="score-val opp">{opponentScore}</span>
            {targetScore && <span className="score-target"> / {targetScore}</span>}
          </div>
          <span className="game-status-badge font-mono">
            {gameMode === 'draw' ? 'Draw Mode' : 'Block Mode'}
          </span>
          <button
            onClick={handleUndo}
            disabled={history.length === 0}
            className="btn-secondary"
            title="Undo last action"
          >
            <span>↩</span> Undo
          </button>
          <button
            onClick={handleReset}
            className="btn-secondary btn-danger"
          >
            Reset Game
          </button>
        </div>
      </header>

      {/* DASHBOARD LAYOUT */}
      <div className="dashboard-grid">
        {/* LEFT COLUMN: Board & User Hand */}
        <div className="dashboard-left">
          {/* Game Board */}
          <BoardView
            board={board}
            selectedTile={selectedHandTile}
            onPlayTile={handlePlayUserTile}
            activeTurn={activeTurn}
            unknownTiles={unknownTiles}
            onPlayOpponentTile={handleConfirmOpponentPlayQuick}
            onOpponentPass={handleOpponentPass}
            onOpponentDraw={handleOpponentDraw}
            boneyardSize={boneyardSize}
            gameMode={gameMode}
          />

          {/* User Hand */}
          <div className="user-hand-panel">
            <div className="hand-header">
              <h2 className="hand-title">
                <span className={`status-pulse ${activeTurn === 'user' ? 'cyan animate-ping-slow' : 'zinc'}`} />
                Your Hand
              </h2>
              {activeTurn === 'opponent' ? (
                <span className="hand-sub font-mono text-rose" style={{ fontWeight: 600 }}>
                  ⚠️ Waiting for opponent. Record their move in the side panel first.
                </span>
              ) : (
                <span className="hand-sub font-mono">
                  Click a tile to select it, then choose Left/Right on the board to play
                </span>
              )}
            </div>

            <div className={`hand-scroll-area ${userHand.length > 7 ? 'two-rows' : ''}`}>
              {userHand.length === 0 ? (
                <div className="hand-empty-state">
                  No tiles in hand.
                </div>
              ) : (
                userHand.map((tile, idx) => {
                  const isSelected = selectedHandTile ? isTileEqual(selectedHandTile, tile) : false;
                  const keyShortcut = idx < 9 ? `${idx + 1}` : idx === 9 ? '0' : null;
                  return (
                    <button
                      key={idx}
                      onClick={() => {
                        if (activeTurn !== 'user') {
                          alert("It is the opponent's turn. Please record their action.");
                          return;
                        }
                        setSelectedHandTile(isSelected ? null : tile);
                      }}
                      className="hand-tile-btn"
                      disabled={activeTurn !== 'user'}
                      style={{ position: 'relative' }}
                    >
                      {activeTurn === 'user' && keyShortcut && (
                        <span className="key-shortcut-badge">
                          {keyShortcut}
                        </span>
                      )}
                      <TileView
                        tile={tile}
                        size="md"
                        orientation="vertical"
                        selected={isSelected}
                        interactive={activeTurn === 'user'}
                      />
                    </button>
                  );
                })
              )}
            </div>

            {/* User play control panel (draw / pass) */}
            {activeTurn === 'user' && (
              <div className="hand-draw-controls">
                {isDrawing ? (
                  <div className="hand-draw-card">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-xs font-mono font-semibold text-zinc-300">
                        {hasPlayableMoves 
                          ? `Select drawn tiles (${boneyardSize - sessionDrawnTiles.length} left):`
                          : `No playable moves! Select drawn tiles (${boneyardSize - sessionDrawnTiles.length} left):`}
                      </span>
                      <button
                        onClick={handleCommitDrawnTiles}
                        className="text-xs text-emerald-400 hover:text-emerald-300 font-bold border border-emerald-500/25 px-2 py-0.5 rounded bg-emerald-950/20"
                      >
                        Done Drawing ✓
                      </button>
                    </div>
                    <div className="draw-selector-mini-grid">
                      {unknownTiles.map((tile, idx) => {
                        const isSelectedInSession = sessionDrawnTiles.some(t => isTileEqual(t, tile));
                        return (
                          <button
                            key={idx}
                            onClick={() => handleToggleDrawnTile(tile)}
                            className={`draw-tile-selector-btn ${isSelectedInSession ? 'selected' : ''}`}
                            title={`Toggle [${tile.val1}|${tile.val2}]`}
                          >
                            <TileView
                              tile={tile}
                              size="sm"
                              orientation="vertical"
                              interactive={true}
                              selected={isSelectedInSession}
                            />
                            <span className="tile-label font-mono">
                              {tile.val1}|{tile.val2}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div style={{ display: 'flex', gap: '12px' }}>
                    {gameMode === 'draw' && boneyardSize > 0 && (
                      <button
                        onClick={handleStartUserDraw}
                        className="btn-secondary"
                        style={{ borderColor: 'var(--cyan-glow)', color: 'var(--cyan)' }}
                      >
                        Draw Tile from Boneyard ({boneyardSize} left) [D]
                      </button>
                    )}
                    
                    {!hasPlayableMoves && (gameMode === 'block' || boneyardSize === 0) && (
                      <button
                        onClick={handleUserPass}
                        className="btn-secondary btn-danger animate-pulse"
                      >
                        Pass Turn (No Moves) [P]
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Opponent Actions (moved from right column) */}
          <div className={`glass-panel ${activeTurn === 'opponent' ? 'active-turn-highlight' : ''}`}>
            <h3 className="section-heading">
              <span className={`status-pulse ${activeTurn === 'opponent' ? 'rose animate-ping-slow' : 'zinc'}`} style={{ marginRight: '8px' }} />
              Opponent Actions
            </h3>
            
            {opponentPlayTile ? (
              /* Dialog to select left/right for opponent play */
              <div className="side-selector-prompt">
                <p className="prompt-title font-mono">
                  Play opponent's [ {opponentPlayTile.val1} | {opponentPlayTile.val2} ] where?
                </p>
                <div className="side-buttons">
                  <button
                    onClick={() => handleConfirmOpponentPlay('left')}
                    className="side-btn"
                  >
                    ← Left End
                  </button>
                  <button
                    onClick={() => handleConfirmOpponentPlay('right')}
                    className="side-btn"
                  >
                    Right End →
                  </button>
                  <button
                    onClick={() => setOpponentPlayTile(null)}
                    className="side-btn cancel font-mono"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : isRecordingOpponentPlay ? (
              /* Grid to choose which tile opponent played */
              <div>
                <div className="flex justify-between items-center mb-2">
                  <span className="text-xs font-mono font-semibold text-zinc-400">Select played tile:</span>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <button
                      onClick={() => {
                        handleOpponentPass();
                        setIsRecordingOpponentPlay(false);
                      }}
                      className="text-[10px] text-rose-400 hover:text-rose-300 font-bold border border-rose-500/20 px-2 py-0.5 rounded bg-rose-950/20"
                      disabled={board.length === 0}
                      title="Opponent has no legal moves"
                    >
                      Opponent Passed ⊘
                    </button>
                    <button
                      onClick={() => setIsRecordingOpponentPlay(false)}
                      className="text-[10px] text-zinc-500 hover:text-zinc-300 font-semibold"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
                <div className="action-grid-selector">
                  {unknownTiles.map((tile, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSelectOpponentPlayTile(tile)}
                      className="selector-mini-tile font-mono"
                    >
                      [{tile.val1}|{tile.val2}]
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              /* Basic Opponent action choices */
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <button
                  onClick={() => setIsRecordingOpponentPlay(true)}
                  className="btn-action-primary"
                  disabled={board.length === 0 && opponentHandSize === 0}
                >
                  Record Opponent Played Tile
                </button>
                
                {gameMode === 'draw' && (
                  <button
                    onClick={handleOpponentDraw}
                    className="btn-action-primary"
                    disabled={boneyardSize <= 0}
                  >
                    Opponent Drew (+1 Card)
                  </button>
                )}

                <button
                  onClick={handleOpponentPass}
                  className="btn-action-primary"
                  disabled={board.length === 0}
                >
                  Opponent Passed (No Move)
                </button>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: AI, Estimates & Opponent Panel */}
        <div className="dashboard-right">
          {/* AI Recommendation (Only show suggestions when it's User's turn) */}
          {activeTurn === 'user' ? (
            <AISuggestionPanel
              gameState={{
                userHand,
                opponentHandSize,
                boneyardSize,
                board,
                opponentConstraints,
                gameMode,
                activeTurn,
                history: []
              }}
              onSelectMove={(tile, side) => {
                setSelectedHandTile(tile);
                setTimeout(() => {
                  const newBoard = playTile(tile, board, side);
                  const newUserHand = userHand.filter(t => !isTileEqual(t, tile));
                  
                  if (newUserHand.length === 0) {
                    pushToHistory(
                      `Played [${tile.val1}|${tile.val2}] and DOMINOED! (AI Recommended)`,
                      newUserHand,
                      opponentHandSize,
                      boneyardSize,
                      newBoard,
                      opponentConstraints,
                      'user'
                    );
                    setBoard(newBoard);
                    setUserHand(newUserHand);
                    setSelectedHandTile(null);
                    
                    setEndReason('domino');
                    setPendingEndType('user_domino');
                    setOpponentPipsInput('0');
                    setIsOpponentPipsModalOpen(true);
                  } else {
                    pushToHistory(
                      `Played [${tile.val1}|${tile.val2}] on the ${side} (AI Recommended).`,
                      newUserHand,
                      opponentHandSize,
                      boneyardSize,
                      newBoard,
                      opponentConstraints,
                      'opponent'
                    );
                    setBoard(newBoard);
                    setUserHand(newUserHand);
                    setActiveTurn('opponent');
                    setConsecutivePasses(0);
                    setSelectedHandTile(null);
                  }
                }, 100);
              }}
            />
          ) : (
            <div className="ai-panel empty" style={{ borderStyle: 'dashed' }}>
              <h3 className="ai-title-empty uppercase font-mono">AI Recommendation</h3>
              <p className="ai-prompt-empty">Waiting for Opponent's Move...</p>
              <p className="draw-alert font-mono animate-pulse-slow">
                Record the opponent's play or action to activate suggestions.
              </p>
            </div>
          )}

          {/* Card Tracker/Estimator */}
          <CardEstimator
            gameState={{
              userHand,
              opponentHandSize,
              boneyardSize,
              board,
              opponentConstraints,
              gameMode,
              activeTurn,
              history: []
            }}
          />

          {/* Move Log Panel */}
          <div className="history-panel">
            <div className="history-header">
              <h3 className="history-title uppercase font-mono">Move Logs</h3>
            </div>
            <div className="history-list">
              {moveLog.length === 0 ? (
                <div className="history-empty font-mono">No moves recorded yet.</div>
              ) : (
                moveLog.map((log, idx) => {
                  let type = 'system';
                  if (log.startsWith('You')) type = 'user';
                  else if (log.startsWith('Opponent')) type = 'opponent';

                  return (
                    <div key={idx} className={`history-item ${type}`}>
                      <span className="history-index">#{moveLog.length - idx}</span>
                      <span className="history-text">{log}</span>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>

      {/* RESOLVE OPPONENT PIPS MODAL */}
      {isOpponentPipsModalOpen && (
        <div className="modal-overlay">
          <div className="modal-card">
            <h3 className="modal-title font-mono">Opponent's Hand Pips</h3>
            <p className="modal-text">
              {pendingEndType === 'user_domino'
                ? "You dominoed! Count the total number of dots (pips) in the opponent's remaining tiles and enter them below."
                : pendingEndType === 'draw_block'
                ? "No moves possible from either side! Count the total number of dots (pips) in the opponent's remaining tiles (excluding boneyard) and enter them below. The assistant will fetch the boneyard to the current turn player."
                : "The game is blocked! Count the total number of dots (pips) in the opponent's remaining tiles and enter them below."}
            </p>
            <div style={{ margin: '1rem 0' }}>
              <input
                type="number"
                min="0"
                value={opponentPipsInput}
                onChange={(e) => setOpponentPipsInput(e.target.value)}
                className="config-input font-mono"
                style={{ textAlign: 'center', fontSize: '1.25rem', padding: '10px' }}
                autoFocus
              />
            </div>
            <button
              onClick={() => handleResolveOpponentPips(parseInt(opponentPipsInput) || 0)}
              className="start-game-btn enabled"
              style={{ padding: '10px' }}
            >
              Confirm & Resolve Score
            </button>
          </div>
        </div>
      )}

      {/* ROUND / MATCH OVER OVERLAY */}
      {roundOver && (
        <div className="modal-overlay">
          <div className="modal-card">
            <div style={{ fontSize: '1.75rem', fontWeight: 900, marginBottom: '0.5rem', color: roundWinner === 'user' ? 'var(--emerald)' : roundWinner === 'opponent' ? 'var(--rose)' : 'var(--amber)' }}>
              {endReason === 'draw_block'
                ? (roundWinner === 'user' ? '🏆 Draw Block Won!' : roundWinner === 'opponent' ? '❌ Draw Block Lost' : '🤝 Draw Block Tied')
                : (roundWinner === 'user' ? '🏆 Round Won!' : roundWinner === 'opponent' ? '❌ Round Lost' : '🤝 Round Tied')}
            </div>
            
            <p className="modal-text">
              {endReason === 'draw_block'
                ? (roundWinner === 'user'
                  ? `You won the draw block! Opponent had more cards (maximum cards lose). Earned +${roundPoints} points.`
                  : roundWinner === 'opponent'
                  ? `Opponent won the draw block! You had more cards (maximum cards lose). Opponent earned +${roundPoints} points.`
                  : `Round ended in a tie! Both players hold equal cards and pips.`)
                : (roundWinner === 'user'
                  ? `You won the round! Earned +${roundPoints} points from opponent's hand.`
                  : roundWinner === 'opponent'
                  ? `Opponent won the round! Earned +${roundPoints} points from your remaining hand.`
                  : `Round ended in a tie! Both players hold equal pips.`)}
            </p>

            <div style={{ display: 'flex', background: 'rgba(5,5,8,0.4)', borderRadius: '12px', border: '1px solid var(--border-light)', padding: '1rem', margin: '1.5rem 0', justifyContent: 'space-around', alignItems: 'center' }}>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '0.65rem', color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>YOU</div>
                <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--cyan)' }}>{userScore}</div>
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>VS</div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '0.65rem', color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>OPPONENT</div>
                <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--rose)' }}>{opponentScore}</div>
              </div>
            </div>

            {targetScore && (
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)', marginBottom: '1.5rem' }}>
                Target Limit: {targetScore} points
              </div>
            )}

            {matchWinner ? (
              <div>
                <div style={{ fontSize: '1.25rem', fontWeight: 900, color: matchWinner === 'user' ? 'var(--cyan)' : 'var(--rose)', marginBottom: '1.5rem', textShadow: '0 0 10px rgba(6,182,212,0.2)' }}>
                  {matchWinner === 'user' ? '🎉 YOU WIN THE MATCH! 🎉' : '💀 OPPONENT WINS THE MATCH 💀'}
                </div>
                <button
                  onClick={() => {
                    setIsPlaying(false);
                    setHistory([]);
                    setMoveLog([]);
                    setUserScore(0);
                    setOpponentScore(0);
                    setRoundOver(false);
                    setMatchWinner(null);
                  }}
                  className="start-game-btn enabled"
                >
                  New Match
                </button>
              </div>
            ) : (
              <button
                onClick={() => {
                  setRoundOver(false);
                  setIsPlaying(false); // Triggers next round HandSelector
                }}
                className="start-game-btn enabled"
              >
                Start Next Round
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
