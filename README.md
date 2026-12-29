# Why this move?

A small React page where you step through the Italian Game and ask why a move was played. The answers come from your own AI account, through [AI Connect](https://github.com/tensorpass/aiconnect).

I made it to try AI Connect with tools that run in the page. There is no MCP server here. The chat gets two read-only tools:

- `current_position` returns the moves so far, the FEN and every legal move, read when the AI asks for it. If you click to another move, the next answer is about that one.
- `check_move` uses [chess.js](https://github.com/jhlywa/chess.js) to say whether a move is legal, so the AI can check a move before it suggests one.

## Run it

You need Node.js 22.12 or later.

```sh
npm install
npm run dev
```

The board works right away. The arrow keys step through the moves once a button next to the board has the focus, and the address keeps the move you were on. For the chat, connect an account in AI Wallet, or put a free site key in `.env.local` (see `.env.example`). Questions answered for free go through TensorPass to an AI provider, which may train on them.

```sh
npm test
npm run build
```

## Limits

- One opening, and you can't play your own moves on the board.
- There is no chess engine. The AI can still explain a legal move badly.
- The tests and the browser check used a simulated wallet. Real answers from ChatGPT, Claude or the free answers have not been tested yet.

AI-assisted. MIT license.
