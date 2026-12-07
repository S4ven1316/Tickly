import { useEffect, useState } from "react";
import { loadWorkspace, saveWorkspace } from "./workspaceStorage";
import type { Lang, Workspace } from "../lib";

export function useInitialWorkspace(key: string, lang: Lang): Workspace {
  const [initial] = useState(() => loadWorkspace(key, lang));
  return initial;
}

export function usePersistWorkspace(key: string, workspace: Workspace) {
  useEffect(() => {
    saveWorkspace(key, workspace);
  }, [key, workspace]);
}
