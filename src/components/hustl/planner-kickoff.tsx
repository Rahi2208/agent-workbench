import { useState } from "react";
import { plannerKickoffSchema, type PlannerKickoff } from "./project-plan-schema";

export function PlannerKickoffPanel({
  projectID,
  snapshot,
}: {
  projectID: string;
  snapshot: PlannerKickoff | undefined;
}) {
  const [confirmed, setConfirmed] = useState<PlannerKickoff>();
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState("");
  const kickoff =
    confirmed &&
    (!snapshot ||
      confirmed.attempt > snapshot.attempt ||
      (confirmed.attempt === snapshot.attempt && snapshot.status === "starting"))
      ? confirmed
      : snapshot;

  async function open() {
    if (opening) return;
    setOpening(true);
    setError("");
    try {
      const response = await fetch(`/api/projects/${encodeURIComponent(projectID)}/plan/kickoff`, {
        method: "POST",
        headers: { "X-Hustl-Local": "1" },
      });
      if (response.status === 409) {
        setError((await response.text()).trim());
        return;
      }
      if (!response.ok) throw new Error("Planner unavailable");
      setConfirmed(plannerKickoffSchema.parse(await response.json()));
    } catch {
      setError("Could not open LeBron. Check the local runner and try again.");
    } finally {
      setOpening(false);
    }
  }

  return (
    <section className="hs-context-card hs-setup-check" aria-label="LeBron Planner">
      <div>
        <h3>LeBron · Planner</h3>
        {kickoff?.status === "ready" ? (
          <p className="hs-plan-decision">{kickoff.message}</p>
        ) : kickoff?.status === "failed" ? (
          <p role="alert">{kickoff.message}</p>
        ) : (
          <p role="status">
            {opening || kickoff?.status === "starting"
              ? "Waiting for LeBron to open Architecture."
              : "Open the Architecture discussion with LeBron."}
          </p>
        )}
        {error && <p role="alert">{error}</p>}
      </div>
      {kickoff?.status !== "ready" && (
        <button
          type="button"
          className="hs-action hs-action-secondary"
          disabled={opening}
          onClick={() => void open()}
        >
          {kickoff ? "Retry LeBron" : "Open LeBron"}
        </button>
      )}
    </section>
  );
}
