import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

export interface Usage {
  plan: string;
  used: number;
  limit: number;
  remaining: number;
  /** ISO timestamp of the next reset (midnight India time). */
  resets_at: string;
}

/**
 * Today's message usage for the signed-in user. The numbers come from the
 * server; the real limit check happens in the `chat` edge function.
 */
export function useUsage() {
  const { user } = useAuth();
  const [usage, setUsage] = useState<Usage | null>(null);

  const refresh = useCallback(async () => {
    if (!user) {
      setUsage(null);
      return;
    }
    const { data, error } = await supabase.rpc("get_my_usage");
    if (error) {
      console.error("get_my_usage failed:", error);
      return;
    }
    setUsage(data as unknown as Usage);
  }, [user]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const limitReached = !!usage && usage.remaining <= 0;

  return { usage, setUsage, refresh, limitReached };
}

/** "12:00 AM" style time of the next reset, in the viewer's own time zone. */
export function formatResetTime(iso: string | undefined) {
  if (!iso) return "midnight";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "midnight";
  return d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}
