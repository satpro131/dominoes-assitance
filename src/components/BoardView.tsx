import React from 'react';
import type { BoardTile, Tile, GameMode } from '../types';
import { TileView } from './TileView';
import { getBoardEnds, getPlayableSides } from '../dominoUtils';

interface BoardViewProps {
  board: BoardTile[];
  selectedTile: Tile | null;
  onPlayTile: (side: 'left' | 'right') => void;
  activeTurn?: 'user' | 'opponent';
  unknownTiles?: Tile[];
  onPlayOpponentTile?: (tile: Tile, side: 'left' | 'right') => void;
  onOpponentPass?: () => void;
  onOpponentDraw?: () => void;
  boneyardSize?: number;
  gameMode?: GameMode;
}

export const BoardView: React.FC<BoardViewProps> = ({
  board,
  selectedTile,
  onPlayTile,
  activeTurn = 'user',
  unknownTiles = [],
  onPlayOpponentTile,
  onOpponentPass,
  onOpponentDraw,
  boneyardSize = 0,
  gameMode = 'draw',
}) => {
  const { left, right } = getBoardEnds(board);

  const playable = selectedTile
    ? getPlayableSides(selectedTile, board)
    : { left: false, right: false };

  const isBoardEmpty = board.length === 0;
  const isOpponentTurn = activeTurn === 'opponent';

  // Filter possible opponent plays from unknown tiles
  const getPlayableOpponentTiles = () => {
    if (isBoardEmpty || !isOpponentTurn) return { leftMatches: [], rightMatches: [] };

    const leftMatches = unknownTiles.filter(t => t.val1 === left || t.val2 === left);
    const rightMatches = unknownTiles.filter(t => t.val1 === right || t.val2 === right);

    return { leftMatches, rightMatches };
  };

  const { leftMatches, rightMatches } = getPlayableOpponentTiles();

  return (
    <div className={`board-container ${isOpponentTurn ? 'opponent-turn-active' : ''}`}>
      {/* Background radial glow */}
      <div className="board-glow-left" />
      <div className="board-glow-right" />

      <div className="board-header">
        <h2 className="board-title">
          <span className={`status-pulse ${isOpponentTurn ? 'rose' : 'cyan animate-pulse'}`} />
          {isOpponentTurn ? "Opponent's Turn (Record Action)" : "Your Turn (Select & Play)"}
        </h2>
        {!isBoardEmpty && (
          <div className="board-info font-mono">
            <div>
              Left End: <span className="text-cyan">{left}</span>
            </div>
            <div style={{ marginLeft: '16px' }}>
              Right End: <span className="text-cyan">{right}</span>
            </div>
          </div>
        )}
      </div>

      {/* Main Board Scroll Area */}
      <div className="board-scroll-area">
        {isBoardEmpty ? (
          <div className="board-empty">
            {isOpponentTurn ? (
              <div className="board-empty-prompt" style={{ width: '100%' }}>
                <p className="primary-text text-rose" style={{ fontWeight: 'bold', marginBottom: '0.5rem' }}>
                  Opponent's Opening Move
                </p>
                <p className="secondary-text" style={{ marginBottom: '1rem' }}>
                  Select the tile played by the opponent to start the board:
                </p>
                
                {/* Actions: Draw/Pass */}
                <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', marginBottom: '1rem' }}>
                  {gameMode === 'draw' && boneyardSize > 0 && (
                    <button
                      onClick={onOpponentDraw}
                      className="quick-action-btn draw font-mono"
                      style={{ padding: '6px 12px', fontSize: '0.75rem', width: 'auto' }}
                    >
                      +1 Opp Draw ({boneyardSize} left)
                    </button>
                  )}
                  <button
                    onClick={onOpponentPass}
                    className="quick-action-btn pass font-mono"
                    style={{ padding: '6px 12px', fontSize: '0.75rem', width: 'auto' }}
                  >
                    Opponent Pass
                  </button>
                </div>

                {/* Grid layout for tiles */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', width: '100%', alignItems: 'center' }}>
                  {/* Doubles */}
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'center' }}>
                    {unknownTiles
                      .filter(t => t.val1 === t.val2)
                      .map((tile, idx) => (
                        <button
                          key={idx}
                          onClick={() => onPlayOpponentTile && onPlayOpponentTile(tile, 'left')}
                          className="quick-action-pill play-left font-mono"
                          style={{ borderColor: 'var(--rose)', color: '#fda4af', padding: '6px 10px', fontSize: '0.8rem' }}
                        >
                          [{tile.val1}|{tile.val2}]
                        </button>
                      ))}
                  </div>
                  
                  {/* Non-doubles */}
                  <div className="quick-pills-container" style={{ justifyContent: 'center', maxWidth: '600px' }}>
                    {unknownTiles
                      .filter(t => t.val1 !== t.val2)
                      .map((tile, idx) => (
                        <button
                          key={idx}
                          onClick={() => onPlayOpponentTile && onPlayOpponentTile(tile, 'left')}
                          className="quick-action-pill play-right font-mono"
                          style={{ padding: '6px 10px', fontSize: '0.75rem' }}
                        >
                          [{tile.val1}|{tile.val2}]
                        </button>
                      ))}
                  </div>
                </div>
              </div>
            ) : selectedTile ? (
              <button
                onClick={() => onPlayTile('left')}
                className="board-start-btn"
              >
                <span className="arrow-down animate-bounce">↓</span>
                <span>
                  Play selected tile [ {selectedTile.val1} | {selectedTile.val2} ] to start the board
                </span>
              </button>
            ) : (
              <div className="board-empty-prompt">
                <p className="primary-text">Board is Empty</p>
                <p className="secondary-text">Select a tile from your hand below to start</p>
              </div>
            )}
          </div>
        ) : (
          <div className="board-chain">
            {/* Left Placement Dropzone (User Turn) */}
            {!isOpponentTurn && selectedTile && playable.left && (
              <button
                onClick={() => onPlayTile('left')}
                className="board-dropzone left"
                title="Play on Left"
              >
                <span className="dropzone-text">← Left</span>
                <span className="dropzone-sub font-mono">Connects to {left}</span>
              </button>
            )}

            {/* Placed Dominoes Chain */}
            {board.map((boardTile, index) => {
              const isDouble = boardTile.val1 === boardTile.val2;
              return (
                <div key={index} className="board-tile-wrapper">
                  <TileView
                    tile={{ val1: boardTile.val1, val2: boardTile.val2 }}
                    orientation={isDouble ? 'vertical' : 'horizontal'}
                    size="md"
                    interactive={false}
                  />
                </div>
              );
            })}

            {/* Right Placement Dropzone (User Turn) */}
            {!isOpponentTurn && selectedTile && playable.right && (
              <button
                onClick={() => onPlayTile('right')}
                className="board-dropzone right"
                title="Play on Right"
              >
                <span className="dropzone-text">Right →</span>
                <span className="dropzone-sub font-mono">Connects to {right}</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* QUICK OPPONENT UPDATE PANEL (DIRECT PLAY ON BOARD) */}
      {isOpponentTurn && !isBoardEmpty && (
        <div className="opponent-quick-update-bar">
          <div className="quick-columns">
            {/* Left End Options */}
            <div className="quick-column-section left">
              <span className="quick-section-label font-mono">← PLAY LEFT ({left})</span>
              <div className="quick-pills-container">
                {leftMatches.length === 0 ? (
                  <span className="no-matches font-mono">No possible tiles</span>
                ) : (
                  leftMatches.map((tile, idx) => (
                    <button
                      key={idx}
                      onClick={() => onPlayOpponentTile && onPlayOpponentTile(tile, 'left')}
                      className="quick-action-pill play-left font-mono"
                      title={`Opponent plays [${tile.val1}|${tile.val2}] Left`}
                    >
                      [{tile.val1}|{tile.val2}]
                    </button>
                  ))
                )}
              </div>
            </div>

            {/* General Actions (Draw / Pass) */}
            <div className="quick-column-section center font-mono">
              <span className="quick-section-label font-mono">ACTIONS</span>
              <div className="quick-buttons-container">
                {gameMode === 'draw' && boneyardSize > 0 && (
                  <button
                    onClick={onOpponentDraw}
                    className="quick-action-btn draw"
                  >
                    +1 Opp Draw ({boneyardSize} left)
                  </button>
                )}
                <button
                  onClick={onOpponentPass}
                  className="quick-action-btn pass"
                >
                  Opponent Pass
                </button>
              </div>
            </div>

            {/* Right End Options */}
            <div className="quick-column-section right">
              <span className="quick-section-label font-mono">PLAY RIGHT ({right}) →</span>
              <div className="quick-pills-container">
                {rightMatches.length === 0 ? (
                  <span className="no-matches font-mono">No possible tiles</span>
                ) : (
                  rightMatches.map((tile, idx) => (
                    <button
                      key={idx}
                      onClick={() => onPlayOpponentTile && onPlayOpponentTile(tile, 'right')}
                      className="quick-action-pill play-right font-mono"
                      title={`Opponent plays [${tile.val1}|${tile.val2}] Right`}
                    >
                      [{tile.val1}|{tile.val2}]
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Message alerts */}
      {selectedTile && !playable.left && !playable.right && !isBoardEmpty && !isOpponentTurn && (
        <div className="board-alert error font-mono">
          Selected tile [ {selectedTile.val1} | {selectedTile.val2} ] cannot match either end ({left} or {right}). Draw, pass, or select another tile.
        </div>
      )}

      {selectedTile && (playable.left || playable.right) && !isOpponentTurn && (
        <div className="board-alert info animate-pulse font-mono">
          Click one of the glowing dashed dropzones above to play [ {selectedTile.val1} | {selectedTile.val2} ]
        </div>
      )}
    </div>
  );
};
