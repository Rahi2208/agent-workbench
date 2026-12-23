import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { UnitPauseControls } from "./unit-pause-controls";

afterEach(() => vi.unstubAllGlobals());

it("waits for the runner to confirm a pause before it reports the unit as stopping or paused", async () => {
  const request = vi.fn(async (url: string, options?: RequestInit) => {
    expect(url).toBe("/api/projects/pilot%20one/units/unit%2F1/pause");
    expect(options).toMatchObject({ method: "POST", headers: { "X-Hustl-Local": "1" } });
    return new Response(null, { status: 204 });
  });
  vi.stubGlobal("fetch", request);
  const { rerender } = render(
    <UnitPauseControls key="active" projectID="pilot one" unitID="unit/1" state={undefined} />,
  );

  fireEvent.click(screen.getByRole("button", { name: "Pause unit" }));
  expect(
    await screen.findByText("Pause requested. Waiting for the runner to confirm."),
  ).toBeVisible();
  expect(screen.getByRole("button", { name: "Pause unit" })).toBeDisabled();
  expect(screen.queryByText(/Stopping|Paused\./)).toBeNull();
  expect(request).toHaveBeenCalledTimes(1);

  rerender(
    <UnitPauseControls key="stopping" projectID="pilot one" unitID="unit/1" state="stopping" />,
  );
  expect(screen.getByText("Stopping. Waiting for active sessions to exit.")).toBeVisible();
  expect(screen.queryByRole("button")).toBeNull();

  rerender(<UnitPauseControls key="paused" projectID="pilot one" unitID="unit/1" state="paused" />);
  expect(screen.getByText("Paused. Resume the unit to release its queued work.")).toBeVisible();
  expect(screen.getByRole("button", { name: "Resume unit" })).toBeEnabled();
});

it("resumes only through the manual action and shows why the runner refused", async () => {
  const request = vi.fn(async (url: string) => {
    expect(url).toBe("/api/projects/pilot/units/report/resume");
    return request.mock.calls.length === 1
      ? new Response("wait for the active session to stop before resuming\n", { status: 409 })
      : new Response(null, { status: 204 });
  });
  vi.stubGlobal("fetch", request);
  render(<UnitPauseControls projectID="pilot" unitID="report" state="paused" />);
  expect(request).not.toHaveBeenCalled();

  fireEvent.click(screen.getByRole("button", { name: "Resume unit" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "wait for the active session to stop before resuming",
  );
  expect(screen.getByRole("button", { name: "Resume unit" })).toBeEnabled();

  fireEvent.click(screen.getByRole("button", { name: "Resume unit" }));
  expect(
    await screen.findByText("Resume requested. Waiting for the runner to confirm."),
  ).toBeVisible();
  expect(screen.queryByText(/^Paused\./)).toBeNull();
  expect(screen.queryByRole("alert")).toBeNull();
});
