// src/pages/QuizPage.tsx
import { useState, useEffect } from 'react';
import { ArrowLeft, Send, Repeat } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { Notebook } from '@/types';
import QuestResultModal from './QuestResultModal';
import { supabase } from '@/lib/supabase';


interface QuizPageProps {
  notebook: Notebook;
  onBack: () => void;
  isQuest?: boolean;
  userId?: string;
  onQuestComplete?: (points: number) => void;
}

export default function QuizPage({ notebook, onBack, isQuest = false, userId, onQuestComplete }: QuizPageProps) {
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [earnedPoints, setEarnedPoints] = useState(0);
  const [baseScore, setBaseScore] = useState(0);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    console.log("QuizPage MOUNT");

    return () => {
        console.log("QuizPage UNMOUNT");
    };
}, []);

  function replaceBlocks(node: any): any {
    if (!node) return node;
    if (node.type === 'audioBlock') {
      const word = node.attrs?.word || '';
      if (!word.trim()) {
        return null;
      }
      const idx = blankList.length;
      blankList.push({ word });
      return { type: 'quizBlank', attrs: { index: idx, word } };
    }
    if (node.content) {
      const filteredContent = node.content.map(replaceBlocks).filter(Boolean);
      return { ...node, content: filteredContent };
    }
    return node;
  }

  const blankList: { word: string }[] = [];
  const quizContent = replaceBlocks(structuredClone(notebook.content));
  const total = blankList.length;

  if (isQuest && total < 5) {
    return (
      <div className="space-y-6">
        <div className="flex items-start gap-3">
          <Button variant="ghost" size="icon" className="flex-shrink-0 mt-0.5" onClick={onBack}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h2 className="text-xl font-bold break-all line-clamp-2 leading-tight">{notebook.title}</h2>
            <p className="text-xs text-muted-foreground">🎯 Quest Mode</p>
          </div>
        </div>
        <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-lg p-8 text-center">
          <p className="text-amber-800 dark:text-amber-200 font-semibold text-lg">Notebook has less than 5 valid questions</p>
          <p className="text-sm text-amber-700 dark:text-amber-300 mt-2">Quest requires at least 5 questions. Please add more words to this notebook.</p>
          <Button onClick={onBack} className="mt-4">Back to Library</Button>
        </div>
      </div>
    );
  }

  const correctCount = blankList.filter((b, i) => (answers[i] || '').trim().toLowerCase() === b.word.trim().toLowerCase()).length;
  const scorePercent = total > 0 ? Math.round((correctCount / total) * 100) : 0;

  const handleSubmit = async () => {
    console.log('🔍 isQuest:', isQuest);
    console.log('🔍 userId:', userId);
    console.log('🔍 total:', total);
    console.log('🔍 scorePercent:', scorePercent);

    setSubmitted(true);
    localStorage.setItem(`quiz-score-${notebook.id}`, String(scorePercent));

    let points = 0;
    if (total >= 5 && userId) {
      points = scorePercent;
      if (isQuest) {
        points = scorePercent * 5;
      }
      setEarnedPoints(points);
      setBaseScore(scorePercent);

      try {
        setSaving(true);
        
        let current: any = null;
        
        const { data, error } = await supabase
          .from('user_stats')
          .select('total_points, total_quizzes, daily_quiz_counts, streak_days, last_quest_date, updated_at')
          .eq('user_id', userId)
          .single();

        if (error) {
          if (error.code === 'PGRST116') {
            await supabase
              .from('user_stats')
              .insert({ user_id: userId, last_quest_date: null });
            
            const { data: newData, error: newError } = await supabase
              .from('user_stats')
              .select('total_points, total_quizzes, daily_quiz_counts, streak_days, last_quest_date')
              .eq('user_id', userId)
              .single();
            
            if (newError) {
              console.error('Failed to fetch user stats after insert:', newError);
              return;
            }
            current = newData;
          } else {
            console.error('Failed to fetch user stats:', error);
            return;
          }
        } else {
          current = data;
        }

        if (!current) {
          console.error('User stats not found');
          return;
        }

        const formatDate = (date: Date) =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  }).format(date);

const today = new Date();
const todayStr = formatDate(today);

const yesterday = new Date(today);
yesterday.setDate(yesterday.getDate() - 1);
const yesterdayStr = formatDate(yesterday);

const daily = current.daily_quiz_counts || {};
daily[todayStr] = (daily[todayStr] || 0) + 1;

let newStreakDays = current.streak_days || 0;
let lastQuestDate = current.last_quest_date || null;

if (isQuest) {
          if (lastQuestDate === todayStr) {
            newStreakDays = current.streak_days || 0;
          } else if (lastQuestDate === yesterdayStr) {
            newStreakDays = (current.streak_days || 0) + 1;
          } else {
            newStreakDays = 1;
          }
          lastQuestDate = todayStr;
        }

        const newTotalQuizzes = (current.total_quizzes || 0) + 1;

// tambah poin lewat database
const { error: pointError } = await supabase.rpc('add_user_points', {
  p_user_id: userId,
  p_points: points,
});

if (pointError) {
  console.error('Failed to add points:', pointError);
  return;
}

const { error: updateError } = await supabase
  .from('user_stats')
  .update({
    total_quizzes: newTotalQuizzes,
    daily_quiz_counts: daily,
    streak_days: newStreakDays,
    last_quest_date: lastQuestDate,
    updated_at: new Date().toISOString(),
  })
  .eq('user_id', userId);

        if (updateError) {
          console.error('Failed to update user stats:', updateError);
          return;
        }

        console.log(`✅ Added ${points} points (${isQuest ? 'quest' : 'normal'} quiz)`);
        if (isQuest) {
          console.log(`🔥 Streak: ${newStreakDays} days`);
        }


      } catch (err) {
        console.error('Error in handleSubmit:', err);
      } finally {
        setSaving(false);
      }
    }

    if (total >= 5) {
      console.log('🎉 Setting showResult to true');
      setShowResult(true);
    }
  };

  const handleCloseResult = () => {
    setShowResult(false);
};

  const handleRetake = () => {
    setSubmitted(false);
    setAnswers({});
    setShowResult(false);
    setEarnedPoints(0);
    setBaseScore(0);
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
      if (node.type === 'paragraph') {
        return (
          <p key={i} className="min-h-[32px] leading-[32px] my-0">
            {node.content?.map((c: any, j: number) => renderInline(c, j))}
          </p>
        );
      }
      if (node.type === 'orderedList' || node.type === 'bulletList') {
        return (
          <div key={i} className="my-0">
            {node.content?.map((item: any, j: number) => (
              <div key={j}>
                {item.content?.map((c: any, k: number) => 
                  c.type === 'paragraph' 
                    ? c.content?.map((inline: any, l: number) => renderInline(inline, l))
                    : renderInline(c, k)
                )}
              </div>
            ))}
          </div>
        );
      }
      return null;
    });
  }

  return (
    <>
      <div className="space-y-6">
        <div className="flex items-start gap-3">
          <Button variant="ghost" size="icon" className="flex-shrink-0 mt-0.5" onClick={onBack}><ArrowLeft className="h-5 w-5" /></Button>
          <div>
            <h2 className="text-xl font-bold break-all line-clamp-2 leading-tight">{notebook.title}</h2>
            <p className="text-xs text-muted-foreground">{isQuest ? '🎯 Quest Mode' : 'Quiz Mode'}</p>
          </div>
        </div>

        {!submitted && (
          <p className="text-base font-semibold text-muted-foreground">Fill in the blanks with the exact words from your notebook.</p>
        )}

        {submitted && (
          <div className="bg-primary/10 border border-primary/30 rounded-lg p-6 text-center">
            <p className="text-3xl font-bold text-primary">{scorePercent}/100</p>
            <p className="text-sm text-muted-foreground mt-1">{correctCount} of {total} correct</p>
            {total < 5 && (
              <p className="text-sm text-muted-foreground mt-2">No points earned (need 5+ questions)</p>
            )}
          </div>
        )}

        <div className="border rounded-lg p-6 paper-lines bg-[#fdf6e3] dark:bg-[#1e1b18] min-h-[300px] text-sm">
          {renderContent(quizContent)}
        </div>

        <div className="flex justify-end gap-2">
          {!submitted ? (
            <Button onClick={handleSubmit} disabled={saving}><Send className="h-4 w-4 mr-1" /> Submit</Button>
          ) : (
            <>
              <Button
  variant="outline"
  onClick={() => {
    if (isQuest && onQuestComplete) {
      onQuestComplete(earnedPoints);
    }

    onBack();
  }}
>
                Back to Library
                </Button>
              <Button variant="outline" onClick={handleRetake}><Repeat className="h-4 w-4 mr-1" /> Retake</Button>
            </>
          )}
        </div>
      </div>

      <QuestResultModal
        key={isQuest ? 'quest' : 'quiz'}
        isOpen={showResult}
        onClose={handleCloseResult}
        points={earnedPoints}
        isQuest={isQuest}
        baseScore={baseScore}
        totalQuestions={total}
      />
    </>
  );
}