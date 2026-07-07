// src/components/player/CurrentWord.tsx

interface CurrentWordProps {
  word: string | null;
}

export default function CurrentWord({ word }: CurrentWordProps) {
  return (
    <div className="text-center py-8">
      {word ? (
        <span className="text-4xl font-bold">{word}</span>
      ) : (
        <span className="text-muted-foreground text-lg">Press play to start</span>
      )}
    </div>
  );
}