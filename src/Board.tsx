import { useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { SQUARES } from 'chess.js';
import type { Chess, Square } from 'chess.js';
import type { Arrow } from './tools.ts';

const PIECES = {
  k: ['king', '♚'], q: ['queen', '♛'], r: ['rook', '♜'], b: ['bishop', '♝'], n: ['knight', '♞'], p: ['pawn', '♟'],
};
const STEPS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -8, ArrowDown: 8 };

interface BoardProps {
  chess: Chess;
  label: string;
  arrows: Arrow[];
  onMove: (from: string, to: string) => void;
}

export function Board({ chess, label, arrows, onMove }: BoardProps) {
  const board = useRef<HTMLDivElement>(null);
  const [focused, setFocused] = useState<Square>('e2');
  const [picked, setPicked] = useState<{ square: Square; fen: string } | null>(null);
  const fen = chess.fen();
  const from = picked?.fen === fen ? picked.square : null;
  const targets = from ? chess.moves({ square: from, verbose: true }).map((move) => move.to) : [];
  const last = chess.history({ verbose: true }).at(-1);

  const pick = (square: Square) => {
    if (targets.includes(square)) {
      onMove(from!, square);
    } else {
      const own = square !== from && chess.get(square)?.color === chess.turn();
      setPicked(own ? { square, fen } : null);
    }
  };
  const moveFocus = (event: KeyboardEvent) => {
    const index = SQUARES.indexOf((event.target as HTMLElement).dataset.square as Square);
    const next = index + (STEPS[event.key] ?? 0);
    const sameRow = Math.floor(index / 8) === Math.floor(next / 8);
    if (next !== index && SQUARES[next] && (sameRow || Math.abs(next - index) === 8)) {
      board.current?.querySelector<HTMLElement>(`[data-square=${SQUARES[next]}]`)?.focus();
    }
    if (event.key in STEPS) {
      event.preventDefault();
    }
  };

  return (
    <div className="board" role="group" aria-label={label} ref={board} onKeyDown={moveFocus}>
      {SQUARES.map((square, index) => {
        const piece = chess.get(square);
        const [name, symbol] = piece ? PIECES[piece.type] : [];
        const color = piece?.color === 'w' ? 'white' : 'black';
        const classes = [
          'square',
          (Math.floor(index / 8) + index) % 2 ? 'dark' : 'light',
          (square === last?.from || square === last?.to) && 'moved',
          square === from && 'picked',
          targets.includes(square) && 'target',
        ];
        return (
          <button key={square} type="button" data-square={square} className={classes.filter(Boolean).join(' ')}
            aria-label={piece ? `${square}, ${color} ${name}` : square} aria-pressed={square === from}
            tabIndex={square === focused ? 0 : -1} onFocus={() => setFocused(square)} onClick={() => pick(square)}
            draggable={piece?.color === chess.turn()} onDragStart={() => setPicked({ square, fen })}
            onDragOver={(event) => targets.includes(square) && event.preventDefault()} onDrop={() => pick(square)}>
            {square[0] === 'a' && <span className="rank">{square[1]}</span>}
            {square[1] === '1' && <span className="file">{square[0]}</span>}
            {/* U+FE0E keeps phones from drawing the pawn as an emoji. */}
            {piece && <span className={`piece ${color}`}>{`${symbol}\uFE0E`}</span>}
          </button>
        );
      })}
      <Arrows arrows={arrows} />
    </div>
  );
}

function center(square: string) {
  return { x: square.charCodeAt(0) - 96.5, y: 8.5 - Number(square[1]) };
}

function Arrows({ arrows }: { arrows: Arrow[] }) {
  return (
    <svg className="arrows" viewBox="0 0 8 8" aria-hidden="true">
      <marker id="head" viewBox="0 0 4 4" refX="2.5" refY="2" markerWidth="3" markerHeight="3" orient="auto">
        <path d="M0 0 4 2 0 4z" />
      </marker>
      {arrows.map(({ from, to }) => {
        const start = center(from);
        const end = center(to);
        return <line key={from + to} x1={start.x} y1={start.y} x2={end.x} y2={end.y} markerEnd="url(#head)" />;
      })}
    </svg>
  );
}
