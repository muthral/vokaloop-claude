// src/components/premium/PremiumBanner.tsx
import { Crown } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface PremiumBannerProps { onUpgrade: () => void; }

export default function PremiumBanner({ onUpgrade }: PremiumBannerProps) {
  return (
    <div className="bg-gradient-to-r from-rose-50 to-pink-50 dark:from-rose-950 dark:to-pink-950 border border-rose-200 dark:border-rose-800 rounded-lg p-4 flex items-center justify-between">
      <div className="flex items-center gap-2">
        <Crown className="h-5 w-5 text-rose-500" />
        <div><p className="text-sm font-semibold text-rose-800 dark:text-rose-200">Unlock Premium</p><p className="text-xs text-rose-600 dark:text-rose-400">Custom loops, speed boost, and more.</p></div>
      </div>
      <Button size="sm" className="bg-rose-500 hover:bg-rose-600" onClick={onUpgrade}>Upgrade</Button>
    </div>
  );
}