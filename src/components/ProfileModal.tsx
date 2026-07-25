import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { LogOut, User, Sun, Moon, FileText, Shield, Trash2 } from 'lucide-react';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: { email: string; full_name: string; is_premium: boolean } | null;
  onLogout: () => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
}

export default function ProfileModal({ isOpen, onClose, user, onLogout, darkMode, onToggleDarkMode }: ProfileModalProps) {
  if (!user) return null;

  const baseUrl = window.location.origin;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Settings</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
              <User className="h-6 w-6 text-primary" />
            </div>
            <div>
              <p className="font-semibold">{user.full_name || 'User'}</p>
              <p className="text-sm text-muted-foreground">{user.email}</p>
            </div>
          </div>

          <div className="border-t pt-4">
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Subscription</span>
              <span className="text-sm">{user.is_premium ? 'Premium' : 'Free'}</span>
            </div>
          </div>

          <div className="border-t pt-4">
            <span className="text-sm text-muted-foreground">Appearance</span>
            <div className="flex gap-2 mt-2">
              <button
                onClick={() => darkMode && onToggleDarkMode()}
                className={`flex-1 py-2 px-3 rounded-lg border text-sm flex items-center justify-center gap-2 transition-colors ${
                  !darkMode ? 'bg-primary text-primary-foreground border-primary' : 'border-gray-300 dark:border-gray-600 hover:bg-muted'
                }`}
              >
                <Sun className="h-4 w-4" /> Light
              </button>
              <button
                onClick={() => !darkMode && onToggleDarkMode()}
                className={`flex-1 py-2 px-3 rounded-lg border text-sm flex items-center justify-center gap-2 transition-colors ${
                  darkMode ? 'bg-primary text-primary-foreground border-primary' : 'border-gray-300 dark:border-gray-600 hover:bg-muted'
                }`}
              >
                <Moon className="h-4 w-4" /> Dark
              </button>
            </div>
          </div>

          <div className="border-t pt-4 space-y-2">
            <a
              href={`${baseUrl}/delete-account`}
              className="flex items-center gap-2 text-sm text-rose-500 hover:text-rose-600 transition-colors"
            >
              <Trash2 className="h-4 w-4" /> Delete Account
            </a>
            <a
              href={`${baseUrl}/privacy`}
              target="_blank"
              className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              <Shield className="h-4 w-4" /> Privacy Policy
            </a>
            <a
              href={`${baseUrl}/terms`}
              target="_blank"
              className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              <FileText className="h-4 w-4" /> Terms & Conditions
            </a>
          </div>

          <Button variant="outline" className="w-full text-destructive" onClick={onLogout}>
            <LogOut className="h-4 w-4 mr-2" /> Log Out
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}