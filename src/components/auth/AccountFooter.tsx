import { useState } from "react";
import { Link } from "react-router-dom";
import { ChevronUp, FileText, LogOut, ShieldCheck, Trash2 } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import DeleteAccountDialog from "@/components/auth/DeleteAccountDialog";

/** Signed-in email and a log out button, for the sidebar footer. Tap the account for legal links and account deletion. */
const AccountFooter = ({ plan }: { plan?: string }) => {
  const { user, signOut } = useAuth();
  const [deleteOpen, setDeleteOpen] = useState(false);
  if (!user) return null;
  const label = user.email ?? user.user_metadata?.full_name ?? "Signed in";

  return (
    <div className="mb-3 flex items-center gap-2 rounded-xl bg-sidebar-accent/60 px-2.5 py-2">
      <DropdownMenu>
        <DropdownMenuTrigger
          className="flex min-w-0 flex-1 items-center gap-2 rounded-lg text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="Account menu"
        >
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg gradient-primary text-xs font-bold uppercase text-primary-foreground">
            {String(label).charAt(0)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-medium text-sidebar-foreground">{label}</p>
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
              {plan === "pro" ? "Pro plan" : "Free plan"}
            </p>
          </div>
          <ChevronUp className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
        </DropdownMenuTrigger>
        <DropdownMenuContent side="top" align="start" className="w-56 rounded-xl">
          <DropdownMenuItem asChild>
            <Link to="/privacy">
              <ShieldCheck className="mr-2 h-4 w-4" /> Privacy Policy
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link to="/terms">
              <FileText className="mr-2 h-4 w-4" /> Terms of Use
            </Link>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => signOut()}>
            <LogOut className="mr-2 h-4 w-4" /> Log out
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() => setDeleteOpen(true)}
            className="text-destructive focus:bg-destructive/10 focus:text-destructive"
          >
            <Trash2 className="mr-2 h-4 w-4" /> Delete account
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <button
        onClick={signOut}
        aria-label="Log out"
        title="Log out"
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
      >
        <LogOut className="h-3.5 w-3.5" />
      </button>
      <DeleteAccountDialog open={deleteOpen} onOpenChange={setDeleteOpen} />
    </div>
  );
};

export default AccountFooter;
