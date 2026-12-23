import { useState, type FormEvent } from "react";
import { CoderProposal } from "./coder-proposal";

const commitPattern = "[0-9a-f]{40}|[0-9a-f]{64}";

export function LocalWorkflow({
  projectID,
  unitID,
  specVersion,
  candidateID,
  canSubmit,
  canCheck,
}: {
  projectID: string;
  unitID: string;
  specVersion: number;
  candidateID: string | undefined;
  canSubmit: boolean;
  canCheck: boolean;
}) {
  const [commit, setCommit] = useState("");
  const [base, setBase] = useState("");
  const [paths, setPaths] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const unitURL = `/api/projects/${encodeURIComponent(projectID)}/units/${encodeURIComponent(unitID)}`;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError("");
    const action = canSubmit
      ? "candidate"
      : `candidates/${encodeURIComponent(candidateID ?? "")}/checks`;
    const input = canSubmit
      ? { commit_sha: commit, previous_candidate_id: candidateID ?? "", spec_version: specVersion }
      : {
          base_sha: base,
          review_paths: paths
            .split("\n")
            .map((path) => path.trim())
            .filter(Boolean),
        };
    try {
      const response = await fetch(`${unitURL}/${action}`, {
        method: "POST",
        headers: { "X-Hustl-Local": "1", "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      if (!response.ok) {
        const detail = [400, 409, 502, 503].includes(response.status)
          ? (await response.text()).trim()
          : "";
        setError(detail || "Could not update the unit. Check the local runner.");
      } else if (canSubmit) {
        setCommit("");
      }
    } catch {
      setError("Could not reach the local runner.");
    } finally {
      setPending(false);
    }
  }

  if (!canSubmit && !canCheck && !pending && !error) return null;

  return (
    <div className="hs-context-card hs-pane">
      {canSubmit && (
        <CoderProposal
          key={`${specVersion}:${candidateID ?? ""}`}
          unitURL={unitURL}
          candidateID={candidateID}
          specVersion={specVersion}
        />
      )}
      {canSubmit && (
        <form className="hs-pane" onSubmit={submit}>
          <label className="hs-local-project">
            Candidate commit SHA
            <input
              value={commit}
              pattern={commitPattern}
              autoComplete="off"
              disabled={pending}
              onChange={(event) => setCommit(event.target.value)}
              required
            />
          </label>
          <div className="hs-pane-actions">
            <button className="hs-action hs-action-secondary" disabled={pending}>
              Submit local commit
            </button>
          </div>
        </form>
      )}
      {canCheck && candidateID && (
        <form className="hs-pane" onSubmit={submit}>
          <label className="hs-local-project">
            Review base commit SHA
            <input
              value={base}
              pattern={commitPattern}
              autoComplete="off"
              disabled={pending}
              onChange={(event) => setBase(event.target.value)}
              required
            />
          </label>
          <label className="hs-local-project">
            Paths to share with Hustl AI Reviewer
            <textarea
              value={paths}
              placeholder="One repository path per line"
              disabled={pending}
              onChange={(event) => setPaths(event.target.value)}
              required
            />
          </label>
          <div className="hs-pane-actions">
            <button className="hs-action" disabled={pending}>
              Run tests and review
            </button>
          </div>
        </form>
      )}
      {pending && <p role="status">Working on this unit…</p>}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
