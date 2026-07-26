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
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40" onClick={onClose} />
      <div
        className="fixed z-50 bg-background border rounded-xl shadow-2xl py-2 min-w-[280px] max-w-sm"
        style={{
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-end px-3 pb-1">
          <button
            onClick={onClose}
            className="p-1 rounded-full hover:bg-muted transition-colors"
          >
            <X className="h-4 w-4 text-muted-foreground" />
          </button>
        </div>

        <div className="px-4 pb-3">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
              <User className="h-6 w-6 text-primary" />
            </div>
            <div className="min-w-0">
              {user ? (
                <>
                  <p className="font-semibold truncate">{displayName || user.email?.split('@')[0] || 'User'}</p>
                  <p className="text-sm text-muted-foreground truncate">@{username || `user_${user.id.slice(0, 8)}`}</p>
                </>
              ) : (
                <>
                  <p className="font-semibold truncate">Guest</p>
                  <p className="text-sm text-muted-foreground truncate">Sign in to view your profile</p>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="px-4 pb-3">
          <div className="p-3 rounded-lg bg-muted/50 border">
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
        </div>

        {user ? (
          <button
            onClick={handleViewProfile}
            className="w-full text-left px-4 py-2.5 text-sm hover:bg-muted flex items-center gap-2 border-t"
          >
            <Eye className="h-4 w-4" /> View Profile
          </button>
        ) : (
          <button
            onClick={handleSignIn}
            className="w-full text-left px-4 py-2.5 text-sm hover:bg-muted flex items-center gap-2 border-t"
          >
            <User className="h-4 w-4" /> Sign In
          </button>
        )}

        <button
          onClick={() => darkMode && toggleDarkMode()}
          className="w-full text-left px-4 py-2.5 text-sm hover:bg-muted flex items-center gap-2 border-t"
        >
          {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          {darkMode ? 'Light Mode' : 'Dark Mode'}
        </button>

        <a
          href={`${baseUrl}/privacy`}
          target="_blank"
          className="w-full text-left px-4 py-2.5 text-sm hover:bg-muted flex items-center gap-2 border-t text-foreground no-underline"
          onClick={onClose}
        >
          <Shield className="h-4 w-4" /> Privacy Policy
        </a>

        <a
          href={`${baseUrl}/terms`}
          target="_blank"
          className="w-full text-left px-4 py-2.5 text-sm hover:bg-muted flex items-center gap-2 border-t text-foreground no-underline"
          onClick={onClose}
        >
          <FileText className="h-4 w-4" /> Terms & Conditions
        </a>

        <a
          href={`${baseUrl}/delete-account`}
          className="w-full text-left px-4 py-2.5 text-sm hover:bg-muted flex items-center gap-2 border-t text-rose-500 no-underline"
          onClick={onClose}
        >
          <Trash2 className="h-4 w-4" /> Delete Account
        </a>

        {user && (
          <button
            onClick={() => { onClose(); signOut(); }}
            className="w-full text-left px-4 py-2.5 text-sm hover:bg-muted flex items-center gap-2 border-t text-destructive"
          >
            <LogOut className="h-4 w-4" /> Log Out
          </button>
        )}
      </div>
    </>
  );
}