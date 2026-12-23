import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { LocalWorkflow } from "./local-workflow";

afterEach(() => vi.unstubAllGlobals());

it("previews scoped Coder edits, submits a local commit, and explicitly starts checks", async () => {
  const unit = "/api/projects/p/units/u";
  const sha = "a".repeat(40);
  const request = vi.fn(async (url: string, options?: RequestInit) => {
    if (url === `${unit}/coder/proposal`) {
      return Response.json({ source_sha: sha, edits: [{ path: "report.txt", content: "ready" }] });
    }
    if (url === `${unit}/candidate`) return Response.json({ candidate_id: "c" });
    if (url === `${unit}/candidates/c/checks`) return new Response(null, { status: 204 });
    throw new Error(`Unexpected URL ${url} ${options?.method}`);
  });
  vi.stubGlobal("fetch", request);

  const { rerender } = render(
    <LocalWorkflow
      projectID="p"
      unitID="u"
      specVersion={2}
      candidateID={undefined}
      canSubmit
      canCheck={false}
    />,
  );
  fireEvent.click(screen.getByText("Ask Coder for edits"));
  fireEvent.change(screen.getByLabelText("Files to share with Hustl AI Coder"), {
    target: { value: "report.txt" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Get proposal" }));
  expect(await screen.findByDisplayValue("ready")).toBeVisible();
  expect(request.mock.calls).toHaveLength(1);
  expect(JSON.parse(String(request.mock.calls[0]?.[1]?.body))).toMatchObject({
    source_paths: ["report.txt"],
    spec_version: 2,
  });

  fireEvent.change(screen.getByLabelText("Candidate commit SHA"), { target: { value: sha } });
  fireEvent.click(screen.getByRole("button", { name: "Submit local commit" }));
  await waitFor(() => expect(request.mock.calls).toHaveLength(2));
  expect(JSON.parse(String(request.mock.calls[1]?.[1]?.body))).toMatchObject({
    commit_sha: sha,
    spec_version: 2,
  });

  rerender(
    <LocalWorkflow
      projectID="p"
      unitID="u"
      specVersion={2}
      candidateID="c"
      canSubmit={false}
      canCheck
    />,
  );
  expect(request.mock.calls).toHaveLength(2);
  fireEvent.change(screen.getByLabelText("Review base commit SHA"), { target: { value: sha } });
  fireEvent.change(screen.getByLabelText("Paths to share with Hustl AI Reviewer"), {
    target: { value: "report.txt" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Run tests and review" }));
  await waitFor(() => expect(request.mock.calls).toHaveLength(3));
  expect(request.mock.calls[2]?.[0]).toBe(`${unit}/candidates/c/checks`);
  expect(JSON.parse(String(request.mock.calls[2]?.[1]?.body))).toEqual({
    base_sha: sha,
    review_paths: ["report.txt"],
  });
});
