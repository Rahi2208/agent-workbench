import { useEffect, useState, type FormEvent } from "react";
import { z } from "zod";

const publicationSchema = z.object({
  id: z.string(),
  candidate_id: z.string(),
  commit_sha: z.string(),
  spec_version: z.number().int(),
  remote_url: z.string(),
  branch: z.string(),
  base_branch: z.string(),
  pushed: z.boolean(),
  merge_sha: z.string().optional(),
});

type Publication = z.infer<typeof publicationSchema>;

export function GitPublication({ projectID, unitID }: { projectID: string; unitID: string }) {
  const url = `/api/projects/${encodeURIComponent(projectID)}/units/${encodeURIComponent(unitID)}/git`;
  const [branch, setBranch] = useState("");
  const [baseBranch, setBaseBranch] = useState("main");
  const [preview, setPreview] = useState<Publication>();
  const [published, setPublished] = useState<Publication>();
  const [pending, setPending] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    async function restorePublication() {
      try {
        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok) throw new Error("Could not load Git status.");
        const result = publicationSchema.nullable().parse(await response.json());
        if (!controller.signal.aborted) setPublished(result ?? undefined);
      } catch {
        if (!controller.signal.aborted) setError("Could not load Git status.");
      } finally {
        if (!controller.signal.aborted) setPending(false);
      }
    }
    void restorePublication();
    return () => controller.abort();
  }, [url]);

  async function run(action: string, body?: object) {
    if (pending) return;
    setPending(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch(`${url}/${action}`, {
        method: "POST",
        headers: { "X-Hustl-Local": "1", "Content-Type": "application/json" },
        body: body ? JSON.stringify(body) : null,
      });
      if (!response.ok) {
        if (response.status === 409) setPreview(undefined);
        throw new Error(
          [400, 409, 502].includes(response.status)
            ? (await response.text()).trim()
            : "Git could not complete the request.",
        );
      }
      const publication = publicationSchema.parse(await response.json());
      if (publication.pushed) {
        setPublished(publication);
        setPreview(undefined);
        if (action.endsWith("/merge") && !publication.merge_sha) {
          setMessage(`Commit is still awaiting merge into ${publication.base_branch}.`);
        }
      } else {
        setPreview(publication);
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Git could not complete the request.");
    } finally {
      setPending(false);
    }
  }

  function previewPush(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void run("preview", { branch: branch.trim(), base_branch: baseBranch.trim() });
  }

  return (
    <section className="hs-pane" aria-label="Git publication">
      <form className="hs-pane" onSubmit={previewPush}>
        <label className="hs-local-project">
          Push branch
          <input
            value={branch}
            autoComplete="off"
            placeholder="hustl/export"
            required
            disabled={pending}
            onChange={(event) => {
              setBranch(event.target.value);
              setPreview(undefined);
            }}
          />
        </label>
        <label className="hs-local-project">
          Merge target branch
          <input
            value={baseBranch}
            autoComplete="off"
            required
            disabled={pending}
            onChange={(event) => {
              setBaseBranch(event.target.value);
              setPreview(undefined);
            }}
          />
        </label>
        <div className="hs-pane-actions">
          <button className="hs-action hs-action-secondary" disabled={pending}>
            Preview push
          </button>
        </div>
      </form>
      {preview && (
        <div className="hs-context-card">
          <h4>Ready to push</h4>
          <PublicationTarget publication={preview} />
          <button
            type="button"
            className="hs-action"
            disabled={pending}
            onClick={() => void run(`${encodeURIComponent(preview.id)}/push`, { approve: true })}
          >
            Approve and push
          </button>
        </div>
      )}
      {published && (
        <div className="hs-context-card">
          <h4>{published.merge_sha ? "Merged" : "Pushed"}</h4>
          <PublicationTarget publication={published} />
          {published.merge_sha ? (
            <p>
              Observed base commit <code>{published.merge_sha}</code>
            </p>
          ) : (
            <button
              type="button"
              className="hs-action hs-action-secondary"
              disabled={pending}
              onClick={() => void run(`${encodeURIComponent(published.id)}/merge`)}
            >
              Check merge
            </button>
          )}
        </div>
      )}
      {pending && <p role="status">Checking Git…</p>}
      {message && <p role="status">{message}</p>}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}

function PublicationTarget({ publication }: { publication: Publication }) {
  return (
    <dl>
      <div>
        <dt>Remote</dt>
        <dd>{publication.remote_url}</dd>
      </div>
      <div>
        <dt>Push branch</dt>
        <dd>{publication.branch}</dd>
      </div>
      <div>
        <dt>Commit</dt>
        <dd>
          <code>{publication.commit_sha}</code>
        </dd>
      </div>
      <div>
        <dt>Spec version</dt>
        <dd>{publication.spec_version}</dd>
      </div>
      <div>
        <dt>Merge target</dt>
        <dd>{publication.base_branch}</dd>
      </div>
    </dl>
  );
}
