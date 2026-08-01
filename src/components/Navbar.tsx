// src/components/Navbar.tsx
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import DarkModeToggle from '@/components/DarkModeToggle';
import MenuPopover from '@/components/MenuPopover';
import { Trophy, Menu } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';

interface NavbarProps {
  darkMode: boolean;
  onToggleDarkMode: () => void;
  currentPage: 'player' | 'library';
  onNavigate: (page: 'player' | 'library') => void;
  onNavigateToPage: (page: 'leaderboard' | 'profile') => void;
}

export default function Navbar({
  darkMode,
  onToggleDarkMode,
  currentPage,
  onNavigate,
  onNavigateToPage,
}: NavbarProps) {
  const { user } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const navLabel = currentPage === 'library' ? 'Player' : 'Library';

  return (
    <nav className="sticky top-0 z-50 bg-background/80 backdrop-blur-md border-b px-4 sm:px-6 py-3 sm:py-4">
      <div className="max-w-full mx-auto flex items-center justify-between">
        {/* Logo + Nama — klik ke Player */}
        <button
          onClick={() => onNavigate('player')}
          className="flex items-center gap-2 flex-shrink min-w-0 hover:opacity-80 transition-opacity cursor-pointer"
        >
          <img src="/logo.svg" alt="vokaloop" className="h-8 w-8 sm:h-10 sm:w-10 block dark:hidden flex-shrink-0 -mb-1 sm:-mb-2" />
          <img src="/logo-dark.svg" alt="vokaloop" className="h-8 w-8 sm:h-10 sm:w-10 hidden dark:block flex-shrink-0 -mb-1 sm:-mb-2" />
          <h1 className="text-lg sm:text-2xl font-bold text-foreground truncate">vokaloop</h1>
        </button>

        <div className="flex items-center gap-1 sm:gap-2 flex-shrink-0">
          <DarkModeToggle darkMode={darkMode} onToggle={onToggleDarkMode} />

          <Button
            variant="link"
            className="text-sm sm:text-base px-1 sm:px-2 h-auto"
            onClick={() => onNavigate(currentPage === 'library' ? 'player' : 'library')}
          >
            {navLabel}
          </Button>

          {user && (
            <Button
              variant="ghost"
              size="icon"
              className="h-9 w-9 sm:h-10 sm:w-10"
              onClick={() => onNavigateToPage('leaderboard')}
              aria-label="Leaderboard"
            >
              <Trophy className="h-5 w-5 sm:h-5 sm:w-5" />
            </Button>
          )}

          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9 sm:h-10 sm:w-10"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Menu"
          >
            <Menu className="h-5 w-5 sm:h-5 sm:w-5" />
          </Button>

          <MenuPopover
            isOpen={menuOpen}
            onClose={() => setMenuOpen(false)}
            onNavigateToPage={onNavigateToPage}
          />
        </div>
      </div>
    </nav>
  );
}