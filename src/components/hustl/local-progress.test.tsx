import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { LocalProgress } from "./local-progress";

class ProgressStream extends EventTarget {
  static CLOSED = 2;
  readyState = 1;
  onerror?: () => void;
  close = vi.fn();

  constructor(readonly url: string) {
    super();
    streams.push(this);
  }

  update(data: unknown) {
    this.dispatchEvent(new MessageEvent("snapshot", { data: JSON.stringify(data) }));
  }
}

const streams: ProgressStream[] = [];
const firstProject = { id: "demo 1", repo_path: "/fixture/one" };
const secondProject = { id: "demo 2", repo_path: "/fixture/two" };

afterEach(() => {
  vi.unstubAllGlobals();
  streams.length = 0;
});

it("opens the offline sample without requiring workspace or account setup", async () => {
  const url = "/api/projects/demo%201";
  const fetchDemo = vi.fn(async (path: string) => {
    if (path === "/api/projects") return Response.json([firstProject]);
    if (path === url) {
      return Response.json({
        project: firstProject,
        units: [{ id: "Sample report", status: "done", spec_version: 1, candidate_id: "sample" }],
      });
    }
    if (path === `${url}/units/Sample%20report/history`) {
      return Response.json([
        {
          id: "sample",
          commit_sha: "1".repeat(40),
          spec_version: 1,
          criteria: "The report is ready.",
          current: true,
          checks: [],
          files: [],
        },
      ]);
    }
    throw new Error(`Unexpected offline demo URL ${path}`);
  });
  vi.stubGlobal("fetch", fetchDemo);
  vi.stubGlobal("EventSource", ProgressStream);

  render(<LocalProgress demo />);
  expect(await screen.findByRole("heading", { name: "Sample report" })).toBeVisible();
  expect(screen.queryByRole("button", { name: "Check Hustl AI" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Open repository" })).toBeNull();
  fireEvent.click(screen.getByText("Work History"));
  expect(await screen.findByText(/Spec 1 · Current/)).toBeVisible();
  expect(fetchDemo.mock.calls.map(([path]) => path)).toEqual([
    "/api/projects",
    url,
    `${url}/units/Sample%20report/history`,
  ]);
});

it("searches only the open workspace and jumps to matching workflow messages", async () => {
  const navigation = document.createElement("div");
  const workspaceTools = document.createElement("div");
  document.body.append(navigation, workspaceTools);
  const url = "/api/projects/demo%201";
  const request = vi.fn(async (path: string) => {
    if (path === "/api/projects") return Response.json([firstProject]);
    if (path === url) {
      return Response.json({
        project: firstProject,
        spec_version: 1,
        units: [{ id: "Export", status: "done", spec_version: 1 }],
        activity: [
          {
            job_id: "job / first",
            unit_id: "Export",
            role: "tester",
            kind: "handoff",
            outcome: "failed",
          },
        ],
      });
    }
    if (path === `${url}/files?q=TEST.LOG`) {
      return Response.json({
        files: [
          {
            name: "test.log",
            kind: "test_log",
            unit_id: "Export",
            candidate_id: "old revision",
            job_id: "job / first",
            commit_sha: "1".repeat(40),
            spec_version: 1,
          },
        ],
        more: false,
      });
    }
    if (path === `${url}/files?q=failed`) return Response.json({ files: [], more: false });
    throw new Error(`Unexpected URL ${path}`);
  });
  vi.stubGlobal("fetch", request);
  const show = vi.fn(function (this: HTMLDialogElement) {
    this.open = true;
  });
  const close = vi.fn(function (this: HTMLDialogElement) {
    this.open = false;
    this.dispatchEvent(new Event("close"));
  });

  try {
    render(<LocalProgress demo studio navigation={navigation} workspaceTools={workspaceTools} />);
    const trigger = await screen.findByRole("button", { name: "Search workspace" });
    const dialog = workspaceTools.querySelector("dialog")!;
    dialog.showModal = show;
    dialog.close = close;
    expect(request.mock.calls.map(([path]) => path)).toEqual(["/api/projects", url]);
    fireEvent.click(within(navigation).getByRole("button", { name: "Plan" }));
    fireEvent.click(trigger);
    const input = screen.getByRole("searchbox");
    expect(input).toHaveFocus();
    fireEvent.change(input, { target: { value: "TEST.LOG" } });
    expect(await screen.findByRole("link", { name: /test\.log.*Export/ })).toHaveAttribute(
      "href",
      `${url}/units/Export/history/old%20revision/files/job%20%2F%20first?name=test.log`,
    );
    fireEvent.change(input, { target: { value: "failed" } });
    fireEvent.click(screen.getByRole("button", { name: /Tester.*Export · tests failed/ }));
    const message = within(screen.getByRole("log", { name: "Workflow activity" })).getByRole(
      "article",
    );
    await waitFor(() => expect(message).toHaveFocus());
    expect(dialog).not.toHaveAttribute("open");
    expect(within(navigation).getByRole("button", { name: "Chat" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  } finally {
    navigation.remove();
    workspaceTools.remove();
  }
});

it("shows recorded agent messages and navigates to the offline sample files", async () => {
  const url = "/api/projects/demo%201";
  const start = Date.UTC(2026, 11, 23, 10);
  const navigation = document.createElement("div");
  document.body.appendChild(navigation);
  vi.stubGlobal("EventSource", ProgressStream);
  vi.stubGlobal(
    "fetch",
    vi.fn(async (path: string) => {
      if (path === "/api/projects") return Response.json([firstProject]);
      if (path === url) {
        return Response.json({
          project: firstProject,
          spec_version: 1,
          units: [{ id: "Report", status: "done", spec_version: 1, candidate_id: "sample" }],
          spec_changes: [
            {
              id: "report-update",
              unit_id: "Report",
              body: "Clarify the final report format.",
              base_version: 1,
              drafted_at: start + 2000,
            },
          ],
          activity: [
            {
              job_id: "check-2",
              unit_id: "Report",
              role: "tester",
              kind: "handoff",
              outcome: "passed",
              occurred_at: start + 3000,
              attachment: {
                candidate_id: "sample",
                commit_sha: "1".repeat(40),
                spec_version: 1,
                files: [{ job_id: "check-2", name: "test.log", kind: "test_log" }],
              },
            },
            {
              job_id: "check-1",
              unit_id: "Report",
              role: "tester",
              kind: "handoff",
              outcome: "failed",
              occurred_at: start + 1000,
              attachment: {
                candidate_id: "first-candidate",
                commit_sha: "2".repeat(40),
                spec_version: 1,
                files: [{ job_id: "check-1", name: "test.log", kind: "test_log" }],
              },
            },
            {
              job_id: "check-2",
              unit_id: "Report",
              role: "tester",
              kind: "checkpoint",
              outcome: "handoff",
            },
          ],
        });
      }
      if (path === `${url}/units/Report/history`) {
        return Response.json([
          {
            id: "sample",
            commit_sha: "1".repeat(40),
            spec_version: 1,
            criteria: "",
            current: true,
            checks: [
              {
                job_id: "check-2",
                role: "tester",
                outcome: "passed",
                detail: "Report is ready.",
                late_session: "",
              },
            ],
            files: [{ job_id: "check-2", name: "test.log", kind: "test_log" }],
          },
          {
            id: "first-candidate",
            commit_sha: "2".repeat(40),
            spec_version: 1,
            criteria: "",
            current: false,
            checks: [
              {
                job_id: "check-1",
                role: "tester",
                outcome: "failed",
                detail: "Report still says draft.",
                late_session: "",
              },
            ],
            files: [{ job_id: "check-1", name: "test.log", kind: "test_log" }],
          },
        ]);
      }
      throw new Error(`Unexpected offline URL ${path}`);
    }),
  );

  try {
    render(<LocalProgress demo studio navigation={navigation} />);
    const activity = await screen.findByRole("log", { name: "Workflow activity" });
    const passed = within(activity).getByText("Report · tests passed").closest("article")!;
    const failed = within(activity).getByText("Report · tests failed").closest("article")!;
    const checkpoint = within(activity)
      .getByText("Report · checkpoint saved before handoff")
      .closest("article")!;
    const proposal = within(activity)
      .getByText("Clarify the final report format.")
      .closest("article")!;
    expect(within(activity).getAllByRole("article")).toEqual([
      checkpoint,
      failed,
      proposal,
      passed,
    ]);
    expect(within(activity).getByText("Earlier messages · time unavailable")).toBeVisible();
    expect(checkpoint.querySelector("time")).toBeNull();
    expect(failed.querySelector("time")).toHaveAttribute(
      "datetime",
      new Date(start + 1000).toISOString(),
    );
    expect(proposal.querySelector("time")).toHaveAttribute(
      "datetime",
      new Date(start + 2000).toISOString(),
    );
    expect(within(passed).getByRole("heading", { name: "Tester" })).toBeVisible();
    expect(within(passed).getByRole("link", { name: /test\.log/ })).toHaveAttribute(
      "href",
      `${url}/units/Report/history/sample/files/check-2?name=test.log`,
    );
    expect(within(failed).getByRole("link", { name: /test\.log/ })).toHaveAttribute(
      "href",
      `${url}/units/Report/history/first-candidate/files/check-1?name=test.log`,
    );
    expect(within(checkpoint).queryByRole("link", { name: /test\.log/ })).toBeNull();
    expect(screen.queryByRole("button", { name: "Post proposal" })).toBeNull();
    expect(streams).toHaveLength(0);

    fireEvent.click(within(navigation).getByRole("button", { name: "Files" }));
    expect(activity).not.toBeVisible();
    const downloads = await screen.findAllByRole("link", { name: "Download test.log" });
    expect(downloads).toHaveLength(2);
    expect(downloads.map((link) => link.getAttribute("href"))).toEqual([
      `${url}/units/Report/history/sample/files/check-2?name=test.log&download=1`,
      `${url}/units/Report/history/first-candidate/files/check-1?name=test.log&download=1`,
    ]);
    for (const link of downloads) expect(link).toBeVisible();
    expect(screen.getByText("Tester job check-1")).toHaveAttribute("title", "Job check-1");

    fireEvent.click(within(navigation).getByRole("button", { name: "Plan" }));
    fireEvent.click(screen.getByRole("button", { name: "Open Work History for Report" }));
    expect(within(navigation).getByRole("button", { name: "History" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    const history = screen.getByRole("region", { name: "History" });
    await waitFor(() =>
      expect(within(history).getByRole("heading", { name: "Report" }).parentElement).toHaveFocus(),
    );
    const previous = await within(history).findByText("222222222222");
    fireEvent.click(previous);
    const candidate = within(previous.closest("details")!);
    expect(candidate.getByText("Report still says draft.")).toBeVisible();
    expect(candidate.getByRole("link", { name: "Open test.log" })).toHaveAttribute(
      "href",
      `${url}/units/Report/history/first-candidate/files/check-1?name=test.log`,
    );
    fireEvent.click(within(navigation).getByRole("button", { name: "Chat" }));
    expect(activity).toBeVisible();
  } finally {
    navigation.remove();
  }
});

it("updates Plan and the open agent profile from runner snapshots", async () => {
  const unit = {
    id: "report / export",
    status: "checking",
    tester_status: "running",
    spec_version: 1,
    plan: {
      title: "Export report",
      criteria: "Export includes all report rows.",
      waits_for_plan: false,
      waits_for_name: false,
      waits_for_design: false,
      waits_for_units: false,
    },
  };
  const initial = {
    project: firstProject,
    units: [unit, { id: "Set up report", status: "done", spec_version: 1 }],
  };
  const navigation = document.createElement("div");
  document.body.appendChild(navigation);
  vi.stubGlobal("EventSource", ProgressStream);
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      if (url === "/api/projects") return Response.json([firstProject]);
      if (url === "/api/projects/demo%201") return Response.json(initial);
      if (url.endsWith("/workspace"))
        return Response.json({ ready: true, message: "Repository ready" });
      throw new Error(`Unexpected URL ${url}`);
    }),
  );

  try {
    render(<LocalProgress studio navigation={navigation} />);
    fireEvent.click(await screen.findByRole("button", { name: /one \/fixture\/one/ }));
    const plan = await within(navigation).findByRole("button", { name: "Plan" });
    fireEvent.click(plan);
    const progress = await screen.findByRole("progressbar", { name: "Completed units" });
    expect(progress).toHaveAttribute("value", "1");
    expect(progress).toHaveAttribute("max", "2");
    const unitLink = screen.getByRole("link", { name: "Export report Checking" });
    fireEvent.click(unitLink);
    const details = screen.getByRole("region", { name: "Unit Export report" });
    expect(details).toHaveFocus();
    expect(unitLink).toHaveAttribute("href", `#${encodeURIComponent(details.id)}`);
    expect(details).toHaveTextContent(unit.plan.criteria);

    const [stream] = streams;
    if (!stream) throw new Error("Expected a progress stream");
    act(() => stream.update(initial));
    const tester = screen.getByRole("button", { name: "Open Tester profile" });
    expect(tester).toHaveAttribute("aria-description", "Working");
    const dialog = document.querySelector<HTMLDialogElement>(".hs-agent-dialog")!;
    dialog.showModal = () => {
      dialog.open = true;
    };
    dialog.close = () => {
      dialog.open = false;
      dialog.dispatchEvent(new Event("close"));
    };
    fireEvent.click(tester);
    const profile = await screen.findByRole("dialog", { name: "Tester profile" });
    expect(within(profile).getByRole("button", { name: "Export report Running" })).toBeVisible();
    act(() =>
      stream.update({
        ...initial,
        units: [{ ...unit, status: "done", tester_status: "passed" }, initial.units[1]],
      }),
    );
    expect(tester).not.toHaveAttribute("aria-description");
    fireEvent.click(within(profile).getByRole("button", { name: "Export report Passed" }));
    await waitFor(() => expect(details).toHaveFocus());
    expect(profile).not.toHaveAttribute("open");
    expect(progress).toHaveAttribute("value", "2");
    expect(screen.getByRole("link", { name: "Export report Done" })).toBeVisible();

    fireEvent.click(screen.getByRole("button", { name: "Open agent library" }));
    const library = await screen.findByRole("dialog", { name: "Agent library" });
    const cards = within(within(library).getByRole("list", { name: "V6 avatars" }));
    expect(cards.getAllByRole("button")).toHaveLength(16);
    const designer = cards.getByRole("button", { name: "Designer V6 preview" });
    fireEvent.click(designer);
    const preview = screen.getByRole("dialog", { name: "Designer profile" });
    expect(within(preview).getByText("V6 avatar preview")).toBeVisible();
    expect(within(preview).queryByRole("region", { name: "Unit jobs" })).toBeNull();
    fireEvent.click(within(preview).getByRole("button", { name: "Back to agent library" }));
    const restoredLibrary = screen.getByRole("dialog", { name: "Agent library" });
    await waitFor(() =>
      expect(
        within(restoredLibrary).getByRole("button", { name: "Designer V6 preview" }),
      ).toHaveFocus(),
    );
    fireEvent.click(within(restoredLibrary).getByRole("button", { name: "Tester On team" }));
    expect(
      within(screen.getByRole("dialog", { name: "Tester profile" })).getByText("Passed"),
    ).toBeVisible();
  } finally {
    navigation.remove();
  }
});

it("lists registered checkouts with their progress before opening a workspace", async () => {
  const otherCheckout = { ...secondProject, repo_path: "/another/one" };
  vi.stubGlobal("EventSource", ProgressStream);
  const request = vi.fn(async (url: string) => {
    if (url === "/api/projects") {
      return Response.json([
        { ...firstProject, unit_count: 4, done_count: 3 },
        { ...otherCheckout, unit_count: 0, done_count: 0 },
      ]);
    }
    if (url === "/api/projects/demo%202")
      return Response.json({ project: otherCheckout, units: [] });
    if (url.endsWith("/workspace"))
      return Response.json({ ready: true, message: "Repository ready" });
    throw new Error(`Unexpected URL ${url}`);
  });
  vi.stubGlobal("fetch", request);

  render(<LocalProgress studio />);
  expect(await screen.findByRole("heading", { name: "My projects" })).toBeVisible();
  expect(screen.getByRole("button", { name: /\/fixture\/one.*3 of 4 units done/ })).toBeVisible();
  expect(request).toHaveBeenCalledTimes(1);
  expect(streams).toHaveLength(0);

  fireEvent.click(screen.getByRole("button", { name: /\/another\/one.*No planned units/ }));
  expect(await screen.findByText("Repository ready")).toBeVisible();
  expect(screen.queryByRole("heading", { name: "My projects" })).toBeNull();
  expect(streams.map(({ url }) => url)).toEqual(["/api/projects/demo%202/events"]);
});

it("runs Chat shortcuts without posting proposals or losing a draft", async () => {
  const url = "/api/projects/demo%201";
  const navigation = document.createElement("div");
  document.body.appendChild(navigation);
  vi.stubGlobal("EventSource", ProgressStream);
  const request = vi.fn(async (path: string, options?: RequestInit) => {
    if (options?.method === "POST") throw new Error("Navigation must not submit a proposal");
    if (path === "/api/projects") return Response.json([firstProject]);
    if (path === url)
      return Response.json({
        project: firstProject,
        spec_version: 1,
        plan: {
          points: [
            { id: "architecture", label: "Architecture", required: true, version: 0, value: "" },
          ],
          revision: 0,
          build_ready: false,
          decisions_complete: false,
        },
        units: [{ id: "Report", spec_version: 1, status: "pending" }],
      });
    if (path === `${url}/workspace`)
      return Response.json({ ready: true, message: "Repository ready" });
    if (path === `${url}/units/Report/history`) return Response.json([]);
    throw new Error(`Unexpected URL ${path}`);
  });
  vi.stubGlobal("fetch", request);

  try {
    render(<LocalProgress studio navigation={navigation} />);
    fireEvent.click(await screen.findByRole("button", { name: /one \/fixture\/one/ }));
    const proposal = await screen.findByLabelText("Proposed spec change");
    fireEvent.change(proposal, { target: { value: "/" } });
    const commandFilter = screen.getByRole("textbox", { name: "Filter commands" });
    expect(commandFilter).toHaveFocus();
    fireEvent.change(commandFilter, { target: { value: "/his" } });
    fireEvent.keyDown(commandFilter, { key: "ArrowDown" });
    const historyCommand = screen.getByRole("button", { name: "/history Open candidate history" });
    expect(historyCommand).toHaveFocus();
    fireEvent.keyDown(historyCommand, { key: "ArrowUp" });
    expect(commandFilter).toHaveFocus();
    fireEvent.keyDown(commandFilter, { key: "Enter" });
    const history = await screen.findByRole("region", { name: "History" });
    await waitFor(() => expect(history).toHaveFocus());
    fireEvent.click(within(navigation).getByRole("button", { name: "Chat" }));
    expect(proposal).toHaveValue("");

    fireEvent.change(proposal, { target: { value: "Limit the report to active accounts." } });
    fireEvent.change(screen.getByLabelText("Affected units"), { target: { value: "unit:Report" } });
    fireEvent.click(screen.getByRole("button", { name: "Chat commands" }));
    fireEvent.click(screen.getByRole("button", { name: "/fix Open Initial Plan decisions" }));
    const plan = await screen.findByRole("region", { name: "Local Initial Plan" });
    await waitFor(() => expect(plan).toHaveFocus());
    expect(within(plan).getByRole("button", { name: "Set Architecture" })).toBeVisible();
    fireEvent.click(within(navigation).getByRole("button", { name: "Chat" }));
    expect(proposal).toHaveValue("Limit the report to active accounts.");
    expect(screen.getByLabelText("Affected units")).toHaveValue("unit:Report");
    expect(request.mock.calls.some(([, options]) => options?.method === "POST")).toBe(false);
  } finally {
    navigation.remove();
  }
});

it("links new decisions, recovery and access notices without notifying for routine activity", async () => {
  class DesktopNotification {
    static permission = "default";
    static requestPermission = vi.fn(async () => "granted");
    onclick: (() => void) | null = null;
    close = vi.fn();
    constructor(readonly title: string) {
      desktop.push(this);
    }
  }
  const desktop: DesktopNotification[] = [];
  const focusWindow = vi.spyOn(window, "focus").mockImplementation(() => {});
  const unit = { id: "export", status: "checking", spec_version: 1 };
  const initial = { project: firstProject, spec_version: 1, units: [unit] };
  vi.stubGlobal("Notification", DesktopNotification);
  vi.stubGlobal("EventSource", ProgressStream);
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      if (url === "/api/projects") return Response.json([firstProject]);
      if (url === "/api/projects/demo%201") return Response.json(initial);
      if (url.endsWith("/workspace")) return Response.json({ ready: true, message: "Ready" });
      if (url === "/api/account") {
        return Response.json({ code: "access_denied", message: "Account needs access." });
      }
      throw new Error(`Unexpected URL ${url}`);
    }),
  );

  try {
    render(<LocalProgress />);
    fireEvent.click(await screen.findByRole("button", { name: "Enable desktop notifications" }));
    await waitFor(() => expect(DesktopNotification.requestPermission).toHaveBeenCalledOnce());
    await waitFor(() => {
      expect(screen.queryByRole("button", { name: "Enable desktop notifications" })).toBeNull();
    });
    const [stream] = streams;
    if (!stream) throw new Error("Expected a progress stream");

    const routine = {
      ...initial,
      activity: [
        {
          job_id: "coder",
          unit_id: "export",
          role: "coder",
          kind: "handoff",
          outcome: "candidate",
        },
        {
          job_id: "tester",
          unit_id: "export",
          role: "tester",
          kind: "checkpoint",
          outcome: "test_running",
        },
      ],
    };
    act(() => stream.update(routine));
    const chat = within(screen.getByRole("log", { name: "Workflow activity" }));
    expect(chat.getByText("export · Coder · candidate submitted")).toBeVisible();
    expect(chat.getByText("export · Tester · test checkpoint saved")).toBeVisible();
    expect(desktop).toHaveLength(0);

    const needsAttention = {
      ...routine,
      units: [
        {
          ...unit,
          decision: { id: "candidate-a", criteria: "Choose an export format." },
          recovery: [
            {
              job_id: "tester",
              role: "tester",
              reason: "disconnected",
              attempt: 0,
              can_retry: true,
            },
          ],
        },
      ],
    };
    act(() => stream.update(needsAttention));
    expect(desktop.map(({ title }) => title)).toEqual([
      "Hustl needs a decision",
      "Hustl session needs attention",
    ]);
    act(() => stream.update(needsAttention));
    expect(desktop).toHaveLength(2);
    fireEvent.click(screen.getByRole("link", { name: "Decision needed for export" }));
    expect(screen.getByRole("form", { name: "Acceptance criteria decision" })).toHaveFocus();
    desktop[1]?.onclick?.();
    expect(document.getElementById("job-recovery-tester-0")).toHaveFocus();
    expect(focusWindow).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByRole("button", { name: "Check Hustl AI" }));
    fireEvent.click(await screen.findByRole("link", { name: "Review Hustl AI setup" }));
    expect(document.getElementById("hustl-account-access")).toHaveFocus();
    await waitFor(() => expect(desktop[2]?.title).toBe("Hustl setup needs attention"));

    act(() => stream.update(routine));
    expect(screen.queryByRole("link", { name: "Decision needed for export" })).toBeNull();
    expect(desktop[0]?.close).toHaveBeenCalledOnce();
  } finally {
    focusWindow.mockRestore();
  }
});

it("retains the last snapshot while reconnecting and discards updates after switching projects", async () => {
  const unit = { id: "U06", status: "build", spec_version: 1 };
  const initial = {
    project: firstProject,
    units: [unit],
  };
  vi.stubGlobal("EventSource", ProgressStream);
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      if (url.endsWith("/workspace")) {
        return Response.json({ ready: true, message: "Repository ready" });
      }
      if (url === "/api/projects") return Response.json([firstProject, secondProject]);
      if (url === "/api/projects/demo%201") return Response.json(initial);
      if (url === "/api/projects/demo%202")
        return Response.json({ project: secondProject, units: [] });
      throw new Error(`Unexpected URL ${url}`);
    }),
  );

  const view = render(<LocalProgress />);
  expect(await screen.findByText("build")).toBeVisible();
  const [first] = streams;
  if (!first) throw new Error("Expected first progress stream");
  expect(first.url).toBe("/api/projects/demo%201/events");
  act(() => first.onerror?.());
  expect(screen.getByText(/Reconnecting/)).toBeVisible();
  expect(screen.getByText("build")).toBeVisible();

  const updated = { ...initial, units: [{ ...unit, status: "Done" }] };
  act(() => first.update(updated));
  expect(screen.getByText("Live updates connected")).toBeVisible();
  expect(screen.getByText("Done")).toBeVisible();

  fireEvent.change(screen.getByLabelText("Project"), { target: { value: secondProject.id } });
  expect(await screen.findByText("No units in this project.")).toBeVisible();
  expect(first.close).toHaveBeenCalledOnce();
  act(() => first.update(updated));
  expect(screen.queryByText("Done")).toBeNull();
  await waitFor(() => expect(streams[1]?.url).toBe("/api/projects/demo%202/events"));
  const [, second] = streams;
  if (!second) throw new Error("Expected second progress stream");

  view.unmount();
  expect(second.close).toHaveBeenCalledOnce();
});

it("opens and selects a local checkout after showing actionable validation", async () => {
  vi.stubGlobal("EventSource", ProgressStream);
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, options?: RequestInit) => {
      if (url === "/api/projects" && options?.method === "POST") {
        expect(options.headers).toHaveProperty("X-Hustl-Local", "1");
        const input = JSON.parse(String(options.body));
        if (input.repo_path !== secondProject.repo_path) {
          return new Response("choose the root folder of the Git checkout", { status: 422 });
        }
        return Response.json(secondProject);
      }
      if (url === "/api/projects") return Response.json([]);
      if (url === "/api/projects/demo%202")
        return Response.json({ project: secondProject, units: [] });
      if (url === "/api/projects/demo%202/workspace") {
        return Response.json({ ready: true, message: "Repository ready" });
      }
      throw new Error(`Unexpected URL ${url}`);
    }),
  );

  render(<LocalProgress />);
  const path = await screen.findByLabelText("Local Git checkout path");
  const open = screen.getByRole("button", { name: "Open repository" });
  fireEvent.change(path, { target: { value: "/fixture/two/subfolder" } });
  fireEvent.click(open);
  expect(await screen.findByRole("alert")).toHaveTextContent("choose the root folder");
  fireEvent.change(path, { target: { value: secondProject.repo_path } });
  fireEvent.click(open);
  expect(await screen.findByText("Repository ready")).toBeVisible();
  expect(screen.getByLabelText("Project")).toHaveValue(secondProject.id);
  expect(await screen.findByText("No units in this project.")).toBeVisible();
});

it("requires a ready account and workspace before starting a project", async () => {
  const startStatus = { status: "awaiting_initial_plan", mode: "fixture" };
  let quotaExhausted = true;
  const request = vi.fn(async (url: string, options?: RequestInit) => {
    if (url === "/api/projects") return Response.json([firstProject]);
    if (url === "/api/projects/demo%201")
      return Response.json({ project: firstProject, units: [] });
    if (url.endsWith("/workspace"))
      return Response.json({ ready: true, message: "Repository ready" });
    if (url === "/api/account") {
      return quotaExhausted
        ? Response.json({ code: "quota_exceeded", message: "Hustl AI quota is exhausted." })
        : Response.json({
            code: "ready",
            mode: "fixture",
            message: "HTTPS fixture account connected.",
          });
    }
    if (url.endsWith("/start") && options?.method === "POST") {
      expect(options.headers).toHaveProperty("X-Hustl-Local", "1");
      return Response.json(startStatus);
    }
    throw new Error(`Unexpected URL ${url}`);
  });
  vi.stubGlobal("EventSource", ProgressStream);
  vi.stubGlobal("fetch", request);

  render(<LocalProgress />);
  expect(await screen.findByText("Repository ready")).toBeVisible();
  const start = screen.getByRole("button", { name: "Start" });
  const account = screen.getByRole("button", { name: "Check Hustl AI" });
  expect(start).toBeDisabled();
  fireEvent.click(account);
  expect(await screen.findByRole("alert")).toHaveTextContent("quota is exhausted");
  expect(start).toBeDisabled();
  quotaExhausted = false;
  fireEvent.click(account);
  expect(await screen.findByText("HTTPS fixture account connected.")).toBeVisible();
  expect(start).toBeEnabled();
  fireEvent.click(start);
  expect(await screen.findByText("Waiting for Initial Plan · HTTPS fixture")).toBeVisible();
  expect(screen.queryByRole("button", { name: "Start" })).toBeNull();
});

it("links the pending decision to the right card and clears it when the unit resumes", async () => {
  const unit = { id: "export", status: "checking", spec_version: 1 };
  const initial = { project: firstProject, units: [unit] };
  const request = vi.fn(async (url: string, options?: RequestInit) => {
    if (url === "/api/projects") return Response.json([firstProject]);
    if (url === "/api/projects/demo%201") return Response.json(initial);
    if (url.endsWith("/workspace")) return Response.json({ ready: true, message: "Ready" });
    if (url === "/api/projects/demo%201/decisions/candidate-a" && options?.method === "POST") {
      expect(options.headers).toHaveProperty("X-Hustl-Local", "1");
      expect(JSON.parse(String(options.body))).toEqual({
        option: "clarify",
        value: "Require JSON output.",
      });
      return Response.json({ spec_version: 2 });
    }
    throw new Error(`Unexpected URL ${url}`);
  });
  vi.stubGlobal("EventSource", ProgressStream);
  vi.stubGlobal("fetch", request);
  render(<LocalProgress />);
  await screen.findByText("checking");
  const [stream] = streams;
  if (!stream) throw new Error("Expected a progress stream");

  act(() =>
    stream.update({
      ...initial,
      units: [
        {
          ...unit,
          status: "needs_decision",
          decision: {
            id: "candidate-a",
            criteria: "Export the result.",
            tester_detail: "Which format should pass?",
          },
        },
      ],
    }),
  );
  const notification = screen.getByRole("link", { name: "Decision needed for export" });
  const card = screen.getByRole("form", { name: "Acceptance criteria decision" });
  expect(notification).toHaveAttribute("href", `#${card.id}`);
  expect(card).toHaveTextContent("Which format should pass?");
  fireEvent.change(screen.getByLabelText("Clarification"), {
    target: { value: "Require JSON output." },
  });
  fireEvent.click(screen.getByRole("button", { name: "Save decision and resume" }));
  expect(await screen.findByText("Decision saved. Coder revision queued.")).toBeVisible();

  act(() =>
    stream.update({
      ...initial,
      units: [{ ...unit, status: "revising", spec_version: 2, coder_status: "queued" }],
    }),
  );
  expect(screen.queryByRole("link", { name: "Decision needed for export" })).toBeNull();
  expect(screen.queryByRole("form", { name: "Acceptance criteria decision" })).toBeNull();
  expect(screen.getByText("queued")).toBeVisible();
});

it("recovers a disconnected Tester and clears the recovery action on the next snapshot", async () => {
  const unit = { id: "export", status: "checking", spec_version: 1, tester_status: "running" };
  const initial = { project: firstProject, units: [unit] };
  const request = vi.fn(async (url: string, options?: RequestInit) => {
    if (url === "/api/projects") return Response.json([firstProject]);
    if (url === "/api/projects/demo%201") return Response.json(initial);
    if (url.endsWith("/workspace")) return Response.json({ ready: true, message: "Ready" });
    if (url === "/api/projects/demo%201/jobs/tester%20job/recover" && options?.method === "POST") {
      expect(options.headers).toHaveProperty("X-Hustl-Local", "1");
      expect(JSON.parse(String(options.body))).toEqual({ attempt: 0 });
      return new Response(null, { status: 204 });
    }
    throw new Error(`Unexpected URL ${url}`);
  });
  vi.stubGlobal("EventSource", ProgressStream);
  vi.stubGlobal("fetch", request);
  render(<LocalProgress />);
  await screen.findByText("running");
  const [stream] = streams;
  if (!stream) throw new Error("Expected a progress stream");
  act(() =>
    stream.update({
      ...initial,
      units: [
        {
          ...unit,
          recovery: [
            {
              job_id: "tester job",
              role: "tester",
              reason: "disconnected",
              attempt: 0,
              checkpoint: "test_running",
              can_retry: true,
            },
          ],
        },
      ],
    }),
  );

  fireEvent.click(screen.getByRole("button", { name: "Recover Tester session" }));
  expect(await screen.findByText("Queued for a replacement session.")).toBeVisible();
  act(() => stream.update({ ...initial, units: [{ ...unit, tester_status: "queued" }] }));
  expect(screen.queryByRole("button", { name: "Recover Tester session" })).toBeNull();
  expect(screen.getByText("queued")).toBeVisible();
});

it("posts a spec proposal and applies it only after confirmation", async () => {
  const unit = { id: "export", status: "checking", spec_version: 1 };
  const initial = { project: firstProject, spec_version: 1, units: [unit] };
  const proposal = { id: "change-a", unit_id: "export", base_version: 1, body: "Require JSON." };
  const draftURL = "/api/projects/demo%201/spec-changes";
  const applyURL = `${draftURL}/change-a/apply`;
  const request = vi.fn(async (url: string, options?: RequestInit) => {
    if (url === "/api/projects") return Response.json([firstProject]);
    if (url === "/api/projects/demo%201") return Response.json(initial);
    if (url.endsWith("/workspace")) return Response.json({ ready: true, message: "Ready" });
    if (url === draftURL) {
      expect(options?.headers).toHaveProperty("X-Hustl-Local", "1");
      expect(JSON.parse(String(options?.body))).toEqual({
        unit_id: "export",
        base_version: 1,
        body: "Require JSON.",
      });
      return Response.json(proposal);
    }
    if (url === applyURL && options?.method === "POST") {
      expect(options.headers).toHaveProperty("X-Hustl-Local", "1");
      return Response.json({ spec_version: 2 });
    }
    throw new Error(`Unexpected URL ${url}`);
  });
  vi.stubGlobal("EventSource", ProgressStream);
  vi.stubGlobal("fetch", request);
  render(<LocalProgress />);
  const impact = await screen.findByLabelText("Affected units");
  const [stream] = streams;
  if (!stream) throw new Error("Expected a progress stream");

  fireEvent.change(impact, { target: { value: "unit:export" } });
  fireEvent.change(screen.getByLabelText("Proposed spec change"), {
    target: { value: proposal.body },
  });
  fireEvent.click(screen.getByRole("button", { name: "Post proposal" }));
  await waitFor(() => expect(screen.getByLabelText("Proposed spec change")).toHaveValue(""));
  act(() => stream.update({ ...initial, spec_changes: [proposal] }));
  expect(screen.getByText("checking")).toBeVisible();
  expect(screen.queryByText(/Waiting for workspace/)).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Apply change" }));
  expect(request.mock.calls.some(([url]) => url === applyURL)).toBe(false);

  fireEvent.click(screen.getByRole("button", { name: "Confirm change" }));
  expect(await screen.findByText("Applied through spec v2.")).toBeVisible();
  act(() =>
    stream.update({
      ...initial,
      spec_version: 2,
      spec_changes: [
        { ...proposal, applied_version: 2 },
        { ...proposal, id: "stale" },
      ],
      units: [{ ...unit, status: "pending", spec_version: 2, spec_change_held: true }],
    }),
  );
  expect(screen.getByText(/Waiting for workspace/)).toBeVisible();
  expect(screen.getByText(/Spec v1 is out of date/)).toBeVisible();
  expect(screen.queryByRole("button", { name: "Apply change" })).toBeNull();
});
