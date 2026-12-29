import type { ToolSource } from '@tensorpass/aiconnect';
import { currentPosition, inOpening, moveLabel } from './game.ts';
import type { Game } from './game.ts';

export interface Arrow {
  from: string;
  to: string;
}

const SQUARE = /^[a-h][1-8]$/;
const MAX_ARROWS = 4;

const TOOLS = [
  {
    name: 'current_position',
    description: 'Returns the position on the board: the moves so far, the FEN and every legal move.',
    annotations: { readOnlyHint: true },
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'check_move',
    description: 'Says whether a move is legal on the board, and returns the position after it.',
    annotations: { readOnlyHint: true },
    inputSchema: {
      type: 'object',
      properties: { move: { type: 'string', description: 'Standard notation, such as Nf3 or O-O.' } },
      required: ['move'],
    },
  },
  {
    name: 'draw_arrows',
    description: 'Draws arrows on the board in place of the ones there. They go away when the position changes.',
    inputSchema: {
      type: 'object',
      properties: {
        arrows: {
          type: 'array',
          maxItems: MAX_ARROWS,
          items: {
            type: 'object',
            properties: {
              from: { type: 'string', description: 'A square, such as c4.' },
              to: { type: 'string', description: 'A square, such as f7.' },
            },
            required: ['from', 'to'],
          },
        },
      },
      required: ['arrows'],
    },
  },
];

function describePosition(game: Game) {
  const { moves, ply } = game;
  const chess = currentPosition(game);
  return {
    opening: inOpening(game) ? 'Italian Game' : 'The visitor left the Italian Game',
    movesSoFar: moves.slice(0, ply).map((_, index) => moveLabel(moves, index)),
    lastMove: ply ? moveLabel(moves, ply - 1) : null,
    nextMove: ply < moves.length ? moveLabel(moves, ply) : null,
    sideToMove: chess.turn() === 'w' ? 'White' : 'Black',
    fen: chess.fen(),
    legalMoves: chess.moves(),
  };
}

function checkMove(game: Game, move: unknown) {
  const chess = currentPosition(game);
  try {
    const { san, captured } = chess.move(String(move));
    return { legal: true, move: san, captured, check: chess.isCheck(), fenAfter: chess.fen() };
  } catch {
    return { legal: false, legalMoves: chess.moves() };
  }
}

function readArrows(input: unknown): Arrow[] | null {
  const valid = Array.isArray(input) && input.length <= MAX_ARROWS
    && input.every((arrow) => SQUARE.test(arrow?.from) && SQUARE.test(arrow?.to) && arrow.from !== arrow.to);
  return valid ? input.map(({ from, to }) => ({ from, to })) : null;
}

export function chessTools(getGame: () => Game, draw: (arrows: Arrow[]) => void): ToolSource {
  return {
    listTools: async () => TOOLS,
    callTool: async (name, args) => {
      switch (name) {
        case 'current_position':
          return JSON.stringify(describePosition(getGame()));
        case 'check_move':
          return JSON.stringify(checkMove(getGame(), args.move));
        case 'draw_arrows': {
          const arrows = readArrows(args.arrows);
          if (!arrows) {
            return `Give up to ${MAX_ARROWS} arrows between two different squares, such as c4 to f7.`;
          }
          draw(arrows);
          return 'Drawn.';
        }
        default:
          throw new Error(`Unknown tool: ${name}`);
      }
    },
  };
}
