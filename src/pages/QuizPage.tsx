// src/pages/QuizPage.tsx
import { useState } from 'react';
import { ArrowLeft, Send, Repeat } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { Notebook } from '@/types';

interface QuizPageProps { notebook: Notebook; onBack: () => void; }

export default function QuizPage({ notebook, onBack }: QuizPageProps) {
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [submitted, setSubmitted] = useState(false);

  function replaceBlocks(node: any): any {
    if (!node) return node;
    if (node.type === 'audioBlock') {
      const word = node.attrs?.word || '';
      const idx = blankList.length;
      blankList.push({ word });
      return { type: 'quizBlank', attrs: { index: idx, word } };
    }
    if (node.content) return { ...node, content: node.content.map(replaceBlocks) };
    return node;
  }

  const blankList: { word: string }[] = [];
  const quizContent = replaceBlocks(structuredClone(notebook.content));

  const correctCount = blankList.filter((b, i) => (answers[i] || '').trim().toLowerCase() === b.word.trim().toLowerCase()).length;
  const total = blankList.length;
  const scorePercent = total > 0 ? Math.round((correctCount / total) * 100) : 0;

  const handleSubmit = () => {
    setSubmitted(true);
    localStorage.setItem(`quiz-score-${notebook.id}`, String(scorePercent));
  };

  const handleRetake = () => {
    setSubmitted(false);
    setAnswers({});
  };

  function renderInline(inline: any, key: number): React.ReactNode {
    if (inline.type === 'quizBlank') {
      const idx = inline.attrs.index, word = inline.attrs.word;
      const userAnswer = answers[idx] || '';
      const isCorrect = submitted && userAnswer.trim().toLowerCase() === word.trim().toLowerCase();
      const isWrong = submitted && !isCorrect && userAnswer.trim() !== '';
      return (
        <span key={key} className="inline-flex items-center gap-1 mx-0.5">
          {submitted ? (
            <span className={`inline-block min-w-[50px] px-2 py-0.5 rounded border text-sm ${isCorrect ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950' : isWrong ? 'border-red-500 bg-red-50 dark:bg-red-950' : 'border-gray-300'}`}>
              <span className={isCorrect ? 'text-emerald-700' : isWrong ? 'text-red-700' : ''}>{userAnswer || '_____'}</span>
              {isWrong && <span className="text-emerald-600 text-xs ml-1">→ {word}</span>}
            </span>
          ) : (
            <input type="text" value={userAnswer} onChange={(e) => setAnswers({ ...answers, [idx]: e.target.value })} className="min-w-[50px] px-2 py-0.5 rounded border border-gray-300 dark:border-gray-600 bg-background text-sm" placeholder="_____" />
          )}
        </span>
      );
    }
    if (inline.type === 'text') {
      let content: React.ReactNode = inline.text;
      if (inline.marks) inline.marks.forEach((m: any) => {
        if (m.type === 'bold') content = <strong key={`b-${key}`}>{content}</strong>;
        if (m.type === 'italic') content = <em key={`i-${key}`}>{content}</em>;
      });
      return <span key={key}>{content}</span>;
    }
    if (inline.type === 'hardBreak') return <br key={key} />;
    return null;
  }

  function renderContent(content: any): React.ReactNode {
    if (!content?.content) return null;
    return content.content.map((node: any, i: number) => {
      if (node.type === 'paragraph') return <p key={i} className="min-h-[32px] leading-[32px] my-0">{node.content?.map((c: any, j: number) => renderInline(c, j))}</p>;
      if (node.type === 'orderedList' || node.type === 'bulletList') return <div key={i} className="my-0">{node.content?.map((item: any, j: number) => <div key={j}>{item.content?.map((c: any, k: number) => c.type === 'paragraph' ? c.content?.map((inline: any, l: number) => renderInline(inline, l)) : renderInline(c, k))}</div>)}</div>;
      return null;
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3">
        <Button variant="ghost" size="icon" className="flex-shrink-0 mt-0.5" onClick={onBack}><ArrowLeft className="h-5 w-5" /></Button>
        <div>
          <h2 className="text-xl font-bold line-clamp-2 leading-tight">{notebook.title}</h2>
          <p className="text-xs text-muted-foreground">Quiz Mode</p>
        </div>
      </div>

      {!submitted && (
        <p className="text-base font-semibold text-muted-foreground">Fill in the blanks exactly as they appear. Not case-sensitive.</p>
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

      <div className="flex justify-end gap-2">
        {!submitted ? (
          <Button onClick={handleSubmit}><Send className="h-4 w-4 mr-1" /> Submit</Button>
        ) : (
          <>
            <Button variant="outline" onClick={onBack}>Back to Notebook</Button>
            <Button variant="outline" onClick={handleRetake}><Repeat className="h-4 w-4 mr-1" /> Retake</Button>
          </>
        )}
      </div>
    </div>
  );
}