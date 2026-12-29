import { describe, expect, it } from 'vitest';
import { chessTools } from './chessTools.ts';
import { OPENING, positionAfter } from './opening.ts';

async function call(ply: number, name: string, args: Record<string, unknown> = {}) {
  return JSON.parse(await chessTools(() => ply).callTool(name, args) as string);
}

describe('the opening', () => {
  it('is legal from the first move to the last', () => {
    expect(positionAfter(OPENING.moves.length).history()).toEqual(OPENING.moves);
  });
});

describe('current_position', () => {
  it('describes the move on the board', async () => {
    const position = await call(5, 'current_position');
    expect(position).toMatchObject({ lastMove: '3. Bc4', nextMoveInOpening: '3... Bc5', sideToMove: 'Black' });
    expect(position.legalMoves).toContain('Bc5');
  });

  it('has no last move at the start and no next move at the end', async () => {
    expect((await call(0, 'current_position')).lastMove).toBeNull();
    expect((await call(OPENING.moves.length, 'current_position')).nextMoveInOpening).toBeNull();
  });

  it('follows the visitor to another move', async () => {
    let ply = 1;
    const tools = chessTools(() => ply);
    await tools.callTool('current_position', {});
    ply = 2;
    expect(JSON.parse(await tools.callTool('current_position', {}) as string).lastMove).toBe('1... e5');
  });
});

describe('check_move', () => {
  it('accepts a legal move and refuses an illegal one', async () => {
    expect(await call(5, 'check_move', { move: 'Nf6' })).toMatchObject({ legal: true, move: 'Nf6' });
    expect(await call(5, 'check_move', { move: 'Qh4' })).toMatchObject({ legal: true });
    expect(await call(5, 'check_move', { move: 'Ra5' })).toMatchObject({ legal: false });
    expect(await call(5, 'check_move', {})).toMatchObject({ legal: false });
  });
});
