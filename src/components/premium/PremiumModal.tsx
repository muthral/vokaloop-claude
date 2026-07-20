// src/components/premium/PremiumModal.tsx
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Crown, Check, X } from 'lucide-react';

interface PremiumModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const FEATURES = [
  { name: 'Notebooks', free: '50', premium: 'Unlimited' },
  { name: 'Translate Mode', free: false, premium: true },
  { name: 'Custom Mode', free: false, premium: true },
  { name: 'Speed up to 3x', free: false, premium: true },
  { name: 'Sleep Timer', free: false, premium: true },
  { name: 'Shuffle', free: false, premium: true },
  { name: 'Collections', free: '3', premium: 'Unlimited' },
  { name: 'Daily Play Time', free: '1 hour', premium: 'Unlimited' },
  { name: 'Ads', free: 'Yes', premium: 'No' },
];

function getPrice(): { price: string; label: string } {
  const locale = navigator.language || 'en-US';
  const isIndonesia = locale === 'id-ID';
  return {
    price: isIndonesia ? 'Rp 29.000' : '$4',
    label: isIndonesia ? 'Rp 29.000/month' : '$4/month',
  };
}

export default function PremiumModal({ isOpen, onClose }: PremiumModalProps) {
  const { price, label } = getPrice();

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-center text-2xl flex items-center justify-center gap-2">
            <Crown className="h-6 w-6 text-amber-500" /> Premium
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="border rounded-lg overflow-hidden">
            <div className="grid grid-cols-3 bg-muted px-4 py-2 text-sm font-semibold">
              <span>Feature</span>
              <span className="text-center">Free</span>
              <span className="text-center text-amber-600">Premium</span>
            </div>
            {FEATURES.map((f) => (
              <div key={f.name} className="grid grid-cols-3 px-4 py-2 text-sm border-t">
                <span>{f.name}</span>
                <span className="text-center">
                  {typeof f.free === 'boolean' ? (
                    f.free ? <Check className="h-4 w-4 text-emerald-500 mx-auto" /> : <X className="h-4 w-4 text-muted-foreground mx-auto" />
                  ) : f.free}
                </span>
                <span className="text-center">
                  {typeof f.premium === 'boolean' ? (
                    f.premium ? <Check className="h-4 w-4 text-emerald-500 mx-auto" /> : <X className="h-4 w-4 text-muted-foreground mx-auto" />
                  ) : f.premium}
                </span>
              </div>
            ))}
          </div>

          <div className="text-center space-y-2">
            <p className="text-xl font-bold">{label}</p>
            <Button
              className="w-full"
              onClick={() => window.open('https://play.google.com/store/apps/details?id=com.vokaloop.app', '_blank')}
            >
              Get Premium
            </Button>
            <p className="text-xs text-muted-foreground">Cancel anytime.</p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}