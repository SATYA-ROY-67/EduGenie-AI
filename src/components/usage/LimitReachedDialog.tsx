import { Clock, Crown } from "lucide-react";
import Icon3D from "@/components/fx/Icon3D";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatResetTime, type Usage } from "@/hooks/useUsage";

interface LimitReachedDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  usage: Usage | null;
}

const LimitReachedDialog = ({ open, onOpenChange, usage }: LimitReachedDialogProps) => {
  const limit = usage?.limit ?? 20;
  const resetAt = formatResetTime(usage?.resets_at);
  const isPro = usage?.plan === "pro";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm rounded-3xl">
        <DialogHeader className="items-center text-center sm:text-center">
          <Icon3D name="face" className="mb-1 h-28 w-28" />
          <DialogTitle className="font-display text-2xl font-bold">Aaj ka limit khatam!</DialogTitle>
          <DialogDescription>
            You have used all {limit} {isPro ? "" : "free "}messages for today. Bahut badhiya padhai ki! 🎉
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <div className="flex items-center gap-3 rounded-xl bg-secondary px-3 py-2.5 text-sm text-secondary-foreground">
            <Clock className="h-4 w-4 shrink-0 text-primary" />
            <span>
              Your messages reset at <span className="font-semibold">{resetAt}</span>. Your chats stay saved.
            </span>
          </div>
          {!isPro && (
            <div className="flex items-center gap-3 rounded-xl border border-dashed px-3 py-2.5 text-sm text-muted-foreground">
              <Crown className="h-4 w-4 shrink-0 text-accent" />
              <span>
                <span className="font-semibold text-foreground">EduGenie Pro</span> with many more messages is
                coming soon.
              </span>
            </div>
          )}
        </div>

        <button
          onClick={() => onOpenChange(false)}
          className="key key-gold mt-1 h-12 w-full rounded-2xl px-3 font-display text-lg font-bold"
        >
          Theek hai
        </button>
      </DialogContent>
    </Dialog>
  );
};

export default LimitReachedDialog;
