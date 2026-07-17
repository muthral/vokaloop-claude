// src/components/player/Progress.tsx

interface ProgressProps {
  currentIndex: number;
  totalWords: number;
}

export default function Progress({ currentIndex, totalWords }: ProgressProps) {
  const displayIndex = totalWords === 0 ? 0 : currentIndex + 1;
  const percent = totalWords === 0 ? 0 : Math.round((currentIndex + 1) / totalWords * 100);

  return (
    <div className="space-y-2">
      <div className="flex justify-between text-sm text-muted-foreground">
        <span>Word {displayIndex} of {totalWords}</span>
        <span>{percent}%</span>
      </div>
      <div className="h-2 bg-secondary rounded-full overflow-hidden">
        <div
          className="h-full bg-primary rounded-full transition-all duration-300"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}