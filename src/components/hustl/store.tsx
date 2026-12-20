import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import {
  advance,
  initialStore,
  parseStore,
  STORAGE_KEY,
  type Store,
  type Project,
} from "@/lib/hustl";

interface DemoContext {
  store: Store;
  ready: boolean;
  storageError: string;
  update: (fn: (s: Store) => Store) => void;
  editProject: (id: string, fn: (p: Project) => Project) => void;
}
const Context = createContext<DemoContext | null>(null);
export function DemoProvider({ children }: { children: ReactNode }) {
  const [store, setStore] = useState<Store>(initialStore);
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState("");
  useEffect(() => {
    try {
      setStore(parseStore(localStorage.getItem(STORAGE_KEY)));
    } catch {
      setStorageError("Browser storage unavailable. Changes last only for this session.");
    }
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch {
      setStorageError("Browser storage is full or unavailable. Changes may not survive reload.");
    }
  }, [store, ready]);
  useEffect(() => {
    if (!ready) return;
    const timer = setInterval(
      () =>
        setStore((s) => {
          if (!s.signedIn) return s;
          const projects = s.projects.map(advance);
          return projects.some((p, i) => p !== s.projects[i]) ? { ...s, projects } : s;
        }),
      2200,
    );
    return () => clearInterval(timer);
  }, [ready]);
  const editProject = (id: string, fn: (p: Project) => Project) =>
    setStore((s) => ({ ...s, projects: s.projects.map((p) => (p.id === id ? fn(p) : p)) }));
  return (
    <Context.Provider value={{ store, ready, storageError, update: setStore, editProject }}>
      {children}
    </Context.Provider>
  );
}
export function useDemo() {
  const ctx = useContext(Context);
  if (!ctx) throw new Error("Missing demo provider");
  return ctx;
}
