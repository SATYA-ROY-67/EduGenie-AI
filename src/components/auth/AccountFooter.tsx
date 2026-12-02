import { LogOut } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

/** Signed-in email and a log out button, for the sidebar footer. */
const AccountFooter = ({ plan }: { plan?: string }) => {
  const { user, signOut } = useAuth();
  if (!user) return null;
  const label = user.email ?? user.user_metadata?.full_name ?? "Signed in";

  return (
    <div className="mb-3 flex items-center gap-2 rounded-xl bg-sidebar-accent/60 px-2.5 py-2">
      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg gradient-primary text-xs font-bold uppercase text-primary-foreground">
        {String(label).charAt(0)}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-medium text-sidebar-foreground">{label}</p>
        <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
          {plan === "pro" ? "Pro plan" : "Free plan"}
        </p>
      </div>
      <button
        onClick={signOut}
        aria-label="Log out"
        title="Log out"
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
      >
        <LogOut className="h-3.5 w-3.5" />
      </button>
    </div>
  );
};

export default AccountFooter;
