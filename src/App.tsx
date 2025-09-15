import { useState, useCallback, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { ChatInterface } from './components/ChatInterface';
import { ToolCard } from './components/ToolCard';
import { RightPanel } from './components/RightPanel';
import { ResourceDiscovery } from './components/ResourceDiscovery';
import { RelatedQuestions } from './components/RelatedQuestions';
import { postSSE } from './api/sse';
import { createChatSession, getChatHistory, clearChatSession } from './api/chatApi';
import { parseRelatedQuestions } from './utils/parseRelatedQuestions';
import { 
  ToolExecution, 
  ConversationMessage, 
  ResourceDiscovery as ResourceDiscoveryType,
  ResearchEvent,
  ChatMessage 
} from './types/types';
import './styles/App.css';

function App() {
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [currentMessage, setCurrentMessage] = useState<ConversationMessage | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [selectedTool, setSelectedTool] = useState<ToolExecution | null>(null);
  const [rightPanelOpen, setRightPanelOpen] = useState(false);
  const [abortController, setAbortController] = useState<AbortController | null>(null);
  const [resourceDiscovery, setResourceDiscovery] = useState<ResourceDiscoveryType>({
    isActive: false,
    resourceCount: 0,
    totalTime: 0,
    isComplete: false,
    query: ''
  });

  // Initialize session
  useEffect(() => {
    const initSession = async () => {
      try {
        const newSessionId = await createChatSession();
        setSessionId(newSessionId);
        const history = await getChatHistory(newSessionId);
        setMessages(convertHistoryToMessages(history));
      } catch (error) {
        console.error('Failed to create session:', error);
        // Continue without session for now
        console.log('Working in offline mode');
      }
    };
    initSession();
  }, []);

  const convertHistoryToMessages = (history: ChatMessage[]): ConversationMessage[] => {
    const messageMap = new Map<string, ConversationMessage>();
    
    history.forEach((msg, index) => {
      const id = Math.floor(index / 2).toString();
      
      if (msg.role === 'user') {
        messageMap.set(id, {
          id,
          role: 'user',
          content: msg.content,
          timestamp: msg.timestamp,
          toolExecutions: []
        });
      } else if (msg.role === 'assistant') {
        const existingMessage = messageMap.get(id);
        if (existingMessage) {
          messageMap.set(id, {
            ...existingMessage,
            role: 'assistant',
            content: msg.content
          });
        } else {
          messageMap.set(id, {
            id,
            role: 'assistant',
            content: msg.content,
            timestamp: msg.timestamp,
            toolExecutions: []
          });
        }
      }
    });

    return Array.from(messageMap.values());
  };

  const handleToolView = useCallback((tool: ToolExecution) => {
    setSelectedTool(tool);
    setRightPanelOpen(true);
  }, []);

  const handleSendMessage = useCallback(async (content: string) => {
    if (!content.trim()) return;

    // Create user message
    const userMessage: ConversationMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: content.trim(),
      timestamp: new Date().toISOString(),
      toolExecutions: []
    };

    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);
    setResourceDiscovery({
      isActive: true,
      resourceCount: 0,
      totalTime: 0,
      isComplete: false,
      query: content.trim()
    });

    // Create assistant message placeholder
    const assistantMessage: ConversationMessage = {
      id: (Date.now() + 1).toString(),
      role: 'assistant',
      content: '',
      timestamp: new Date().toISOString(),
      toolExecutions: []
    };

    setCurrentMessage(assistantMessage);

    // Create abort controller for this request
    const controller = new AbortController();
    setAbortController(controller);

    try {
      await postSSE(content.trim(), (event: ResearchEvent) => {
        handleResearchEvent(event, assistantMessage.id);
      }, sessionId || undefined, controller);
    } catch (error) {
      console.error('Research error:', error);
      setIsLoading(false);
      setAbortController(null);
    }
  }, [sessionId]);

  const handleStopChat = useCallback(() => {
    if (abortController) {
      abortController.abort();
      setAbortController(null);
      setIsLoading(false);
      setCurrentMessage(null);
      setResourceDiscovery((prev: ResourceDiscoveryType) => ({ ...prev, isActive: false }));
    }
  }, [abortController]);

  const handleResearchEvent = useCallback((event: ResearchEvent, messageId: string) => {
    switch (event.event) {
      case 'reasoning':
        // Handle reasoning display
        break;

      case 'thinking':
        // Handle thinking/planning messages
        console.log("Received thinking:", event.data?.message, "iteration:", event.data?.iteration);
        
        // Create or update a thinking message
        const thinkingContent = `🤔 **Thinking** (Step ${event.data?.iteration || 1}): ${event.data?.message || 'Planning...'}`;
        
        setCurrentMessage((prev: ConversationMessage | null) => {
          if (prev && prev.id === messageId) {
            return {
              ...prev,
              content: thinkingContent
            };
          } else {
            // Create new thinking message
            return {
              id: messageId,
              role: 'assistant',
              content: thinkingContent,
              timestamp: new Date().toISOString(),
              toolExecutions: []
            };
          }
        });
        break;

      case 'assistant_reasoning':
        // Real-time assistant reasoning/planning messages
        console.log("Received assistant reasoning:", event.data?.content, "is_chunk:", event.data?.is_chunk);
        
        if (event.data?.is_chunk) {
          // Handle streaming chunks - append to current message
          setCurrentMessage((prev: ConversationMessage | null) => {
            if (prev && prev.id === messageId) {
              return {
                ...prev,
                content: (prev.content || "") + event.data?.content
              };
            } else {
              // Create new message if none exists
              return {
                id: messageId,
                role: 'assistant',
                content: event.data?.content || "",
                timestamp: new Date().toISOString(),
                toolExecutions: []
              };
            }
          });
        } else {
          // Complete reasoning block - finalize current message and prepare for tools
          setCurrentMessage((prev: ConversationMessage | null) => {
            if (prev && prev.id === messageId && prev.content) {
              // Move current message to messages array
              setMessages((prevMessages: ConversationMessage[]) => [...prevMessages, prev]);
              return null; // Clear current message for tools
            }
            return prev;
          });
        }
        break;

      case 'tool_call':
        const newTool: ToolExecution = {
          id: event.data?.call_id || Date.now().toString(),
          toolName: event.data?.tool_name || 'Unknown Tool',
          url: event.data?.arguments?.url || event.data?.arguments?.query,
          icon: getToolIcon(event.data?.tool_name),
          status: 'pending',
          timestamp: new Date().toLocaleTimeString(),
          arguments: event.data?.arguments
        };

        // Add tool as inline conversation message (like GenSpark)
        const toolMessage: ConversationMessage = {
          id: `tool-${newTool.id}`,
          role: 'tool',
          content: '',
          timestamp: new Date().toISOString(),
          toolExecutions: [newTool]
        };
        
        setMessages((prevMessages: ConversationMessage[]) => [...prevMessages, toolMessage]);
        break;

      case 'tool_result':
        const callId = event.data?.call_id;
        const result = event.data?.result;
        const duration = event.data?.duration_seconds;

        // Update the tool message in the messages array
        setMessages((prevMessages: ConversationMessage[]) => 
          prevMessages.map((message: ConversationMessage) => {
            if (message.role === 'tool' && message.toolExecutions?.some(tool => tool.id === callId)) {
              return {
                ...message,
                toolExecutions: message.toolExecutions?.map((tool: ToolExecution) => 
                  tool.id === callId 
                    ? {
                        ...tool,
                        status: result?.success ? 'completed' as const : 'error' as const,
                  result,
                        duration
                      }
                    : tool
                ) || []
              };
            }
            return message;
          })
        );
        break;

      case 'resource_discovery_update':
        setResourceDiscovery((prev: ResourceDiscoveryType) => ({
          ...prev,
          resourceCount: event.data?.resource_count || 0,
          totalTime: event.data?.elapsed_time || 0
        }));
        break;

      case 'resource_discovery_complete':
        setResourceDiscovery((prev: ResourceDiscoveryType) => ({
            ...prev,
          resourceCount: event.data?.total_resources || 0,
          totalTime: event.data?.total_time || 0,
          isComplete: true
        }));
        break;

      case 'final_answer':
        // Add final answer as a new assistant message
        if (event.data?.content) {
          // Parse related questions from the content and get cleaned content
          const { questions: relatedQuestions, cleanedContent } = parseRelatedQuestions(event.data.content);
          
          const finalMessage: ConversationMessage = {
            id: `final-${messageId}`,
            role: 'assistant',
            content: cleanedContent, // Use cleaned content without related questions
            timestamp: new Date().toISOString(),
            toolExecutions: [],
            relatedQuestions: relatedQuestions.length > 0 ? relatedQuestions : undefined
          };
          setMessages((prevMessages: ConversationMessage[]) => [...prevMessages, finalMessage]);
        }
        
        // Clear current message and end loading
        setCurrentMessage(null);
        setIsLoading(false);
        setAbortController(null);
        setResourceDiscovery((prev: ResourceDiscoveryType) => ({ ...prev, isActive: false }));
        break;

      case 'error':
        setIsLoading(false);
        setAbortController(null);
        setResourceDiscovery((prev: ResourceDiscoveryType) => ({ ...prev, isActive: false }));
        break;
    }
  }, []);

  const getToolIcon = (toolName: string): string => {
    switch (toolName) {
      case 'brave_search':
        return '🦁'; // Brave lion icon
      case 'google_search':
        return '🔍'; // Google search icon
      case 'wikipedia_search':
        return '📚'; // Wikipedia book icon
      case 'fetch_page_content':
        return '📄';
      case 'capture_website_screenshot':
        return '📸';
      case 'get_url_metadata':
        return '🔗';
      default:
        return '🔧';
    }
  };

  const handleClearHistory = useCallback(async () => {
    if (sessionId) {
      try {
        await clearChatSession(sessionId);
        setMessages([]);
        setCurrentMessage(null);
        setResourceDiscovery({
          isActive: false,
          resourceCount: 0,
          totalTime: 0,
          isComplete: false,
          query: ''
        });
      } catch (error) {
        console.error('Failed to clear chat session:', error);
      }
    }
  }, [sessionId]);

  const handleRelatedQuestionClick = useCallback((question: string) => {
    // Send the related question as a new message
    handleSendMessage(question);
  }, [handleSendMessage]);

  // Removed unused allTools variable

  return (
    <div className="app">
      {/* Header */}
      <div className="app-header">
        <div className="header-content">
          <h1 className="app-title">AMAI SuperAI Research Agent</h1>
          <div className="header-actions">
            <button 
              className="clear-button"
              onClick={handleClearHistory}
              title="Clear conversation history"
            >
              Clear History
          </button>
        </div>
                </div>
            </div>

      <div className={`main-content ${rightPanelOpen ? 'panel-open' : ''}`}>
        <div className="chat-container">
          {/* Resource Discovery Panel */}
          {resourceDiscovery.isActive && (
            <ResourceDiscovery 
              resourceCount={resourceDiscovery.resourceCount}
              totalTime={resourceDiscovery.totalTime}
              isComplete={resourceDiscovery.isComplete}
              query={resourceDiscovery.query}
            />
          )}

          {/* Welcome Message */}
          {messages.length === 0 && !currentMessage && (
            <div className="welcome-section">
              <div className="welcome-content">
                <h2>Welcome to AMAI SuperAI</h2>
                <p>Your intelligent research assistant powered by advanced AI tools.</p>
                <div className="capability-grid">
                  <div className="capability-item">
                    <div className="capability-icon">🔍</div>
                    <div className="capability-text">Web Search</div>
                  </div>
                  <div className="capability-item">
                    <div className="capability-icon">📄</div>
                    <div className="capability-text">Content Analysis</div>
                      </div>
                  <div className="capability-item">
                    <div className="capability-icon">📸</div>
                    <div className="capability-text">Visual Capture</div>
                      </div>
                  <div className="capability-item">
                    <div className="capability-icon">🧠</div>
                    <div className="capability-text">AI Reasoning</div>
                  </div>
                </div>
            </div>
          </div>
        )}


          {/* Conversation History */}
          <div className="conversation-history">
            {messages.map((message: ConversationMessage) => (
              <div key={message.id} className="message-group">
                {message.role === 'user' ? (
                  <div className="user-message">
                    <div className="message-bubble user-bubble">
                      {message.content}
                  </div>
                  </div>
                ) : message.role === 'tool' ? (
                  <div className="tool-message">
                    {/* Tool Cards for inline tools */}
                    {message.toolExecutions?.map((tool: ToolExecution) => (
                      <ToolCard
                        key={tool.id}
                        tool={tool}
                        onView={() => handleToolView(tool)}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="assistant-response">
                    {/* Response Content */}
                    {message.content && (
                      <div className="response-content">
                        <div className="response-text">
                          <ReactMarkdown remarkPlugins={[remarkGfm]}>
                            {message.content}
                          </ReactMarkdown>
                        </div>
                      </div>
                    )}
                    
                    {/* Related Questions */}
                    {message.relatedQuestions && message.relatedQuestions.length > 0 && (
                      <RelatedQuestions
                        questions={message.relatedQuestions}
                        onQuestionClick={handleRelatedQuestionClick}
                      />
                    )}
                    
                    {/* Tool Cards (legacy - for messages that still have tools attached) */}
                    {message.toolExecutions?.map((tool: ToolExecution) => (
                      <ToolCard
                        key={tool.id}
                        tool={tool}
                        onView={() => handleToolView(tool)}
                      />
                    ))}
                    </div>
                  )}
                </div>
              ))}

            {/* Current Streaming Message */}
            {currentMessage && (
              <div className="message-group">
                <div className="assistant-response">
                  {/* Streaming Response Content */}
                  {currentMessage.content && (
                    <div className={`response-content ${currentMessage.content.includes('🤔 **Thinking**') ? 'thinking' : 'streaming'}`}>
                      <div className="response-text">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>
                          {currentMessage.content}
                        </ReactMarkdown>
            </div>
          </div>
        )}

                  {/* Tool Cards for current message */}
                  {currentMessage.toolExecutions?.map((tool: ToolExecution) => (
                    <ToolCard
                      key={tool.id}
                      tool={tool}
                      onView={() => handleToolView(tool)}
                    />
          ))}
        </div>
              </div>
            )}

            </div>
          </div>
        
        {/* Chat Interface - moved outside container */}
        <ChatInterface
          onSendMessage={handleSendMessage}
          isLoading={isLoading}
          onClearHistory={handleClearHistory}
          onStopChat={handleStopChat}
          canStop={!!abortController}
        />
            </div>

      {/* Right Panel */}
      <RightPanel
        isOpen={rightPanelOpen}
        onClose={() => setRightPanelOpen(false)}
        selectedTool={selectedTool}
        resourceDiscovery={resourceDiscovery}
      />
    </div>
  );
}

export default App;