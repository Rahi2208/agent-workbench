import { useState } from "react";
import { z } from "zod";

export const jobRecoverySchema = z.object({
  job_id: z.string(),
  role: z.enum(["coder", "tester", "reviewer"]),
  reason: z.enum(["failed_to_start", "disconnected"]),
  attempt: z.number().int(),
  checkpoint: z.enum(["test_running", "handoff"]).optional(),
  can_retry: z.boolean(),
});

export const roleLabels = { coder: "Coder", tester: "Tester", reviewer: "Reviewer" };

export function recoveryAnchor(jobID: string, attempt: number) {
  return `job-recovery-${jobID}-${attempt}`;
}

export function JobRecoveryCard({
  projectID,
  job,
}: {
  projectID: string;
  job: z.infer<typeof jobRecoverySchema>;
}) {
  const [status, setStatus] = useState<"idle" | "saving" | "queued">("idle");
  const [error, setError] = useState("");

  async function recover() {
    if (status !== "idle") return;
    setError("");
    setStatus("saving");
    try {
      const response = await fetch(
        `/api/projects/${encodeURIComponent(projectID)}/jobs/${encodeURIComponent(job.job_id)}/recover`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Hustl-Local": "1" },
          body: JSON.stringify({ attempt: job.attempt }),
        },
      );
      if (!response.ok) {
        setError(
          response.status === 409
            ? (await response.text()).trim()
            : "Could not recover the session. Try again.",
        );
        setStatus("idle");
        return;
      }
      setStatus("queued");
    } catch {
      setError("Could not recover the session. Try again.");
      setStatus("idle");
    }
  }

  const role = roleLabels[job.role];
  return (
    <div id={recoveryAnchor(job.job_id, job.attempt)} tabIndex={-1} className="hs-context-card">
      <h4>{role} session</h4>
      <p role="status">
        {status === "queued"
          ? "Queued for a replacement session."
          : job.reason === "failed_to_start"
            ? "Failed to start. The session did not accept its assignment in time."
            : "Disconnected. The Tester stopped reporting progress."}
      </p>
      {job.checkpoint && <p>The replacement Tester will rerun checks on the same commit.</p>}
      {job.can_retry ? (
        <button
          type="button"
          className="hs-action hs-action-secondary"
          onClick={() => void recover()}
          disabled={status !== "idle"}
        >
          {status === "saving" ? "Recovering…" : `Recover ${role} session`}
        </button>
      ) : (
        <p>Retry limit reached for this job.</p>
      )}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
