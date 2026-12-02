import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";

/** Permanently deletes the signed-in account (required by Play Store and App Store). */
const DeleteAccountDialog = ({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) => {
  const [busy, setBusy] = useState(false);
  const [confirmText, setConfirmText] = useState("");

  const handleDelete = async () => {
    setBusy(true);
    try {
      const { error } = await supabase.functions.invoke("delete-account", { method: "POST" });
      if (error) throw error;
      // Clear local chat history too, so nothing of the account is left on this device.
      Object.keys(localStorage)
        .filter((k) => k.startsWith("edugenie:conversations"))
        .forEach((k) => localStorage.removeItem(k));
      await supabase.auth.signOut().catch(() => undefined);
      toast.success("Account delete ho gaya. Bye! 👋");
      onOpenChange(false);
    } catch {
      toast.error("Account delete nahi hua. Please thodi der baad try karo.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!busy) onOpenChange(next);
        if (!next) setConfirmText("");
      }}
    >
      <AlertDialogContent className="max-w-sm rounded-2xl">
        <AlertDialogHeader>
          <AlertDialogTitle>Delete your account?</AlertDialogTitle>
          <AlertDialogDescription>
            Your login, quizzes, streak and study plans will be permanently deleted. This cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <label className="block text-xs text-muted-foreground">
          Type <span className="font-semibold text-foreground">DELETE</span> to confirm
          <input
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            className="mt-1.5 w-full rounded-xl border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-destructive/50"
            autoComplete="off"
          />
        </label>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
          <button
            onClick={handleDelete}
            disabled={busy || confirmText.trim().toUpperCase() !== "DELETE"}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-destructive px-4 text-sm font-semibold text-destructive-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            Delete account
          </button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

export default DeleteAccountDialog;
