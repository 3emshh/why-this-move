import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { AiConnect } from '@tensorpass/aiconnect';
import { AiConnectProvider } from '@tensorpass/aiconnect-react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { App } from './App.tsx';

interface Message { role: string; content: unknown }

const button = (name: string) => screen.getByRole('button', { name });
const square = (name: string) => screen.getByRole('button', { name: new RegExp(`^${name}`) });

// Plays the AI: looks at the board, draws an arrow, then names the last move it was given.
async function answer(messages: Message[]) {
  const asked = messages.findLastIndex((message) => message.role === 'user');
  const results = messages.slice(asked).filter((message) => message.role === 'tool');
  const call = [
    { id: `look-${asked}`, name: 'current_position', arguments: {} },
    { id: `draw-${asked}`, name: 'draw_arrows', arguments: { arrows: [{ from: 'c4', to: 'f7' }] } },
  ][results.length];
  if (call) {
    return { message: { role: 'assistant', content: '', toolCalls: [call] }, finishReason: 'toolCalls', model: 'test' };
  }
  const move = /lastMove\W+move\W+([\w-]+)/.exec(JSON.stringify(results[0].content))?.[1];
  return { message: { role: 'assistant', content: `You asked about ${move}` }, finishReason: 'stop', model: 'test' };
}

beforeEach(() => {
  Object.assign(window, {
    aiwallet: {
      isAIWallet: true,
      host: 'extension',
      onLink: () => () => undefined,
      request: async (method: string, params: { messages: Message[] }, onEvent?: (event: unknown) => void) => {
        if (method !== 'chat') {
          return { connected: true, providerName: 'Simulated', model: 'test' };
        }
        const reply = await answer(params.messages);
        onEvent?.({ kind: 'text', delta: reply.message.content });
        return reply;
      },
    },
  });
  window.sessionStorage.clear();
  window.history.replaceState(null, '', '/');
  // jsdom has no layout, so it lacks these.
  Element.prototype.scrollIntoView = vi.fn();
  Element.prototype.scrollBy ??= vi.fn();
  window.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} };
  window.matchMedia ??= vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })) as never;
  render(<AiConnectProvider client={new AiConnect({ siteKey: 'tpk_test' })} locale="en"><App /></AiConnectProvider>);
});
afterEach(cleanup);

it('explains the move on the board with an arrow, and clears the arrow on the next move', async () => {
  const arrows = () => document.querySelectorAll('.arrows line').length;
  fireEvent.click(button('Explain 3. Bc4'));
  await screen.findByText('You asked about Bc4');
  expect(arrows()).toBe(1);
  fireEvent.click(button('Next'));
  expect(arrows()).toBe(0);
  fireEvent.click(button('Explain 3... Bc5'));
  await screen.findByText('You asked about Bc5');
});

it('plays a move of the visitor and goes back to the opening', async () => {
  fireEvent.click(square('d8'));
  fireEvent.click(square('h4'));
  fireEvent.click(button('Explain 3... Qh4'));
  await screen.findByText('You asked about Qh4');
  expect(screen.getByText('Was Qh4 a good move?')).toBeTruthy();
  expect(window.location.search).toBe('?ply=6&moves=e4+e5+Nf3+Nc6+Bc4+Qh4');
  fireEvent.click(button('Start over'));
  expect(button('Explain 3. Bc4')).toBeTruthy();
});

it('steps with the arrow keys and stops at the start', async () => {
  for (let press = 0; press < 8; press += 1) {
    fireEvent.keyDown(button('Previous'), { key: 'ArrowLeft' });
  }
  expect(screen.getByRole('group', { name: 'Starting position' })).toBeTruthy();
  await waitFor(() => expect(window.location.search).toBe('?ply=0'));
});

it('moves between the squares with the arrow keys', () => {
  square('e2').focus();
  fireEvent.keyDown(square('e2'), { key: 'ArrowUp' });
  expect(document.activeElement).toBe(square('e3'));
  square('h3').focus();
  fireEvent.keyDown(square('h3'), { key: 'ArrowRight' });
  expect(document.activeElement).toBe(square('h3'));
});
