import { expect, it, vi } from 'vitest';
import { ITALIAN } from './game.ts';
import { chessTools } from './tools.ts';

const draw = vi.fn();
let game = { moves: ITALIAN, ply: 5 };
const tools = chessTools(() => game, draw);
const call = async (name: string, args = {}) => JSON.parse(await tools.callTool(name, args) as string);

it('describes the position on the board at the time of the call', async () => {
  expect(await call('current_position')).toMatchObject({ lastMove: 'Bc4', nextMove: 'Bc5', sideToMove: 'Black' });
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
