// src/components/player/CurrentWord.tsx

interface CurrentWordProps {
  word: string | null;
  hasContent: boolean;
}

export default function CurrentWord({ word, hasContent }: CurrentWordProps) {
  return (
    <div className="text-center py-16 sm:py-20">
      {word ? (
        <span className="text-4xl font-bold">{word}</span>
      ) : hasContent ? (
        <span className="text-muted-foreground text-lg">Press play to start</span>
      ) : (
        <span className="text-muted-foreground text-lg">Write your words in the paper below ✍️</span>
      )}
    </div>
  );
}