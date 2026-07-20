// src/pages/QuizPage.tsx
import { useState, useEffect, useMemo } from 'react';
import { ArrowLeft, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { Notebook } from '@/types';

interface QuizPageProps {
  notebook: Notebook;
  onBack: () => void;
}

export default function QuizPage({ notebook, onBack }: QuizPageProps) {
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore] = useState<{ correct: number; total: number } | null>(null);

  // Ekstrak semua audio block dari content
  const questions = useMemo(() => {
    const qs: { index: number; word: string; context: string }[] = [];
    let idx = 0;

    function traverse(node: any) {
      if (node.type === 'audioBlock') {
        const word = node.attrs?.word || '';
        if (word.trim()) {
          qs.push({ index: idx, word, context: '' });
          idx++;
        }
      }
      if (node.content) {
        node.content.forEach(traverse);
      }
    }

    traverse(notebook.content);
    return qs;
  }, [notebook.content]);

  const handleSubmit = () => {
    let correct = 0;
    questions.forEach((q) => {
      const userAnswer = (answers[q.index] || '').trim();
      if (userAnswer === q.word.trim()) {
        correct++;
      }
    });
    setScore({ correct, total: questions.length });
    setSubmitted(true);
  };

  const scorePercent = score ? Math.round((score.correct / score.total) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={onBack}><ArrowLeft className="h-5 w-5" /></Button>
          <div>
            <h2 className="text-xl font-bold">{notebook.title}</h2>
            <p className="text-xs text-muted-foreground">Quiz Mode</p>
          </div>
        </div>
        {!submitted && (
          <Button onClick={handleSubmit}>
            <Send className="h-4 w-4 mr-1" /> Submit
          </Button>
        )}
      </div>

      {/* Instructions */}
      {!submitted && (
        <div className="bg-muted/50 rounded-lg p-4 text-sm text-muted-foreground">
          Fill in the blanks with the exact words from your notebook. Spelling, spaces, and special characters (like ü, ö, ß) must match exactly. Not case-sensitive.
        </div>
      )}

      {/* Score */}
      {submitted && score && (
        <div className="bg-primary/10 border border-primary/30 rounded-lg p-6 text-center">
          <p className="text-3xl font-bold text-primary">{scorePercent}/100</p>
          <p className="text-sm text-muted-foreground mt-1">
            {score.correct} of {score.total} correct
          </p>
        </div>
      )}

      {/* Questions */}
      <div className="space-y-4">
        {questions.map((q) => {
          const userAnswer = answers[q.index] || '';
          const isCorrect = submitted && userAnswer.trim() === q.word.trim();
          const isWrong = submitted && userAnswer.trim() !== q.word.trim();

          return (
            <div key={q.index} className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground w-6">{q.index + 1}.</span>
                <div className="flex-1">
                  {submitted ? (
                    <div className="space-y-1">
                      <input
                        type="text"
                        value={userAnswer}
                        readOnly
                        className={`w-full p-2 rounded-lg border text-sm ${
                          isCorrect
                            ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950'
                            : isWrong
                            ? 'border-red-500 bg-red-50 dark:bg-red-950'
                            : 'border-gray-300'
                        }`}
                      />
                      {isWrong && (
                        <p className="text-xs text-muted-foreground">
                          Correct: <span className="text-emerald-600 font-medium">{q.word}</span>
                        </p>
                      )}
                    </div>
                  ) : (
                    <input
                      type="text"
                      value={userAnswer}
                      onChange={(e) => setAnswers({ ...answers, [q.index]: e.target.value })}
                      placeholder="Type your answer..."
                      className="w-full p-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-background text-sm"
                    />
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {submitted && (
        <Button variant="outline" className="w-full" onClick={onBack}>
          Back to Notebook
        </Button>
      )}
    </div>
  );
}