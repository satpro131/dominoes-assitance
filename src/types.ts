export interface Tile {
  val1: number; // 0 to 6, with val1 <= val2
  val2: number; // 0 to 6
}

export interface BoardTile {
  val1: number; // Left value as placed on the board
  val2: number; // Right value as placed on the board
}

export type GameMode = 'block' | 'draw';

export interface GameState {
  userHand: Tile[];
  opponentHandSize: number;
  boneyardSize: number;
  board: BoardTile[];
  opponentConstraints: number[]; // Values (0-6) that the opponent is known NOT to have
  gameMode: GameMode;
  activeTurn: 'user' | 'opponent';
  history: GameHistoryEntry[];
}

export interface GameHistoryEntry {
  userHand: Tile[];
  opponentHandSize: number;
  boneyardSize: number;
  board: BoardTile[];
  opponentConstraints: number[];
  activeTurn: 'user' | 'opponent';
}

export interface AISuggestion {
  tile: Tile;
  side: 'left' | 'right';
  winRate: number;
  reason: string;
}
