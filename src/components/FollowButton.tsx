// src/components/FollowButton.tsx
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { useFollow } from '@/hooks/useFollow';
import { UserPlus, UserCheck } from 'lucide-react';

interface FollowButtonProps {
  targetUserId: string;
  currentUserId: string | undefined;
  initialIsFollowing?: boolean;
  onFollowChange?: (isFollowing: boolean) => void;
  size?: 'default' | 'sm' | 'lg';
}

export default function FollowButton({
  targetUserId,
  currentUserId,
  initialIsFollowing = false,
  onFollowChange,
  size = 'default',
}: FollowButtonProps) {
  const [isFollowing, setIsFollowing] = useState(initialIsFollowing);
  const [loading, setLoading] = useState(false);
  const { follow, unfollow, checkFollowing } = useFollow(currentUserId);

  useEffect(() => {
    setIsFollowing(initialIsFollowing);
  }, [initialIsFollowing]);

  const handleToggle = async () => {
    if (!currentUserId) {
      window.dispatchEvent(new CustomEvent('open-auth'));
      return;
    }

    if (currentUserId === targetUserId) return;

    setLoading(true);
    try {
      if (isFollowing) {
        const result = await unfollow(targetUserId);
        if (result.success) {
          setIsFollowing(false);
          onFollowChange?.(false);
        }
      } else {
        const result = await follow(targetUserId);
        if (result.success) {
          setIsFollowing(true);
          onFollowChange?.(true);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  if (currentUserId === targetUserId) {
    return null;
  }

  const buttonSize = size === 'sm' ? 'sm' : size === 'lg' ? 'lg' : 'default';

  return (
    <Button
      variant={isFollowing ? 'outline' : 'default'}
      size={buttonSize}
      onClick={handleToggle}
      disabled={loading}
      className={isFollowing ? 'border-rose-300 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30' : 'bg-rose-500 hover:bg-rose-600 text-white'}
    >
      {isFollowing ? (
        <>
          <UserCheck className="h-4 w-4 mr-1.5" />
          Following
        </>
      ) : (
        <>
          <UserPlus className="h-4 w-4 mr-1.5" />
          Follow
        </>
      )}
    </Button>
  );
}