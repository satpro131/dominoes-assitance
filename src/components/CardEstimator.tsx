import React from 'react';
import type { Tile, GameState } from '../types';
import { TileView } from './TileView';
import { generateAllTiles, isTileEqual, estimateOpponentHand } from '../dominoUtils';

interface CardEstimatorProps {
  gameState: GameState;
}

export const CardEstimator: React.FC<CardEstimatorProps> = ({ gameState }) => {
  const allTiles = generateAllTiles();
  const { board, userHand, opponentConstraints, boneyardSize, opponentHandSize } = gameState;

  const { possible, impossible } = estimateOpponentHand(gameState);

  const getTileStatus = (tile: Tile): { label: string; classModifier: string; isPlayed: boolean; isImpossible: boolean } => {
    const isInUserHand = userHand.some(uh => isTileEqual(uh, tile));
    if (isInUserHand) {
      return {
        label: 'In Hand',
        classModifier: 'in-hand',
        isPlayed: false,
        isImpossible: false,
      };
    }

    const isOnBoard = board.some(bt => isTileEqual(bt, tile));
    if (isOnBoard) {
      return {
        label: 'Board',
        classModifier: 'on-board',
        isPlayed: true,
        isImpossible: false,
      };
    }

    const isImpossible = impossible.some(it => isTileEqual(it, tile));
    if (isImpossible) {
      return {
        label: 'Boneyard',
        classModifier: 'boneyard-only',
        isPlayed: false,
        isImpossible: true,
      };
    }

    return {
      label: 'Possible',
      classModifier: 'possible',
      isPlayed: false,
      isImpossible: false,
    };
  };

  return (
    <div className="estimator-container">
      <div className="estimator-header">
        <h3 className="estimator-title font-mono">
          <span className="status-pulse yellow" />
          Card Estimator & Deck Tracker
        </h3>
        <div className="estimator-badges">
          <span className="estimator-badge font-mono">
            Opp Hand: <span className="highlight-cyan font-bold">{opponentHandSize}</span>
          </span>
          <span className="estimator-badge font-mono">
            Boneyard: <span className="highlight-cyan font-bold">{boneyardSize}</span>
          </span>
        </div>
      </div>

      {/* Constraints info alert */}
      {opponentConstraints.length > 0 && (
        <div className="estimator-constraints font-mono">
          <span className="label-warning font-bold">OPPONENT CONSTRAINTS:</span> Cannot hold any tile with value(s):{' '}
          <span className="value-warning font-bold">{opponentConstraints.join(', ')}</span> (passed on these open ends).
        </div>
      )}

      {/* Probability info */}
      <div className="probability-stats font-mono">
        <div className="stats-row">
          <div>
            Opponent Pool: <span className="stats-highlight">{possible.length}</span> tiles
          </div>
          <div>
            Boneyard Size: <span className="stats-highlight">{boneyardSize}</span> tiles
          </div>
        </div>
        <div className="probability-note border-t">
          Each "Possible" tile has a{' '}
          <span className="pct-highlight font-bold">
            {possible.length > 0
              ? `${Math.round((opponentHandSize / possible.length) * 100)}%`
              : '0%'}
          </span>{' '}
          chance of being in the opponent's hand.
        </div>
      </div>

      {/* 28-card Grid */}
      <div className="estimator-grid-scroll">
        <div className="estimator-grid">
          {allTiles.map((tile, idx) => {
            const status = getTileStatus(tile);

            return (
              <div
                key={idx}
                className={`estimator-card-item ${status.classModifier}`}
              >
                <div className="estimator-tile-container">
                  <TileView
                    tile={tile}
                    size="sm"
                    orientation="vertical"
                    interactive={false}
                    disabled={status.isPlayed}
                  />
                  {/* Visual strike line for impossible tiles */}
                  {status.isImpossible && (
                    <div className="strike-line" />
                  )}
                </div>
                
                <span className="card-status-label font-mono">
                  {status.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
