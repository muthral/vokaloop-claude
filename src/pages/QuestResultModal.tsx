// src/pages/QuestResultModal.tsx
import { useState, useEffect } from 'react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Star, X } from 'lucide-react';

interface QuestResultModalProps {
  isOpen: boolean;
  onClose: () => void;
  points: number;
  isQuest: boolean;
  baseScore?: number;
  totalQuestions?: number;
}

export default function QuestResultModal({ 
  isOpen, 
  onClose, 
  points, 
  isQuest, 
  baseScore,
  totalQuestions = 0 
}: QuestResultModalProps) {
  const [displayPoints, setDisplayPoints] = useState(0);

  useEffect(() => {
    if (!isOpen) {
      setDisplayPoints(0);
      return;
    }

    // Jika poin 0, langsung tampilkan 0 (tanpa animasi)
    if (points === 0) {
      setDisplayPoints(0);
      return;
    }

    // Count-up animation
    const duration = 800;
    const steps = 30;
    const increment = points / steps;
    let current = 0;
    let step = 0;

    const interval = setInterval(() => {
      step++;
      current += increment;
      if (step >= steps) {
        setDisplayPoints(points);
        clearInterval(interval);
      } else {
        setDisplayPoints(Math.round(current));
      }
    }, duration / steps);

    return () => clearInterval(interval);
  }, [isOpen, points]);

  // Jika total soal < 5, tidak muncul pop up (di handle di QuizPage)
  if (totalQuestions < 5) return null;

  const hasPoints = points > 0;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-sm p-6 text-center">
        <div className="flex justify-end">
          <button onClick={onClose} className="p-1 rounded-md hover:bg-muted transition-colors">
            <X className="h-4 w-4 text-muted-foreground" />
          </button>
        </div>
        <div className="flex flex-col items-center space-y-3 pb-2">
          <div className="h-16 w-16 rounded-full bg-amber-100 dark:bg-amber-900/40 flex items-center justify-center">
            <Star className="h-8 w-8 text-amber-500" />
          </div>
          
          {hasPoints ? (
            <>
              <p className="text-sm text-muted-foreground">You earned</p>
              <div className="flex items-center gap-2">
                <p className="text-4xl font-bold text-amber-500">{displayPoints}</p>
                {isQuest && (
                  <span className="text-sm font-semibold text-purple-500 bg-purple-100 dark:bg-purple-900/30 px-2 py-0.5 rounded-full">
                    x5!
                  </span>
                )}
              </div>
              {isQuest && baseScore && (
                <p className="text-xs text-muted-foreground">Base score: {baseScore} × 5</p>
              )}
              {isQuest && (
                <p className="text-xs text-muted-foreground">🎯 Quest bonus!</p>
              )}
            </>
          ) : (
            <>
              <p className="text-sm text-muted-foreground">Quiz completed!</p>
              <p className="text-lg text-muted-foreground">No points earned</p>
              <p className="text-xs text-muted-foreground">Need 5+ questions to earn points</p>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}