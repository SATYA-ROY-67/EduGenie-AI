import { Clock, Crown, Sparkles } from "lucide-react";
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
      <DialogContent className="max-w-sm rounded-2xl">
        <DialogHeader className="items-center text-center sm:text-center">
          <div className="mb-2 flex h-14 w-14 items-center justify-center rounded-2xl gradient-primary shadow-glow">
            <Sparkles className="h-7 w-7 text-primary-foreground" />
          </div>
          <DialogTitle className="font-display text-lg">Aaj ka limit khatam!</DialogTitle>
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
          className="mt-1 w-full rounded-xl gradient-primary px-3 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition-opacity hover:opacity-90"
        >
          Theek hai
        </button>
      </DialogContent>
    </Dialog>
  );
};

export default LimitReachedDialog;
