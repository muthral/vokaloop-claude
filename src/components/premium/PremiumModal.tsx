import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Crown, Sparkles, Zap, Clock, Layers, Infinity, Gauge, FolderOpen, Timer, Shuffle, Play, HelpCircle } from 'lucide-react';
import { useState } from 'react';

interface PremiumModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface Plan {
  id: string;
  name: string;
  price: string;
  period: string;
  discount?: string;
  popular?: boolean;
}

const PLANS: Plan[] = [
  { id: 'monthly', name: 'Monthly', price: 'Rp 19.000', period: '/mo', popular: false },
  { id: 'quarterly', name: '6 Months', price: 'Rp 69.000', period: '/6 mo', discount: 'Save 39%' },
  { id: 'yearly', name: 'Yearly', price: 'Rp 89.000', period: '/yr', discount: 'Save 61%', popular: true },
];

const FEATURES = [
  { icon: Infinity, name: 'Unlimited Notebooks' },
  { icon: Sparkles, name: 'Translate & Custom Mode' },
  { icon: Gauge, name: 'Speed up to 3x' },
  { icon: Timer, name: 'Sleep Timer' },
  { icon: Shuffle, name: 'Shuffle Playback' },
  { icon: FolderOpen, name: 'Unlimited Collections' },
  { icon: Clock, name: 'Unlimited Play Time' },
  { icon: HelpCircle, name: 'Quiz Mode' },
];

export default function PremiumModal({ isOpen, onClose }: PremiumModalProps) {
  const [selectedPlan, setSelectedPlan] = useState<string>('yearly');

  const handleSubscribe = () => {
    // Deteksi Android
    const isAndroid = /android/i.test(navigator.userAgent);
    
    if (isAndroid) {
      // Coba buka app dulu (deep link)
      window.location.href = 'vokaloop://premium';
      
      // Fallback ke Play Store setelah 1 detik
      setTimeout(() => {
        window.location.href = 'https://play.google.com/store/apps/details?id=com.vokaloop.app';
      }, 1000);
    } else {
      // Desktop / iOS → buka Play Store page
      window.open('https://play.google.com/store/apps/details?id=com.vokaloop.app', '_blank');
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto p-5">
        <DialogHeader>
          <DialogTitle className="text-center text-2xl font-bold flex items-center justify-center gap-2">
            <Crown className="h-6 w-6 text-rose-500" />
            <span className="bg-gradient-to-r from-rose-500 to-amber-500 bg-clip-text text-transparent">
              Premium
            </span>
          </DialogTitle>
          <p className="text-center text-sm text-muted-foreground">
            Unlock all features with Google Play
          </p>
        </DialogHeader>

        <div className="grid grid-cols-3 gap-2 mt-3">
          {PLANS.map((plan) => (
            <button
              key={plan.id}
              onClick={() => setSelectedPlan(plan.id)}
              className={`
                relative p-3 rounded-lg border text-center transition-all
                ${selectedPlan === plan.id
                  ? 'border-rose-400 bg-rose-50 dark:bg-rose-950/40 shadow-sm'
                  : 'border-gray-200 dark:border-gray-700 hover:border-rose-300 dark:hover:border-rose-700'
                }
                ${plan.popular ? 'ring-1 ring-rose-400' : ''}
              `}
            >
              {plan.popular && (
                <span className="absolute -top-2 left-1/2 -translate-x-1/2 bg-rose-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap">
                  Best Value
                </span>
              )}
              <p className="text-xs font-medium text-gray-600 dark:text-gray-400">{plan.name}</p>
              <p className="text-base font-bold mt-0.5">{plan.price}</p>
              <p className="text-[10px] text-gray-400">{plan.period}</p>
              {plan.discount && (
                <p className="text-[10px] font-medium text-emerald-600 dark:text-emerald-400 mt-0.5">
                  {plan.discount}
                </p>
              )}
            </button>
          ))}
        </div>

        <Button
          className="w-full bg-gradient-to-r from-rose-500 to-amber-500 hover:from-rose-600 hover:to-amber-600 text-white font-semibold py-5 text-base mt-2"
          onClick={handleSubscribe}
        >
          <Crown className="h-4 w-4 mr-2" />
          Subscribe on Google Play
        </Button>

        <p className="text-center text-[10px] text-muted-foreground">
          Cancel anytime • Auto-renewal • Managed by Google Play
        </p>

        <div className="border-t pt-3 mt-1">
          <p className="text-xs font-medium text-center text-muted-foreground mb-2">All Premium Features</p>
          <div className="grid grid-cols-3 gap-1.5">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <div key={f.name} className="flex items-center gap-1.5 px-2 py-1.5 bg-rose-50/50 dark:bg-rose-950/20 rounded-md">
                  <Icon className="h-3 w-3 text-rose-500 flex-shrink-0" />
                  <span className="text-[10px] text-gray-700 dark:text-gray-300 truncate">{f.name}</span>
                </div>
              );
            })}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}