// src/components/player/PlaybackControls.tsx
import { Play, Pause, StopCircle, SkipBack, SkipForward } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { PlaybackStatus } from '@/types';

interface PlaybackControlsProps {
  status: PlaybackStatus;
  onPlay: () => void;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
  onPrevious: () => void;
  onNext: () => void;
}

export default function PlaybackControls({
  status,
  onPlay,
  onPause,
  onResume,
  onStop,
  onPrevious,
  onNext,
}: PlaybackControlsProps) {
  return (
    <div className="flex items-center justify-center gap-3">
      <Button variant="outline" size="icon" onClick={onPrevious} aria-label="Previous">
        <SkipBack className="h-5 w-5" />
      </Button>

      {status === 'playing' && (
        <>
          <Button variant="outline" size="icon" onClick={onPause} aria-label="Pause">
            <Pause className="h-5 w-5" />
          </Button>
          <Button variant="outline" size="icon" onClick={onStop} aria-label="Stop">
            <StopCircle className="h-5 w-5" />
          </Button>
        </>
      )}

      {status === 'paused' && (
        <>
          <Button variant="outline" size="icon" onClick={onResume} aria-label="Resume">
            <Play className="h-5 w-5" />
          </Button>
          <Button variant="outline" size="icon" onClick={onStop} aria-label="Stop">
            <StopCircle className="h-5 w-5" />
          </Button>
        </>
      )}

      {status === 'idle' && (
        <Button size="lg" onClick={onPlay} className="rounded-full h-14 w-14">
          <Play className="h-6 w-6" />
        </Button>
      )}

      <Button variant="outline" size="icon" onClick={onNext} aria-label="Next">
        <SkipForward className="h-5 w-5" />
      </Button>
    </div>
  );
}