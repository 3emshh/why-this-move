# Why this move?

Play through the Italian Game and ask why a move was played: https://3emshh.github.io/why-this-move/

![The board after Bc4 with an arrow to f7, and the AI's answer beside it](screenshot.png)

You can also play your own move and ask about that one. The AI sees the board and draws arrows on it while it explains. It runs on the visitor's own account through [AI Connect](https://github.com/tensorpass/aiconnect).

There is no server. The chat gets three tools that run in the page, in [`src/tools.ts`](src/tools.ts):

- `current_position`: the last move and what can take it, the moves so far, the FEN, the legal moves, and which captures can be taken back
- `check_move`: is this move legal, or already on the board, according to [chess.js](https://github.com/jhlywa/chess.js)
- `draw_arrows`: one or two arrows, gone when the position changes

## Run it

Needs Node.js 22.12 or later.

```sh
npm install
npm run dev
```

The board works without a key. For free answers in the chat, copy `.env.example` to `.env.local` and add a site key.

## Limits

There is no chess engine behind it, so the AI can explain a legal move badly. The tests use a simulated wallet, not a real model. Pawns always promote to a queen.

AI-assisted. MIT license.
