import { useEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { AiChatInline } from '@tensorpass/aiconnect-react';
import type { AiModuleHandle } from '@tensorpass/aiconnect-react';
import { Board } from './Board.tsx';
import { currentPosition, inOpening, ITALIAN, moveLabel, play, useGame } from './game.ts';
import { chessTools } from './tools.ts';
import type { Arrow } from './tools.ts';

const SYSTEM = `You explain chess openings to club players and beginners.
Call current_position before every answer, because the board may have changed since the last question.
lastMove is already on the board, so never call it illegal. When the visitor asks about it, say what it does and whether it loses something to a move in canBeTakenBy.
Call check_move before you suggest a move, and never suggest an illegal one.
Call draw_arrows for the one or two moves that matter most in your answer.
A capture with an empty takenBackBy wins the piece for nothing. Say so, and never call it a trade.
Write moves without their number, also when the visitor uses one: Bc4, not 3. Bc4.
Answer in two or three short sentences, in the visitor's language. You have no engine, so give no evaluation in numbers.`;

const APPROVAL = { rules: [{ tool: 'draw_arrows', effect: 'allow' as const }] };
const SUGGESTIONS = ['What is the plan for White here?', 'What is the plan for Black here?'];

export function App() {
  const [game, setGame] = useGame();
  const [drawn, setDrawn] = useState<{ arrows: Arrow[]; fen: string }>();
  const chat = useRef<AiModuleHandle>(null);
  const chatBox = useRef<HTMLDivElement>(null);
  const latest = useRef(game);
  useEffect(() => {
    latest.current = game;
  }, [game]);
  const tools = useMemo(() => chessTools(
    () => latest.current,
    (arrows) => setDrawn({ arrows, fen: currentPosition(latest.current).fen() }),
  ), []);

  const { moves, ply } = game;
  const chess = useMemo(() => currentPosition(game), [game]);
  const move = ply ? moveLabel(moves, ply - 1) : null;
  const label = move ? `Position after ${move}` : 'Starting position';
  const ownLine = !inOpening({ moves, ply: moves.length });

  const goTo = (next: number) => setGame({ moves, ply: Math.min(moves.length, Math.max(0, next)) });
  const step = (event: KeyboardEvent) => {
    const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (by) {
      event.preventDefault();
      goTo(ply + by);
    }
  };
  const explain = () => {
    const san = moves[ply - 1];
    const question = inOpening(game) ? `Why ${san}?` : `Was ${san} a good move?`;
    chat.current?.ask(move ? question : 'What are good first moves for White?');
    // On a phone the chat sits under the board.
    chatBox.current?.scrollIntoView({ block: 'nearest' });
  };

  return (
    <main>
      <section className="game" aria-labelledby="opening">
        <header>
          <h1 id="opening">Italian Game</h1>
          {ownLine && <button type="button" onClick={() => setGame({ moves: ITALIAN, ply: 5 })}>Start over</button>}
        </header>
        <Board chess={chess} label={label} arrows={drawn?.fen === chess.fen() ? drawn.arrows : []}
          onMove={(from, to) => setGame(play(game, from, to))} />
        <div onKeyDown={step}>
          <div className="controls">
            <button type="button" aria-disabled={ply === 0} onClick={() => goTo(ply - 1)}>Previous</button>
            <button type="button" aria-disabled={ply === moves.length} onClick={() => goTo(ply + 1)}>Next</button>
            <button type="button" className="primary" onClick={explain}>
              {move ? `Explain ${move}` : 'Explain first moves'}
            </button>
          </div>
          <ol className="moves" aria-label="Moves">
            {Array.from({ length: Math.ceil(moves.length / 2) }, (_, turn) => (
              <li key={turn}>
                {moves.slice(turn * 2, turn * 2 + 2).map((san, side) => {
                  const index = turn * 2 + side;
                  return (
                    <button key={index} type="button" aria-label={moveLabel(moves, index)}
                      aria-current={index === ply - 1 ? 'step' : undefined} onClick={() => goTo(index + 1)}>
                      {san}
                    </button>
                  );
                })}
              </li>
            ))}
          </ol>
        </div>
        <p className="status" role="status">{label}</p>
      </section>
      <div className="chat" ref={chatBox}>
        <AiChatInline ref={chat} system={SYSTEM} tools={tools} approval={APPROVAL} title="Chat"
          intro="Ask about this position" suggestions={SUGGESTIONS} credit
          toolLabels={{
            current_position: 'Looking at the board', check_move: 'Checking a move', draw_arrows: 'Drawing on the board',
          }} />
      </div>
    </main>
  );
}
