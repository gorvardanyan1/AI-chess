import { useState, useEffect } from 'react';
import { useSocket } from '../hooks/useSocket';
import { Message } from '../types/socket.types';

export const SocketDemo = () => {
  const { isConnected, socketId, emit, on, off } = useSocket();
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [connectedUsers, setConnectedUsers] = useState(0);

  useEffect(() => {
    const handleMessage = (data: { text: string; timestamp: number }) => {
      setMessages((prev) => [
        ...prev,
        { ...data, id: `${data.timestamp}-${Math.random()}` },
      ]);
    };

    const handleUserConnected = (data: { userId: string; connectedUsers: number }) => {
      setConnectedUsers(data.connectedUsers);
      console.log('User connected:', data.userId);
    };

    const handleUserDisconnected = (data: { userId: string; connectedUsers: number }) => {
      setConnectedUsers(data.connectedUsers);
      console.log('User disconnected:', data.userId);
    };

    on('message', handleMessage);
    on('userConnected', handleUserConnected);
    on('userDisconnected', handleUserDisconnected);

    return () => {
      off('message', handleMessage);
      off('userConnected', handleUserConnected);
      off('userDisconnected', handleUserDisconnected);
    };
  }, [on, off]);

  const sendMessage = () => {
    if (inputText.trim()) {
      emit('message', { text: inputText });
      setInputText('');
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      sendMessage();
    }
  };

  return (
    <div style={{ padding: '20px', maxWidth: '800px', margin: '0 auto' }}>
      <h1>AI Chess - Socket.IO Demo</h1>

      <div style={{
        padding: '15px',
        marginBottom: '20px',
        backgroundColor: isConnected ? '#d4edda' : '#f8d7da',
        border: `1px solid ${isConnected ? '#c3e6cb' : '#f5c6cb'}`,
        borderRadius: '4px'
      }}>
        <strong>Status:</strong> {isConnected ? 'Connected ✓' : 'Disconnected ✗'}
        <br />
        <strong>Socket ID:</strong> {socketId || 'N/A'}
        <br />
        <strong>Connected Users:</strong> {connectedUsers}
      </div>

      <div style={{ marginBottom: '20px' }}>
        <h2>Send Message</h2>
        <div style={{ display: 'flex', gap: '10px' }}>
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Type a message..."
            disabled={!isConnected}
            style={{
              flex: 1,
              padding: '10px',
              fontSize: '16px',
              border: '1px solid #ccc',
              borderRadius: '4px'
            }}
          />
          <button
            onClick={sendMessage}
            disabled={!isConnected || !inputText.trim()}
            style={{
              padding: '10px 20px',
              fontSize: '16px',
              backgroundColor: '#007bff',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: isConnected ? 'pointer' : 'not-allowed',
              opacity: isConnected && inputText.trim() ? 1 : 0.6
            }}
          >
            Send
          </button>
        </div>
      </div>

      <div>
        <h2>Messages ({messages.length})</h2>
        <div style={{
          border: '1px solid #ccc',
          borderRadius: '4px',
          padding: '10px',
          height: '300px',
          overflowY: 'auto',
          backgroundColor: '#f8f9fa'
        }}>
          {messages.length === 0 ? (
            <p style={{ color: '#6c757d', textAlign: 'center', marginTop: '20px' }}>
              No messages yet. Send a message to get started!
            </p>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                style={{
                  padding: '10px',
                  marginBottom: '8px',
                  backgroundColor: 'white',
                  borderRadius: '4px',
                  border: '1px solid #dee2e6'
                }}
              >
                <div style={{ fontSize: '14px', marginBottom: '4px' }}>
                  {msg.text}
                </div>
                <div style={{ fontSize: '12px', color: '#6c757d' }}>
                  {new Date(msg.timestamp).toLocaleTimeString()}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
