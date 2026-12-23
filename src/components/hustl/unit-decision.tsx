import { useId, useState, type FormEvent } from "react";
import { z } from "zod";

export const unitDecisionSchema = z.object({
  id: z.string(),
  criteria: z.string(),
  tester_detail: z.string().optional(),
  reviewer_detail: z.string().optional(),
});

type UnitDecision = z.infer<typeof unitDecisionSchema>;

export function decisionAnchor(id: string) {
  return `unit-decision-${id}`;
}

export function UnitDecisionCard({
  projectID,
  decision,
}: {
  projectID: string;
  decision: UnitDecision;
}) {
  const titleID = useId();
  const [option, setOption] = useState("clarify");
  const [value, setValue] = useState("");
  const [status, setStatus] = useState<"idle" | "saving" | "saved">("idle");
  const [error, setError] = useState("");

  async function resolve(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status !== "idle" || !value.trim()) return;
    setStatus("saving");
    setError("");
    try {
      const response = await fetch(
        `/api/projects/${encodeURIComponent(projectID)}/decisions/${encodeURIComponent(decision.id)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Hustl-Local": "1" },
          body: JSON.stringify({ option, value }),
        },
      );
      if (!response.ok) {
        const message =
          response.status === 400 || response.status === 409
            ? (await response.text()).trim()
            : "Could not save the decision. Try again.";
        throw new Error(message);
      }
      setStatus("saved");
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not save the decision.");
      setStatus("idle");
    }
  }

  return (
    <form
      id={decisionAnchor(decision.id)}
      aria-labelledby={titleID}
      tabIndex={-1}
      onSubmit={resolve}
      className="hs-context-card"
    >
      <h4 id={titleID}>Acceptance criteria decision</h4>
      <p>What should count as passing for this unit?</p>
      <p className="hs-plan-decision">{decision.criteria}</p>
      {decision.tester_detail && (
        <p className="hs-plan-decision">Tester: {decision.tester_detail}</p>
      )}
      {decision.reviewer_detail && (
        <p className="hs-plan-decision">Reviewer: {decision.reviewer_detail}</p>
      )}
      <p>Coder revision and fresh checks are waiting for your decision.</p>
      <p>Recommendation: clarify the current criteria if the intended outcome still applies.</p>
      <label className="hs-local-project">
        Update criteria
        <select
          value={option}
          onChange={(event) => setOption(event.target.value)}
          disabled={status !== "idle"}
        >
          <option value="clarify">Clarify the current criteria</option>
          <option value="replace">Replace the criteria</option>
        </select>
      </label>
      <label className="hs-local-project">
        {option === "clarify" ? "Clarification" : "Replacement criteria"}
        <textarea
          required
          maxLength={2000}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          disabled={status !== "idle"}
        />
      </label>
      <button className="hs-action" disabled={status !== "idle" || !value.trim()}>
        {status === "saving" ? "Saving…" : "Save decision and resume"}
      </button>
      {status === "saved" && <p role="status">Decision saved. Coder revision queued.</p>}
      {error && <p role="alert">{error}</p>}
    </form>
  );
}
