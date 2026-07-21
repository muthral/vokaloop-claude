// src/pages/QuizPage.tsx
import { useState } from 'react';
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

  // Replace audio blocks with input blanks, preserve everything else exactly
  function replaceBlocks(node: any): any {
    if (!node) return node;
    
    if (node.type === 'audioBlock') {
      const word = node.attrs?.word || '';
      const blockIndex = blankList.length;
      blankList.push({ word });
      return {
        type: 'quizBlank',
        attrs: { index: blockIndex, word },
      };
    }

    if (node.content) {
      return {
        ...node,
        content: node.content.map((child: any) => replaceBlocks(child)),
      };
    }

    return node;
  }

  const blankList: { word: string }[] = [];
  const quizContent = replaceBlocks(structuredClone(notebook.content));

  const handleSubmit = () => {
    setSubmitted(true);
  };

  const correctCount = blankList.filter(
    (b, i) => (answers[i] || '').trim().toLowerCase() === b.word.trim().toLowerCase()
  ).length;
  const total = blankList.length;
  const scorePercent = total > 0 ? Math.round((correctCount / total) * 100) : 0;

  // Render TipTap JSON as HTML exactly
  function renderContent(content: any): React.ReactNode {
    if (!content?.content) return null;

    return content.content.map((node: any, i: number) => {
      // Paragraph
      if (node.type === 'paragraph') {
        return (
          <p key={i} className="min-h-[32px] leading-[32px] my-0">
            {node.content?.map((child: any, j: number) => {
              // Quiz blank
              if (child.type === 'quizBlank') {
                const idx = child.attrs.index;
                const word = child.attrs.word;
                const userAnswer = answers[idx] || '';
                const isCorrect = submitted && userAnswer.trim().toLowerCase() === word.trim().toLowerCase();
                const isWrong = submitted && !isCorrect && userAnswer.trim() !== '';

                return (
                  <span key={j} className="inline-flex items-center gap-1 mx-0.5">
                    {submitted ? (
                      <span className={`inline-block min-w-[50px] px-2 py-0.5 rounded border text-sm ${
                        isCorrect
                          ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950'
                          : isWrong
                          ? 'border-red-500 bg-red-50 dark:bg-red-950'
                          : 'border-gray-300'
                      }`}>
                        <span className={isCorrect ? 'text-emerald-700' : isWrong ? 'text-red-700' : ''}>
                          {userAnswer || '_____'}
                        </span>
                        {isWrong && (
                          <span className="text-emerald-600 text-xs ml-1">→ {word}</span>
                        )}
                      </span>
                    ) : (
                      <input
                        type="text"
                        value={userAnswer}
                        onChange={(e) => setAnswers({ ...answers, [idx]: e.target.value })}
                        className="min-w-[50px] px-2 py-0.5 rounded border border-gray-300 dark:border-gray-600 bg-background text-sm"
                        placeholder="_____"
                      />
                    )}
                  </span>
                );
              }

              // Text with marks (bold, italic)
              if (child.type === 'text') {
                let content: React.ReactNode = child.text;
                if (child.marks) {
                  child.marks.forEach((mark: any) => {
                    if (mark.type === 'bold') {
                      content = <strong key={`b-${j}`}>{content}</strong>;
                    }
                    if (mark.type === 'italic') {
                      content = <em key={`i-${j}`}>{content}</em>;
                    }
                  });
                }
                return <span key={j}>{content}</span>;
              }

              // Hard break
              if (child.type === 'hardBreak') {
                return <br key={j} />;
              }

              return null;
            })}
          </p>
        );
      }

      // Ordered list
      if (node.type === 'orderedList') {
        const start = node.attrs?.start || 1;
        return (
          <ol key={i} start={start} className="list-decimal pl-5 my-0">
            {node.content?.map((item: any, j: number) => (
              <li key={j}>
                {item.content?.map((child: any, k: number) => {
                  if (child.type === 'paragraph') {
                    return child.content?.map((inline: any, l: number) => {
                      // Same inline handling as paragraph
                      if (inline.type === 'quizBlank') {
                        const idx = inline.attrs.index;
                        const word = inline.attrs.word;
                        const userAnswer = answers[idx] || '';
                        const isCorrect = submitted && userAnswer.trim().toLowerCase() === word.trim().toLowerCase();
                        const isWrong = submitted && !isCorrect && userAnswer.trim() !== '';

                        return (
                          <span key={l} className="inline-flex items-center gap-1 mx-0.5">
                            {submitted ? (
                              <span className={`inline-block min-w-[50px] px-2 py-0.5 rounded border text-sm ${
                                isCorrect ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950' : isWrong ? 'border-red-500 bg-red-50 dark:bg-red-950' : 'border-gray-300'
                              }`}>
                                <span className={isCorrect ? 'text-emerald-700' : isWrong ? 'text-red-700' : ''}>
                                  {userAnswer || '_____'}
                                </span>
                                {isWrong && <span className="text-emerald-600 text-xs ml-1">→ {word}</span>}
                              </span>
                            ) : (
                              <input
                                type="text"
                                value={userAnswer}
                                onChange={(e) => setAnswers({ ...answers, [idx]: e.target.value })}
                                className="min-w-[50px] px-2 py-0.5 rounded border border-gray-300 dark:border-gray-600 bg-background text-sm"
                                placeholder="_____"
                              />
                            )}
                          </span>
                        );
                      }
                      if (inline.type === 'text') {
                        let content: React.ReactNode = inline.text;
                        if (inline.marks) {
                          inline.marks.forEach((mark: any) => {
                            if (mark.type === 'bold') content = <strong key={`b-${l}`}>{content}</strong>;
                            if (mark.type === 'italic') content = <em key={`i-${l}`}>{content}</em>;
                          });
                        }
                        return <span key={l}>{content}</span>;
                      }
                      if (inline.type === 'hardBreak') return <br key={l} />;
                      return null;
                    });
                  }
                  return null;
                })}
              </li>
            ))}
          </ol>
        );
      }

      return null;
    });
  }

  return (
    <div className="space-y-6">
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

      {!submitted && (
        <div className="bg-muted/50 rounded-lg p-4 text-sm text-muted-foreground">
          Fill in the blanks exactly as they appear.
        </div>
      )}

      {submitted && (
        <div className="bg-primary/10 border border-primary/30 rounded-lg p-6 text-center">
          <p className="text-3xl font-bold text-primary">{scorePercent}/100</p>
          <p className="text-sm text-muted-foreground mt-1">{correctCount} of {total} correct</p>
        </div>
      )}

      <div className="border rounded-lg p-6 paper-lines bg-[#fdf6e3] dark:bg-[#1e1b18] min-h-[300px] text-sm">
        {renderContent(quizContent)}
      </div>

      {submitted && (
        <Button variant="outline" className="w-full" onClick={onBack}>
          Back to Notebook
        </Button>
      )}
    </div>
  );
}