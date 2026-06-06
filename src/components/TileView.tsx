import React from 'react';
import type { Tile } from '../types';

interface TileViewProps {
  tile: Tile;
  orientation?: 'vertical' | 'horizontal';
  size?: 'sm' | 'md' | 'lg';
  interactive?: boolean;
  onClick?: () => void;
  disabled?: boolean;
  selected?: boolean;
  highlighted?: boolean;
  highlightLabel?: string;
}

const PIP_PATTERNS: Record<number, boolean[]> = {
  0: Array(9).fill(false),
  1: [
    false, false, false,
    false, true,  false,
    false, false, false
  ],
  2: [
    true,  false, false,
    false, false, false,
    false, false, true
  ],
  3: [
    true,  false, false,
    false, true,  false,
    false, false, true
  ],
  4: [
    true,  false, true,
    false, false, false,
    true,  false, true
  ],
  5: [
    true,  false, true,
    false, true,  false,
    true,  false, true
  ],
  6: [
    true,  false, true,
    true,  false, true,
    true,  false, true
  ]
};

const PIP_COLORS: Record<number, string> = {
  0: 'transparent',
  1: '#ec4899', // Pink
  2: '#3b82f6', // Blue
  3: '#10b981', // Emerald
  4: '#f59e0b', // Amber
  5: '#8b5cf6', // Violet
  6: '#ef4444', // Red
};

export const TileView: React.FC<TileViewProps> = ({
  tile,
  orientation = 'vertical',
  size = 'md',
  interactive = true,
  onClick,
  disabled = false,
  selected = false,
  highlighted = false,
  highlightLabel,
}) => {
  const { val1, val2 } = tile;

  const renderHalf = (val: number) => {
    const pattern = PIP_PATTERNS[val] || PIP_PATTERNS[0];
    const pipColor = PIP_COLORS[val];

    return (
      <div className="tile-half">
        {pattern.map((hasPip, idx) => (
          <div
            key={idx}
            className="tile-pip"
            style={{
              backgroundColor: hasPip ? pipColor : 'transparent',
              boxShadow: hasPip ? `0 0 6px ${pipColor}, inset 0 1px 1px rgba(255,255,255,0.4)` : 'none',
            }}
          />
        ))}
      </div>
    );
  };

  const handleClick = () => {
    if (interactive && !disabled && onClick) {
      onClick();
    }
  };

  const classNames = [
    'domino-tile',
    orientation,
    size,
    interactive && !disabled ? 'interactive' : '',
    disabled ? 'disabled' : '',
    selected ? 'selected' : '',
    highlighted ? 'highlighted' : '',
  ].filter(Boolean).join(' ');

  return (
    <div className={classNames} onClick={handleClick}>
      {/* 3D Bevel Highlight overlay */}
      <div className="tile-bevel" />

      {/* First Half */}
      {renderHalf(val1)}
      
      {/* Center Divider Line with Center Brass Pin */}
      <div className="tile-divider">
        {size !== 'sm' && <div className="tile-pin" />}
      </div>
      
      {/* Second Half */}
      {renderHalf(val2)}

      {/* Recommendation Badge overlay */}
      {highlighted && highlightLabel && (
        <div className="tile-badge">
          {highlightLabel}
        </div>
      )}
    </div>
  );
};
