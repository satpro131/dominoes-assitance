import React, { useState } from 'react';
import type { Tile, GameMode } from '../types';
import { isTileEqual } from '../dominoUtils';

interface HandSelectorProps {
  onStartGame: (
    userHand: Tile[],
    gameMode: GameMode,
    opponentHandSize: number,
    firstMove: 'user' | 'opponent',
    targetScore: number | null
  ) => void;
  isNextRound?: boolean;
  currentScores?: { user: number; opponent: number; target: number | null } | null;
}

const NUM_COLORS: Record<number, string> = {
  0: '#64748b', // Slate-500
  1: '#ec4899', // Pink-500
  2: '#3b82f6', // Blue-500
  3: '#10b981', // Emerald-500
  4: '#f59e0b', // Amber-500
  5: '#a78bfa', // Violet-400
  6: '#f43f5e', // Rose-500
};

export const HandSelector: React.FC<HandSelectorProps> = ({ 
  onStartGame,
  isNextRound = false,
  currentScores = null,
}) => {
  const [selectedHand, setSelectedHand] = useState<Tile[]>([]);
  const [gameMode, setGameMode] = useState<GameMode>('draw');
  const [opponentHandSize, setOpponentHandSize] = useState<number>(7);
  const [firstMove, setFirstMove] = useState<'user' | 'opponent'>('user');
  const [targetScore, setTargetScore] = useState<number | null>(
    isNextRound && currentScores ? currentScores.target : 100
  );
  const [typedDigit, setTypedDigit] = useState<string | null>(null);
  const toggleTile = (tile: Tile) => {
    const isSelected = selectedHand.some(t => isTileEqual(t, tile));
    if (isSelected) {
      setSelectedHand(prev => prev.filter(t => !isTileEqual(t, tile)));
    } else {
      setSelectedHand(prev => {
        if (prev.length >= 14) {
          alert("You cannot start with more than 14 tiles!");
          return prev;
        }
        return [...prev, tile];
      });
    }
  };

  React.useEffect(() => {
    let keyBuffer = '';
    let timeoutId: number | null = null;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if user is typing in inputs or select fields
      if (
        document.activeElement?.tagName === 'INPUT' ||
        document.activeElement?.tagName === 'TEXTAREA' ||
        document.activeElement?.tagName === 'SELECT'
      ) {
        return;
      }

      const key = e.key;
      if (['0', '1', '2', '3', '4', '5', '6'].includes(key)) {
        if (timeoutId) window.clearTimeout(timeoutId);

        if (keyBuffer === '') {
          keyBuffer = key;
          setTypedDigit(key);
          timeoutId = window.setTimeout(() => {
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

          toggleTile(tile);
          e.preventDefault();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (timeoutId) window.clearTimeout(timeoutId);
    };
  }, [selectedHand]);

  const handleStart = () => {
    if (selectedHand.length === 0) {
      alert("Please select at least one tile to start!");
      return;
    }
    onStartGame(selectedHand, gameMode, opponentHandSize, firstMove, targetScore);
  };

  const getNumColor = (num: number) => {
    return NUM_COLORS[num] || '#ffffff';
  };

  return (
    <div className="hand-selector">
      {/* Decorative background glows */}
      <div className="selector-glow-top" />
      <div className="selector-glow-bottom" />

      {typedDigit !== null && (
        <div className="keyboard-buffer-toast font-mono">
          Typed: <span className="highlight-cyan font-bold">{typedDigit}</span>, press next digit (0-6) to toggle tile...
        </div>
      )}

      <div className="selector-header">
        <h1 className="selector-title">
          {isNextRound ? 'Next Round Setup' : 'Dominoes Game Helper'}
        </h1>
        {isNextRound && currentScores ? (
          <div className="scoreboard-setup-banner font-mono">
            MATCH SCORE: <span className="text-cyan font-bold">{currentScores.user}</span> - <span className="text-rose font-bold">{currentScores.opponent}</span>
            <span className="target-indicator"> (Target: {currentScores.target === null ? 'Single Round' : `${currentScores.target} pts`})</span>
          </div>
        ) : (
          <p className="selector-subtitle">
            Set up your game. Select the tiles in your initial hand, choose the game rules, and let the AI guide you to victory.
          </p>
        )}
      </div>

      <div className="selector-columns">
        {/* Rules & Config Column */}
        <div className="config-column">
          <div className="config-sections">
            <h3 className="section-heading">
              <span className="dot indigo" />
              1. Game Settings
            </h3>
            
            {/* Game Mode */}
            <div className="config-group" style={{ opacity: isNextRound ? 0.6 : 1 }}>
              <label className="config-label font-mono">
                Game Mode {isNextRound && <span className="text-zinc-500 font-normal">(Locked)</span>}
              </label>
              <div className="mode-toggle-group">
                <button
                  type="button"
                  disabled={isNextRound}
                  onClick={() => setGameMode('draw')}
                  className={`mode-btn ${gameMode === 'draw' ? 'active' : ''}`}
                >
                  Draw Game
                </button>
                <button
                  type="button"
                  disabled={isNextRound}
                  onClick={() => setGameMode('block')}
                  className={`mode-btn ${gameMode === 'block' ? 'active' : ''}`}
                >
                  Block Game
                </button>
              </div>
              <p className="help-text">
                {gameMode === 'draw'
                  ? 'Players draw from the boneyard when they cannot make a move.'
                  : 'No drawing. If blocked, the turn passes directly to the next player.'}
              </p>
            </div>

            {/* Opponent Hand Size */}
            <div className="config-group">
              <label className="config-label font-mono">
                Opponent Start Hand Size
              </label>
              <input
                type="number"
                min="1"
                max="14"
                value={opponentHandSize}
                onChange={(e) => setOpponentHandSize(Math.max(1, Math.min(14, parseInt(e.target.value) || 7)))}
                className="config-input"
              />
              <p className="help-text">
                Standard size for 2-player Double-Six is 7 tiles.
              </p>
            </div>

            {/* First Turn */}
            <div className="config-group">
              <label className="config-label font-mono">
                First Turn
              </label>
              <div className="mode-toggle-group">
                <button
                  type="button"
                  onClick={() => setFirstMove('user')}
                  className={`mode-btn ${firstMove === 'user' ? 'active' : ''}`}
                >
                  Me (User)
                </button>
                <button
                  type="button"
                  onClick={() => setFirstMove('opponent')}
                  className={`mode-btn ${firstMove === 'opponent' ? 'active' : ''}`}
                >
                  Opponent
                </button>
              </div>
              <p className="help-text">
                Specify who places the first tile.
              </p>
            </div>

            {/* Target Score */}
            <div className="config-group" style={{ opacity: isNextRound ? 0.6 : 1 }}>
              <label className="config-label font-mono">
                Match Target Score {isNextRound && <span className="text-zinc-500 font-normal">(Locked)</span>}
              </label>
              <select
                disabled={isNextRound}
                value={targetScore === null ? 'single' : targetScore.toString()}
                onChange={(e) => {
                  const val = e.target.value;
                  setTargetScore(val === 'single' ? null : parseInt(val));
                }}
                className="config-input"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                <option value="single">Single Round Only</option>
                <option value="50">50 Points</option>
                <option value="100">100 Points</option>
                <option value="150">150 Points</option>
                <option value="250">250 Points</option>
              </select>
              <p className="help-text">
                Rounds accumulate points until a player reaches this target.
              </p>
            </div>
          </div>

          <div className="config-footer">
            <div className="hand-status font-mono">
              <span>Selected Hand:</span>
              <span className={`status-val ${selectedHand.length === 7 ? 'perfect' : 'normal'}`}>
                {selectedHand.length} {selectedHand.length === 7 ? '(Perfect)' : 'tiles'}
              </span>
            </div>
            
            <button
              onClick={handleStart}
              disabled={selectedHand.length === 0}
              className={`start-game-btn ${selectedHand.length > 0 ? 'enabled' : 'disabled'}`}
            >
              Start Helper Engine
            </button>
          </div>
        </div>

        {/* Hand Selector Grid (Large buttons, row-by-row) */}
        <div className="grid-column">
          <h3 className="section-heading">
            <span className="dot cyan" />
            2. Choose Your Hand
          </h3>

          <div className="hand-selector-rows-container">
            {Array.from({ length: 7 }).map((_, i) => {
              const rowTiles = [];
              for (let j = i; j <= 6; j++) {
                rowTiles.push({ val1: i, val2: j });
              }
              return (
                <div key={i} className="hand-selector-row">
                  {rowTiles.map((tile, idx) => {
                    const isSelected = selectedHand.some(t => isTileEqual(t, tile));
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => toggleTile(tile)}
                        className={`selector-tile-btn font-mono ${isSelected ? 'selected' : ''}`}
                        title={`Select [${tile.val1}|${tile.val2}]`}
                      >
                        <span className="num" style={{ color: getNumColor(tile.val1) }}>{tile.val1}</span>
                        <span className="divider">|</span>
                        <span className="num" style={{ color: getNumColor(tile.val2) }}>{tile.val2}</span>
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
