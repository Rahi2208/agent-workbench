import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { WorkHistory } from "./work-history";

afterEach(() => vi.unstubAllGlobals());

it("keeps candidate evidence and artifact links available after a same-commit revision", async () => {
  const sha = "1".repeat(40);
  const historyURL = "/api/projects/alpha/units/export/history";
  const fetchHistory = vi.fn(async () =>
    Response.json([
      {
        id: "new",
        commit_sha: sha,
        spec_version: 2,
        criteria: "Require JSON",
        current: true,
        checks: [],
        files: [],
      },
      {
        id: "old",
        commit_sha: sha,
        spec_version: 1,
        criteria: "Export output",
        current: false,
        decision: { option: "clarify", answer: "Require JSON", applied_version: 2 },
        checks: [
          {
            job_id: "reviewer-job",
            role: "reviewer",
            outcome: "ambiguous",
            detail: "Choose an output format",
            late_session: "",
          },
        ],
        files: [{ job_id: "coder-job", name: "handoff notes.md", kind: "artifact" }],
      },
    ]),
  );
  vi.stubGlobal("fetch", fetchHistory);
  render(<WorkHistory projectID="alpha" unitID="export" />);

  expect(fetchHistory).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText("Work History"));
  await screen.findByText(/Spec 2 · Current/);
  const previous = screen.getByText(/Spec 1/);
  fireEvent.click(previous);
  const candidate = within(previous.closest("details")!);
  expect(candidate.getByText("Choose an output format")).toBeVisible();
  expect(candidate.getByText("Lead decision · Spec 2")).toBeVisible();
  const fileURL = `${historyURL}/old/files/coder-job?name=handoff+notes.md`;
  expect(candidate.getByRole("link", { name: "Open handoff notes.md" })).toHaveAttribute(
    "href",
    fileURL,
  );
  expect(candidate.getByRole("link", { name: "Download handoff notes.md" })).toHaveAttribute(
    "href",
    `${fileURL}&download=1`,
  );
  expect(fetchHistory).toHaveBeenCalledWith(
    historyURL,
    expect.objectContaining({ signal: expect.anything() }),
  );
});

it("shows which task produced each file and passes it to the preview", async () => {
  const sha = "3".repeat(40);
  vi.stubGlobal(
    "fetch",
    vi.fn(async () =>
      Response.json([
        {
          id: "revision",
          commit_sha: sha,
          spec_version: 2,
          criteria: "",
          current: true,
          checks: [],
          files: [
            { job_id: "coder-job-0123456789", name: "handoff.md", kind: "artifact" },
            { job_id: "tester-job", name: "test.log", kind: "test_log" },
          ],
        },
      ]),
    ),
  );
  const preview = vi.fn();
  render(
    <WorkHistory
      projectID="alpha"
      unitID="export"
      unitTitle="Export"
      view="Files"
      onPreview={preview}
    />,
  );

  const handoff = await screen.findByRole("link", { name: "Open handoff.md" });
  expect(within(handoff).getByText("Coder job coder-job-01")).toHaveAttribute(
    "title",
    "Job coder-job-0123456789",
  );
  expect(
    within(screen.getByRole("link", { name: "Open test.log" })).getByText("Tester job tester-job"),
  ).toBeVisible();

  fireEvent.click(handoff);
  expect(preview).toHaveBeenCalledWith({
    url: "/api/projects/alpha/units/export/history/revision/files/coder-job-0123456789?name=handoff.md",
    name: "handoff.md",
    unitTitle: "Export",
    commitSHA: sha,
    specVersion: 2,
    origin: "Coder job coder-job-01",
  });
});
