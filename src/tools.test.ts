import { expect, it, vi } from 'vitest';
import { ITALIAN } from './game.ts';
import { chessTools } from './tools.ts';

const draw = vi.fn();
let ply = 5;
const tools = chessTools(() => ({ moves: ITALIAN, ply }), draw);
const call = async (name: string, args = {}) => JSON.parse(await tools.callTool(name, args) as string);

it('describes the position on the board at the time of the call', async () => {
  expect(await call('current_position')).toMatchObject({ lastMove: '3. Bc4', nextMove: '3... Bc5', sideToMove: 'Black' });
  ply = 0;
  expect(await call('current_position')).toMatchObject({ lastMove: null, nextMove: '1. e4', sideToMove: 'White' });
  ply = 5;
});

it('tells a legal move from an illegal one', async () => {
  expect(await call('check_move', { move: 'Nf6' })).toMatchObject({ legal: true, move: 'Nf6' });
  expect(await call('check_move', { move: 'Ra5' })).toMatchObject({ legal: false });
  expect(await call('check_move')).toMatchObject({ legal: false });
});

it('draws arrows between real squares only', async () => {
  await tools.callTool('draw_arrows', { arrows: [{ from: 'c4', to: 'f7' }] });
  expect(draw).toHaveBeenCalledWith([{ from: 'c4', to: 'f7' }]);
  for (const arrows of [undefined, 'c4f7', [null], [{ from: 'c4', to: 'k9' }], [{ from: 'c4', to: 'c4' }]]) {
    expect(await tools.callTool('draw_arrows', { arrows })).toContain('such as c4 to f7');
  }
  expect(draw).toHaveBeenCalledTimes(1);
});
