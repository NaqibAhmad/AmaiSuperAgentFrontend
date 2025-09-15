import { useState, useCallback, KeyboardEvent } from 'react';

interface ChatInterfaceProps {
  onSendMessage: (message: string) => void;
  isLoading: boolean;
  onClearHistory: () => void;
  onStopChat: () => void;
  canStop: boolean;
}

export function ChatInterface({ onSendMessage, isLoading, onClearHistory, onStopChat, canStop }: ChatInterfaceProps) {
  const [input, setInput] = useState('');

  const handleSend = useCallback(() => {
    if (input.trim() && !isLoading) {
      onSendMessage(input.trim());
      setInput('');
    }
  }, [input, isLoading, onSendMessage]);

  const handleKeyDown = useCallback((e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }, [handleSend]);

  return (
    <div className="chat-interface">
      {/* Chat Input */}
      <div className="chat-input-container">
        <textarea
          className="chat-input"
          placeholder="Ask anything, Find Anything"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          rows={1}
          disabled={isLoading}
        />
        
        <div className="chat-controls">
          {/* Attachment Icon */}
          <button className="icon-button" title="Attach file">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
              <path d="M14,2H6A2,2 0 0,0 4,4V20A2,2 0 0,0 6,22H18A2,2 0 0,0 20,20V8L14,2M18,20H6V4H13V9H18V20Z" />
            </svg>
          </button>

          {/* Microphone Icon */}
          <button className="icon-button" title="Voice input">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12,2A3,3 0 0,1 15,5V11A3,3 0 0,1 12,14A3,3 0 0,1 9,11V5A3,3 0 0,1 12,2M19,11C19,14.53 16.39,17.44 13,17.93V21H11V17.93C7.61,17.44 5,14.53 5,11H7A5,5 0 0,0 12,16A5,5 0 0,0 17,11H19Z" />
            </svg>
          </button>

          {/* Send/Stop Button */}
          {isLoading && canStop ? (
            <button 
              className="stop-button"
              onClick={onStopChat}
              title="Stop generation"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                <path d="M6,6H18V18H6V6Z" />
              </svg>
            </button>
          ) : (
            <button 
              className="send-button"
              onClick={handleSend}
              disabled={isLoading || !input.trim()}
              title="Send message"
            >
              {isLoading ? (
                <div className="spinner" />
              ) : (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M2,21L23,12L2,3V10L17,12L2,14V21Z" />
                </svg>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
