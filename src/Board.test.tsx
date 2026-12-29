import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { Board } from './Board.tsx';
import { positionAfter } from './opening.ts';

it('draws the pieces and marks the last move', () => {
  const { container } = render(<Board chess={positionAfter(5)} label="Position after 3. Bc4" />);
  expect(screen.getByRole('img', { name: 'Position after 3. Bc4' })).toBeTruthy();
  expect(container.querySelectorAll('.piece')).toHaveLength(32);
  expect([...container.querySelectorAll('.moved')].map((square) => square.getAttribute('data-square')))
    .toEqual(['c4', 'f1']);
});
