import { useState } from "react";

export function UnitPauseControls({
  projectID,
  unitID,
  state,
}: {
  projectID: string;
  unitID: string;
  state: "stopping" | "paused" | undefined;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [accepted, setAccepted] = useState(false);
  const action = state === "paused" ? "resume" : "pause";

  async function change() {
    setSaving(true);
    setError("");
    try {
      const response = await fetch(
        `/api/projects/${encodeURIComponent(projectID)}/units/${encodeURIComponent(unitID)}/${action}`,
        { method: "POST", headers: { "X-Hustl-Local": "1" } },
      );
      if (!response.ok) {
        const detail = response.status === 409 ? (await response.text()).trim() : "";
        setError(detail || "Could not update the unit. Check the local runner and try again.");
        return;
      }
      setAccepted(true);
    } catch {
      setError("Could not update the unit. Check the local runner and try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="hs-pane">
      {state === "stopping" ? (
        <p role="status">Stopping. Waiting for active sessions to exit.</p>
      ) : (
        <button
          type="button"
          className="hs-action hs-action-secondary"
          disabled={saving || accepted}
          onClick={() => void change()}
        >
          {action === "pause" ? "Pause unit" : "Resume unit"}
        </button>
      )}
      {accepted && (
        <p role="status">
          {action === "pause" ? "Pause requested." : "Resume requested."} Waiting for the runner to
          confirm.
        </p>
      )}
      {state === "paused" && !accepted && (
        <p role="status">Paused. Resume the unit to release its queued work.</p>
      )}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
