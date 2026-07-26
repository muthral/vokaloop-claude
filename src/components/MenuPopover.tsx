// src/components/MenuPopover.tsx
import { useEffect, useRef, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useDarkMode } from '@/hooks/useDarkMode';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { User, Sun, Moon, Shield, FileText, Trash2, LogOut, Eye, X, Crown } from 'lucide-react';

interface MenuPopoverProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigateToPage: (page: 'profile') => void;
}

export default function MenuPopover({ isOpen, onClose, onNavigateToPage }: MenuPopoverProps) {
  const { user, signOut } = useAuth();
  const { darkMode, toggleDarkMode } = useDarkMode();
  const popoverRef = useRef<HTMLDivElement>(null);
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');

  useEffect(() => {
    if (isOpen && user) {
      fetchProfile();
    }
  }, [isOpen, user]);

  const fetchProfile = async () => {
    if (!user) return;
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('display_name, username')
        .eq('id', user.id)
        .maybeSingle();

      if (error) {
        console.error('Failed to fetch profile:', error);
        return;
      }

      setDisplayName(data?.display_name || user.email?.split('@')[0] || 'User');
      setUsername(data?.username || `user_${user.id.slice(0, 8)}`);
    } catch (err) {
      console.error('Failed to fetch profile:', err);
    }
  };

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  const handleViewProfile = () => {
    onClose();
    onNavigateToPage('profile');
  };

  const handleSignIn = () => {
    onClose();
    window.dispatchEvent(new CustomEvent('open-auth'));
  };

  if (!isOpen) return null;

  const baseUrl = window.location.origin;

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div
        ref={popoverRef}
        className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none"
      >
        <div className="w-80 sm:w-96 max-h-[90vh] overflow-y-auto bg-background border rounded-2xl shadow-2xl p-6 pointer-events-auto mx-4">
          <button
            onClick={onClose}
            className="absolute top-3 right-3 p-1 rounded-full hover:bg-muted transition-colors"
          >
            <X className="h-5 w-5 text-muted-foreground" />
          </button>

          <div className="flex items-center gap-3 mt-2">
            <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
              <User className="h-7 w-7 text-primary" />
            </div>
            <div className="min-w-0">
              {user ? (
                <>
                  <p className="font-semibold truncate text-lg">{displayName || user.email?.split('@')[0] || 'User'}</p>
                  <p className="text-sm text-muted-foreground truncate">@{username || `user_${user.id.slice(0, 8)}`}</p>
                </>
              ) : (
                <>
                  <p className="font-semibold truncate text-lg">Guest</p>
                  <p className="text-sm text-muted-foreground truncate">Sign in to view your profile</p>
                </>
              )}
            </div>
          </div>

          <div className="mt-4 p-3 rounded-lg bg-muted/50 border">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Subscription</span>
              <span className={`text-sm font-semibold flex items-center gap-1 ${user?.is_premium ? 'text-amber-500' : 'text-muted-foreground'}`}>
                {user?.is_premium ? (
                  <>
                    <Crown className="h-4 w-4 text-amber-500" />
                    Premium
                  </>
                ) : (
                  'Free'
                )}
              </span>
            </div>
          </div>

          {user ? (
            <button
              onClick={handleViewProfile}
              className="w-full mt-4 py-2.5 px-3 rounded-xl border border-gray-200 dark:border-stone-700 text-sm flex items-center justify-center gap-2 transition-colors hover:shadow-md bg-white dark:bg-stone-800 shadow-sm hover:bg-gray-50 dark:hover:bg-stone-700 text-foreground font-medium"
            >
              <Eye className="h-4 w-4" />
              View Profile
            </button>
          ) : (
            <button
              onClick={handleSignIn}
              className="w-full mt-4 py-2.5 px-3 rounded-xl border border-gray-200 dark:border-stone-700 text-sm flex items-center justify-center gap-2 transition-colors hover:shadow-md bg-white dark:bg-stone-800 shadow-sm hover:bg-gray-50 dark:hover:bg-stone-700 text-foreground font-medium"
            >
              <User className="h-4 w-4" />
              Sign In
            </button>
          )}

          <div className="border-t my-4" />

          <div>
            <span className="text-sm text-muted-foreground">Appearance</span>
            <div className="flex gap-2 mt-2">
              <button
                onClick={() => darkMode && toggleDarkMode()}
                className={`flex-1 py-2 px-3 rounded-lg border text-sm flex items-center justify-center gap-2 transition-colors ${
                  !darkMode ? 'bg-primary text-primary-foreground border-primary' : 'border-gray-300 dark:border-gray-600 hover:bg-muted'
                }`}
              >
                <Sun className="h-4 w-4" /> Light
              </button>
              <button
                onClick={() => !darkMode && toggleDarkMode()}
                className={`flex-1 py-2 px-3 rounded-lg border text-sm flex items-center justify-center gap-2 transition-colors ${
                  darkMode ? 'bg-primary text-primary-foreground border-primary' : 'border-gray-300 dark:border-gray-600 hover:bg-muted'
                }`}
              >
                <Moon className="h-4 w-4" /> Dark
              </button>
            </div>
          </div>

          <div className="border-t my-4" />

          <div className="space-y-2">
            <a
              href={`${baseUrl}/privacy`}
              target="_blank"
              className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors no-underline"
              onClick={onClose}
            >
              <Shield className="h-4 w-4" />
              Privacy Policy
            </a>
            <a
              href={`${baseUrl}/terms`}
              target="_blank"
              className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors no-underline"
              onClick={onClose}
            >
              <FileText className="h-4 w-4" />
              Terms & Conditions
            </a>
            <a
              href={`${baseUrl}/delete-account`}
              className="flex items-center gap-2 text-sm text-rose-500 hover:text-rose-600 transition-colors no-underline"
              onClick={onClose}
            >
              <Trash2 className="h-4 w-4" />
              Delete Account
            </a>
          </div>

          {user && (
            <>
              <div className="border-t my-4" />
              <Button variant="outline" className="w-full text-destructive" onClick={() => { onClose(); signOut(); }}>
                <LogOut className="h-4 w-4 mr-2" /> Log Out
              </Button>
            </>
          )}
        </div>
      </div>
    </>
  );
}