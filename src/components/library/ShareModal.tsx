// src/components/library/ShareModal.tsx
import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface ShareModalProps {
  isOpen: boolean;
  shareUrl: string;
  isPublished: boolean;
  onPublish: () => void;
  onUnpublish: () => void;
  onClose: () => void;
}

export default function ShareModal({ isOpen, shareUrl, isPublished, onPublish, onUnpublish, onClose }: ShareModalProps) {
  const [copied, setCopied] = useState(false);
  const handleCopy = async () => { await navigator.clipboard.writeText(shareUrl); setCopied(true); setTimeout(() => setCopied(false), 2000); };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader><DialogTitle>Share Notebook</DialogTitle></DialogHeader>
        {!isPublished ? (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">Publish this notebook to generate a shareable link.</p>
            <Button className="w-full" onClick={onPublish}>Publish & Get Link</Button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex gap-2">
              <Input value={shareUrl} readOnly />
              <Button size="sm" onClick={handleCopy}>{copied ? 'Copied!' : 'Copy'}</Button>
            </div>
            <Button variant="ghost" size="sm" className="text-destructive" onClick={onUnpublish}>Unpublish</Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}