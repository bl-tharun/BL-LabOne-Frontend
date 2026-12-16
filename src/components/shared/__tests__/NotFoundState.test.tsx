// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { NotFoundState } from '../NotFoundState';

describe('NotFoundState', () => {
  afterEach(cleanup);

  it('renders default 404 not-found messaging matching the prototype', () => {
    render(<NotFoundState />);
    expect(screen.getByRole('heading', { name: 'Not found' })).toBeTruthy();
    expect(
      screen.getByText(
        "This page doesn't exist, or it's outside what your role can see. Use the menu to get back to your work."
      )
    ).toBeTruthy();
  });

  it('triggers onBack when an optional back action is provided', () => {
    const onBack = vi.fn();
    render(
      <NotFoundState
        title="Person not found"
        message="This record is outside your scope."
        backLabel="Back to people"
        onBack={onBack}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Back to people' }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});
