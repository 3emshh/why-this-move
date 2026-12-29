// Draws a position. Screen readers get one sentence for the board, since the move list below it is the control.
import type { Chess } from 'chess.js';

const PIECES = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
const FILES = 'abcdefgh';

interface BoardProps {
  chess: Chess;
  label: string;
}

export function Board({ chess, label }: BoardProps) {
  const last = chess.history({ verbose: true }).at(-1);
  return (
    <div className="board" role="img" aria-label={label}>
      {chess.board().flatMap((row, rowIndex) => row.map((piece, column) => {
        const square = `${FILES[column]}${8 - rowIndex}`;
        const shade = (rowIndex + column) % 2 === 0 ? 'light' : 'dark';
        const moved = square === last?.from || square === last?.to;
        return (
          <div key={square} className={`square ${shade}${moved ? ' moved' : ''}`} data-square={square}>
            {column === 0 ? <span className="rank">{8 - rowIndex}</span> : null}
            {rowIndex === 7 ? <span className="file">{FILES[column]}</span> : null}
            {/* U+FE0E keeps phones from drawing the pawn as an emoji. */}
            {piece ? <span className={`piece ${piece.color}`}>{`${PIECES[piece.type]}\uFE0E`}</span> : null}
          </div>
        );
      }))}
    </div>
  );
}
