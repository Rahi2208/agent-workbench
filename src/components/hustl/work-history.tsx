import { ChevronDown, Download, FileText, GitCommitHorizontal } from "lucide-react";
import { useEffect, useState } from "react";
import { z } from "zod";
import { previewArtifactClick, type Artifact } from "./artifact-preview";
import { roleLabels } from "./job-recovery";

export const historyFileSchema = z.object({
  job_id: z.string(),
  name: z.string(),
  kind: z.enum(["test_log", "artifact"]),
});

// The runner accepts test logs only from Tester jobs and documents only from Coder jobs.
const fileRoles = { test_log: "tester", artifact: "coder" } as const;

export function fileOrigin({
  job_id,
  kind,
}: Pick<z.infer<typeof historyFileSchema>, "job_id" | "kind">) {
  return `${roleLabels[fileRoles[kind]]} job ${job_id.slice(0, 12)}`;
}

const historySchema = z.array(
  z.object({
    id: z.string(),
    commit_sha: z.string(),
    spec_version: z.number().int(),
    criteria: z.string(),
    current: z.boolean(),
    checks: z.array(
      z.object({
        job_id: z.string(),
        role: z.enum(["coder", "tester", "reviewer"]),
        outcome: z.string(),
        detail: z.string(),
        late_session: z.string(),
      }),
    ),
    files: z.array(historyFileSchema),
    decision: z
      .object({
        option: z.enum(["clarify", "replace"]),
        answer: z.string(),
        applied_version: z.number().int(),
      })
      .optional(),
    publications: z
      .array(
        z.object({
          id: z.string(),
          remote_url: z.string(),
          branch: z.string(),
          base_branch: z.string(),
          merge_sha: z.string(),
        }),
      )
      .optional(),
  }),
);

type Candidate = z.infer<typeof historySchema>[number];

export function unitHistoryURL(projectID: string, unitID: string) {
  return `/api/projects/${encodeURIComponent(projectID)}/units/${encodeURIComponent(unitID)}/history`;
}

export function historyFileURL(
  historyURL: string,
  candidateID: string,
  jobID: string,
  name: string,
) {
  const query = new URLSearchParams({ name });
  return `${historyURL}/${encodeURIComponent(candidateID)}/files/${encodeURIComponent(jobID)}?${query}`;
}

export function WorkHistory({
  projectID,
  unitID,
  unitTitle = unitID,
  view,
  onPreview,
}: {
  projectID: string;
  unitID: string;
  unitTitle?: string;
  view?: "Files" | "History";
  onPreview?: (artifact: Artifact) => void;
}) {
  const [open, setOpen] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{
    attempt: number;
    history: z.infer<typeof historySchema> | null;
  }>();
  const url = unitHistoryURL(projectID, unitID);
  const visible = Boolean(view) || open;

  useEffect(() => {
    if (!visible) return;
    const controller = new AbortController();

    async function load() {
      try {
        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok) throw new Error("Work History unavailable");
        const history = historySchema.parse(await response.json());
        if (!controller.signal.aborted) setResult({ attempt, history });
      } catch {
        if (!controller.signal.aborted) setResult({ attempt, history: null });
      }
    }

    void load();
    return () => controller.abort();
  }, [attempt, visible, url]);

  const filesOnly = view === "Files";
  const loaded = result?.attempt === attempt;
  const entries = result?.history;
  const contents = visible && (
    <>
      {!loaded ? (
        <p role="status">Loading work history…</p>
      ) : !entries ? (
        <p role="alert">Could not load work history.</p>
      ) : filesOnly ? (
        <ArtifactList
          url={url}
          unitTitle={unitTitle}
          candidates={entries}
          studio
          showCandidate
          onPreview={onPreview}
        />
      ) : entries.length === 0 ? (
        <p>No candidates submitted yet.</p>
      ) : (
        entries.map((entry) => (
          <details key={entry.id} className="hs-history-candidate">
            <summary className={view ? "hs-evidence-candidate" : undefined}>
              {view && <GitCommitHorizontal size={19} aria-hidden="true" />}
              <span>
                <code title={entry.commit_sha}>{entry.commit_sha.slice(0, 12)}</code>
                {" · Spec "}
                {entry.spec_version}
                {entry.current && " · Current"}
              </span>
              {view && <ChevronDown size={17} aria-hidden="true" />}
            </summary>
            <div className={view ? "hs-evidence-detail" : undefined}>
              <p>
                Commit <code>{entry.commit_sha}</code>
              </p>
              {entry.criteria && <p className="hs-plan-decision">{entry.criteria}</p>}
              {entry.decision && (
                <>
                  <h4>Lead decision · Spec {entry.decision.applied_version}</h4>
                  <p className="hs-plan-decision">{entry.decision.answer}</p>
                </>
              )}
              <h4>Work Log</h4>
              <ul className={view ? "hs-evidence-events" : undefined}>
                {entry.checks.map((check) => (
                  <li key={`${check.job_id}/${check.late_session}`}>
                    {view && (
                      <img src={`/team-v6/${check.role}.svg`} width={28} height={28} alt="" />
                    )}
                    <div>
                      <strong>{roleLabels[check.role]}</strong> ·{" "}
                      {check.outcome.replaceAll("_", " ")}
                      {check.late_session && " · Late result"}
                      {check.detail && <p className="hs-plan-decision">{check.detail}</p>}
                      <small>
                        Job {check.job_id}
                        {check.late_session && ` · Session ${check.late_session}`}
                      </small>
                    </div>
                  </li>
                ))}
              </ul>
              {entry.publications && entry.publications.length > 0 && (
                <>
                  <h4>Git</h4>
                  <ul>
                    {entry.publications.map((publication) => (
                      <li key={publication.id}>
                        Pushed to {publication.branch} at {publication.remote_url}
                        {publication.merge_sha && (
                          <p>
                            Merged into {publication.base_branch} at{" "}
                            <code>{publication.merge_sha}</code>
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                </>
              )}
              {entry.files.length > 0 && (
                <>
                  <h4>Artifacts</h4>
                  <ArtifactList
                    url={url}
                    unitTitle={unitTitle}
                    candidates={[entry]}
                    studio={Boolean(view)}
                    onPreview={onPreview}
                  />
                </>
              )}
            </div>
          </details>
        ))
      )}
      <div className="hs-pane-actions">
        <button
          type="button"
          className="hs-action hs-action-secondary"
          disabled={!loaded}
          onClick={() => setAttempt((value) => value + 1)}
        >
          {filesOnly ? "Refresh files" : "Refresh history"}
        </button>
      </div>
    </>
  );

  if (view) return <div className="hs-evidence-list">{contents}</div>;
  return (
    <details
      className="hs-work-history"
      open={open}
      onToggle={(event) => {
        const next = event.currentTarget.open;
        if (next && !open) setAttempt((value) => value + 1);
        setOpen(next);
      }}
    >
      <summary>Work History</summary>
      {contents}
    </details>
  );
}

function ArtifactList({
  url,
  unitTitle,
  candidates,
  studio,
  showCandidate = false,
  onPreview,
}: {
  url: string;
  unitTitle: string;
  candidates: Candidate[];
  studio: boolean;
  showCandidate?: boolean;
  onPreview?: ((artifact: Artifact) => void) | undefined;
}) {
  if (!candidates.some((entry) => entry.files.length)) return <p>No files produced yet.</p>;

  return (
    <ul className={studio ? "hs-evidence-files" : undefined}>
      {candidates.flatMap((entry) =>
        entry.files.map((file) => {
          const fileURL = historyFileURL(url, entry.id, file.job_id, file.name);
          const key = JSON.stringify([entry.id, file.job_id, file.name]);
          const kind = file.kind === "test_log" ? "Test log" : "Artifact";
          if (!studio) {
            return (
              <li key={key}>
                {file.kind === "test_log" ? kind : file.name}
                <small title={`Job ${file.job_id}`}>{fileOrigin(file)}</small>
                <a href={fileURL} target="_blank" rel="noopener noreferrer">
                  Open {file.name}
                </a>
                <a href={`${fileURL}&download=1`}>Download {file.name}</a>
              </li>
            );
          }
          return (
            <li key={key} className="hs-evidence-file">
              <a
                href={fileURL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Open ${file.name}`}
                onClick={
                  onPreview
                    ? (event) =>
                        previewArtifactClick(event, () =>
                          onPreview({
                            url: fileURL,
                            name: file.name,
                            unitTitle,
                            commitSHA: entry.commit_sha,
                            specVersion: entry.spec_version,
                            origin: fileOrigin(file),
                          }),
                        )
                    : undefined
                }
              >
                <span className="hs-evidence-icon">
                  <FileText size={19} aria-hidden="true" />
                </span>
                <span>
                  <strong>{file.name}</strong>
                  <small>
                    {kind} · <span title={`Job ${file.job_id}`}>{fileOrigin(file)}</span>
                    {showCandidate && (
                      <>
                        {" "}
                        · <code title={entry.commit_sha}>{entry.commit_sha.slice(0, 12)}</code> ·
                        Spec {entry.spec_version}
                        {entry.current && " · Current"}
                      </>
                    )}
                  </small>
                </span>
              </a>
              <a
                href={`${fileURL}&download=1`}
                aria-label={`Download ${file.name}`}
                title={`Download ${file.name}`}
              >
                <Download size={18} aria-hidden="true" />
              </a>
            </li>
          );
        }),
      )}
    </ul>
  );
}
