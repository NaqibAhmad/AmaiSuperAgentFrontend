import { ResearchEvent } from '../types/types';

export type { ResearchEvent };

export async function postSSE(
  query: string,
  onEvent: (ev: ResearchEvent) => void,
  sessionId?: string,
  abortController?: AbortController
) {
  const endpoint = "https://amaisuperagent-1.onrender.com/api/research";
  const payload: any = { query };
  if (sessionId) {
    payload.session_id = sessionId;
  }
  const resp = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal: abortController?.signal,
  });
  
  if (!resp.ok || !resp.body) {
    throw new Error(`Request failed: ${resp.status}`);
  }
  
  const reader = resp.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  
  while (true) {
    try {
      const { value, done } = await reader.read();
      if (done) break;
    
    buffer += decoder.decode(value, { stream: true });
    // normalize CRLF to LF
    buffer = buffer.replace(/\r\n/g, "\n");
    
    // Parse SSE lines
    let idx;
    while ((idx = buffer.indexOf("\n\n")) !== -1) {
      const chunk = buffer.slice(0, idx);
      buffer = buffer.slice(idx + 2);
      const lines = chunk.split("\n");
      let event = "message";
      let data = "";
      
      for (const line of lines) {
        if (line.startsWith("event:")) event = line.slice(6).trim();
        if (line.startsWith("data:")) data += line.slice(5).trim();
      }
      
      try {
        const parsed = data ? JSON.parse(data) : null;
        console.log("SSE Event received:", event, parsed);
        onEvent({ event, data: parsed });
        if (event === "done") {
          return;
        }
      } catch (e) {
        console.log("SSE Event (unparsed):", event, data);
        onEvent({ event, data });
        if (event === "done") {
          return;
        }
      }
    }
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        console.log('SSE request aborted');
        return;
      }
      throw error;
    }
  }
}
