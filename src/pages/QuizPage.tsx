// src/pages/QuizPage.tsx
import { useState, useMemo } from 'react';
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

  // Ekstrak audio block positions
  const { displayContent, blanks } = useMemo(() => {
    const blankList: { index: number; word: string }[] = [];
    let blankIdx = 0;

    function replaceBlocks(node: any): any {
      if (node.type === 'audioBlock') {
        const word = node.attrs?.word || '';
        blankList.push({ index: blankIdx, word });
        blankIdx++;
        return { type: 'blank', attrs: { index: blankIdx - 1 } };
      }
      if (node.content) {
        return { ...node, content: node.content.map(replaceBlocks) };
      }
      return node;
    }

    const processed = replaceBlocks(notebook.content);
    return { displayContent: processed, blanks: blankList };
  }, [notebook.content]);

  const handleSubmit = () => {
    setSubmitted(true);
  };

  const correctCount = blanks.filter((b) => (answers[b.index] || '').trim() === b.word.trim()).length;
  const total = blanks.length;
  const scorePercent = total > 0 ? Math.round((correctCount / total) * 100) : 0;

  // Render content dengan blanks
  function renderNode(node: any, key = 0): React.ReactNode {
    if (node.type === 'blank') {
      const idx = node.attrs.index;
      const userAnswer = answers[idx] || '';
      const isCorrect = submitted && userAnswer.trim() === blanks[idx]?.word.trim();
      const isWrong = submitted && userAnswer.trim() !== blanks[idx]?.word.trim();

      return (
        <span key={key} className="inline-flex items-center gap-1 mx-0.5">
          {submitted ? (
            <span
              className={`inline-block min-w-[60px] px-2 py-0.5 rounded border text-sm ${
                isCorrect
                  ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950 text-emerald-700'
                  : 'border-red-500 bg-red-50 dark:bg-red-950 text-red-700'
              }`}
            >
              {userAnswer || '_____'}
              {isWrong && (
                <span className="text-emerald-600 text-xs ml-1">→ {blanks[idx].word}</span>
              )}
            </span>
          ) : (
            <input
              type="text"
              value={userAnswer}
              onChange={(e) => setAnswers({ ...answers, [idx]: e.target.value })}
              className="min-w-[60px] px-2 py-0.5 rounded border border-gray-300 dark:border-gray-600 bg-background text-sm"
              placeholder="_____"
            />
          )}
        </span>
      );
    }

    if (node.content) {
      return (
        <span key={key}>
          {node.content.map((child: any, i: number) => renderNode(child, i))}
        </span>
      );
    }

    if (node.text) {
      return <span key={key}>{node.text}</span>;
    }

    if (node.type === 'paragraph') {
      return (
        <div key={key} className="min-h-[32px] leading-[32px]">
          {node.content?.map((child: any, i: number) => renderNode(child, i))}
        </div>
      );
    }

    if (node.type === 'doc') {
      return <div key={key}>{node.content?.map((child: any, i: number) => renderNode(child, i))}</div>;
    }

    return null;
  }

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
          Fill in the blanks exactly as they appear in the notebook. Spelling, spaces, and special characters must match. Not case-sensitive.
        </div>
      )}

      {/* Score */}
      {submitted && (
        <div className="bg-primary/10 border border-primary/30 rounded-lg p-6 text-center">
          <p className="text-3xl font-bold text-primary">{scorePercent}/100</p>
          <p className="text-sm text-muted-foreground mt-1">
            {correctCount} of {total} correct
          </p>
        </div>
      )}

      {/* Quiz content — plain paper, no lines */}
      <div className="border rounded-lg p-6 bg-[#fdf6e3] dark:bg-[#1a1816] min-h-[300px] text-sm">
        {renderNode(displayContent)}
      </div>

      {submitted && (
        <Button variant="outline" className="w-full" onClick={onBack}>
          Back to Notebook
        </Button>
      )}
    </div>
  );
}