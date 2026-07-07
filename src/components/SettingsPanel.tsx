// src/components/SettingsPanel.tsx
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
}

const LANGUAGES: { code: string; label: string }[] = [
  { code: 'en-US', label: 'English' },
  { code: 'de-DE', label: 'German' },
];

export default function SettingsPanel({ settings, updateSettings, isPremium = false, onUpgrade, sleepRemaining = 0 }: SettingsPanelProps) {
  return (
    <div className="space-y-4 p-4 border rounded-lg">
      <div className="space-y-2">
        <Label htmlFor="lang">Language</Label>
        <Select value={settings.lang} onValueChange={(value) => { if (value) updateSettings({ lang: value }); }}>
          <SelectTrigger id="lang"><SelectValue /></SelectTrigger>
          <SelectContent>{LANGUAGES.map((l) => <SelectItem key={l.code} value={l.code}>{l.label}</SelectItem>)}</SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label>Speech Rate: {settings.rate.toFixed(1)} {!isPremium && <span className="text-xs text-rose-500">(max 1.0x)</span>}</Label>
        <Input type="range" min="0.5" max={isPremium ? 2.0 : 1.0} step="0.1" value={settings.rate}
          onChange={(e) => { const v = parseFloat(e.target.value); if (!isPremium && v > 1.0) { onUpgrade?.(); return; } updateSettings({ rate: v }); }} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="pause">Pause Between Words (ms)</Label>
        <Input id="pause" type="number" min={0} step={100} value={settings.pauseDuration}
          onChange={(e) => updateSettings({ pauseDuration: parseInt(e.target.value) || 0 })} />
      </div>

      <div className="flex items-center gap-2">
        <Checkbox id="loop" checked={settings.loop} onCheckedChange={(v) => updateSettings({ loop: !!v })} />
        <Label htmlFor="loop">Loop</Label>
      </div>

      <div className="flex items-center gap-2">
        <Checkbox id="shuffle" checked={settings.shuffle} onCheckedChange={(v) => { if (!isPremium) { onUpgrade?.(); return; } updateSettings({ shuffle: !!v }); }} />
        <Label htmlFor="shuffle">Shuffle {!isPremium && <span className="text-xs text-rose-500">(Premium)</span>}</Label>
      </div>

      <div className="space-y-2">
        <Label htmlFor="repeat">Repeat Each Word {!isPremium && <span className="text-xs text-rose-500">(Premium)</span>}</Label>
        <Input id="repeat" type="number" min={1} max={isPremium ? 10 : 1} value={settings.repeatEach}
          onChange={(e) => { const v = parseInt(e.target.value) || 1; if (!isPremium && v > 1) { onUpgrade?.(); return; } updateSettings({ repeatEach: v }); }} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="sleep">Sleep Timer (minutes) {!isPremium && <span className="text-xs text-rose-500">(Premium)</span>}</Label>
        <div className="flex items-center gap-2">
          <Input id="sleep" type="number" min={0} max={120} value={settings.sleepTimer}
            onChange={(e) => { if (!isPremium) { onUpgrade?.(); return; } updateSettings({ sleepTimer: parseInt(e.target.value) || 0 }); }} />
          {sleepRemaining > 0 && <span className="text-xs text-muted-foreground whitespace-nowrap">{Math.floor(sleepRemaining / 60)}m {sleepRemaining % 60}s left</span>}
        </div>
      </div>
    </div>
  );
}