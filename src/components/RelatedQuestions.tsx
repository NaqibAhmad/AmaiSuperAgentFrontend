import React from 'react';

interface RelatedQuestionsProps {
  questions: string[];
  onQuestionClick: (question: string) => void;
}

export function RelatedQuestions({ questions, onQuestionClick }: RelatedQuestionsProps) {
  if (!questions || questions.length === 0) {
    return null;
  }

  return (
    <div className="related-questions">
      <div className="related-questions-header">
        <h3>Related Questions:</h3>
      </div>
      <div className="related-questions-list">
        {questions.map((question, index) => (
          <button
            key={index}
            className="related-question-item"
            onClick={() => onQuestionClick(question)}
            title="Click to ask this question"
          >
            <span className="question-number">{index + 1}.</span>
            <span className="question-text">{question}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
