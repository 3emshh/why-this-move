// The two tools the visitor's AI can call. They run in the page and only read, so the AI answers about the position
// on the board and can check a move with the rules of chess before it suggests one.
import type { ToolDefinition, ToolSource } from '@tensorpass/aiconnect';
import { moveLabel, OPENING, positionAfter } from './opening.ts';

const DEFINITIONS: ToolDefinition[] = [
  {
    name: 'current_position',
    title: 'Look at the board',
    description: 'Returns the position the visitor sees now: the moves so far, the last move, the FEN, the next move '
      + 'of the opening and every legal move. Call it before every answer, since the visitor steps through the moves.',
    annotations: { readOnlyHint: true },
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  },
  {
    name: 'check_move',
    title: 'Check a move',
    description: 'Says whether a move is legal in the position on the board, and returns the position after it.',
    annotations: { readOnlyHint: true },
    inputSchema: {
      type: 'object',
      properties: { move: { type: 'string', description: 'The move in standard notation, such as Nf3 or O-O.' } },
      required: ['move'],
      additionalProperties: false,
    },
  },
];

function side(turn: 'w' | 'b'): string {
  return turn === 'w' ? 'White' : 'Black';
}

function currentPosition(ply: number) {
  const chess = positionAfter(ply);
  return {
    opening: OPENING.name,
    movesSoFar: OPENING.moves.slice(0, ply).map((_, index) => moveLabel(index)),
    lastMove: ply > 0 ? moveLabel(ply - 1) : null,
    nextMoveInOpening: ply < OPENING.moves.length ? moveLabel(ply) : null,
    sideToMove: side(chess.turn()),
    fen: chess.fen(),
    legalMoves: chess.moves(),
  };
}

function checkMove(ply: number, move: unknown) {
  if (typeof move !== 'string' || move.trim() === '') {
    return { legal: false, reason: 'Give one move in standard notation, such as Nf3.' };
  }
  const chess = positionAfter(ply);
  try {
    const played = chess.move(move.trim());
    return {
      legal: true,
      move: played.san,
      captures: played.captured ?? null,
      givesCheck: chess.isCheck(),
      fenAfter: chess.fen(),
      sideToMoveAfter: side(chess.turn()),
    };
  } catch {
    return { legal: false, reason: `${move} is not legal here.`, legalMoves: chess.moves() };
  }
}

// `getPly` is read on each call, so an answer always starts from the move on the board.
export function chessTools(getPly: () => number): ToolSource {
  return {
    listTools: async () => DEFINITIONS,
    callTool: async (name, args) => {
      if (name === 'current_position') {
        return JSON.stringify(currentPosition(getPly()));
      }
      if (name === 'check_move') {
        return JSON.stringify(checkMove(getPly(), args.move));
      }
      throw new Error(`Unknown tool: ${name}`);
    },
  };
}
