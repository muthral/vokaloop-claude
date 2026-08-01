import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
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

    supabase
      .from('profiles')
      .select('is_premium')
      .eq('id', userId)
      .single()
      .then(({ data, error }) => {
        if (error) {
          setIsPremium(false);
        } else {
          setIsPremium(data?.is_premium ?? false);
        }
        setLoading(false);
      });
  }, [userId]);

  const features = isPremium ? PREMIUM : FREE;
  return { isPremium, features, loading };
}