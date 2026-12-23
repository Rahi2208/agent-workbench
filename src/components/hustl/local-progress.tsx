import {
  CalendarCheck,
  Check,
  ChevronDown,
  ChevronRight,
  FolderOpen,
  History,
  MessageCircle,
  X,
} from "lucide-react";
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { z } from "zod";
import { ArtifactPreview, type Artifact } from "./artifact-preview";
import type { ChatCommand } from "./chat-commands";
import { GitPublication } from "./git-publication";
import { LocalWorkflow } from "./local-workflow";
import { JobRecoveryCard, jobRecoverySchema, recoveryAnchor, roleLabels } from "./job-recovery";
import { PlanUnitForm } from "./plan-unit-form";
import { PlannerKickoffPanel } from "./planner-kickoff";
import { ProjectPlanPanel } from "./project-plan";
import { ProjectNotices, type ProjectNotice } from "./project-notices";
import { plannerKickoffSchema, projectPlanSchema } from "./project-plan-schema";

import {
  SpecChangeChat,
  activityAnchor,
  activitySchema,
  activityText,
  proposalAnchor,
  specChangeSchema,
} from "./spec-change-chat";
import { StudioTeam, type StudioTeamSelection } from "./studio-team";
import type { LeadProfile } from "./studio-lead-profile";
import { decisionAnchor, UnitDecisionCard, unitDecisionSchema } from "./unit-decision";
import { UnitPauseControls } from "./unit-pause-controls";
import { WorkHistory } from "./work-history";
import { WorkspaceSearch, type WorkspaceMatch } from "./workspace-search";

const projectSchema = z.object({ id: z.string(), repo_path: z.string() });
const projectSummarySchema = projectSchema.extend({
  unit_count: z.number().int().nonnegative().optional(),
  done_count: z.number().int().nonnegative().optional(),
});
const projectsSchema = z.array(projectSummarySchema);
const workspaceSchema = z.object({ ready: z.boolean(), message: z.string() });
const accountSchema = z.object({
  code: z.string(),
  mode: z.enum(["fixture", "hosted"]).optional(),
  message: z.string(),
});
const startSchema = z.object({
  status: z.literal("awaiting_initial_plan"),
  mode: z.enum(["fixture", "hosted"]),
});
const progressSchema = z.object({
  project: projectSchema,
  start: startSchema.optional(),
  plan: projectPlanSchema.optional(),
  planner: plannerKickoffSchema.optional(),
  spec_version: z.number().int().optional(),
  spec_changes: z.array(specChangeSchema).optional(),
  closure_ready: z.boolean().optional(),
  activity: z.array(activitySchema).optional(),
  units: z.array(
    z.object({
      id: z.string(),
      pause_state: z.enum(["stopping", "paused"]).optional(),
      spec_change_held: z.boolean().optional(),
      decision: unitDecisionSchema.optional(),
      recovery: z.array(jobRecoverySchema).optional(),
      status: z.string(),
      spec_version: z.number().int(),
      candidate_id: z.string().optional(),
      commit_sha: z.string().optional(),
      coder_status: z.string().optional(),
      tester_status: z.string().optional(),
      reviewer_status: z.string().optional(),
      plan: z
        .object({
          title: z.string(),
          criteria: z.string(),
          waits_for_plan: z.boolean(),
          waits_for_name: z.boolean(),
          waits_for_design: z.boolean(),
          waits_for_units: z.boolean(),
        })
        .optional(),
    }),
  ),
});

type Project = z.infer<typeof projectSchema>;
type ProjectSummary = z.infer<typeof projectSummarySchema>;
export type ProjectProgress = z.infer<typeof progressSchema>;
type ProgressUnit = ProjectProgress["units"][number];
type ProjectStart = z.infer<typeof startSchema>;
const connectionLabels = {
  connecting: "Connecting to live updates…",
  live: "Live updates connected",
  invalid: "Invalid progress update. Showing the last available snapshot.",
  stopped: "Live updates stopped. Showing the last available snapshot.",
  reconnecting: "Live updates disconnected. Reconnecting…",
};
const studioViews = [
  { name: "Chat", icon: MessageCircle },
  { name: "Plan", icon: CalendarCheck },
  { name: "Files", icon: FolderOpen },
  { name: "History", icon: History },
] as const;
type StudioView = (typeof studioViews)[number]["name"];

function repositoryName(path: string) {
  return (
    path
      .split(/[\\/]+/)
      .filter(Boolean)
      .at(-1) ?? path
  );
}

export function LocalProgress({
  demo = false,
  studio = false,
  navigation = null,
  workspaceTools = null,
  lead,
}: {
  demo?: boolean;
  studio?: boolean;
  navigation?: HTMLDivElement | null;
  workspaceTools?: HTMLDivElement | null;
  lead?: LeadProfile | undefined;
} = {}) {
  const [projects, setProjects] = useState<z.infer<typeof projectsSchema>>();
  const [projectID, setProjectID] = useState("");
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [view, setView] = useState<StudioView>("Chat");
  const projectMenu = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    async function loadProjects() {
      try {
        const response = await fetch("/api/projects", { signal: controller.signal });
        if (!response.ok) throw new Error("Project list unavailable");
        const items = projectsSchema.parse(await response.json());
        if (controller.signal.aborted) return;
        setProjects(items);
        setProjectID(studio && !demo ? "" : (items[0]?.id ?? ""));
      } catch {
        if (!controller.signal.aborted) setError(true);
      }
    }
    void loadProjects();
    return () => controller.abort();
  }, [attempt, demo, studio]);

  function selectProject(id: string) {
    setProjectID(id);
    setView("Chat");
    if (projectMenu.current) projectMenu.current.open = false;
  }

  function selectOpenedProject(project: Project) {
    setProjects((items) => {
      const current = items ?? [];
      return current.some(({ id }) => id === project.id) ? current : [...current, project];
    });
    selectProject(project.id);
  }

  const activeProject = projects?.find(({ id }) => id === projectID);
  const projectPicker = projects && projects.length > 0 && !demo && (
    <label className="hs-local-project">
      Project
      <select value={projectID} onChange={(event) => selectProject(event.target.value)}>
        {projects.map((project) => (
          <option key={project.id} value={project.id}>
            {project.repo_path}
          </option>
        ))}
      </select>
    </label>
  );
  const workspaceTitle =
    studio &&
    (demo ? (
      <h1>Offline demo</h1>
    ) : (
      <details ref={projectMenu} className="hs-studio-projects">
        <summary aria-label="Switch project">
          <h1>
            {activeProject ? repositoryName(activeProject.repo_path) : "Workspace"}{" "}
            <ChevronDown aria-hidden="true" />
          </h1>
        </summary>
        <div className="hs-studio-project-menu">
          {projectPicker}
          <a className="hs-action hs-action-secondary" href="/">
            My projects
          </a>
          <OpenLocalRepository onOpen={selectOpenedProject} />
        </div>
      </details>
    ));

  return (
    <section className="hs-pane hs-local-progress" aria-label="Local progress">
      {error ? (
        <>
          <p role="alert">Could not load projects. Check that the local Hustl runner is running.</p>
          <button
            type="button"
            className="hs-action hs-action-secondary"
            onClick={() => {
              setError(false);
              setAttempt((value) => value + 1);
            }}
          >
            Retry
          </button>
        </>
      ) : !projects ? (
        <p role="status">Loading projects…</p>
      ) : studio && !demo && !activeProject ? (
        projects.length ? (
          <StudioProjects
            projects={projects}
            onSelect={selectProject}
            onOpen={selectOpenedProject}
          />
        ) : (
          <StudioWelcome onOpen={selectOpenedProject} />
        )
      ) : (
        <>
          {studio ? (
            <>
              {navigation &&
                createPortal(
                  <nav className="hs-studio-nav" aria-label="Workspace views">
                    {studioViews.map(({ name, icon: Icon }) => (
                      <button
                        key={name}
                        type="button"
                        aria-pressed={view === name}
                        onClick={() => setView(name)}
                      >
                        <Icon size={21} aria-hidden="true" />
                        {name}
                      </button>
                    ))}
                  </nav>,
                  navigation,
                )}
            </>
          ) : (
            !demo && <OpenLocalRepository onOpen={selectOpenedProject} />
          )}
          {projects.length === 0 ? (
            <p role="status">No projects are registered in the local runner.</p>
          ) : (
            <>
              {!studio && projectPicker}
              <ProjectProgressView
                key={projectID}
                projectID={projectID}
                demo={demo}
                view={studio ? view : undefined}
                onSelectView={setView}
                workspaceTools={studio ? workspaceTools : null}
                workspaceTitle={workspaceTitle}
                lead={lead}
              />
            </>
          )}
        </>
      )}
    </section>
  );
}

function StudioWelcome({ onOpen }: { onOpen: (project: Project) => void }) {
  return (
    <div className="hs-studio-welcome">
      <div className="hs-studio-flight">
        <img src="/design/flight.webp" alt="" width={1760} height={887} fetchPriority="high" />
      </div>
      <h1>Welcome to hustl</h1>
      <p>One chat for your ideas, your AI team, and everything you create.</p>
      <StudioOpenRepository onOpen={onOpen} />
      <small>Local workspace · Open an existing Git checkout</small>
    </div>
  );
}

function StudioProjects({
  projects,
  onSelect,
  onOpen,
}: {
  projects: ProjectSummary[];
  onSelect: (id: string) => void;
  onOpen: (project: Project) => void;
}) {
  const sorted = [...projects].sort(
    (a, b) =>
      repositoryName(a.repo_path).localeCompare(repositoryName(b.repo_path)) ||
      a.repo_path.localeCompare(b.repo_path),
  );
  return (
    <div className="hs-studio-collection">
      <div className="hs-collection-heading">
        <h1>My projects</h1>
        <StudioOpenRepository onOpen={onOpen} compact />
      </div>
      <ul className="hs-project-grid">
        {sorted.map(({ id, repo_path, unit_count, done_count }) => (
          <li key={id}>
            <button type="button" className="hs-project-tile" onClick={() => onSelect(id)}>
              <FolderOpen size={25} aria-hidden="true" />
              <strong>{repositoryName(repo_path)}</strong>
              <span className="hs-project-path">{repo_path}</span>
              {unit_count !== undefined && done_count !== undefined && (
                <span className="hs-project-tile-progress">
                  {unit_count > 0 ? (
                    <>
                      <span>
                        {done_count} of {unit_count} units done
                      </span>
                      <progress
                        className="hs-studio-progress"
                        aria-hidden="true"
                        value={done_count}
                        max={unit_count}
                      />
                    </>
                  ) : (
                    <span>No planned units</span>
                  )}
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function StudioOpenRepository({
  onOpen,
  compact = false,
}: {
  onOpen: (project: Project) => void;
  compact?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleID = useId();
  return (
    <>
      <button
        type="button"
        className={compact ? "hs-studio-cta hs-collection-open" : "hs-studio-cta"}
        onClick={() => dialog.current?.showModal()}
      >
        <FolderOpen size={compact ? 19 : 23} aria-hidden="true" />
        Open repository
      </button>
      <dialog ref={dialog} className="hs-studio-dialog" aria-labelledby={titleID}>
        <header>
          <h2 id={titleID}>Open repository</h2>
          <button type="button" aria-label="Close" onClick={() => dialog.current?.close()}>
            <X size={21} />
          </button>
        </header>
        <OpenLocalRepository
          onOpen={(project) => {
            dialog.current?.close();
            onOpen(project);
          }}
        />
      </dialog>
    </>
  );
}

function OpenLocalRepository({ onOpen }: { onOpen: (project: Project) => void }) {
  const [path, setPath] = useState("");
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState("");

  async function open(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!path || opening) return;
    setOpening(true);
    setError("");
    try {
      const response = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Hustl-Local": "1" },
        body: JSON.stringify({ repo_path: path }),
      });
      if (!response.ok) {
        const message =
          response.status === 400 || response.status === 422
            ? (await response.text()).trim()
            : "Could not open the repository. Check the local runner and try again.";
        setError(message);
        return;
      }
      onOpen(projectSchema.parse(await response.json()));
      setPath("");
    } catch {
      setError("Could not open the repository. Check the local runner and try again.");
    } finally {
      setOpening(false);
    }
  }

  return (
    <form className="hs-pane hs-context-card" onSubmit={open}>
      <label className="hs-local-project">
        Local Git checkout path
        <input
          type="text"
          value={path}
          onChange={(event) => setPath(event.target.value)}
          placeholder="/home/me/projects/my-repo"
          autoComplete="off"
          disabled={opening}
          required
        />
      </label>
      <div className="hs-pane-actions">
        <button className="hs-action" disabled={opening || !path}>
          {opening ? "Opening…" : "Open repository"}
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}

function ProjectSetup({
  projectID,
  start,
  planOpen,
  onNotices,
}: {
  projectID: string;
  start: ProjectStart | undefined;
  planOpen: boolean;
  onNotices: (notices: ProjectNotice[]) => void;
}) {
  const [status, setStatus] = useState<z.infer<typeof workspaceSchema>>();
  const [attempt, setAttempt] = useState(0);
  const [account, setAccount] = useState<z.infer<typeof accountSchema>>();
  const [checkingAccount, setCheckingAccount] = useState(false);
  const [starting, setStarting] = useState(false);
  const [confirmed, setConfirmed] = useState<ProjectStart>();
  const [startError, setStartError] = useState("");
  const projectURL = `/api/projects/${encodeURIComponent(projectID)}`;
  const started = start ?? confirmed;

  useEffect(() => {
    const notices: ProjectNotice[] = [];
    if (status?.ready === false) {
      notices.push({
        key: "workspace:access",
        target: "hustl-workspace-access",
        title: "Hustl workspace needs attention",
        label: "Review workspace access",
      });
    }
    if (!started && (startError || (account && account.code !== "ready"))) {
      notices.push({
        key: account && account.code !== "ready" ? `account:${account.code}` : "account:start",
        target: "hustl-account-access",
        title: "Hustl setup needs attention",
        label: "Review Hustl AI setup",
      });
    }
    onNotices(notices);
  }, [account, onNotices, startError, started, status]);

  useEffect(() => {
    const controller = new AbortController();
    async function check() {
      try {
        const response = await fetch(`${projectURL}/workspace`, {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Workspace check unavailable");
        const result = workspaceSchema.parse(await response.json());
        if (!controller.signal.aborted) setStatus(result);
      } catch {
        if (!controller.signal.aborted) {
          setStatus({
            ready: false,
            message: "Workspace check unavailable. Check the local runner.",
          });
        }
      }
    }
    void check();
    return () => controller.abort();
  }, [attempt, projectURL]);

  async function checkAccount() {
    setCheckingAccount(true);
    setStartError("");
    try {
      const response = await fetch("/api/account");
      if (!response.ok) throw new Error("Account check unavailable");
      setAccount(accountSchema.parse(await response.json()));
    } catch {
      setAccount({
        code: "unavailable",
        message: "Account check unavailable. Check the local runner and try again.",
      });
    } finally {
      setCheckingAccount(false);
    }
  }

  async function startProject() {
    setStarting(true);
    setStartError("");
    try {
      const response = await fetch(`${projectURL}/start`, {
        method: "POST",
        headers: { "X-Hustl-Local": "1" },
      });
      if (response.status === 409) {
        setStartError((await response.text()).trim());
        return;
      }
      if (!response.ok) throw new Error("Start unavailable");
      setConfirmed(startSchema.parse(await response.json()));
    } catch {
      setStartError("Could not start the project. Check the local runner and try again.");
    } finally {
      setStarting(false);
    }
  }

  return (
    <>
      <div id="hustl-workspace-access" tabIndex={-1} className="hs-context-card hs-setup-check">
        <div>
          <h3>Workspace</h3>
          <p role={status?.ready === false ? "alert" : "status"}>
            {status?.message ?? "Checking repository…"}
          </p>
        </div>
        <button
          type="button"
          className="hs-action hs-action-secondary"
          disabled={!status || starting}
          onClick={() => {
            setStartError("");
            setStatus(undefined);
            setAttempt((value) => value + 1);
          }}
        >
          Check again
        </button>
      </div>
      <div id="hustl-account-access" tabIndex={-1} className="hs-context-card hs-pane">
        <div className="hs-setup-check">
          <div>
            <h3>Dev Team · Hustl AI</h3>
            {started ? (
              <p role="status">
                {planOpen ? "Initial Plan open" : "Waiting for Initial Plan"}
                {started.mode === "fixture" ? " · HTTPS fixture" : ""}
              </p>
            ) : (
              <p
                role={account && account.code !== "ready" && !checkingAccount ? "alert" : "status"}
              >
                {checkingAccount
                  ? "Checking Hustl AI account…"
                  : (account?.message ?? "Check the Hustl AI account before starting.")}
              </p>
            )}
          </div>
          {!started && (
            <div className="hs-pane-actions">
              <button
                type="button"
                className="hs-action hs-action-secondary"
                disabled={checkingAccount || starting}
                onClick={() => void checkAccount()}
              >
                Check Hustl AI
              </button>
              <button
                type="button"
                className="hs-action"
                disabled={
                  !status?.ready || account?.code !== "ready" || checkingAccount || starting
                }
                onClick={() => void startProject()}
              >
                {starting ? "Starting…" : "Start"}
              </button>
            </div>
          )}
        </div>
        {startError && !started && <p role="alert">{startError}</p>}
      </div>
    </>
  );
}

function ProjectProgressView({
  projectID,
  demo,
  view,
  onSelectView,
  workspaceTools,
  workspaceTitle,
  lead,
}: {
  projectID: string;
  demo: boolean;
  view: StudioView | undefined;
  onSelectView: (view: StudioView) => void;
  workspaceTools: HTMLDivElement | null;
  workspaceTitle: ReactNode;
  lead: LeadProfile | undefined;
}) {
  const [snapshot, setSnapshot] = useState<ProjectProgress>();
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [connection, setConnection] = useState<keyof typeof connectionLabels>("connecting");
  const [setupNotices, setSetupNotices] = useState<ProjectNotice[]>([]);
  const [activeAgent, setActiveAgent] = useState<StudioTeamSelection | null>(null);
  const [artifactPreview, setArtifactPreview] = useState<Artifact | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const url = `/api/projects/${encodeURIComponent(projectID)}`;
    let source: EventSource | undefined;

    function readSnapshot(data: unknown) {
      const result = progressSchema.parse(data);
      if (result.project.id !== projectID) throw new Error("Unexpected project");
      return result;
    }

    async function connect() {
      try {
        const response = await fetch(url, { signal: controller.signal });
        if (response.status === 404) {
          if (!controller.signal.aborted)
            setError("This project is no longer registered in the runner.");
          return;
        }
        if (!response.ok) throw new Error("Project progress unavailable");
        const initial = readSnapshot(await response.json());
        if (controller.signal.aborted) return;
        setSnapshot(initial);
      } catch {
        if (!controller.signal.aborted) setError("Could not load project progress.");
        return;
      }

      if (demo) return;
      source = new EventSource(`${url}/events`);
      source.addEventListener("snapshot", (event: MessageEvent<string>) => {
        if (controller.signal.aborted) return;
        try {
          setSnapshot(readSnapshot(JSON.parse(event.data)));
          setConnection("live");
        } catch {
          setConnection("invalid");
        }
      });
      source.onerror = () => {
        if (!controller.signal.aborted) {
          setConnection(source?.readyState === EventSource.CLOSED ? "stopped" : "reconnecting");
        }
      };
    }

    void connect();
    return () => {
      controller.abort();
      source?.close();
    };
  }, [attempt, demo, projectID]);

  function retry() {
    setError("");
    setConnection("connecting");
    setAttempt((value) => value + 1);
  }

  if (!snapshot) {
    return (
      <>
        {view && <div className="hs-studio-intro">{workspaceTitle}</div>}
        {error ? (
          <>
            <p role="alert">{error}</p>
            <button type="button" className="hs-action hs-action-secondary" onClick={retry}>
              Retry
            </button>
          </>
        ) : (
          <p role="status">Loading project progress…</p>
        )}
      </>
    );
  }

  function showPlan() {
    onSelectView("Plan");
  }

  function jumpTo(view: StudioView, anchor?: string) {
    onSelectView(view);
    if (!anchor) return;
    requestAnimationFrame(() => {
      const target = document.getElementById(anchor);
      target?.focus({ preventScroll: true });
      target?.scrollIntoView?.({ block: "center" });
    });
  }

  function runChatCommand(target: ChatCommand) {
    switch (target) {
      case "Initial Plan":
        jumpTo("Plan", "hustl-initial-plan");
        break;
      case "Plan":
        jumpTo("Plan", "hustl-project-progress");
        break;
      case "Files":
      case "History":
        jumpTo(target, `hustl-workspace-${target.toLowerCase()}`);
        break;
    }
  }

  const chatVisible = (snapshot.spec_version ?? 0) > 0 && snapshot.units.length > 0;
  const notices = [...setupNotices];
  for (const { id, plan, decision, recovery } of snapshot.units) {
    const unit = plan?.title ?? id;
    if (decision) {
      notices.push({
        key: `decision:${projectID}:${decision.id}`,
        target: decisionAnchor(decision.id),
        title: "Hustl needs a decision",
        label: `Decision needed for ${unit}`,
      });
    }
    for (const job of recovery ?? []) {
      const role = roleLabels[job.role];
      const target = recoveryAnchor(job.job_id, job.attempt);
      notices.push({
        key: `recovery:${projectID}:${target}`,
        target,
        title: "Hustl session needs attention",
        label: `${role} session needs attention for ${unit}`,
      });
    }
  }

  return (
    <>
      {view && (
        <div className="hs-studio-intro">
          {workspaceTitle}
          <StudioTeam
            snapshot={snapshot}
            selected={activeAgent}
            onSelect={setActiveAgent}
            onNavigate={jumpTo}
            stale={!demo && connection !== "live"}
            demo={demo}
            planAnchor={planUnitAnchor}
          />
          {demo && <p>Sample workflow with a failed candidate and one successful revision.</p>}
        </div>
      )}
      {workspaceTools &&
        createPortal(
          <ProjectWorkspaceSearch
            snapshot={snapshot}
            chatVisible={chatVisible}
            onSelect={(match) => jumpTo(match.view, match.anchor)}
            onPreview={setArtifactPreview}
          />,
          workspaceTools,
        )}
      {artifactPreview && (
        <ArtifactPreview
          key={artifactPreview.url}
          artifact={artifactPreview}
          onClose={() => setArtifactPreview(null)}
        />
      )}
      {view === "Plan" && snapshot.units.length > 0 && <PlanProgress units={snapshot.units} />}
      {!demo && (
        <>
          <div className="hs-pane" hidden={Boolean(view && view !== "Plan" && snapshot.start)}>
            <p className="hs-context-note">{snapshot.project.repo_path}</p>
            <ProjectSetup
              projectID={projectID}
              start={snapshot.start}
              planOpen={Boolean(snapshot.plan)}
              onNotices={setSetupNotices}
            />
          </div>
          <ProjectNotices notices={notices} onOpenTarget={view ? showPlan : undefined} />
        </>
      )}
      {(!demo || error) && (
        <p className="hs-progress-connection" role="status">
          {error || connectionLabels[connection]}
        </p>
      )}
      {(error || (!demo && connection === "stopped")) && (
        <button type="button" className="hs-action hs-action-secondary" onClick={retry}>
          Retry
        </button>
      )}
      {!demo && snapshot.plan && (
        <div
          className={view ? "hs-pane hs-plan-controls" : "hs-pane"}
          hidden={Boolean(view && view !== "Plan")}
        >
          <PlannerKickoffPanel projectID={projectID} snapshot={snapshot.planner} />
          <ProjectPlanPanel projectID={projectID} snapshot={snapshot.plan} studio={Boolean(view)} />
          {snapshot.closure_ready && <p role="status">Project ready to close</p>}
          <PlanUnitForm
            projectID={projectID}
            prerequisites={snapshot.units.map((unit) => ({
              id: unit.id,
              title: unit.plan?.title ?? unit.id,
            }))}
          />
        </div>
      )}
      {(!demo || view) && chatVisible && (
        <div hidden={Boolean(view && view !== "Chat")} className="hs-chat-view">
          <SpecChangeChat
            projectID={projectID}
            version={snapshot.spec_version ?? 0}
            changes={snapshot.spec_changes ?? []}
            activity={snapshot.activity ?? []}
            units={snapshot.units.map(({ id, plan }) => ({ id, title: plan?.title ?? id }))}
            studio={Boolean(view)}
            readOnly={demo}
            onAgentProfile={view ? setActiveAgent : undefined}
            lead={view ? lead : undefined}
            hasInitialPlan={Boolean(snapshot.plan)}
            onCommand={view ? runChatCommand : undefined}
            onPreview={view ? setArtifactPreview : undefined}
          />
        </div>
      )}
      {view === "Chat" && (!snapshot.units.length || !snapshot.spec_version) && (
        <div className="hs-context-card hs-pane">
          <p>
            {snapshot.plan
              ? "Add a planned unit to start seeing team updates here."
              : "Team updates will appear here after setup."}
          </p>
          {snapshot.plan && (
            <button type="button" className="hs-action hs-action-secondary" onClick={showPlan}>
              Open Plan
            </button>
          )}
        </div>
      )}
      {(view === "Files" || view === "History") && (
        <section
          className="hs-studio-page"
          aria-label={view}
          id={`hustl-workspace-${view.toLowerCase()}`}
          tabIndex={-1}
        >
          {!snapshot.units.length && <p>No units in this project.</p>}
          {snapshot.units.map((unit) => (
            <section
              key={unit.id}
              className="hs-evidence-unit"
              id={view === "History" ? historyUnitAnchor(unit.id) : undefined}
              tabIndex={view === "History" ? -1 : undefined}
            >
              <h3>{unit.plan?.title ?? unit.id}</h3>
              <WorkHistory
                key={view}
                projectID={projectID}
                unitID={unit.id}
                unitTitle={unit.plan?.title ?? unit.id}
                view={view}
                onPreview={setArtifactPreview}
              />
            </section>
          ))}
        </section>
      )}
      <div className="hs-pane" hidden={Boolean(view && view !== "Plan")}>
        {snapshot.units.length === 0 && <p>No units in this project.</p>}
        {snapshot.units.map((unit) => {
          const waiting = [
            unit.plan?.waits_for_plan && "required Initial Plan decisions",
            unit.plan?.waits_for_name && "Nama",
            unit.plan?.waits_for_design && "Design",
            unit.plan?.waits_for_units && "prerequisite units",
          ].filter(Boolean);
          const title = unit.plan?.title ?? unit.id;
          return (
            <section
              key={unit.id}
              id={view ? planUnitAnchor(unit.id) : undefined}
              tabIndex={view ? -1 : undefined}
              className="hs-context-card"
              aria-label={`Unit ${title}`}
            >
              <h3>{title}</h3>
              {!demo && (unit.status !== "done" || unit.pause_state) && (
                <UnitPauseControls
                  key={unit.pause_state ?? "active"}
                  projectID={projectID}
                  unitID={unit.id}
                  state={unit.pause_state}
                />
              )}
              {unit.plan && <p className="hs-plan-decision">{unit.plan.criteria}</p>}
              {unit.spec_change_held && (
                <p role="status">
                  Spec change applied. Waiting for workspace, access, and prerequisites.
                </p>
              )}
              {waiting.length > 0 && <p>Waiting for {waiting.join(", ")}.</p>}
              <dl>
                <div>
                  <dt>Status</dt>
                  <dd>{unit.status}</dd>
                </div>
                <div>
                  <dt>Spec version</dt>
                  <dd>{unit.spec_version}</dd>
                </div>
                {unit.candidate_id && (
                  <div>
                    <dt>Candidate</dt>
                    <dd>{unit.candidate_id}</dd>
                  </div>
                )}
                {unit.commit_sha && (
                  <div>
                    <dt>Commit</dt>
                    <dd>
                      <code>{unit.commit_sha}</code>
                    </dd>
                  </div>
                )}
                {unit.coder_status && (
                  <div>
                    <dt>Coder</dt>
                    <dd>{unit.coder_status}</dd>
                  </div>
                )}
                {unit.tester_status && (
                  <div>
                    <dt>Tester</dt>
                    <dd>{unit.tester_status}</dd>
                  </div>
                )}
                {unit.reviewer_status && (
                  <div>
                    <dt>Reviewer</dt>
                    <dd>{unit.reviewer_status}</dd>
                  </div>
                )}
              </dl>
              {view && unit.candidate_id && (
                <button
                  type="button"
                  className="hs-action hs-action-secondary"
                  aria-label={`Open Work History for ${title}`}
                  onClick={() => jumpTo("History", historyUnitAnchor(unit.id))}
                >
                  Work History
                </button>
              )}
              {!demo &&
                unit.recovery?.map((job) => (
                  <JobRecoveryCard
                    key={`${job.job_id}-${job.attempt}`}
                    projectID={projectID}
                    job={job}
                  />
                ))}
              {!demo && unit.decision && (
                <UnitDecisionCard
                  key={unit.decision.id}
                  projectID={projectID}
                  decision={unit.decision}
                />
              )}
              {!demo && (
                <LocalWorkflow
                  projectID={projectID}
                  unitID={unit.id}
                  specVersion={unit.spec_version}
                  candidateID={unit.candidate_id}
                  canSubmit={
                    unit.coder_status === "queued" && !unit.pause_state && !unit.spec_change_held
                  }
                  canCheck={
                    unit.status === "checking" &&
                    !unit.pause_state &&
                    (unit.tester_status === "queued" || unit.reviewer_status === "queued")
                  }
                />
              )}
              {!view && <WorkHistory projectID={projectID} unitID={unit.id} />}
              {!demo && unit.status === "done" && unit.candidate_id && (
                <GitPublication key={unit.candidate_id} projectID={projectID} unitID={unit.id} />
              )}
            </section>
          );
        })}
      </div>
    </>
  );
}

function ProjectWorkspaceSearch({
  snapshot,
  chatVisible,
  onSelect,
  onPreview,
}: {
  snapshot: ProjectProgress;
  chatVisible: boolean;
  onSelect: (match: WorkspaceMatch) => void;
  onPreview: (artifact: Artifact) => void;
}) {
  const unitTitles = new Map(snapshot.units.map(({ id, plan }) => [id, plan?.title ?? id]));
  const entries: WorkspaceMatch[] = snapshot.units.map((unit) => ({
    view: "Plan",
    anchor: planUnitAnchor(unit.id),
    label: unitTitles.get(unit.id) ?? unit.id,
    text: [planUnitStatus(unit), unit.plan?.criteria].filter(Boolean).join(" · "),
  }));
  if (chatVisible) {
    for (const activity of snapshot.activity ?? []) {
      entries.push({
        view: "Chat",
        anchor: activityAnchor(activity),
        label: roleLabels[activity.role],
        text: `${unitTitles.get(activity.unit_id) ?? activity.unit_id} · ${activityText(activity)}`,
      });
    }
    for (const change of snapshot.spec_changes ?? []) {
      entries.push({
        view: "Chat",
        anchor: proposalAnchor(change.id),
        label: "Spec change proposal",
        text: change.body,
      });
    }
  }
  return (
    <WorkspaceSearch
      projectID={snapshot.project.id}
      unitTitles={unitTitles}
      entries={entries}
      onSelect={onSelect}
      onPreview={onPreview}
    />
  );
}

function planUnitAnchor(id: string) {
  return `hustl-plan-unit-${encodeURIComponent(id)}`;
}

function historyUnitAnchor(id: string) {
  return `hustl-history-unit-${encodeURIComponent(id)}`;
}

function planUnitStatus(unit: ProgressUnit): string {
  if (unit.pause_state) return unit.pause_state === "stopping" ? "Stopping" : "Paused";
  if (unit.recovery?.length) return "Session needs attention";
  if (unit.spec_change_held) return "Spec change pending";
  switch (unit.status) {
    case "done":
      return "Done";
    case "checking":
      return "Checking";
    case "revising":
      return "Revising";
    case "needs_decision":
      return "Decision needed";
    case "execution_failed":
      return "Execution failed";
    case "pending":
      if (unit.coder_status === "running") return "Implementing";
      if (unit.coder_status === "queued" || unit.coder_status === "assigned") return "Queued";
      if (
        unit.plan?.waits_for_plan ||
        unit.plan?.waits_for_name ||
        unit.plan?.waits_for_design ||
        unit.plan?.waits_for_units
      )
        return "Waiting for prerequisites";
      return "Pending";
    default:
      return unit.status.replaceAll("_", " ");
  }
}

function PlanProgress({ units }: { units: ProgressUnit[] }) {
  const complete = units.filter((unit) => unit.status === "done").length;
  const percentage = Math.floor((complete / units.length) * 100);
  return (
    <section
      className="hs-studio-page hs-plan-progress"
      aria-label="Project progress"
      id="hustl-project-progress"
      tabIndex={-1}
    >
      <div className="hs-plan-progress-heading">
        <h2>Project progress</h2>
        <p>
          {complete} of {units.length} units done · <strong>{percentage}%</strong>
        </p>
      </div>
      <progress
        className="hs-studio-progress"
        aria-label="Completed units"
        value={complete}
        max={units.length}
      />
      <ul className="hs-plan-unit-list">
        {units.map((unit) => (
          <li key={unit.id}>
            <a
              href={`#${encodeURIComponent(planUnitAnchor(unit.id))}`}
              className="hs-plan-unit-link"
              data-status={unit.status}
              onClick={(event) => {
                if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
                document.getElementById(planUnitAnchor(unit.id))?.focus();
              }}
            >
              <span className="hs-plan-marker" aria-hidden="true">
                {unit.status === "done" && <Check size={13} />}
              </span>
              <span>{unit.plan?.title ?? unit.id}</span>
              <small>{planUnitStatus(unit)}</small>
              <ChevronRight size={16} aria-hidden="true" />
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
