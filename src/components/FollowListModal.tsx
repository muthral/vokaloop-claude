import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import FollowButton from "@/components/FollowButton";
import type { FollowUser } from "@/services/follow";

interface FollowListModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  users: FollowUser[];
  currentUserId?: string;
  loading?: boolean;
  onFollowChange?: () => void;
}

export default function FollowListModal({
  isOpen,
  onClose,
  title,
  users,
  currentUserId,
  loading = false,
  onFollowChange,
}: FollowListModalProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-sm max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="space-y-3 py-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="flex items-center gap-3 animate-pulse">
                <div className="h-10 w-10 rounded-full bg-muted" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-24 bg-muted rounded" />
                  <div className="h-3 w-16 bg-muted rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : users.length === 0 ? (
          <p className="text-center text-muted-foreground py-8 text-sm">
            No users yet
          </p>
        ) : (
          <div className="divide-y">
            {users.map((u) => (
              <div
                key={u.id}
                className="flex items-center justify-between py-3"
              >
                <button
                  onClick={() => {
                    onClose();
                    window.location.href = `/u/${u.username}`;
                  }}
                  className="flex items-center gap-3 min-w-0 flex-1 hover:opacity-80 transition-opacity text-left"
                >
                  <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <span className="text-sm font-medium text-primary">
                      {u.display_name?.charAt(0)?.toUpperCase() || "U"}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium text-sm truncate">
                      {u.display_name}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      @{u.username}
                    </p>
                  </div>
                </button>

                {currentUserId && currentUserId !== u.id && (
                  <FollowButton
                    targetUserId={u.id}
                    currentUserId={currentUserId}
                    size="sm"
                    onFollowChange={onFollowChange}
                  />
                )}
              </div>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}