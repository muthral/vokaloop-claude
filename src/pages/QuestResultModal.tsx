// src/pages/QuestResultModal.tsx
import { useState, useEffect } from 'react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Star } from 'lucide-react';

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

  console.log('🔵 QuestResultModal rendered, isOpen:', isOpen, 'isQuest:', isQuest, 'points:', points);

  useEffect(() => {
    if (!isOpen) {
      setDisplayPoints(0);
      return;
    }

    if (points === 0) {
      setDisplayPoints(0);
      return;
    }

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

  if (totalQuestions < 5) {
    console.log('⚠️ totalQuestions < 5, modal tidak dirender');
    return null;
  }

  // 🔥 Paksa munculin semua elemen kalo isQuest true
  const hasPoints = points > 0;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-sm p-6 text-center">
        <div className="flex flex-col items-center space-y-3 pt-2">
          <div className="h-16 w-16 rounded-full bg-amber-100 dark:bg-amber-900/40 flex items-center justify-center">
            <Star className="h-8 w-8 text-amber-500" />
          </div>

          {hasPoints ? (
            <>
              <p className="text-sm text-muted-foreground">You earned</p>
              <div className="flex items-center gap-2">
                <p className="text-4xl font-bold text-amber-500">{displayPoints}</p>
                {/* 🔥 PAKSA TAMPILIN x5! kalo isQuest true */}
                {isQuest && (
                  <span className="text-sm font-semibold text-purple-500 bg-purple-100 dark:bg-purple-900/30 px-2 py-0.5 rounded-full">
                    x5!
                  </span>
                )}
              </div>
              {/* 🔥 PAKSA TAMPILIN base score kalo isQuest true */}
              {isQuest && baseScore && (
                <p className="text-xs text-muted-foreground">Base score: {baseScore} × 5</p>
              )}
              {/* 🔥 PAKSA TAMPILIN quest bonus kalo isQuest true */}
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