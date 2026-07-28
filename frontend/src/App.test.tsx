import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import App from './App';

describe('App', () => {
  it('renders without crashing', () => {
    const { container } = render(<App />);
    expect(container).toBeInTheDocument();
  });

  it('renders the public homepage for unauthenticated visitors', async () => {
    render(<App />);
    expect(await screen.findByRole('heading', { name: /chess, reimagined/i })).toBeInTheDocument();
  });
});
