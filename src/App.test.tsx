// The whole page with a simulated AI Wallet: it asks for the board, then answers with the last move it was given.
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { AiConnect } from '@tensorpass/aiconnect';
import { AiConnectProvider } from '@tensorpass/aiconnect-react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { App } from './App.tsx';

interface Message { role: string; content: unknown }

const scrolledTo = vi.fn();

function simulateWallet() {
  Object.assign(window, {
    aiwallet: {
      isAIWallet: true,
      host: 'extension',
      onLink: () => () => undefined,
      request: async (method: string, params: { messages: Message[] }, onEvent?: (event: unknown) => void) => {
        if (method !== 'chat') {
          return { connected: true, providerName: 'Simulated', model: 'test' };
        }
        const last = params.messages.at(-1)!;
        if (last.role !== 'tool') {
          const toolCalls = [{ id: `call-${params.messages.length}`, name: 'current_position', arguments: {} }];
          return { message: { role: 'assistant', content: '', toolCalls }, finishReason: 'toolCalls', model: 'test' };
        }
        const move = /lastMove[^\d]*([\d.]+ [\w-]+)/.exec(JSON.stringify(last.content))?.[1];
        const content = `You asked about ${move}`;
        onEvent?.({ kind: 'text', delta: content });
        return { message: { role: 'assistant', content }, finishReason: 'stop', model: 'test' };
      },
    },
  });
}

beforeEach(() => {
  simulateWallet();
  window.sessionStorage.clear();
  window.history.replaceState(null, '', '/');
  Element.prototype.scrollIntoView = scrolledTo;
  Element.prototype.scrollBy ??= vi.fn();
  // jsdom has no layout, so it lacks these.
  window.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} };
  window.matchMedia ??= vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })) as never;
  render(<AiConnectProvider client={new AiConnect({ siteKey: 'tpk_test' })} locale="en"><App /></AiConnectProvider>);
});
afterEach(cleanup);

it('explains the move on the board, also after the visitor went on to the next one', async () => {
  fireEvent.click(screen.getByRole('button', { name: 'Explain 3. Bc4' }));
  await screen.findByText('You asked about 3. Bc4');
  expect(scrolledTo).toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Next' }));
  fireEvent.click(screen.getByRole('button', { name: 'Explain 3... Bc5' }));
  await screen.findByText('You asked about 3... Bc5');
});

it('steps with the arrow keys, stops at the start and keeps the move in the address', async () => {
  const previous = screen.getByRole('button', { name: 'Previous' });
  for (let press = 0; press < 8; press += 1) {
    fireEvent.keyDown(previous, { key: 'ArrowLeft' });
  }
  expect(screen.getByRole('img', { name: 'Starting position' })).toBeTruthy();
  expect(previous.getAttribute('aria-disabled')).toBe('true');
  await waitFor(() => expect(window.location.search).toBe('?move=0'));
});
