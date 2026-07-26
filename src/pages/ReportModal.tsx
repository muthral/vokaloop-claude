// src/pages/ReportModal.tsx
import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useReport, REPORT_REASONS, ReportReason } from '@/hooks/useReport';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertCircle, CheckCircle } from 'lucide-react';

interface ReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetUserId: string;
  targetUsername: string;
}

export default function ReportModal({
  isOpen,
  onClose,
  targetUserId,
  targetUsername,
}: ReportModalProps) {
  const { user } = useAuth();
  const { submitReport, loading } = useReport(user?.id);
  const [reason, setReason] = useState<ReportReason>('spam');
  const [detail, setDetail] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = async () => {
    if (!user) {
      setError('You must be logged in to report');
      return;
    }

    if (reason === 'other' && !detail.trim()) {
      setError('Please provide details for your report');
      return;
    }

    setError('');
    const result = await submitReport(targetUserId, reason, detail);

    if (result.error) {
      setError(result.error);
    } else {
      setSuccess(true);
      setTimeout(() => {
        onClose();
        setSuccess(false);
        setReason('spam');
        setDetail('');
      }, 2000);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Report User</DialogTitle>
        </DialogHeader>

        {success ? (
          <div className="flex flex-col items-center py-6 space-y-3">
            <CheckCircle className="h-12 w-12 text-emerald-500" />
            <p className="text-center font-medium">Report submitted</p>
            <p className="text-sm text-muted-foreground text-center">
              Thank you for helping keep vokaloop safe.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Reporting <span className="font-medium text-foreground">@{targetUsername}</span>
            </p>

            {error && (
              <div className="flex items-start gap-2 p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800">
                <AlertCircle className="h-4 w-4 text-red-500 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
              </div>
            )}

            <div className="space-y-2">
              <Label>Reason</Label>
              <Select
                value={reason}
                onValueChange={(v) => setReason(v as ReportReason)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {REPORT_REASONS.map((r) => (
                    <SelectItem key={r.value} value={r.value}>
                      {r.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {reason === 'other' && (
              <div className="space-y-2">
                <Label htmlFor="detail">Details</Label>
                <Textarea
                  id="detail"
                  placeholder="Please describe the issue..."
                  value={detail}
                  onChange={(e) => setDetail(e.target.value)}
                  rows={3}
                />
              </div>
            )}

            <Button
              className="w-full bg-rose-500 hover:bg-rose-600 text-white"
              onClick={handleSubmit}
              disabled={loading}
            >
              {loading ? 'Submitting...' : 'Submit Report'}
            </Button>

            <p className="text-xs text-muted-foreground text-center">
              This report will be reviewed by our team. All reports are anonymous.
            </p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}