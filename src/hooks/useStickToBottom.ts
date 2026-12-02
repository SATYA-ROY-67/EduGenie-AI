import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";

const NEAR_BOTTOM_PX = 120;

/**
 * Keep a scroll area pinned to the bottom while new content arrives,
 * but let the reader scroll up without being yanked back down.
 */
export function useStickToBottom(
  ref: RefObject<HTMLElement>,
  content: unknown,
  resetKey: unknown,
  /** Off on the welcome screen, which should start at the top. */
  enabled = true,
) {
  const [atBottom, setAtBottom] = useState(true);
  const stick = useRef(true);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onScroll = () => {
      const near = el.scrollHeight - el.scrollTop - el.clientHeight < NEAR_BOTTOM_PX;
      stick.current = near;
      setAtBottom(near);
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, [ref]);

  const scrollToBottom = useCallback(
    (behavior: ScrollBehavior = "auto") => {
      const el = ref.current;
      stick.current = true;
      setAtBottom(true);
      if (el) el.scrollTo({ top: el.scrollHeight, behavior });
    },
    [ref],
  );

  // New content: follow it only if the reader is already at the bottom.
  useLayoutEffect(() => {
    const el = ref.current;
    if (el && enabled && stick.current) el.scrollTop = el.scrollHeight;
  }, [ref, content, enabled]);

  // Opening another chat starts at its latest message.
  useLayoutEffect(() => {
    if (enabled) scrollToBottom();
    else ref.current?.scrollTo({ top: 0 });
  }, [resetKey, enabled, ref, scrollToBottom]);

  return { atBottom, scrollToBottom };
}
