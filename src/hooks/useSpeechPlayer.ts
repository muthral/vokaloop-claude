// src/hooks/useSpeechPlayer.ts
import { useState, useRef, useEffect, useCallback } from 'react';
import type { PlaybackStatus, PlaybackSettings, UseSpeechPlayerReturn } from '@/types';

interface AudioWord {
  word: string;
  lang?: string;
}

const DEFAULT_SETTINGS: PlaybackSettings = {
  rate: 1,
  pauseDuration: 1000,
  voiceURI: null,
  loop: true,
  lang: 'en-US',
  sleepTimer: 0,
  shuffle: false,
  repeatEach: 1,
};

interface SpeechRef {
  isSpeaking: boolean;
  timeoutId: number | null;
  currentIndex: number;
  repeatCount: number;
}

function shuffleArray<T>(arr: T[]): T[] {
  const shuffled = [...arr];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

const PLAY_TIME_KEY = 'vokaloop-play-time';
function getTodayKey(): string {
  return new Date().toISOString().split('T')[0];
}
function getPlayTime(): number {
  try {
    const data = JSON.parse(localStorage.getItem(PLAY_TIME_KEY) || '{}');
    return data[getTodayKey()] || 0;
  } catch { return 0; }
}
function addPlayTime(seconds: number): number {
  const today = getTodayKey();
  const data = JSON.parse(localStorage.getItem(PLAY_TIME_KEY) || '{}');
  data[today] = (data[today] || 0) + seconds;
  localStorage.setItem(PLAY_TIME_KEY, JSON.stringify(data));
  return data[today];
}

export function useSpeechPlayer(
  wordsInput: string[] | AudioWord[],
  initialSettings: Partial<PlaybackSettings> = {}
): UseSpeechPlayerReturn & { totalPlayTime: number; onPlayTimeLimit: () => void } {
  const words: AudioWord[] = wordsInput.map((w) =>
    typeof w === 'string' ? { word: w } : w
  );

  const [status, setStatus] = useState<PlaybackStatus>('idle');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [settings, setSettings] = useState<PlaybackSettings>(() => ({
    ...DEFAULT_SETTINGS,
    ...initialSettings,
  }));
  const [sleepRemaining, setSleepRemaining] = useState(0);
  const [shuffledWords, setShuffledWords] = useState<AudioWord[]>([]);
  const [totalPlayTime, setTotalPlayTime] = useState(getPlayTime());

  const wordsRef = useRef(words);
  const statusRef = useRef(status);
  const settingsRef = useRef(settings);
  const speechRef = useRef<SpeechRef>({
    isSpeaking: false,
    timeoutId: null,
    currentIndex: 0,
    repeatCount: 0,
  });
  const sleepTimerRef = useRef<number | null>(null);
  const playStartRef = useRef<number | null>(null);
  const playTimeIntervalRef = useRef<number | null>(null);
  const totalPlayTimeRef = useRef(getPlayTime());

  const effectiveWords = settings.shuffle ? shuffledWords : words;
  wordsRef.current = effectiveWords;
  statusRef.current = status;
  settingsRef.current = settings;
  speechRef.current.currentIndex = currentIndex;

  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);

  useEffect(() => {
    const synth = window.speechSynthesis;
    if (!synth) return;
    const updateVoices = () => setVoices(synth.getVoices());
    updateVoices();
    synth.addEventListener('voiceschanged', updateVoices);
    return () => synth.removeEventListener('voiceschanged', updateVoices);
  }, []);

  // Gunakan wordsKey dari wordsInput (props asli), bukan words (hasil map)
  const wordsKey = JSON.stringify(wordsInput);

  useEffect(() => {
    if (settings.shuffle && words.length > 0) {
      setShuffledWords(shuffleArray(words));
    } else {
      setShuffledWords(words);
    }
  }, [settings.shuffle, wordsKey]);

  const prevWordsJSON = useRef<string>('');

  useEffect(() => {
    if (wordsKey !== prevWordsJSON.current) {
      prevWordsJSON.current = wordsKey;
      stopPlayback(true);
    }
  }, [wordsKey]);

  useEffect(() => {
    return () => {
      clearTimers();
      cancelSpeech();
      if (sleepTimerRef.current) clearInterval(sleepTimerRef.current);
      if (playTimeIntervalRef.current) clearInterval(playTimeIntervalRef.current);
    };
  }, []);

  useEffect(() => {
    if (status === 'playing') {
      playStartRef.current = Date.now();
      playTimeIntervalRef.current = window.setInterval(() => {
        if (playStartRef.current) {
          totalPlayTimeRef.current = addPlayTime(1);
          setTotalPlayTime(totalPlayTimeRef.current);
        }
      }, 1000);
    } else {
      playStartRef.current = null;
      if (playTimeIntervalRef.current) {
        clearInterval(playTimeIntervalRef.current);
        playTimeIntervalRef.current = null;
      }
    }
  }, [status]);

  useEffect(() => {
    if (status === 'playing' && settings.sleepTimer > 0) {
      const endTime = Date.now() + settings.sleepTimer * 60 * 1000;
      sleepTimerRef.current = window.setInterval(() => {
        const remaining = Math.max(0, Math.ceil((endTime - Date.now()) / 1000));
        setSleepRemaining(remaining);
        if (remaining <= 0) stopPlayback();
      }, 1000);
    } else {
      if (sleepTimerRef.current) clearInterval(sleepTimerRef.current);
      setSleepRemaining(0);
    }
    return () => {
      if (sleepTimerRef.current) clearInterval(sleepTimerRef.current);
    };
  }, [status, settings.sleepTimer]);

  const clearTimers = () => {
    if (speechRef.current.timeoutId !== null) {
      clearTimeout(speechRef.current.timeoutId);
      speechRef.current.timeoutId = null;
    }
  };

  const cancelSpeech = () => {
    window.speechSynthesis?.cancel();
    speechRef.current.isSpeaking = false;
  };

  const speakWord = (index: number) => {
    const wordList = effectiveWords;
    const item = wordList[index];
    if (!item) { stopPlayback(); return; }

    const utterance = new SpeechSynthesisUtterance(item.word);
    utterance.rate = settingsRef.current.rate;
    utterance.lang = item.lang || settingsRef.current.lang;
    const voice = voices.find((v) => v.voiceURI === settingsRef.current.voiceURI) ?? null;
    if (voice) utterance.voice = voice;

    utterance.onend = () => {
      speechRef.current.isSpeaking = false;
      if (statusRef.current !== 'playing') return;

      speechRef.current.repeatCount++;
      if (speechRef.current.repeatCount < (settingsRef.current.repeatEach || 1)) {
        speechRef.current.timeoutId = window.setTimeout(() => {
          speechRef.current.timeoutId = null;
          speakWord(index);
        }, settingsRef.current.pauseDuration);
        return;
      }

      speechRef.current.repeatCount = 0;
      speechRef.current.timeoutId = window.setTimeout(() => {
        speechRef.current.timeoutId = null;
        if (statusRef.current !== 'playing') return;
        advanceToNext();
      }, settingsRef.current.pauseDuration);
    };

    utterance.onerror = (event) => {
      speechRef.current.isSpeaking = false;
      if (event.error !== 'interrupted') stopPlayback();
    };

    speechRef.current.isSpeaking = true;
    window.speechSynthesis.speak(utterance);
  };

  const advanceToNext = () => {
    const wordList = effectiveWords;
    const nextIndex = speechRef.current.currentIndex + 1;
    const total = wordList.length;

    if (total === 0) { stopPlayback(); return; }

    if (nextIndex >= total) {
      if (settingsRef.current.loop) {
        if (settingsRef.current.shuffle) setShuffledWords(shuffleArray(words));
        setCurrentIndex(0);
        speakWord(0);
      } else {
        stopPlayback();
      }
    } else {
      setCurrentIndex(nextIndex);
      speakWord(nextIndex);
    }
  };

  const stopPlayback = (keepIndex = false) => {
    clearTimers();
    cancelSpeech();
    setStatus('idle');
    if (!keepIndex) {
      setCurrentIndex(0);
      speechRef.current.repeatCount = 0;
    }
  };

  const play = useCallback(() => {
    const wordList = settingsRef.current.shuffle ? shuffledWords : words;
    if (wordList.length === 0) return;
    clearTimers();
    cancelSpeech();
    speechRef.current.currentIndex = 0;
    speechRef.current.repeatCount = 0;
    setStatus('playing');
    setCurrentIndex(0);
    setTimeout(() => speakWord(0), 50);
  }, [words, shuffledWords, settings.shuffle]);

  const pause = useCallback(() => {
    if (statusRef.current !== 'playing') return;
    clearTimers();
    window.speechSynthesis?.pause();
    setStatus('paused');
  }, []);

  const resume = useCallback(() => {
    if (statusRef.current !== 'paused') return;
    setStatus('playing');
    window.speechSynthesis?.resume();
    if (!speechRef.current.isSpeaking) {
      clearTimers();
      speechRef.current.timeoutId = window.setTimeout(() => {
        speechRef.current.timeoutId = null;
        if (statusRef.current !== 'playing') return;
        advanceToNext();
      }, settingsRef.current.pauseDuration);
    }
  }, []);

  const stop = useCallback(() => stopPlayback(), []);

  const next = useCallback(() => {
    const wordList = effectiveWords;
    if (wordList.length === 0) return;
    clearTimers();
    cancelSpeech();
    speechRef.current.repeatCount = 0;
    const idx = speechRef.current.currentIndex;
    const nextIdx = idx + 1;
    const total = wordList.length;
    let target = nextIdx >= total ? (settingsRef.current.loop ? 0 : -1) : nextIdx;
    if (target === -1) { stopPlayback(); return; }
    setCurrentIndex(target);
    setStatus('playing');
    setTimeout(() => speakWord(target), 50);
  }, [effectiveWords, settings.shuffle]);

  const previous = useCallback(() => {
    const wordList = effectiveWords;
    if (wordList.length === 0) return;
    clearTimers();
    cancelSpeech();
    speechRef.current.repeatCount = 0;
    const idx = speechRef.current.currentIndex;
    let target = idx - 1 < 0 ? (settingsRef.current.loop ? wordList.length - 1 : 0) : idx - 1;
    setCurrentIndex(target);
    setStatus('playing');
    setTimeout(() => speakWord(target), 50);
  }, [effectiveWords, settings.shuffle]);

  const updateSettings = useCallback((newSettings: Partial<PlaybackSettings>) => {
    setSettings((prev) => ({ ...prev, ...newSettings }));
  }, []);

  const onPlayTimeLimit = useCallback(() => {}, []);

  const wordList = effectiveWords;
  const currentWord = wordList.length > 0 && status !== 'idle' ? wordList[currentIndex]?.word ?? null : null;

  return {
    play, pause, resume, stop, next, previous,
    currentIndex, currentWord, status, settings,
    updateSettings, sleepRemaining,
    totalPlayTime, onPlayTimeLimit,
  };
}