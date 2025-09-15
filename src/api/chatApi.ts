import { ChatMessage, ChatSession } from '../types/types';

export type { ChatMessage, ChatSession };

const BASE_URL = "https://amaisuperagent-1.onrender.com";

export async function createChatSession(): Promise<string> {
  const response = await fetch(`${BASE_URL}/api/chat/session`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
  });
  
  if (!response.ok) {
    throw new Error("Failed to create chat session");
  }
  
  const data = await response.json();
  return data.session_id;
}

export async function getChatHistory(sessionId: string): Promise<ChatMessage[]> {
  const response = await fetch(`${BASE_URL}/api/chat/session/${sessionId}/history`);
  
  if (!response.ok) {
    throw new Error("Failed to get chat history");
  }
  
  const data = await response.json();
  return data.messages;
}

export async function clearChatSession(sessionId: string): Promise<boolean> {
  const response = await fetch(`${BASE_URL}/api/chat/session/${sessionId}`, {
    method: "DELETE",
  });
  
  if (!response.ok) {
    throw new Error("Failed to clear chat session");
  }
  
  const data = await response.json();
  return data.success;
}
