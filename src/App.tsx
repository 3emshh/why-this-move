// The board with its moves on one side, and a chat about the position on the other.
import { useEffect, useMemo, useRef } from 'react';
import type { KeyboardEvent } from 'react';
import { AiChatInline } from '@tensorpass/aiconnect-react';
import type { AiModuleHandle } from '@tensorpass/aiconnect-react';
import { Board } from './Board.tsx';
import { chessTools } from './chessTools.ts';
import { moveLabel, OPENING, positionAfter } from './opening.ts';
import { usePly } from './usePly.ts';

const SYSTEM = `You explain chess openings to club players and beginners.
Call current_position before every answer, because the visitor may have moved on since the last question.
Before you suggest a move that is not in the opening, call check_move, and never suggest an illegal one.
Answer in two to four short sentences, in the visitor's language. You have no engine, so give no evaluation in numbers.`;

const SUGGESTIONS = ['What is the plan for White here?', 'What is the plan for Black here?'];
const LAST = OPENING.moves.length;

export function App() {
  const [ply, setPly] = usePly();
  const chatRef = useRef<AiModuleHandle>(null);
  const chatBox = useRef<HTMLDivElement>(null);
  // The tools outlive a render, so they read the move from a ref.
  const plyRef = useRef(ply);
  useEffect(() => {
    plyRef.current = ply;
  }, [ply]);
  const tools = useMemo(() => chessTools(() => plyRef.current), []);
  const chess = useMemo(() => positionAfter(ply), [ply]);
  const move = ply > 0 ? moveLabel(ply - 1) : null;
  const label = move ? `Position after ${move}` : 'Starting position';

  const step = (event: KeyboardEvent) => {
    const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (by) {
      event.preventDefault();
      setPly(ply + by);
    }
  };
  const explain = () => {
    chatRef.current?.ask(move ? `Why ${move}?` : 'What are good first moves for White?');
    // On a phone the chat sits under the board.
    chatBox.current?.scrollIntoView({ block: 'nearest' });
  };

  return (
    <main>
      <section className="game" aria-labelledby="opening" onKeyDown={step}>
        <h1 id="opening">{OPENING.name}</h1>
        <Board chess={chess} label={label} />
        {/* aria-disabled keeps the focus on the button at the first and the last move. */}
        <div className="controls">
          <button type="button" aria-disabled={ply === 0} onClick={() => setPly(ply - 1)}>Previous</button>
          <button type="button" aria-disabled={ply === LAST} onClick={() => setPly(ply + 1)}>Next</button>
          <button type="button" className="primary" onClick={explain}>
            {move ? `Explain ${move}` : 'Explain first moves'}
          </button>
        </div>
        <ol className="moves" aria-label="Moves">
          {Array.from({ length: LAST / 2 }, (_, turn) => (
            <li key={turn}>
              {[turn * 2, turn * 2 + 1].map((index) => (
                <button key={index} type="button" aria-label={moveLabel(index)}
                  aria-current={index === ply - 1 ? 'step' : undefined} onClick={() => setPly(index + 1)}>
                  {OPENING.moves[index]}
                </button>
              ))}
            </li>
          ))}
        </ol>
        <p className="status" role="status">{label}</p>
      </section>
      <div className="chat" ref={chatBox}>
        <AiChatInline ref={chatRef} system={SYSTEM} tools={tools} title="Chat" intro="Ask about this position"
          suggestions={SUGGESTIONS} credit
          toolLabels={{ current_position: 'Looking at the board', check_move: 'Checking the move' }} />
      </div>
    </main>
  );
}
