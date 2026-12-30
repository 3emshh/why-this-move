import { expect, it, vi } from 'vitest';
import { ITALIAN } from './game.ts';
import { chessTools } from './tools.ts';

const draw = vi.fn();
let game = { moves: ITALIAN, ply: 5 };
const tools = chessTools(() => game, draw);
const call = async (name: string, args = {}) => JSON.parse(await tools.callTool(name, args) as string);

it('describes the position on the board at the time of the call', async () => {
  expect(await call('current_position')).toMatchObject({ lastMove: { move: 'Bc4', playedBy: 'White' }, nextMove: 'Bc5', sideToMove: 'Black' });
  game = { moves: ITALIAN, ply: 0 };
  expect(await call('current_position')).toMatchObject({ lastMove: null, nextMove: 'e4', sideToMove: 'White' });
  game = { moves: ITALIAN, ply: 5 };
});

it('tells a legal move from an illegal one', async () => {
  expect(await call('check_move', { move: 'Nf6' })).toMatchObject({ legal: true, move: 'Nf6' });
  expect(await call('check_move', { move: 'Ra5' })).toMatchObject({ legal: false });
  expect(await call('check_move')).toMatchObject({ legal: false });
});

it('tells a free piece from a trade', async () => {
  game = { moves: [...ITALIAN.slice(0, 6), 'Ba6'], ply: 7 };
  expect((await call('current_position')).captures).toContainEqual({ move: 'bxa6', takes: 'bishop', takenBackBy: [] });
  expect((await call('check_move', { move: 'Bxf2+' })).capture).toEqual({ move: 'Bxf2+', takes: 'pawn', takenBackBy: ['Kxf2'] });
});

const opening = ITALIAN.slice(0, 5);
it.each([
  { line: [...opening, 'Bc5', 'Ba6'], playedBy: 'White', taken: { bxa6: [] } },
  { line: [...opening, 'Bc5', 'Bxf7+'], playedBy: 'White', taken: { Kxf7: [] } },
  { line: [...opening, 'Bc5', 'O-O'], playedBy: 'White', taken: {} },
  { line: [...opening, 'Qh4'], playedBy: 'Black', taken: { Nxh4: [] } },
  { line: [...opening, 'Nd4'], playedBy: 'Black', taken: { Nxd4: ['exd4'] } },
  { line: [...opening, 'Nf6'], playedBy: 'Black', taken: {} },
  { line: ITALIAN.slice(0, 11), playedBy: 'White', taken: {} },
  { line: ['e4', 'a6', 'e5', 'd5'], playedBy: 'Black', taken: { exd6: ['Qxd6', 'cxd6', 'exd6'] } },
])('says who played $line and what can take it, also when the AI checks that move', async ({ line, playedBy, taken }) => {
  game = { moves: line, ply: line.length };
  const { lastMove } = await call('current_position');
  expect(lastMove).toMatchObject({ move: line.at(-1), playedBy });
  const replies: { move: string; takenBackBy: string[] }[] = lastMove.canBeTakenBy;
  expect(Object.fromEntries(replies.map((reply) => [reply.move, reply.takenBackBy.sort()]))).toEqual(taken);
  for (const move of [line.at(-1), `4. ${line.at(-1)}`]) {
    expect(await call('check_move', { move })).toMatchObject({ alreadyPlayed: true, lastMove });
  }
  game = { moves: ITALIAN, ply: 5 };
});

it('draws the longer of two arrows on one line', async () => {
  const [short, long] = [{ from: 'c4', to: 'd5' }, { from: 'c4', to: 'f7' }];
  await tools.callTool('draw_arrows', { arrows: [short, long] });
  expect(draw).toHaveBeenLastCalledWith([long]);
  await tools.callTool('draw_arrows', { arrows: [short, { from: 'c4', to: 'b3' }] });
  expect(draw).toHaveBeenLastCalledWith([short, { from: 'c4', to: 'b3' }]);
  draw.mockClear();
});

it('draws arrows between real squares only', async () => {
  await tools.callTool('draw_arrows', { arrows: [{ from: 'c4', to: 'f7' }] });
  expect(draw).toHaveBeenCalledWith([{ from: 'c4', to: 'f7' }]);
  for (const arrows of [undefined, 'c4f7', [null], [{ from: 'c4', to: 'k9' }], [{ from: 'c4', to: 'c4' }]]) {
    expect(await tools.callTool('draw_arrows', { arrows })).toContain('such as c4 to f7');
  }
  expect(draw).toHaveBeenCalledTimes(1);
});
