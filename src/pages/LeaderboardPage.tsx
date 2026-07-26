// src/pages/LeaderboardPage.tsx
import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useLeaderboard } from '@/hooks/useLeaderboard';
import { useDarkMode } from '@/hooks/useDarkMode';
import Navbar from '@/components/Navbar';
import { Trophy, User, ChevronUp, ChevronDown, Minus, Medal, Diamond } from 'lucide-react';

const LEAGUE_NAMES: Record<number, string> = {
  1: 'Diamond',
  2: 'Gold',
  3: 'Silver',
  4: 'Bronze',
};

const LEAGUE_ICONS: Record<number, React.ReactNode> = {
  1: <Diamond className="h-6 w-6 text-purple-500" />,
  2: <Medal className="h-6 w-6 text-amber-400" />,
  3: <Medal className="h-6 w-6 text-gray-400" />,
  4: <Medal className="h-6 w-6 text-amber-700" />,
};

const LEAGUE_COLORS: Record<number, string> = {
  1: 'border-purple-500 bg-purple-50 dark:bg-purple-950/30',
  2: 'border-amber-400 bg-amber-50 dark:bg-amber-950/30',
  3: 'border-gray-400 bg-gray-50 dark:bg-gray-950/30',
  4: 'border-amber-700 bg-amber-50 dark:bg-amber-950/30',
};

export default function LeaderboardPage() {
  const { user } = useAuth();
  const { leaderboard, loading, getLeagueName, userLeague, userGroup } = useLeaderboard(user?.id);
  const { darkMode, toggleDarkMode } = useDarkMode();
  const [currentPage, setCurrentPage] = useState<'player' | 'library'>(() => {
    return (localStorage.getItem('vokaloop-current-page') as 'player' | 'library') || 'player';
  });

  useEffect(() => {
    localStorage.setItem('vokaloop-current-page', currentPage);
  }, [currentPage]);

  const handleNavigate = (page: 'player' | 'library') => {
    setCurrentPage(page);
    window.location.href = page === 'library' ? '/library' : '/';
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-background">
        <Navbar
          darkMode={darkMode}
          onToggleDarkMode={toggleDarkMode}
          currentPage={currentPage}
          onNavigate={handleNavigate}
        />
        <div className="flex items-center justify-center min-h-[80vh]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-rose-500 mx-auto" />
            <p className="text-muted-foreground mt-2">Loading leaderboard...</p>
          </div>
        </div>
      </main>
    );
  }

  const leagueName = LEAGUE_NAMES[userLeague || 3] || 'Silver';
  const leagueIcon = LEAGUE_ICONS[userLeague || 3] || LEAGUE_ICONS[3];
  const leagueColor = LEAGUE_COLORS[userLeague || 3] || LEAGUE_COLORS[3];

  return (
    <main className="min-h-screen bg-background">
      <Navbar
        darkMode={darkMode}
        onToggleDarkMode={toggleDarkMode}
        currentPage={currentPage}
        onNavigate={handleNavigate}
      />

      <div className="max-w-3xl mx-auto p-4 sm:p-6">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Trophy className="h-6 w-6 text-amber-500" />
            Weekly League
          </h1>
        </div>

        {/* League info */}
        <div className={`bg-card border-2 rounded-xl p-4 ${leagueColor} mb-6`}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Your League</p>
              <div className="flex items-center gap-2">
                {leagueIcon}
                <p className="text-2xl font-bold">{leagueName}</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm text-muted-foreground">Group {userGroup}</p>
              <p className="text-sm font-medium">
                #{leaderboard?.userRank || '?'} of {leaderboard?.totalUsers || 0}
              </p>
            </div>
          </div>
          {leaderboard && (
            <div className="mt-3 flex items-center gap-4 text-sm flex-wrap">
              <div>
                <span className="text-muted-foreground">Your Points:</span>
                <span className="font-bold ml-1">{leaderboard.userPoints}</span>
              </div>
              {leaderboard.userRank && leaderboard.userRank <= 3 && (
                <span className="text-emerald-600 bg-emerald-50 dark:bg-emerald-950/30 px-2 py-0.5 rounded-full text-xs">
                  🎉 Promotion zone!
                </span>
              )}
              {leaderboard.userRank && leaderboard.userRank > leaderboard.totalUsers - 3 && leaderboard.userRank <= leaderboard.totalUsers && (
                <span className="text-red-600 bg-red-50 dark:bg-red-950/30 px-2 py-0.5 rounded-full text-xs">
                  ⚠️ Demotion zone
                </span>
              )}
            </div>
          )}
        </div>

        {/* Leaderboard list */}
        {!leaderboard || leaderboard.users.length === 0 ? (
          <div className="bg-card border rounded-xl p-12 text-center text-muted-foreground">
            <Trophy className="h-12 w-12 mx-auto mb-3 text-muted-foreground/30" />
            <p className="font-medium">No users in your league yet</p>
            <p className="text-sm">Complete quizzes and quests to earn points!</p>
          </div>
        ) : (
          <div className="bg-card border rounded-xl overflow-hidden">
            <div className="divide-y divide-border">
              {leaderboard.users.map((userData, index) => {
                const isCurrentUser = userData.user_id === user?.id;
                const rank = index + 1;
                let medal = null;
                if (rank === 1) medal = '🥇';
                else if (rank === 2) medal = '🥈';
                else if (rank === 3) medal = '🥉';

                const isTop3 = rank <= 3;
                const isBottom3 = rank > leaderboard.totalUsers - 3 && rank <= leaderboard.totalUsers;

                return (
                  <div
                    key={userData.user_id}
                    className={`flex items-center gap-3 px-4 py-3 transition-colors cursor-pointer hover:bg-muted/50 ${
                      isCurrentUser ? 'bg-rose-50 dark:bg-rose-950/30' : ''
                    }`}
                    onClick={() => {
                      if (!isCurrentUser && userData.username) {
                        window.location.href = `/profile/${userData.username}`;
                      }
                    }}
                  >
                    {/* Rank */}
                    <div className="w-8 text-center flex-shrink-0">
                      {medal ? (
                        <span className="text-xl">{medal}</span>
                      ) : (
                        <span className={`text-sm font-medium ${isCurrentUser ? 'text-rose-500' : 'text-muted-foreground'}`}>
                          #{rank}
                        </span>
                      )}
                    </div>

                    {/* Avatar & Name */}
                    <div className="flex-1 min-w-0 flex items-center gap-2">
                      <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center flex-shrink-0">
                        <User className="h-4 w-4 text-muted-foreground" />
                      </div>
                      <div className="min-w-0">
                        <p className={`font-medium truncate ${isCurrentUser ? 'text-rose-500' : ''}`}>
                          {isCurrentUser ? `You (${userData.full_name})` : userData.full_name}
                        </p>
                        <p className="text-xs text-muted-foreground">@{userData.username}</p>
                      </div>
                    </div>

                    {/* Points */}
                    <div className="text-right flex-shrink-0">
                      <p className="font-bold">{userData.points}</p>
                      <p className="text-[10px] text-muted-foreground">pts</p>
                    </div>

                    {/* Rank change indicator */}
                    {isTop3 && rank <= 3 && (
                      <ChevronUp className="h-4 w-4 text-emerald-500 flex-shrink-0" />
                    )}
                    {isBottom3 && rank > leaderboard.totalUsers - 3 && rank <= leaderboard.totalUsers && !isCurrentUser && (
                      <ChevronDown className="h-4 w-4 text-red-500 flex-shrink-0" />
                    )}
                    {isCurrentUser && !isTop3 && !isBottom3 && (
                      <Minus className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Legend */}
        <div className="mt-4 flex flex-wrap gap-4 text-xs text-muted-foreground">
          <div className="flex items-center gap-1">
            <ChevronUp className="h-3 w-3 text-emerald-500" />
            <span>Promotion zone (Top 3)</span>
          </div>
          <div className="flex items-center gap-1">
            <ChevronDown className="h-3 w-3 text-red-500" />
            <span>Demotion zone (Bottom 3)</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="h-3 w-3 rounded bg-rose-100 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800" />
            <span>You</span>
          </div>
        </div>

        {/* How it works */}
        <div className="mt-6 bg-muted/30 border rounded-xl p-4">
          <p className="font-medium text-sm mb-1">How it works</p>
          <ul className="text-xs text-muted-foreground space-y-1">
            <li>• Top 3 in each group move up a league</li>
            <li>• Bottom 3 move down a league</li>
            <li>• New users start in Silver league</li>
            <li>• League resets every Monday at midnight WIB</li>
            <li>• Click a user to view their profile</li>
          </ul>
        </div>
      </div>
    </main>
  );
}