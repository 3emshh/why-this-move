// The number of moves on the board, kept in the address (?move=5), so a reload or a shared link shows the same move.
import { useEffect, useState } from 'react';
import { OPENING } from './opening.ts';

const LAST = OPENING.moves.length;
const FIRST_SHOWN = 5;

function plyFromAddress(): number {
  const value = new URLSearchParams(window.location.search).get('move');
  const ply = Number(value);
  return value && Number.isInteger(ply) && ply >= 0 && ply <= LAST ? ply : FIRST_SHOWN;
}

export function usePly(): [number, (ply: number) => void] {
  const [ply, setPly] = useState(plyFromAddress);
  useEffect(() => {
    const address = new URL(window.location.href);
    address.searchParams.set('move', String(ply));
    window.history.replaceState(window.history.state, '', address);
  }, [ply]);
  return [ply, (next) => setPly(Math.min(LAST, Math.max(0, next)))];
}
