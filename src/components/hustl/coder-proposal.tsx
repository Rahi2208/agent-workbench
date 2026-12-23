import { useState, type FormEvent } from "react";
import { z } from "zod";

const proposalSchema = z.object({
  source_sha: z.string(),
  edits: z.array(z.object({ path: z.string(), content: z.string() })).min(1),
});
type Proposal = z.infer<typeof proposalSchema>;

export function CoderProposal({
  unitURL,
  candidateID,
  specVersion,
}: {
  unitURL: string;
  candidateID: string | undefined;
  specVersion: number;
}) {
  const [source, setSource] = useState("");
  const [paths, setPaths] = useState("");
  const [proposal, setProposal] = useState<Proposal>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function propose(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    setProposal(undefined);
    try {
      const response = await fetch(`${unitURL}/coder/proposal`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Hustl-Local": "1" },
        body: JSON.stringify({
          spec_version: specVersion,
          previous_candidate_id: candidateID ?? "",
          source_sha: source.trim(),
          source_paths: paths
            .split("\n")
            .map((path) => path.trim())
            .filter(Boolean),
        }),
      });
      if (!response.ok) {
        const detail = [400, 409, 502, 503].includes(response.status)
          ? (await response.text()).trim()
          : "";
        setError(detail || "Could not ask Coder. Check the local runner.");
        return;
      }
      setProposal(proposalSchema.parse(await response.json()));
    } catch {
      setError("Could not load a Coder proposal.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <details className="hs-work-history">
      <summary>Ask Coder for edits</summary>
      <form className="hs-pane" onSubmit={propose}>
        <label className="hs-local-project">
          Source commit SHA
          <input
            value={source}
            placeholder="Queued Coder base or current HEAD"
            disabled={busy}
            onChange={(event) => setSource(event.target.value)}
          />
        </label>
        <label className="hs-local-project">
          Files to share with Hustl AI Coder
          <textarea
            value={paths}
            placeholder="One tracked file per line"
            disabled={busy}
            required
            onChange={(event) => setPaths(event.target.value)}
          />
        </label>
        <div className="hs-pane-actions">
          <button className="hs-action hs-action-secondary" disabled={busy}>
            {busy ? "Requesting edits…" : "Get proposal"}
          </button>
        </div>
      </form>
      {error && <p role="alert">{error}</p>}
      {proposal && (
        <div className="hs-pane">
          <p>
            Source commit <code>{proposal.source_sha}</code>
          </p>
          <p>Review the replacement text, apply the edits you want, and submit your Git commit.</p>
          {proposal.edits.map(({ path, content }) => (
            <label key={path} className="hs-local-project">
              {path}
              <textarea value={content} readOnly rows={8} spellCheck={false} />
            </label>
          ))}
        </div>
      )}
    </details>
  );
}
