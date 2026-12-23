import { ChevronRight, FileText, Search, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { z } from "zod";
import { previewArtifactClick, type Artifact } from "./artifact-preview";
import { fileOrigin, historyFileSchema, historyFileURL, unitHistoryURL } from "./work-history";

const fileResultsSchema = z.object({
  files: z.array(
    historyFileSchema.extend({
      unit_id: z.string(),
      candidate_id: z.string(),
      commit_sha: z.string(),
      spec_version: z.number().int(),
    }),
  ),
  more: z.boolean(),
});

export type WorkspaceMatch = {
  view: "Chat" | "Plan";
  anchor: string;
  label: string;
  text: string;
};

export function WorkspaceSearch({
  projectID,
  unitTitles,
  entries,
  onSelect,
  onPreview,
}: {
  projectID: string;
  unitTitles: ReadonlyMap<string, string>;
  entries: WorkspaceMatch[];
  onSelect: (entry: WorkspaceMatch) => void;
  onPreview: (artifact: Artifact) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const titleID = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<{
    query: string;
    data: z.infer<typeof fileResultsSchema> | null;
  }>();
  const term = query.trim();
  const searchFiles = open && Boolean(term) && unitTitles.size > 0;

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (!(event.ctrlKey || event.metaKey) || event.altKey || event.key.toLowerCase() !== "k")
        return;
      if (!dialog.current?.open && document.querySelector("dialog[open]")) return;
      event.preventDefault();
      if (!dialog.current?.open) dialog.current?.showModal();
      input.current?.focus();
      setOpen(true);
    }

    document.addEventListener("keydown", shortcut);
    return () => document.removeEventListener("keydown", shortcut);
  }, []);

  useEffect(() => {
    if (!searchFiles) return;
    const controller = new AbortController();

    async function loadFiles() {
      try {
        const params = new URLSearchParams({ q: term });
        const response = await fetch(
          `/api/projects/${encodeURIComponent(projectID)}/files?${params}`,
          {
            signal: controller.signal,
          },
        );
        if (!response.ok) throw new Error("File search unavailable");
        const data = fileResultsSchema.parse(await response.json());
        if (!controller.signal.aborted) setResult({ query: term, data });
      } catch {
        if (!controller.signal.aborted) setResult({ query: term, data: null });
      }
    }

    const timer = window.setTimeout(() => void loadFiles(), 180);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [projectID, searchFiles, term]);

  const files = searchFiles && result?.query === term ? result.data : undefined;
  const matches = term
    ? entries.filter((entry) =>
        `${entry.label} ${entry.text}`.toLowerCase().includes(term.toLowerCase()),
      )
    : [];

  return (
    <>
      <button
        type="button"
        className="hs-studio-tool"
        aria-label="Search workspace"
        title="Search workspace"
        onClick={() => {
          dialog.current?.showModal();
          input.current?.focus();
          setOpen(true);
        }}
      >
        <Search size={20} aria-hidden="true" />
      </button>
      <dialog
        ref={dialog}
        className="hs-studio-dialog hs-workspace-search"
        aria-labelledby={titleID}
        onClose={() => {
          setOpen(false);
          setQuery("");
          setResult(undefined);
        }}
      >
        <header>
          <h2 id={titleID}>Search workspace</h2>
          <button type="button" aria-label="Close search" onClick={() => dialog.current?.close()}>
            <X size={20} aria-hidden="true" />
          </button>
        </header>
        <input
          ref={input}
          type="search"
          aria-label="Search units, messages, and files"
          placeholder="Search units, messages, and files…"
          maxLength={240}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        {term && (
          <div className="hs-search-results">
            {matches.length > 0 && (
              <ul aria-label="Units and messages">
                {matches.slice(0, 30).map((match) => (
                  <li key={match.anchor}>
                    <button
                      type="button"
                      className="hs-search-row"
                      onClick={() => {
                        dialog.current?.close();
                        onSelect(match);
                      }}
                    >
                      <span>
                        <strong>{match.label}</strong>
                        <small>{match.text}</small>
                      </span>
                      <ChevronRight size={16} aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {files && files.files.length > 0 && (
              <ul aria-label="Matching files">
                {files.files.map((file) => {
                  const url = historyFileURL(
                    unitHistoryURL(projectID, file.unit_id),
                    file.candidate_id,
                    file.job_id,
                    file.name,
                  );
                  const unitTitle = unitTitles.get(file.unit_id) ?? file.unit_id;
                  return (
                    <li key={JSON.stringify([file.candidate_id, file.job_id, file.name])}>
                      <a
                        className="hs-search-row"
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(event) =>
                          previewArtifactClick(event, () => {
                            dialog.current?.close();
                            onPreview({
                              url,
                              name: file.name,
                              unitTitle,
                              commitSHA: file.commit_sha,
                              specVersion: file.spec_version,
                              origin: fileOrigin(file),
                            });
                          })
                        }
                      >
                        <FileText size={19} aria-hidden="true" />
                        <span>
                          <strong>{file.name}</strong>
                          <small>
                            {unitTitle} · {file.commit_sha.slice(0, 12)} · Spec {file.spec_version}
                          </small>
                        </span>
                        <ChevronRight size={16} aria-hidden="true" />
                      </a>
                    </li>
                  );
                })}
              </ul>
            )}
            {searchFiles && files === undefined ? (
              <p role="status">Searching files…</p>
            ) : files === null ? (
              <p role="status">File search is unavailable.</p>
            ) : !matches.length && !files?.files.length ? (
              <p role="status">No matches.</p>
            ) : null}
            {(matches.length > 30 || files?.more) && <p>Refine your search to see more matches.</p>}
          </div>
        )}
      </dialog>
    </>
  );
}
