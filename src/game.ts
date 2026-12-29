import { useEffect, useState } from 'react';
import { Chess } from 'chess.js';

export const ITALIAN = ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'c3', 'Nf6', 'd3', 'd6', 'O-O', 'O-O'];

// `ply` counts the moves on the board, so the visitor can step back without losing the rest of the line.
export interface Game {
  moves: string[];
  ply: number;
}

export function positionAfter(moves: string[]): Chess {
  const chess = new Chess();
  for (const move of moves) {
    chess.move(move);
  }
  return chess;
}

export function currentPosition({ moves, ply }: Game): Chess {
  return positionAfter(moves.slice(0, ply));
}

// "3. Bc4" for White, "3... Bc5" for Black.
export function moveLabel(moves: string[], index: number): string {
  return `${Math.floor(index / 2) + 1}${index % 2 ? '...' : '.'} ${moves[index]}`;
}

export function inOpening({ moves, ply }: Game): boolean {
  return ply <= ITALIAN.length && moves.slice(0, ply).every((move, index) => move === ITALIAN[index]);
}

export function play(game: Game, from: string, to: string): Game {
  const chess = currentPosition(game);
  try {
    const { san } = chess.move({ from, to, promotion: 'q' });
    const ply = game.ply + 1;
    return game.moves[game.ply] === san ? { ...game, ply } : { moves: [...game.moves.slice(0, game.ply), san], ply };
  } catch {
    return game;
  }
}

export function readAddress(search: string): Game {
  const params = new URLSearchParams(search);
  let moves = ITALIAN;
  try {
    moves = params.get('moves')?.split(' ') ?? ITALIAN;
    positionAfter(moves);
  } catch {
    moves = ITALIAN;
  }
  const ply = Number(params.get('ply') ?? 5);
  return { moves, ply: Number.isInteger(ply) && ply >= 0 ? Math.min(ply, moves.length) : moves.length };
}

export function writeAddress({ moves, ply }: Game): string {
  const params = new URLSearchParams({ ply: String(ply) });
  if (moves.join() !== ITALIAN.join()) {
    params.set('moves', moves.join(' '));
  }
  return `?${params}`;
}

export function useGame() {
  const [game, setGame] = useState(() => readAddress(window.location.search));
  useEffect(() => {
    window.history.replaceState(window.history.state, '', writeAddress(game));
  }, [game]);
  return [game, setGame] as const;
}
