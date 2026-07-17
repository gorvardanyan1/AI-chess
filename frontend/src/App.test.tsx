import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/react';
import App from './App';

// Mock the SocketDemo component
vi.mock('./components/SocketDemo', () => ({
  SocketDemo: () => <div>Socket Demo Component</div>,
}));

describe('App', () => {
  it('renders without crashing', () => {
    const { container } = render(<App />);
    expect(container).toBeInTheDocument();
  });

  it('renders SocketDemo component', () => {
    const { getByText } = render(<App />);
    expect(getByText('Socket Demo Component')).toBeInTheDocument();
  });
});
