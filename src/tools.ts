import type { ToolSource } from '@tensorpass/aiconnect';
import { Chess } from 'chess.js';
import type { Move } from 'chess.js';
import { currentPosition, inOpening, moveLabel } from './game.ts';
import type { Game } from './game.ts';

export interface Arrow {
  from: string;
  to: string;
}

const SQUARE = /^[a-h][1-8]$/;
const MAX_ARROWS = 2;
const PIECES = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };

const TOOLS = [
  {
    name: 'current_position',
    description: 'Returns the position on the board: the moves so far, the FEN, every legal move, and for '
      + 'each capture how the other side can take back.',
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
    description: 'Draws one or two arrows on the board, each for a move or threat named in the answer.',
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

function describeCapture({ san, captured, to, after }: Move) {
  const replies = new Chess(after).moves({ verbose: true }).filter((reply) => reply.to === to);
  return { move: san, takes: PIECES[captured!], takenBackBy: replies.map((reply) => reply.san) };
}

function describePosition(game: Game) {
  const { moves, ply } = game;
  const chess = currentPosition(game);
  return {
    opening: inOpening(game) ? 'Italian Game' : 'The visitor left the Italian Game',
    movesSoFar: moves.slice(0, ply).map((_, index) => moveLabel(moves, index)),
    lastMove: moves[ply - 1] ?? null,
    nextMove: moves[ply] ?? null,
    sideToMove: chess.turn() === 'w' ? 'White' : 'Black',
    fen: chess.fen(),
    legalMoves: chess.moves(),
    captures: chess.moves({ verbose: true }).filter((move) => move.captured).map(describeCapture),
  };
}

function checkMove(game: Game, move: unknown) {
  const chess = currentPosition(game);
  try {
    const played = chess.move(String(move));
    return {
      legal: true,
      move: played.san,
      capture: played.captured && describeCapture(played),
      check: chess.isCheck(),
      fenAfter: chess.fen(),
    };
  } catch {
    return { legal: false, legalMoves: chess.moves() };
  }
}

function readArrows(input: unknown): Arrow[] | null {
  const valid = Array.isArray(input) && input.length <= MAX_ARROWS
    && input.every((arrow) => SQUARE.test(arrow?.from) && SQUARE.test(arrow?.to) && arrow.from !== arrow.to);
  return valid ? input.map(({ from, to }) => ({ from, to })) : null;
}

// Two arrows on one line look like a single arrow with two heads.
function covers(long: Arrow, short: Arrow): boolean {
  const step = ({ from, to }: Arrow) => [to.charCodeAt(0) - from.charCodeAt(0), Number(to[1]) - Number(from[1])];
  const [x, y] = step(long);
  const [dx, dy] = step(short);
  return long.from === short.from && x * dy === y * dx && x * dx + y * dy > dx * dx + dy * dy;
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
          draw(arrows.filter((arrow) => !arrows.some((other) => covers(other, arrow))));
          return 'Drawn.';
        }
        default:
          throw new Error(`Unknown tool: ${name}`);
      }
    },
  };
}
