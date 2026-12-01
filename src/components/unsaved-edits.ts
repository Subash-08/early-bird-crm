"use client";

import { useEffect, useId } from "react";

const drafts = new Set<string>();

export function confirmDiscardEdits() {
  return !drafts.size || window.confirm("Discard unsaved changes?");
}

export function clearUnsavedEdits() {
  drafts.clear();
}

export function useUnsavedEdits(dirty: boolean) {
  const id = useId();

  useEffect(() => {
    if (!dirty) return;
    drafts.add(id);
    const href = window.location.href;
    const historyState = window.history.state;

    function unload(event: BeforeUnloadEvent) {
      if (!drafts.has(id)) return;
      event.preventDefault();
      event.returnValue = "";
    }
    function click(event: MouseEvent) {
      const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!(link instanceof HTMLAnchorElement) || event.defaultPrevented || event.button !== 0 ||
          event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || link.download ||
          (link.target && link.target !== "_self")) return;
      const target = new URL(link.href);
      // Full-page exits use the browser's own unload prompt.
      if (target.origin !== location.origin || target.pathname.startsWith("/api/")) return;
      if (target.pathname + target.search === location.pathname + location.search) return;
      if (!confirmDiscardEdits()) event.preventDefault();
    }
    function traverse(event: PopStateEvent) {
      const previous = new URL(href);
      if (previous.pathname + previous.search === location.pathname + location.search || confirmDiscardEdits()) return;
      // Prevent Next's popstate handler from replacing the still-mounted editor.
      event.stopImmediatePropagation();
      History.prototype.pushState.call(window.history, historyState, "", href);
    }

    window.addEventListener("beforeunload", unload);
    window.addEventListener("popstate", traverse, true);
    document.addEventListener("click", click, true);
    return () => {
      drafts.delete(id);
      window.removeEventListener("beforeunload", unload);
      window.removeEventListener("popstate", traverse, true);
      document.removeEventListener("click", click, true);
    };
  }, [dirty, id]);
}
