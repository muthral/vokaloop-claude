// src/components/SettingsPanel.tsx
import { Crown } from 'lucide-react';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import type { PlaybackSettings } from '@/types';

interface SettingsPanelProps {
  settings: PlaybackSettings;
  updateSettings: (s: Partial<PlaybackSettings>) => void;
  isPremium?: boolean;
  onUpgrade?: () => void;
  sleepRemaining?: number;
  disabled?: boolean;
}

const LANGUAGES: { code: string; label: string }[] = [
  { code: 'en-US', label: 'English' },
  { code: 'de-DE', label: 'Deutsch' },
  { code: 'zh-CN', label: '中文 (Mandarin)' },
  { code: 'ja-JP', label: '日本語' },
  { code: 'id-ID', label: 'Bahasa Indonesia' },
  { code: 'es-ES', label: 'Español' },
  { code: 'fr-FR', label: 'Français' },
  { code: 'it-IT', label: 'Italiano' },
  { code: 'ru-RU', label: 'Русский' },
  { code: 'ar-SA', label: 'العربية' },
  { code: 'ko-KR', label: '한국어' },
  { code: 'pt-BR', label: 'Português' },
];

export default function SettingsPanel({ settings, updateSettings, isPremium = false, onUpgrade, sleepRemaining = 0, disabled = false }: SettingsPanelProps) {
  return (
    <div className="space-y-4 p-4 border rounded-lg">
      <div className="space-y-2">
        <Label htmlFor="lang">Language {disabled && <span className="text-xs text-muted-foreground">(set by notebook)</span>}</Label>
        <Select value={settings.lang ?? 'en-US'} onValueChange={(value) => updateSettings({ lang: value || 'en-US' })} disabled={disabled}>
          <SelectTrigger id="lang"><SelectValue /></SelectTrigger>
          <SelectContent>{LANGUAGES.map((l) => <SelectItem key={l.code} value={l.code}>{l.label}</SelectItem>)}</SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label>Speech Rate: {settings.rate.toFixed(1)}</Label>
        <Input type="range" min="0.5" max={isPremium ? 3.0 : 1.0} step="0.1" value={settings.rate}
          onChange={(e) => { const v = parseFloat(e.target.value); if (!isPremium && v > 1.0) { onUpgrade?.(); return; } updateSettings({ rate: v }); }} />
        <div className="flex justify-between text-xs text-muted-foreground px-1">
          <span>0.5x</span><span>1x</span>
          {!isPremium && <span className="flex items-center gap-0.5">2x <Crown className="h-3 w-3 text-amber-500" /></span>}
          {isPremium && <><span>2x</span><span>3x</span></>}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="pause">Pause Between Words</Label>
        <Input type="range" min={0} max={5000} step={100} value={settings.pauseDuration}
          onChange={(e) => updateSettings({ pauseDuration: parseInt(e.target.value) || 0 })} />
        <div className="flex justify-between text-xs text-muted-foreground px-1">
          <span>0s</span><span>{(settings.pauseDuration / 1000).toFixed(1)}s</span><span>5s</span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Checkbox id="loop" checked={settings.loop} onCheckedChange={(v) => updateSettings({ loop: !!v })} />
        <Label htmlFor="loop">Loop</Label>
      </div>

      <div className="flex items-center gap-2">
        <Checkbox id="shuffle" checked={settings.shuffle} onCheckedChange={(v) => { if (!isPremium) { onUpgrade?.(); return; } updateSettings({ shuffle: !!v }); }} />
        <Label htmlFor="shuffle">Shuffle {!isPremium && <Crown className="h-3 w-3 inline text-amber-500" />}</Label>
      </div>

      <div className="space-y-2">
        <Label>Sleep Timer {!isPremium && <Crown className="h-3 w-3 inline text-amber-500" />}</Label>
        <div className="flex flex-wrap gap-2">
          {[3, 5, 10, 15, 30].map((min) => (
            <button
              key={min}
              onClick={() => { if (!isPremium) { onUpgrade?.(); return; } updateSettings({ sleepTimer: min }); }}
              className={`px-3 py-1 text-sm rounded-full border ${settings.sleepTimer === min ? 'bg-primary text-primary-foreground border-primary' : 'border-muted-foreground/30 hover:bg-muted'}`}
            >{min}m</button>
          ))}
          <button
            onClick={() => { if (!isPremium) { onUpgrade?.(); return; } updateSettings({ sleepTimer: 0 }); }}
            className={`px-3 py-1 text-sm rounded-full border ${![3,5,10,15,30].includes(settings.sleepTimer) && settings.sleepTimer > 0 ? 'bg-primary text-primary-foreground' : 'border-muted-foreground/30'}`}
          >Custom</button>
        </div>
        {settings.sleepTimer > 0 && ![3,5,10,15,30].includes(settings.sleepTimer) && (
          <div className="flex items-center gap-2">
            <Input type="number" min={1} max={120} value={settings.sleepTimer || ''} placeholder="Min"
              onChange={(e) => { if (!isPremium) { onUpgrade?.(); return; } updateSettings({ sleepTimer: parseInt(e.target.value) || 0 }); }}
              className="w-20" />
            <span className="text-xs text-muted-foreground">minutes</span>
          </div>
        )}
        {sleepRemaining > 0 && (
          <p className="text-xs text-muted-foreground">{Math.floor(sleepRemaining / 60)}m {sleepRemaining % 60}s left</p>
        )}
      </div>
    </div>
  );
}