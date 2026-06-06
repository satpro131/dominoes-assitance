import React from 'react';
import type { Tile, GameState } from '../types';
import { TileView } from './TileView';
import { getPlayableSides, suggestBestMove } from '../dominoUtils';

interface AISuggestionPanelProps {
  gameState: GameState;
  onSelectMove: (tile: Tile, side: 'left' | 'right') => void;
}

export const AISuggestionPanel: React.FC<AISuggestionPanelProps> = ({
  gameState,
  onSelectMove,
}) => {
  const suggestion = suggestBestMove(gameState, 1000);

  const getAllPlayableMoves = (): { tile: Tile; side: 'left' | 'right' }[] => {
    const list: { tile: Tile; side: 'left' | 'right' }[] = [];
    for (const tile of gameState.userHand) {
      const { left, right } = getPlayableSides(tile, gameState.board);
      if (gameState.board.length === 0) {
        list.push({ tile, side: 'left' });
      } else {
        if (left) list.push({ tile, side: 'left' });
        if (right) list.push({ tile, side: 'right' });
      }
    }
    return list;
  };

  const allMoves = getAllPlayableMoves();

  if (!suggestion) {
    return (
      <div className="ai-panel empty">
        <h3 className="ai-title-empty uppercase font-mono">
          AI Assistant Recommendation
        </h3>
        <p className="ai-prompt-empty">
          No playable moves in your current hand.
        </p>
        {gameState.gameMode === 'draw' && gameState.boneyardSize > 0 ? (
          <p className="draw-alert font-mono animate-pulse">
            You must draw a tile from the boneyard.
          </p>
        ) : (
          <p className="pass-alert font-mono">
            You must pass your turn.
          </p>
        )}
      </div>
    );
  }

  const winRatePercent = Math.round(suggestion.winRate * 100);

  const getWinRateColorClass = (rate: number) => {
    if (rate >= 0.65) return 'emerald';
    if (rate >= 0.45) return 'amber';
    return 'red';
  };

  const getStrokeColor = (rate: number) => {
    if (rate >= 0.65) return '#10b981';
    if (rate >= 0.45) return '#f59e0b';
    return '#ef4444';
  };

  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (suggestion.winRate * circumference);

  return (
    <div className="ai-panel">
      {/* Background glow */}
      <div className="ai-glow" />

      <div>
        <div className="ai-header">
          <h3 className="ai-title font-mono uppercase">
            <span className="status-pulse violet animate-ping-slow" />
            AI Recommendation
          </h3>
          <span className="ai-info font-mono">
            Engine active (1000 rollouts)
          </span>
        </div>

        {/* Suggestion Card Row */}
        <div className="ai-row">
          {/* Tile Preview */}
          <div className="ai-tile-section">
            <TileView
              tile={suggestion.tile}
              orientation="vertical"
              size="md"
              highlighted={true}
              highlightLabel="Best Play"
            />
            <button
              onClick={() => onSelectMove(suggestion.tile, suggestion.side)}
              className="ai-play-btn"
            >
              Play {suggestion.side === 'left' ? '← Left' : 'Right →'}
            </button>
          </div>

          {/* Win Rate Meter & Details */}
          <div className="ai-details-section">
            <div className="ai-win-rate-row">
              {/* Radial Progress SVG */}
              <div className="radial-meter-container">
                <svg className="radial-meter-svg">
                  <circle
                    cx="40"
                    cy="40"
                    r={radius}
                    stroke="#27272a"
                    strokeWidth="5.5"
                    fill="transparent"
                  />
                  <circle
                    cx="40"
                    cy="40"
                    r={radius}
                    stroke={getStrokeColor(suggestion.winRate)}
                    strokeWidth="5.5"
                    fill="transparent"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    className="radial-meter-bar"
                    strokeLinecap="round"
                    style={{ filter: `drop-shadow(0 0 3px ${getStrokeColor(suggestion.winRate)})` }}
                  />
                </svg>
                <div className="radial-meter-text font-mono">
                  <span className={`win-pct ${getWinRateColorClass(suggestion.winRate)}`}>
                    {winRatePercent}%
                  </span>
                  <span className="win-label">WIN CHANCE</span>
                </div>
              </div>

              <div className="ai-move-details">
                <div className="move-label font-mono">Recommended Move:</div>
                <div className="move-display">
                  Play [ {suggestion.tile.val1} | {suggestion.tile.val2} ]
                </div>
                <div className="move-direction font-mono">
                  on the <span className="direction-val">{suggestion.side}</span> side
                </div>
              </div>
            </div>

            {/* Reasoning text */}
            <p className="reasoning-text">
              {suggestion.reason}
            </p>
          </div>
        </div>
      </div>

      {/* Alternative Moves Section */}
      {allMoves.length > 1 && (
        <div className="alternatives-section">
          <div className="alternatives-label font-mono">
            Playable Alternatives:
          </div>
          <div className="alternatives-grid">
            {allMoves
              .filter(m => !(m.tile.val1 === suggestion.tile.val1 && m.tile.val2 === suggestion.tile.val2 && m.side === suggestion.side))
              .map((move, idx) => (
                <button
                  key={idx}
                  onClick={() => onSelectMove(move.tile, move.side)}
                  className="alt-btn"
                >
                  <span className="alt-tile-label font-mono">
                    [{move.tile.val1}|{move.tile.val2}]
                  </span>
                  <span className="alt-text-separator">on</span>
                  <span className="alt-side font-mono">{move.side}</span>
                </button>
              ))}
          </div>
        </div>
      )}
    </div>
  );
};
