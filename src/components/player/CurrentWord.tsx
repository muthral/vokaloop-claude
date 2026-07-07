// src/components/player/CurrentWord.tsx
import { Volume2 } from 'lucide-react';

interface CurrentWordProps {
  word: string | null;
}

export default function CurrentWord({ word }: CurrentWordProps) {
  return (
    <div className="text-center py-8">
      {word ? (
        <div className="flex items-center justify-center gap-3">
          <Volume2 className="h-6 w-6 text-muted-foreground animate-pulse" />
          <span className="text-4xl font-bold">{word}</span>
        </div>
      ) : (
        <span className="text-muted-foreground text-lg">Press play to start</span>
      )}
    </div>
  );
}