// src/components/MenuPopover.tsx
import { useEffect, useRef, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useDarkMode } from '@/hooks/useDarkMode';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { User, Sun, Moon, Shield, FileText, Trash2, LogOut, Eye, X, Crown } from 'lucide-react';
import Portal from './Portal';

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
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);

  // Load from localStorage on mount
  useEffect(() => {
    if (user) {
      const cachedName = localStorage.getItem('profile_display_name');
      const cachedUsername = localStorage.getItem('profile_username');
      if (cachedName) setDisplayName(cachedName);
      if (cachedUsername) setUsername(cachedUsername);
      if (cachedName && cachedUsername) {
        setHasLoadedOnce(true);
      }
    }
  }, [user]);

  useEffect(() => {
    if (isOpen && user && !hasLoadedOnce) {
      setLoadingProfile(true);
      fetchProfile();
    }
  }, [isOpen, user, hasLoadedOnce]);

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

      const name = data?.display_name || user.email?.split('@')[0] || 'User';
      const uname = data?.username || `user_${user.id.slice(0, 8)}`;
      
      setDisplayName(name);
      setUsername(uname);
      setHasLoadedOnce(true);
      
      localStorage.setItem('profile_display_name', name);
      localStorage.setItem('profile_username', uname);
    } catch (err) {
      console.error('Failed to fetch profile:', err);
    } finally {
      setLoadingProfile(false);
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
    <Portal>
      <div className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none p-4">
        <div className="w-full max-w-sm max-h-[90vh] overflow-y-auto bg-background rounded-lg border shadow-lg p-6 pointer-events-auto relative">
          <button
            onClick={onClose}
            className="absolute top-3 right-3 p-1 rounded-md hover:bg-muted transition-colors"
          >
            <X className="h-4 w-4 text-muted-foreground" />
          </button>

          <div className="flex items-center gap-3 mt-2">
            <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
              <User className="h-6 w-6 text-primary" />
            </div>
            <div className="min-w-0">
              {user ? (
                <>
                  {loadingProfile ? (
                    <>
                      <div className="h-5 w-24 bg-muted rounded animate-pulse mb-1" />
                      <div className="h-4 w-20 bg-muted rounded animate-pulse" />
                    </>
                  ) : (
                    <>
                      <p className="font-semibold truncate">{displayName || 'User'}</p>
                      <p className="text-sm text-muted-foreground truncate">@{username || `user_${user.id.slice(0, 8)}`}</p>
                    </>
                  )}
                </>
              ) : (
                <>
                  <p className="font-semibold truncate">Guest</p>
                  <p className="text-sm text-muted-foreground truncate">Sign in to view your profile</p>
                </>
              )}
            </div>
          </div>

          {user ? (
            <Button
              variant="outline"
              className="w-full mt-4 shadow-sm hover:shadow-md transition-shadow"
              onClick={handleViewProfile}
            >
              <Eye className="h-4 w-4 mr-2" />
              View Profile
            </Button>
          ) : (
            <Button
              variant="outline"
              className="w-full mt-4 shadow-sm hover:shadow-md transition-shadow"
              onClick={handleSignIn}
            >
              <User className="h-4 w-4 mr-2" />
              Sign In
            </Button>
          )}

          <div className="border-t my-4" />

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

          <div className="border-t my-4" />

          <div>
            <span className="text-sm text-muted-foreground">Appearance</span>
            <div className="flex gap-2 mt-2">
              <button
                onClick={() => darkMode && toggleDarkMode()}
                className={`flex-1 py-2 px-3 rounded-md border text-sm flex items-center justify-center gap-2 transition-colors ${
                  !darkMode ? 'bg-primary text-primary-foreground border-primary' : 'border-gray-300 dark:border-gray-600 hover:bg-muted'
                }`}
              >
                <Sun className="h-4 w-4" /> Light
              </button>
              <button
                onClick={() => !darkMode && toggleDarkMode()}
                className={`flex-1 py-2 px-3 rounded-md border text-sm flex items-center justify-center gap-2 transition-colors ${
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
    </Portal>
  );
}