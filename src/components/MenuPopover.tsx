// src/components/MenuPopover.tsx
import { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useDarkMode } from '@/hooks/useDarkMode';
import { Button } from '@/components/ui/button';
import { User, Sun, Moon, Shield, FileText, Trash2, LogOut, Eye } from 'lucide-react';

interface MenuPopoverProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function MenuPopover({ isOpen, onClose }: MenuPopoverProps) {
  const { user, signOut } = useAuth();
  const { darkMode, toggleDarkMode } = useDarkMode();
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen, onClose]);

  const handleViewProfile = () => {
    onClose();
    window.location.href = '/profile';
  };

  const handleSignIn = () => {
    onClose();
    window.dispatchEvent(new CustomEvent('open-auth'));
  };

  if (!isOpen) return null;

  const baseUrl = window.location.origin;

  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} />
      <div
        ref={popoverRef}
        className="fixed top-16 sm:top-20 right-4 sm:right-6 z-50 w-72 bg-background border rounded-xl shadow-lg p-4 max-h-[90vh] overflow-y-auto"
      >
        {/* Profile section */}
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
            <User className="h-6 w-6 text-primary" />
          </div>
          <div className="min-w-0">
            {user ? (
              <>
                <p className="font-semibold truncate">{user.full_name || 'User'}</p>
                <p className="text-sm text-muted-foreground truncate">{user.email}</p>
              </>
            ) : (
              <>
                <p className="font-semibold truncate">Guest</p>
                <p className="text-sm text-muted-foreground truncate">Sign in to view your profile</p>
              </>
            )}
          </div>
        </div>

        {/* View Profile / Sign In button - dengan shadow seperti +New Notebook */}
        {user ? (
          <button
            onClick={handleViewProfile}
            className="w-full mt-3 py-2 px-3 rounded-lg border border-gray-200 dark:border-stone-700 text-sm flex items-center justify-center gap-2 transition-colors hover:shadow-md bg-white dark:bg-stone-800 shadow-sm hover:bg-gray-50 dark:hover:bg-stone-700 text-foreground"
          >
            <Eye className="h-4 w-4" />
            View Profile
          </button>
        ) : (
          <button
            onClick={handleSignIn}
            className="w-full mt-3 py-2 px-3 rounded-lg border border-gray-200 dark:border-stone-700 text-sm flex items-center justify-center gap-2 transition-colors hover:shadow-md bg-white dark:bg-stone-800 shadow-sm hover:bg-gray-50 dark:hover:bg-stone-700 text-foreground"
          >
            <User className="h-4 w-4" />
            Sign In
          </button>
        )}

        <div className="border-t my-3" />

        {/* Appearance */}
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

        <div className="border-t my-3" />

        {/* Settings */}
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
            <div className="border-t my-3" />
            <Button variant="outline" className="w-full text-destructive" onClick={() => { onClose(); signOut(); }}>
              <LogOut className="h-4 w-4 mr-2" /> Log Out
            </Button>
          </>
        )}
      </div>
    </>
  );
}