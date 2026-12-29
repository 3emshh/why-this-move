// The opening on the page, and the position after any number of its moves.
import { Chess } from 'chess.js';

export const OPENING = {
  name: 'Italian Game',
  moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'c3', 'Nf6', 'd3', 'd6', 'O-O', 'O-O'],
};

export function positionAfter(ply: number): Chess {
  const chess = new Chess();
  for (const move of OPENING.moves.slice(0, ply)) {
    chess.move(move);
  }
  return chess;
}

// "3. Bc4" for a White move, "3... Bc5" for a Black one.
export function moveLabel(index: number): string {
  const number = Math.floor(index / 2) + 1;
  return `${number}${index % 2 === 0 ? '.' : '...'} ${OPENING.moves[index]}`;
}
