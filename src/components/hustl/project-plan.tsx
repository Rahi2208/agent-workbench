import { Check } from "lucide-react";
import { useState, type FormEvent } from "react";
import { projectPlanSchema, type ProjectPlan } from "./project-plan-schema";

type PlanDraft = { id: string; label: string; value: string; version: number };

export function ProjectPlanPanel({
  projectID,
  snapshot,
  studio = false,
}: {
  projectID: string;
  snapshot: ProjectPlan;
  studio?: boolean;
}) {
  const [confirmed, setConfirmed] = useState<ProjectPlan>();
  const [draft, setDraft] = useState<PlanDraft>();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const plan = confirmed && confirmed.revision > snapshot.revision ? confirmed : snapshot;
  const architectureFixed = plan.points.some(
    ({ id, version }) => id === "architecture" && version > 0,
  );
  const required = plan.points.filter(({ required }) => required);
  const fixedRequired = required.filter(({ version }) => version > 0).length;

  async function fix(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft || !draft.value.trim() || saving) return;
    setSaving(true);
    setError("");
    try {
      const response = await fetch(`/api/projects/${encodeURIComponent(projectID)}/plan/fix`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Hustl-Local": "1" },
        body: JSON.stringify({
          item: draft.id,
          value: draft.value,
          expected_version: draft.version,
        }),
      });
      if (response.status === 400 || response.status === 409) {
        setError((await response.text()).trim());
        return;
      }
      if (!response.ok) throw new Error("Initial Plan update unavailable");
      const result = projectPlanSchema.parse(await response.json());
      setConfirmed(result);
      setDraft(undefined);
    } catch {
      setError("Could not save the decision. Check the local runner and try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section
      className={studio ? "hs-studio-page hs-initial-plan" : "hs-pane"}
      aria-label="Local Initial Plan"
      id={studio ? "hustl-initial-plan" : undefined}
      tabIndex={studio ? -1 : undefined}
    >
      <div className="hs-pane-heading">
        <h3>Initial Plan</h3>
        <p role="status">
          {plan.build_ready
            ? "Required decisions fixed"
            : `${fixedRequired}/${required.length} required decisions fixed`}
          {plan.decisions_complete && " · All five decisions fixed"}
        </p>
      </div>
      {plan.points.map((point) => (
        <div
          key={point.id}
          className={studio ? "hs-plan-point hs-pane" : "hs-context-card hs-pane"}
        >
          <div className="hs-setup-check">
            {studio && (
              <span className="hs-plan-marker" data-fixed={point.version > 0} aria-hidden="true">
                {point.version > 0 && <Check size={13} />}
              </span>
            )}
            <div>
              <h4>{point.label}</h4>
              <p>
                {point.version
                  ? `Fixed · v${point.version}`
                  : point.required
                    ? "Required"
                    : "Optional"}
              </p>
            </div>
            <button
              type="button"
              aria-label={`${point.version ? "Edit" : "Set"} ${point.label}`}
              className="hs-action hs-action-secondary"
              disabled={saving || (point.id === "idea" && !architectureFixed)}
              onClick={() => {
                setError("");
                setDraft(point);
              }}
            >
              {point.version ? "Edit" : "Set decision"}
            </button>
          </div>
          {point.id === "idea" && !architectureFixed && (
            <p className="hs-context-note">Fix Architecture first.</p>
          )}
          {point.version > 0 && <p className="hs-plan-decision">{point.value}</p>}
          {draft?.id === point.id && (
            <form className="hs-pane" onSubmit={fix}>
              <label className="hs-local-project">
                Decision for {point.label}
                <textarea
                  rows={3}
                  value={draft.value}
                  onChange={(event) => setDraft({ ...draft, value: event.target.value })}
                  disabled={saving}
                  required
                />
              </label>
              <div className="hs-pane-actions">
                <button
                  type="button"
                  className="hs-action hs-action-secondary"
                  disabled={saving}
                  onClick={() => {
                    setDraft(undefined);
                    setError("");
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="hs-action"
                  disabled={saving || !draft.value.trim()}
                >
                  {saving ? "Saving…" : "/fix"}
                </button>
              </div>
              {error && <p role="alert">{error}</p>}
            </form>
          )}
        </div>
      ))}
    </section>
  );
}
