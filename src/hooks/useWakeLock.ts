// src/hooks/useWakeLock.ts
import { useState, useEffect, useRef } from 'react';
import type { PlaybackStatus } from '@/types';

export function useWakeLock(status: PlaybackStatus) {
  const [isActive, setIsActive] = useState(false);
  const [isSupported, setIsSupported] = useState(false);
  const wakeLockRef = useRef<WakeLockSentinel | null>(null);

  useEffect(() => {
    setIsSupported('wakeLock' in navigator);
  }, []);

  useEffect(() => {
    if (!isSupported) return;

    const request = async () => {
      try {
        wakeLockRef.current = await navigator.wakeLock.request('screen');
        setIsActive(true);
        wakeLockRef.current.addEventListener('release', () => setIsActive(false));
      } catch {
        setIsActive(false);
      }
    };

    const release = async () => {
      if (wakeLockRef.current) {
        await wakeLockRef.current.release();
        wakeLockRef.current = null;
        setIsActive(false);
      }
    };

    if (status === 'playing') request();
    else release();

    return () => { release(); };
  }, [status, isSupported]);

  return { isActive, isSupported };
}