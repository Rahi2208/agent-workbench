import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { GitPublication } from "./git-publication";

afterEach(() => vi.unstubAllGlobals());

it("requires approval of the preview before it displays the pushed and merged receipts", async () => {
  const root = "/api/projects/pilot/units/export/git";
  const preview = {
    id: "preview-id",
    candidate_id: "candidate-id",
    commit_sha: "c".repeat(40),
    spec_version: 2,
    remote_url: "git@github.com:fixture/project.git",
    branch: "hustl/export",
    base_branch: "main",
    pushed: false,
  };
  const request = vi.fn(async (url: string, options?: RequestInit) => {
    if (url === root) return Response.json(null);
    if (url === `${root}/preview`) {
      expect(JSON.parse(String(options?.body))).toEqual({
        branch: "hustl/export",
        base_branch: "main",
      });
      return Response.json(preview);
    }
    if (url === `${root}/${preview.id}/push`) {
      expect(JSON.parse(String(options?.body))).toEqual({ approve: true });
      expect(options?.headers).toMatchObject({ "X-Hustl-Local": "1" });
      return Response.json({ ...preview, pushed: true });
    }
    if (url === `${root}/${preview.id}/merge`) {
      return Response.json({ ...preview, pushed: true, merge_sha: "d".repeat(40) });
    }
    throw new Error(`Unexpected URL ${url}`);
  });
  vi.stubGlobal("fetch", request);
  render(<GitPublication projectID="pilot" unitID="export" />);

  const previewButton = screen.getByRole("button", { name: "Preview push" });
  await waitFor(() => expect(previewButton).toBeEnabled());
  expect(screen.queryByRole("button", { name: "Approve and push" })).toBeNull();
  fireEvent.change(screen.getByRole("textbox", { name: "Push branch" }), {
    target: { value: "hustl/export" },
  });
  fireEvent.click(previewButton);

  const approve = await screen.findByRole("button", { name: "Approve and push" });
  expect(screen.getByRole("heading", { name: "Ready to push" })).toBeVisible();
  expect(screen.getByText(preview.remote_url)).toBeVisible();
  expect(screen.getByText(preview.commit_sha)).toBeVisible();
  expect(request).toHaveBeenCalledTimes(2);
  fireEvent.click(approve);
  expect(await screen.findByRole("heading", { name: "Pushed" })).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Check merge" }));
  expect(await screen.findByRole("heading", { name: "Merged" })).toBeVisible();
});
