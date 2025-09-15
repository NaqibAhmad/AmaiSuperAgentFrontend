/**
 * Parses related questions from the final answer content and returns both the questions and cleaned content.
 * Looks for patterns like "## RELATED:" or "Related Questions:" followed by a list of questions.
 */
export function parseRelatedQuestions(content: string): { questions: string[]; cleanedContent: string } {
  if (!content) return { questions: [], cleanedContent: content };

  const questions: string[] = [];
  let cleanedContent = content;
  
  // Try to find the related questions section
  const relatedSectionRegex = /(?:##\s*RELATED|Related\s+Questions?)[:\s]*\n?([\s\S]*?)(?:\n\n|\n---|\n\*\*|$)/i;
  const match = content.match(relatedSectionRegex);
  
  if (match) {
    const relatedContent = match[1].trim();
    
    // Remove the entire related questions section from the content
    cleanedContent = content.replace(relatedSectionRegex, '').trim();
    
    // Split by lines and extract questions
    const lines = relatedContent.split('\n');
    
    for (const line of lines) {
      const trimmedLine = line.trim();
      
      // Skip empty lines
      if (!trimmedLine) continue;
      
      // Remove bullet points, dashes, or numbers
      const cleanLine = trimmedLine
        .replace(/^[-•*]\s*/, '') // Remove bullet points
        .replace(/^\d+\.\s*/, '') // Remove numbers
        .replace(/^-\s*/, '') // Remove dashes
        .trim();
      
      // Only add if it looks like a question (contains question mark or starts with question words)
      if (cleanLine && (
        cleanLine.includes('?') || 
        /^(what|how|why|when|where|which|who|can|could|would|should|is|are|do|does|did)/i.test(cleanLine)
      )) {
        questions.push(cleanLine);
      }
    }
  }
  
  // If no structured section found, try to find questions in the content
  if (questions.length === 0) {
    // Look for lines that end with question marks
    const lines = content.split('\n');
    for (const line of lines) {
      const trimmedLine = line.trim();
      if (trimmedLine.endsWith('?') && trimmedLine.length > 10) {
        const cleanLine = trimmedLine
          .replace(/^[-•*]\s*/, '')
          .replace(/^\d+\.\s*/, '')
          .replace(/^-\s*/, '')
          .trim();
        
        if (cleanLine && questions.length < 4) {
          questions.push(cleanLine);
        }
      }
    }
  }
  
  // Return up to 4 questions and the cleaned content
  return { 
    questions: questions.slice(0, 4),
    cleanedContent: cleanedContent
  };
}
