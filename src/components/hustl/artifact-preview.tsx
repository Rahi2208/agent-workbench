import { Download, ExternalLink, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type MouseEvent } from "react";

export type Artifact = {
  url: string;
  name: string;
  unitTitle: string;
  commitSHA: string;
  specVersion: number;
  origin: string;
};

export function previewArtifactClick(
  event: MouseEvent<HTMLAnchorElement>,
  openPreview: () => void,
) {
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey ||
    event.altKey
  )
    return;
  event.preventDefault();
  openPreview();
}

export function ArtifactPreview({
  artifact,
  onClose,
}: {
  artifact: Artifact;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleID = useId();
  const [attempt, setAttempt] = useState(0);
  const [content, setContent] = useState<string | null>();

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const response = await fetch(artifact.url, { signal: controller.signal });
        if (!response.ok) throw new Error("File unavailable");
        const text = await response.text();
        if (!controller.signal.aborted) setContent(text);
      } catch {
        if (!controller.signal.aborted) setContent(null);
      }
    }

    void load();
    return () => controller.abort();
  }, [artifact.url, attempt]);

  return (
    <dialog
      ref={dialog}
      className="hs-studio-dialog hs-artifact-preview"
      aria-labelledby={titleID}
      onClose={onClose}
    >
      <header>
        <h2 id={titleID}>{artifact.name}</h2>
        <button
          type="button"
          aria-label="Close file preview"
          onClick={() => dialog.current?.close()}
        >
          <X size={20} aria-hidden="true" />
        </button>
      </header>
      <p className="hs-artifact-meta">
        {artifact.unitTitle} ·{" "}
        <code title={artifact.commitSHA}>{artifact.commitSHA.slice(0, 12)}</code> · Spec{" "}
        {artifact.specVersion} · {artifact.origin}
      </p>
      {content === undefined ? (
        <p role="status">Loading file…</p>
      ) : content === null ? (
        <div className="hs-pane">
          <p role="alert">Could not load the file.</p>
          <button
            type="button"
            className="hs-action hs-action-secondary hs-artifact-retry"
            onClick={() => {
              setContent(undefined);
              setAttempt((value) => value + 1);
            }}
          >
            Retry
          </button>
        </div>
      ) : content === "" ? (
        <p>This file is empty.</p>
      ) : (
        <pre className="hs-artifact-content" aria-label="File content" tabIndex={0}>
          {content}
        </pre>
      )}
      <div className="hs-pane-actions">
        <a
          className="hs-action hs-action-secondary"
          href={artifact.url}
          target="_blank"
          rel="noopener noreferrer"
        >
          <ExternalLink size={16} aria-hidden="true" /> Open in new tab
        </a>
        <a className="hs-action" href={`${artifact.url}&download=1`}>
          <Download size={16} aria-hidden="true" /> Download
        </a>
      </div>
    </dialog>
  );
}
