import { ChevronLeft, ChevronRight, Plus, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { team } from "./demo";
import type { ProjectProgress } from "./local-progress";
import { activityAnchor, activityText } from "./spec-change-chat";

type StudioAgent = (typeof team)[number];
export type StudioTeamSelection = StudioAgent | "library";

const catalog = {
  planner: {
    name: "Planner",
    description: "Opens the Architecture discussion for the Initial Plan.",
  },
  researcher: { name: "Researcher", description: "Finds evidence and flags open questions." },
  designer: { name: "Designer", description: "Shapes visual identity, interfaces and artwork." },
  writer: { name: "Writer", description: "Drafts copy, scripts and long-form content." },
  reviewer: {
    name: "Reviewer",
    description: "Checks the candidate against the acceptance criteria and records a verdict.",
  },
  coder: {
    name: "Coder",
    description: "Prepares a candidate for the unit in a separate Git worktree.",
  },
  tester: {
    name: "Tester",
    description: "Runs the configured tests against the candidate and records the result.",
  },
  ideator: { name: "Ideator", description: "Explores fresh ideas and creative directions." },
  strategist: { name: "Strategist", description: "Defines positioning and priorities." },
  analyst: { name: "Analyst", description: "Turns data into actionable insights." },
  architect: { name: "Architect", description: "Designs systems and technical boundaries." },
  producer: { name: "Producer", description: "Coordinates production and delivery." },
  integrator: { name: "Integrator", description: "Connects services and workflows." },
  editor: { name: "Editor", description: "Refines language, tone and structure." },
  auditor: { name: "Auditor", description: "Checks risks, permissions and compliance." },
  publisher: { name: "Publisher", description: "Prepares releases and channel-specific assets." },
};
type CatalogAgent = keyof typeof catalog;
const catalogIDs = Object.keys(catalog) as CatalogAgent[];

function onTeam(role: CatalogAgent): role is StudioAgent {
  return team.some((id) => id === role);
}

function roleStatus(unit: ProjectProgress["units"][number], role: Exclude<StudioAgent, "planner">) {
  const recovery = unit.recovery?.find((job) => job.role === role);
  if (recovery) return recovery.reason;

  const status = unit[`${role}_status`];
  if (status === "running" && unit.pause_state === "stopping") return "stopping";
  if ((status === "queued" || status === "assigned") && unit.pause_state === "paused")
    return "paused";
  return status;
}

function statusText(status: string) {
  return status.charAt(0).toUpperCase() + status.slice(1).replaceAll("_", " ");
}

export function StudioTeam({
  snapshot,
  selected,
  onSelect,
  onNavigate,
  planAnchor,
  stale,
  demo,
}: {
  snapshot: ProjectProgress;
  selected: StudioTeamSelection | null;
  onSelect: (agent: StudioTeamSelection | null) => void;
  onNavigate: (view: "Plan" | "Chat", anchor?: string) => void;
  planAnchor: (unitID: string) => string;
  stale: boolean;
  demo: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const titleID = useId();
  const [libraryAgent, setLibraryAgent] = useState<CatalogAgent>();
  const visibleAgent = selected === "library" ? libraryAgent : selected;
  const showingCatalog = selected === "library" && !visibleAgent;
  const runnerRole = visibleAgent && onTeam(visibleAgent) ? visibleAgent : undefined;

  useEffect(() => {
    if (selected && !dialog.current?.open) dialog.current?.showModal();
  }, [selected]);

  function navigate(view: "Plan" | "Chat", anchor?: string) {
    dialog.current?.close();
    onNavigate(view, anchor);
  }

  function preview(role: CatalogAgent) {
    setLibraryAgent(role);
    requestAnimationFrame(() => heading.current?.focus());
  }

  function backToLibrary() {
    const previous = libraryAgent;
    setLibraryAgent(undefined);
    requestAnimationFrame(() => {
      if (previous)
        dialog.current
          ?.querySelector<HTMLButtonElement>(`[data-agent-card="${previous}"]`)
          ?.focus();
    });
  }

  const jobs =
    runnerRole && runnerRole !== "planner"
      ? snapshot.units.flatMap((unit) => {
          const status = roleStatus(unit, runnerRole);
          return status ? [{ id: unit.id, title: unit.plan?.title ?? unit.id, status }] : [];
        })
      : [];
  const handoffs =
    (snapshot.spec_version ?? 0) > 0 && snapshot.units.length
      ? (snapshot.activity ?? [])
          .filter((event) => event.role === runnerRole && event.kind === "handoff")
          .slice(0, 5)
      : [];

  return (
    <>
      <ul className="hs-studio-team" aria-label="Dev Team">
        {team.map((id) => {
          const live =
            !stale &&
            (id === "planner"
              ? snapshot.planner?.status === "starting"
              : snapshot.units.some((unit) => roleStatus(unit, id) === "running"));
          return (
            <li key={id}>
              <button
                type="button"
                className="hs-team-agent"
                aria-label={`Open ${catalog[id].name} profile`}
                aria-description={live ? "Working" : undefined}
                aria-haspopup="dialog"
                onClick={() => onSelect(id)}
              >
                <img src={`/team-v6/${id}.svg`} alt="" width={48} height={48} />
                {catalog[id].name}
                {live && <span className="hs-team-activity-dot" title="Working" />}
              </button>
            </li>
          );
        })}
        <li>
          <button
            type="button"
            className="hs-team-library-trigger"
            aria-label="Open agent library"
            aria-haspopup="dialog"
            title="Agent library"
            onClick={() => {
              setLibraryAgent(undefined);
              onSelect("library");
            }}
          >
            <Plus size={20} aria-hidden="true" />
          </button>
        </li>
      </ul>
      <dialog
        ref={dialog}
        className={
          showingCatalog ? "hs-studio-dialog hs-agent-library" : "hs-studio-dialog hs-agent-dialog"
        }
        aria-labelledby={titleID}
        onClose={() => onSelect(null)}
      >
        <header>
          <div className="hs-agent-dialog-title">
            {selected === "library" && visibleAgent && (
              <button type="button" aria-label="Back to agent library" onClick={backToLibrary}>
                <ChevronLeft size={20} aria-hidden="true" />
              </button>
            )}
            <h2 id={titleID} ref={heading} tabIndex={-1}>
              {showingCatalog
                ? "Agent library"
                : visibleAgent
                  ? `${catalog[visibleAgent].name} profile`
                  : "Agent profile"}
            </h2>
          </div>
          <button type="button" aria-label="Close profile" onClick={() => dialog.current?.close()}>
            <X size={20} aria-hidden="true" />
          </button>
        </header>
        {showingCatalog && (
          <ul className="hs-agent-catalog" aria-label="V6 avatars">
            {catalogIDs.map((role) => (
              <li key={role}>
                <button
                  type="button"
                  className="hs-agent-card"
                  data-agent-card={role}
                  onClick={() => preview(role)}
                >
                  <img src={`/team-v6/${role}.svg`} alt="" width={52} height={52} />
                  <strong>{catalog[role].name}</strong>
                  <small>{onTeam(role) ? "On team" : "V6 preview"}</small>
                </button>
              </li>
            ))}
          </ul>
        )}
        {visibleAgent && (
          <>
            <div className="hs-agent-bio">
              <img src={`/team-v6/${visibleAgent}.svg`} alt="" width={78} height={78} />
              <div>
                {!runnerRole && <small>V6 avatar preview</small>}
                <p>{catalog[visibleAgent].description}</p>
              </div>
            </div>
            {runnerRole && stale && (
              <p className="hs-agent-stale">Showing the last status received from the runner.</p>
            )}
            {runnerRole === "planner" ? (
              <>
                <section className="hs-agent-work" aria-label="Architecture">
                  <h3>Architecture</h3>
                  {snapshot.planner ? (
                    <>
                      <strong>{statusText(snapshot.planner.status)}</strong>
                      {snapshot.planner.message && (
                        <p className="hs-plan-decision">{snapshot.planner.message}</p>
                      )}
                    </>
                  ) : (
                    <p>
                      {demo
                        ? "This sample starts with an implementation."
                        : "Waiting for the Architecture discussion to open."}
                    </p>
                  )}
                </section>
                <div className="hs-pane-actions">
                  <button
                    type="button"
                    className="hs-action hs-action-secondary"
                    onClick={() =>
                      navigate("Plan", snapshot.plan ? "hustl-initial-plan" : undefined)
                    }
                  >
                    Open Plan
                  </button>
                </div>
              </>
            ) : (
              runnerRole && (
                <>
                  <section className="hs-agent-work" aria-label="Unit jobs">
                    <h3>Unit jobs</h3>
                    {jobs.length ? (
                      <ul>
                        {jobs.map(({ id, title, status }) => (
                          <li key={id}>
                            <button
                              type="button"
                              className="hs-agent-row"
                              onClick={() => navigate("Plan", planAnchor(id))}
                            >
                              <span>{title}</span>
                              <small>{statusText(status)}</small>
                              <ChevronRight size={16} aria-hidden="true" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p>No jobs recorded yet.</p>
                    )}
                  </section>
                  {handoffs.length > 0 && (
                    <section className="hs-agent-work" aria-label="Recent handoffs">
                      <h3>Recent handoffs</h3>
                      <ul>
                        {handoffs.map((event) => {
                          const anchor = activityAnchor(event);
                          const title =
                            snapshot.units.find((unit) => unit.id === event.unit_id)?.plan?.title ??
                            event.unit_id;
                          return (
                            <li key={anchor}>
                              <button
                                type="button"
                                className="hs-agent-row"
                                onClick={() => navigate("Chat", anchor)}
                              >
                                <span>{title}</span>
                                <small>{statusText(activityText(event))}</small>
                                <ChevronRight size={16} aria-hidden="true" />
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </section>
                  )}
                </>
              )
            )}
          </>
        )}
      </dialog>
    </>
  );
}
