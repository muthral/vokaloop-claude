// src/components/TutorialModal.tsx
import { useState, useEffect } from 'react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Play, BookOpen, Settings, ArrowRight, Check, Sparkles, Volume2, List, FolderOpen } from 'lucide-react';

interface TutorialModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const STEPS = [
  {
    title: 'Welcome to VokaLoop! 🎧',
    description: 'Learn vocabulary by listening and repeating. Let\'s get started!',
    icon: Sparkles,
    image: null,
  },
  {
    title: 'Type Your Words',
    description: 'Write or paste your vocabulary list here. Each word will be spoken aloud.',
    icon: List,
    image: null,
  },
  {
    title: 'Press Play',
    description: 'Hit the play button to start listening. Use the controls to pause, skip, or replay words.',
    icon: Play,
    image: null,
  },
  {
    title: 'Adjust Settings',
    description: 'Change speech speed, pause duration, and language from the settings panel.',
    icon: Settings,
    image: null,
  },
  {
    title: 'Create Notebooks',
    description: 'Save your vocabulary lists as notebooks. Organize them in collections and share with friends!',
    icon: FolderOpen,
    image: null,
  },
  {
    title: 'You\'re All Set! 🚀',
    description: 'Start learning now. Your progress is saved automatically.',
    icon: Check,
    image: null,
  },
];

export default function TutorialModal({ isOpen, onClose }: TutorialModalProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const totalSteps = STEPS.length;

  const handleNext = () => {
    if (currentStep < totalSteps - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      onClose();
    }
  };

  const handleSkip = () => {
    onClose();
  };

  const step = STEPS[currentStep];
  const Icon = step.icon;
  const isLast = currentStep === totalSteps - 1;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => {
      if (!open) onClose();
    }}>
      <DialogContent className="sm:max-w-sm max-h-[90vh] overflow-y-auto p-6 text-center">
        <div className="flex flex-col items-center space-y-4">
          <div className="h-16 w-16 rounded-full bg-pink-100 dark:bg-pink-900/40 flex items-center justify-center">
            <Icon className="h-8 w-8 text-pink-600 dark:text-pink-400" />
          </div>

          <h2 className="text-xl font-bold text-foreground">{step.title}</h2>
          <p className="text-sm text-muted-foreground">{step.description}</p>

          <div className="flex items-center gap-1.5 mt-2">
            {STEPS.map((_, i) => (
              <div
                key={i}
                className={`h-1.5 rounded-full transition-all ${
                  i === currentStep
                    ? 'w-6 bg-pink-500'
                    : i < currentStep
                    ? 'w-1.5 bg-pink-300 dark:bg-pink-700'
                    : 'w-1.5 bg-gray-300 dark:bg-gray-700'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2 w-full mt-2">
            {currentStep > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentStep(currentStep - 1)}
                className="flex-1"
              >
                Back
              </Button>
            )}
            <Button
              onClick={handleNext}
              className={`flex-1 bg-pink-600 hover:bg-pink-700 text-white ${
                currentStep === 0 ? 'w-full' : ''
              }`}
            >
              {isLast ? (
                <>
                  <Check className="h-4 w-4 mr-1" />
                  Get Started
                </>
              ) : (
                <>
                  Next
                  <ArrowRight className="h-4 w-4 ml-1" />
                </>
              )}
            </Button>
          </div>

          {!isLast && (
            <button
              onClick={handleSkip}
              className="text-xs text-muted-foreground hover:text-foreground transition-colors mt-1"
            >
              Skip tutorial
            </button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}