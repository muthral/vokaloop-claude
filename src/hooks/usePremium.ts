// src/hooks/usePremium.ts
import { useState, useEffect } from 'react';
import { getSubscription } from '../services/payment';
import type { PremiumFeatures } from '../types';

const FREE: PremiumFeatures = {
  customLoop: false,
  speedBoost: false,
  sleepTimer: false,
  shuffle: false,
  repeatWord: false,
  unlimitedCollections: false,
  noAds: false,
  unlimitedPlayTime: false,
};

const PREMIUM: PremiumFeatures = {
  customLoop: true,
  speedBoost: true,
  sleepTimer: true,
  shuffle: true,
  repeatWord: true,
  unlimitedCollections: true,
  noAds: true,
  unlimitedPlayTime: true,
};

export function usePremium(userId: string | undefined) {
  const [isPremium, setIsPremium] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) {
      setIsPremium(false);
      setLoading(false);
      return;
    }
    
    getSubscription(userId).then((sub) => {
      setIsPremium(sub?.status === 'active');
    }).catch(() => {
      setIsPremium(false);
    }).finally(() => setLoading(false));
  }, [userId]);

  const features = isPremium ? PREMIUM : FREE;
  return { isPremium, features, loading };
}