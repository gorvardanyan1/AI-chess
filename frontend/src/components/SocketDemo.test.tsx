import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { SocketDemo } from './SocketDemo';

// Mock the useSocket hook
vi.mock('../hooks/useSocket', () => ({
  useSocket: vi.fn(() => ({
    isConnected: false,
    socketId: undefined,
    emit: vi.fn(),
    on: vi.fn(),
    off: vi.fn(),
  })),
}));

describe('SocketDemo', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders the component', () => {
    render(<SocketDemo />);
    expect(screen.getByText('AI Chess - Socket.IO Demo')).toBeInTheDocument();
  });

  it('shows disconnected status when not connected', () => {
    render(<SocketDemo />);
    expect(screen.getByText(/Disconnected/i)).toBeInTheDocument();
  });

  it('displays message input field', () => {
    render(<SocketDemo />);
    const input = screen.getByPlaceholderText('Type a message...');
    expect(input).toBeInTheDocument();
  });

  it('displays send button', () => {
    render(<SocketDemo />);
    const button = screen.getByRole('button', { name: /send/i });
    expect(button).toBeInTheDocument();
  });

  it('shows empty messages state', () => {
    render(<SocketDemo />);
    expect(screen.getByText(/No messages yet/i)).toBeInTheDocument();
  });
});
