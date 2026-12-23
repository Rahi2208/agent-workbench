import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { ProjectPlanPanel } from "./project-plan";
import type { ProjectPlan } from "./project-plan-schema";

afterEach(() => {
  vi.unstubAllGlobals();
});

it("opens Architecture first, then saves a versioned decision using /fix", async () => {
  const snapshot: ProjectPlan = {
    points: [
      { id: "architecture", label: "Architecture", required: true, value: "", version: 0 },
      { id: "idea", label: "Fiksasi ide", required: true, value: "", version: 0 },
      { id: "stack", label: "List stack", required: true, value: "", version: 0 },
      { id: "name", label: "Nama", required: false, value: "", version: 0 },
      { id: "design", label: "Design", required: false, value: "", version: 0 },
    ],
    revision: 0,
    build_ready: false,
    decisions_complete: false,
  };
  const change = vi.fn(async () =>
    Response.json({
      ...snapshot,
      revision: 1,
      points: snapshot.points.map((point) =>
        point.id === "architecture" ? { ...point, value: "Go runner", version: 1 } : point,
      ),
    }),
  );
  vi.stubGlobal("fetch", change);
  render(<ProjectPlanPanel projectID="pilot one" snapshot={snapshot} studio />);
  expect(screen.getByRole("button", { name: "Set Fiksasi ide" })).toBeDisabled();
  fireEvent.click(screen.getByRole("button", { name: "Set Architecture" }));
  fireEvent.change(screen.getByLabelText("Decision for Architecture"), {
    target: { value: "Go runner" },
  });
  fireEvent.click(screen.getByRole("button", { name: "/fix" }));
  expect(await screen.findByText("Go runner", { selector: "p" })).toBeVisible();
  expect(screen.getByRole("button", { name: "Set Fiksasi ide" })).toBeEnabled();
  expect(change).toHaveBeenCalledWith(
    "/api/projects/pilot%20one/plan/fix",
    expect.objectContaining({
      method: "POST",
      body: JSON.stringify({ item: "architecture", value: "Go runner", expected_version: 0 }),
    }),
  );
});
