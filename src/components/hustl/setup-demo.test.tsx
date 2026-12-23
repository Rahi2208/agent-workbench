import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { SetupDemo } from "./setup-demo";

it("checks workspace and account readiness before starting each demo project", () => {
  render(<SetupDemo />);
  const start = screen.getByRole("button", { name: "Start demo" });
  const project = screen.getByLabelText("Project");
  const team = screen.getByLabelText("Dev Team");

  expect(screen.getByText("/demo/hustl-pilot")).toBeVisible();
  expect(start).toBeDisabled();
  fireEvent.click(screen.getByRole("button", { name: "Connect in demo" }));
  expect(start).toBeEnabled();

  fireEvent.change(project, { target: { value: "queue" } });
  expect(screen.getByText("Repository path unavailable.")).toBeVisible();
  expect(start).toBeDisabled();
  fireEvent.click(screen.getByRole("button", { name: "Repair demo workspace" }));
  expect(start).toBeEnabled();
  fireEvent.click(start);
  expect(screen.getByText("Demo started.")).toBeVisible();
  expect(start).toBeDisabled();

  fireEvent.change(project, { target: { value: "pilot" } });
  expect(team).toHaveValue("hosted");
  expect(start).toBeEnabled();
});

it("allows a ready local fixture to start without a Hustl AI account", () => {
  render(<SetupDemo />);
  fireEvent.change(screen.getByLabelText("Dev Team"), { target: { value: "local" } });
  fireEvent.click(screen.getByRole("button", { name: "Start demo" }));
  expect(screen.getByText("Demo started.")).toBeVisible();
});
