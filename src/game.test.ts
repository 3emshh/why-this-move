import { expect, it } from 'vitest';
import { inOpening, ITALIAN, play, positionAfter, readAddress, writeAddress } from './game.ts';

it('has a legal opening', () => {
  expect(positionAfter(ITALIAN).history()).toEqual(ITALIAN);
});

it('keeps the line when the visitor plays its next move, and drops the rest on another one', () => {
  const start = { moves: ITALIAN, ply: 5 };
  expect(play(start, 'f8', 'c5')).toEqual({ moves: ITALIAN, ply: 6 });
  const own = play(start, 'd8', 'h4');
  expect(own).toEqual({ moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Qh4'], ply: 6 });
  expect(inOpening(own)).toBe(false);
  expect(play(start, 'a8', 'a5')).toBe(start);
});

it('reads back the address it writes', () => {
  const checkmate = { moves: ['e4', 'e5', 'Bc4', 'Nc6', 'Qh5', 'Nf6', 'Qxf7#'], ply: 7 };
  expect(readAddress(writeAddress(checkmate))).toEqual(checkmate);
  expect(readAddress('')).toEqual({ moves: ITALIAN, ply: 5 });
  expect(readAddress('?moves=e4+Ke7&ply=99')).toEqual({ moves: ITALIAN, ply: ITALIAN.length });
});
