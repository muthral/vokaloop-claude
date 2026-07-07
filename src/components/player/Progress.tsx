// src/components/player/Progress.tsx

interface ProgressProps {
  currentIndex: number;
  totalWords: number;
}

export default function Progress({ currentIndex, totalWords }: ProgressProps) {
  if (totalWords === 0) {
    return <p className="text-sm text-muted-foreground text-center">0 of 0</p>;
  }

  return (
    <div className="space-y-2">
      <div className="flex justify-between text-sm text-muted-foreground">
        <span>Word {currentIndex + 1} of {totalWords}</span>
        <span>{Math.round(((currentIndex + 1) / totalWords) * 100)}%</span>
      </div>
      <div className="h-2 bg-secondary rounded-full overflow-hidden">
        <div
          className="h-full bg-primary rounded-full transition-all duration-300"
          style={{ width: `${((currentIndex + 1) / totalWords) * 100}%` }}
        />
      </div>
    </div>
  );
}