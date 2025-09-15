export interface ToolExecution {
  id: string;
  toolName: string;
  url?: string;
  icon: string;
  status: 'pending' | 'completed' | 'error';
  timestamp: string;
  arguments?: any;
  result?: any;
  duration?: number;
}

export interface ConversationMessage {
  id: string;
  role: 'user' | 'assistant' | 'tool';
  content: string;
  timestamp: string;
  toolExecutions?: ToolExecution[];
  relatedQuestions?: string[];
}

export interface ResourceDiscovery {
  isActive: boolean;
  resourceCount: number;
  totalTime: number;
  isComplete: boolean;
  query: string;
}

export interface ResearchEvent {
  event: string;
  data: any;
}

export interface ChatMessage {
  role: string;
  content: string;
  timestamp: string;
  metadata?: any;
}

export interface ChatSession {
  session_id: string;
  messages: ChatMessage[];
}
