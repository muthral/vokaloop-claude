// src/components/QuestLoadingModal.tsx
import { useEffect, useState } from 'react';
import { Dialog, DialogContent } from '@/components/ui/dialog';

interface QuestLoadingModalProps {
  isOpen: boolean;
  onComplete: () => void;
}

export default function QuestLoadingModal({ isOpen, onComplete }: QuestLoadingModalProps) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!isOpen) return;
    setStep(0);

    const t1 = setTimeout(() => setStep(1), 400);
    const t2 = setTimeout(() => setStep(2), 800);
    const t3 = setTimeout(() => onComplete(), 1200);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [isOpen, onComplete]);

  return (
    <Dialog open={isOpen} onOpenChange={() => {}}>
      <DialogContent className="sm:max-w-xs p-8 text-center" showCloseButton={false}>
        <div className="flex flex-col items-center space-y-8 py-6">
          {/* 4 Titik Naik Turun Bergelombang */}
          <div className="flex items-center gap-3 h-12">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="w-4 h-4 rounded-full bg-purple-500"
                style={{
                  animation: `wave 0.8s ease-in-out infinite`,
                  animationDelay: `${i * 0.15}s`,
                }}
              />
            ))}
          </div>

          {/* Teks */}
          <div className="space-y-1">
            <p className="text-base font-bold text-foreground">
              {step === 0 && 'Finding your quest...'}
              {step === 1 && 'Preparing questions...'}
              {step === 2 && 'Almost ready!'}
            </p>
            <p className="text-xs text-muted-foreground">Get ready for an adventure! 🎯</p>
          </div>

          {/* Progress bar tipis */}
          <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
            <div
              className="h-full bg-purple-500 rounded-full transition-all duration-500 ease-out"
              style={{ width: `${((step + 1) / 3) * 100}%` }}
            />
          </div>
        </div>

        {/* CSS Animation */}
        <style>{`
          @keyframes wave {
            0%, 100% { transform: translateY(0); }
            50% { transform: translateY(-16px); }
          }
        `}</style>
      </DialogContent>
    </Dialog>
  );
}