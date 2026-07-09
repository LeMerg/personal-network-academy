import { createContext, useContext } from "react";
import type { Manifest } from "@/core/content/schemas";

export const ContentContext = createContext<Manifest | null>(null);

export function useContent(): Manifest {
  const manifest = useContext(ContentContext);
  if (!manifest) {
    throw new Error("useContent doit être utilisé sous ContentContext.Provider");
  }
  return manifest;
}
