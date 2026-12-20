import { createFileRoute, Link } from "@tanstack/react-router";
import { z } from "zod";
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronRight,
  Download,
  FileText,
  GitBranch,
  GitCommitHorizontal,
  History,
  Menu,
  MessageSquare,
  Pause,
  Play,
  Plus,
  RotateCcw,
  ShieldCheck,
  X,
  Terminal,
  Users,
  Settings2,
} from "lucide-react";
import { useState } from "react";
import { Shell, Gate, Avatar, Toggle } from "@/components/hustl/common";
import { useDemo } from "@/components/hustl/store";
import {
  addMessage,
  addEvent,
  approvePlan,
  canStart,
  lockDecision,
  retry,
  canCommit,
  commit,
  push,
  specContent,
  type Artifact,
  type Project,
} from "@/lib/hustl";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import {
  PromptInput,
  PromptInputTextarea,
  PromptInputFooter,
  PromptInputSubmit,
} from "@/components/ai-elements/prompt-input";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
export const Route = createFileRoute("/workspace/$projectId/$threadId")({
  validateSearch: z.object({ view: z.string().optional(), tab: z.string().optional() }),
  head: () => ({
    meta: [
      { title: "Agent Workbench — Hustl" },
      {
        name: "description",
        content: "Shared project chat, fixed plans, simulated agent handoffs and artifacts.",
      },
      { property: "og:title", content: "Agent Workbench — Hustl" },
      {
        property: "og:description",
        content: "Plan, code, test and review in one local demo workspace.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Workspace,
});
function download(a: Artifact) {
  const blob = new Blob([a.content], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = a.name;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
function Workspace() {
  const { projectId, threadId } = Route.useParams();
  const { view, tab } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { store, editProject } = useDemo();
  const p = store.projects.find((p) => p.id === projectId);
  const [selected, setSelected] = useState("idea");
  const [preview, setPreview] = useState<Artifact | null>(null);
  const [menu, setMenu] = useState(false);
  const [commitApproval, setCommitApproval] = useState(false);
  const [pushApproval, setPushApproval] = useState(false);
  if (!p)
    return (
      <Shell>
        <h1>Project not found in this browser</h1>
        <Link to="/projects">Back to projects</Link>
      </Shell>
    );
  const thread = p.threads.find((t) => t.id === threadId);
  if (threadId !== "group" && !thread)
    return (
      <Shell>
        <h1>Work unit not found</h1>
        <Link to="/workspace/$projectId/$threadId" params={{ projectId, threadId: "group" }}>
          Back to project group
        </Link>
      </Shell>
    );
  if (!p.ready)
    return (
      <Shell>
        <Gate>
          <h1>Finish team and runner setup</h1>
          <Button asChild>
            <Link to="/setup/$projectId" params={{ projectId }}>
              Configure project
            </Link>
          </Button>
        </Gate>
      </Shell>
    );
  const edit = (fn: (v: Project) => Project) => editProject(p.id, fn);
  const decision = p.decisions.find((d) => d.id === selected) ?? p.decisions[0];
  const count = p.decisions.filter((d) => d.locked).length;
  const active = p.approved && !["done", "blocked"].includes(p.phase);
  const messages = p.messages.filter((m) =>
    threadId === "group" ? m.thread === "group" || m.kind === "event" : m.thread === threadId,
  );
  const historyOpen = view === "history";
  const gitOpen = view === "git";
  const artifactTab = tab === "artifacts";
  const spec: Artifact = {
    name: "spec.md",
    author: "planner",
    content: specContent(p),
    version: 1,
    thread: "group",
  };
  const artifacts = p.artifacts.length ? p.artifacts : [spec];
  const fix = (id: string) =>
    edit((v) => {
      const next = lockDecision(v, id);
      return next.decisions.some((d, i) => d.locked !== v.decisions[i]?.locked)
        ? addEvent(next, `${next.decisions.find((d) => d.id === id)?.title} fixed in plan v1.`)
        : next;
    });
  const send = (text: string) => {
    if (!text.trim()) return;
    edit((v) => {
      let next = addMessage(v, "user", text.trim(), threadId);
      if (text.trim().startsWith("/fix")) {
        const id = text.trim().split(/\s+/)[1] || selected;
        const d = next.decisions.find((d) => d.id === id);
        if (!d)
          return addMessage(
            next,
            "planner",
            "Use /fix idea, /fix name, /fix design, /fix stack, or /fix architecture. Plain /fix locks the selected decision.",
            threadId,
          );
        const fixed = lockDecision(next, id);
        return addMessage(
          fixed,
          "planner",
          d.locked
            ? `${d.title} is already fixed.`
            : fixed.decisions.find((x) => x.id === id)?.locked
              ? `${d.title} fixed. ${fixed.decisions.filter((x) => x.locked).length}/5 decisions locked. ${canStart(fixed) && !fixed.approved ? "The required plan is ready. Review it and approve the handoff when you're ready." : "Your active workflow continues."}`
              : "The active plan cannot be changed here. Fill in the decision before fixing it.",
          threadId,
        );
      }
      const author =
        text.toLowerCase().includes("design") &&
        next.agents.some((a) => a.id === "designer" && a.enabled)
          ? "designer"
          : "planner";
      return addMessage(
        next,
        author,
        `**Demo reply · ${next.name}**\n\nI recorded your message: “${text.trim()}”.\n\n${next.approved ? `The ${next.phase} checkpoint stays unchanged; talking does not pause the pipeline. Use Pause if you need to stop the unit.` : `Let's connect this to the initial plan. Edit a decision and use /fix to lock it; ordinary chat never silently changes the approved spec.`}\n\nNo model was called.`,
        threadId,
      );
    });
  };
  return (
    <Shell compact>
      <Gate>
        <div className="workbench">
          <aside className="workspace-sidebar">
            <div className="sidebar-title">
              <span className="project-icon small">
                <Terminal size={17} />
              </span>
              <strong>{p.name}</strong>
              <ChevronDown size={15} />
            </div>
            <Link className="sidebar-switch" to="/projects">
              <ArrowLeft size={13} />
              Switch project
            </Link>
            <p className="nav-label">CONVERSATIONS</p>
            <Link
              className={`sidebar-link ${threadId === "group" ? "current" : ""}`}
              to="/workspace/$projectId/$threadId"
              params={{ projectId, threadId: "group" }}
            >
              <MessageSquare size={15} />
              Project group<span>{p.messages.filter((m) => m.thread === "group").length}</span>
            </Link>
            <p className="nav-label work-unit-title">
              WORK UNITS
              <Button
                aria-label="New work unit"
                size="icon-sm"
                variant="ghost"
                onClick={() => {
                  const id = crypto.randomUUID();
                  edit((v) => ({
                    ...v,
                    threads: [...v.threads, { id, title: `Work unit ${v.threads.length + 1}` }],
                  }));
                  navigate({
                    to: "/workspace/$projectId/$threadId",
                    params: { projectId, threadId: id },
                  });
                }}
              >
                <Plus size={13} />
              </Button>
            </p>
            {p.threads.map((t) => (
              <Link
                key={t.id}
                className={`sidebar-link unit-link ${threadId === t.id ? "current" : ""}`}
                to="/workspace/$projectId/$threadId"
                params={{ projectId, threadId: t.id }}
              >
                <span
                  className={`unit-dot ${p.phase === "done" && t.id === "unit-01" ? "complete" : ""}`}
                />
                <span>{t.title}</span>
                <ChevronRight size={12} />
              </Link>
            ))}
            <p className="nav-label">
              DEV TEAM <span>{p.agents.filter((a) => a.enabled).length} AGENTS</span>
            </p>
            <div className="sidebar-agents">
              {p.agents
                .filter((a) => a.enabled)
                .map((a) => (
                  <div key={a.id} className="sidebar-agent">
                    <Avatar role={a.id} small />
                    <div>
                      <strong>{a.name}</strong>
                      <small>
                        {a.role}_{a.model}
                      </small>
                    </div>
                    <span
                      className={`presence ${p.phase === a.id && active ? "presence-active" : ""}`}
                    />
                  </div>
                ))}
            </div>
            <Link
              className="sidebar-link config-link"
              to="/setup/$projectId"
              params={{ projectId }}
            >
              <Settings2 size={14} />
              Team & tools
            </Link>
            <div className="sidebar-runner">
              <div>
                <span className={`status-dot ${p.runner === "offline" ? "offline" : ""}`} />
                <strong>Local runner</strong>
                <span className="tag">DEMO</span>
              </div>
              <p>
                {p.runner} · {p.os}
              </p>
              <small className="mono">{p.folder}</small>
              <button
                className="text-link"
                onClick={() =>
                  edit((v) =>
                    addEvent(
                      { ...v, runner: v.runner === "connected" ? "offline" : "connected" },
                      v.runner === "connected"
                        ? `Runner disconnected. ${v.checkpoint} retained.`
                        : `Demo runner recovered from ${v.checkpoint}.`,
                    ),
                  )
                }
              >
                {p.runner === "connected" ? "Disconnect runner" : "Recover runner"}
              </button>
            </div>
          </aside>
          <section className="workspace-center">
            <header className="chat-header">
              <div>
                <span className="eyebrow">
                  {threadId === "group" ? "PROJECT CONVERSATION" : "WORK UNIT THREAD"}
                </span>
                <h1>
                  <span className="muted">#</span>{" "}
                  {threadId === "group" ? "project-group" : thread?.title}
                </h1>
              </div>
              <div className="chat-actions">
                <Users size={16} />
                <span>{p.agents.filter((a) => a.enabled).length + 1}</span>
                <Button variant="ghost" size="sm" asChild>
                  <Link
                    to="/workspace/$projectId/$threadId"
                    params={{ projectId, threadId }}
                    search={{ view: "history", tab: "log" }}
                  >
                    <History />
                    Work History
                  </Link>
                </Button>
                <div className="menu-container">
                  <Button
                    aria-label="Workbench menu"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => setMenu(!menu)}
                  >
                    <Menu />
                  </Button>
                  {menu && (
                    <div className="workbench-menu">
                      <Link
                        to="/workspace/$projectId/$threadId"
                        params={{ projectId, threadId }}
                        search={{ view: "history", tab: "log" }}
                        onClick={() => setMenu(false)}
                      >
                        Work Log
                      </Link>
                      <Link
                        to="/workspace/$projectId/$threadId"
                        params={{ projectId, threadId }}
                        search={{ view: "history", tab: "artifacts" }}
                        onClick={() => setMenu(false)}
                      >
                        Artifacts
                      </Link>
                      <Link
                        to="/workspace/$projectId/$threadId"
                        params={{ projectId, threadId }}
                        search={{ view: "git" }}
                        onClick={() => setMenu(false)}
                      >
                        GitHub review & push
                      </Link>
                      <Link to="/settings">Profile & settings</Link>
                    </div>
                  )}
                </div>
              </div>
            </header>
            <div className="pipeline-summary">
              <div>
                <span className={`status-dot ${p.phase === "blocked" ? "offline" : ""}`} />
                <strong>
                  {p.runner === "offline"
                    ? "Runner disconnected"
                    : p.paused
                      ? "Unit paused"
                      : p.phase === "planning"
                        ? "Awaiting plan approval"
                        : p.phase === "done"
                          ? "Review accepted · ready for approval"
                          : p.phase === "blocked"
                            ? "Test blocker · retry available"
                            : `${p.phase} working · simulated`}
                </strong>
                <small>{p.checkpoint}</small>
              </div>
              {active && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    edit((v) =>
                      addEvent(
                        { ...v, paused: !v.paused },
                        v.paused
                          ? "Unit resumed from saved checkpoint."
                          : `Unit paused at ${v.checkpoint}.`,
                      ),
                    )
                  }
                >
                  {p.paused ? <Play /> : <Pause />}
                  {p.paused ? "Resume unit" : "Pause unit"}
                </Button>
              )}
              {p.phase === "blocked" && (
                <Button variant="outline" size="sm" onClick={() => edit(retry)}>
                  <RotateCcw />
                  Retry from checkpoint
                </Button>
              )}
            </div>
            <div className="chat-scroll">
              <Conversation key={threadId} className="h-full">
                <ConversationContent className="chat-content">
                  <div className="conversation-intro">
                    <span className="intro-symbol">#</span>
                    <h2>
                      {threadId === "group" ? `This is your ${p.name} group.` : thread?.title}
                    </h2>
                    <p>
                      {threadId === "group"
                        ? "You and your Dev Team. Discuss decisions here; follow execution in work-unit threads."
                        : "Unit-scoped discussion, handoffs and evidence. The project group keeps the shared timeline."}
                    </p>
                    <span className="tag">DEMO REPLIES · NO MODEL CALLS</span>
                  </div>
                  {messages.map((m) =>
                    m.kind === "event" ? (
                      <div className="system-event" key={m.id}>
                        <span className="event-line" />
                        <Check size={12} />
                        <span>{m.text}</span>
                        <small>{m.time}</small>
                        <span className="event-line" />
                      </div>
                    ) : (
                      <Message
                        key={m.id}
                        from={m.author === "user" ? "user" : "assistant"}
                        className="group-message"
                      >
                        <div className="group-message-row">
                          {m.author === "user" ? (
                            <span className="user-avatar">RR</span>
                          ) : (
                            <Avatar role={m.author} />
                          )}
                          <div className="group-message-body">
                            <div className="message-meta">
                              <strong>
                                {m.author === "user"
                                  ? store.identity || "You"
                                  : p.agents.find((a) => a.id === m.author)?.name}
                              </strong>
                              <span className={`role-tag role-${m.author}`}>
                                {m.author === "user"
                                  ? "project lead"
                                  : `${p.agents.find((a) => a.id === m.author)?.role}_${p.agents.find((a) => a.id === m.author)?.model}`}
                              </span>
                              <time>{m.time}</time>
                            </div>
                            <MessageContent className="group-message-content">
                              <MessageResponse>{m.text}</MessageResponse>
                            </MessageContent>
                          </div>
                        </div>
                      </Message>
                    ),
                  )}
                  {threadId === "group" && p.approved && (
                    <div className="thread-card">
                      <span className="unit-dot" />
                      <div>
                        <strong>Service catalog foundation</strong>
                        <p>Implementation, tests and review · attempt {p.attempt}</p>
                      </div>
                      <Button variant="ghost" size="sm" asChild>
                        <Link
                          to="/workspace/$projectId/$threadId"
                          params={{ projectId, threadId: "unit-01" }}
                        >
                          Open thread <ArrowUpRight />
                        </Link>
                      </Button>
                    </div>
                  )}
                </ConversationContent>
                <ConversationScrollButton aria-label="Scroll to latest messages" />
              </Conversation>
            </div>
            <div className="composer-area">
              <PromptInput onSubmit={({ text }) => send(text)}>
                <PromptInputTextarea
                  aria-label="Message your team"
                  placeholder="Message your team… or /fix to lock the selected decision"
                />
                <PromptInputFooter>
                  <span className="composer-hint">
                    ↵ send <span>·</span> shift + ↵ new line <span>·</span> /fix {selected}
                  </span>
                  <PromptInputSubmit aria-label="Send message" status="ready" />
                </PromptInputFooter>
              </PromptInput>
              <p className="composer-disclaimer">
                Speak anytime. Chat never silently changes the plan or interrupts a handoff.
              </p>
            </div>
          </section>
          <aside className="workspace-right">
            <div className="right-heading">
              <span className="eyebrow">PROJECT OVERVIEW</span>
              <GitBranch size={15} />
            </div>
            <div className="plan-heading">
              <h2>Initial plan</h2>
              <span className="tag">{count}/5 FIXED</span>
            </div>
            <p className="fineprint">
              Fix idea, stack & architecture before starting. Name and design may follow.
            </p>
            <div className="decision-list">
              {p.decisions.map((d) => (
                <button
                  className={`decision-button ${selected === d.id ? "selected-decision" : ""}`}
                  key={d.id}
                  onClick={() => setSelected(d.id)}
                >
                  <span className={d.locked ? "decision-check fixed" : "decision-check"}>
                    {d.locked ? <Check size={12} /> : ""}
                  </span>
                  <span>
                    {d.title}
                    <small>{d.required ? "Required to start" : "Can be deferred"}</small>
                  </span>
                  <ChevronRight size={12} />
                </button>
              ))}
            </div>
            {decision && (
              <div className="decision-editor">
                <label htmlFor="decision-value">
                  {decision.title}
                  <span>{decision.locked ? "FIXED" : "DRAFT"}</span>
                </label>
                <Textarea
                  id="decision-value"
                  aria-label={`${decision.title} decision`}
                  value={decision.value}
                  disabled={decision.locked || (p.approved && decision.required)}
                  onChange={(e) =>
                    edit((v) => ({
                      ...v,
                      decisions: v.decisions.map((d) =>
                        d.id === decision.id ? { ...d, value: e.target.value } : d,
                      ),
                    }))
                  }
                />
                <Button
                  size="sm"
                  variant="outline"
                  disabled={
                    decision.locked || !decision.value.trim() || (p.approved && decision.required)
                  }
                  onClick={() => fix(decision.id)}
                >
                  <Check />
                  Fix decision <span className="mono">/fix</span>
                </Button>
              </div>
            )}
            {!p.approved && (
              <>
                <Toggle
                  label="Simulate a test failure"
                  detail="First candidate fails; retry fixes it"
                  checked={p.simulateFailure}
                  onChange={(simulateFailure) => edit((v) => ({ ...v, simulateFailure }))}
                />
                <Button
                  className="full-width"
                  disabled={!canStart(p)}
                  onClick={() => edit(approvePlan)}
                >
                  <Play />
                  Approve plan & start
                </Button>
                <p className="fineprint">Explicit approval starts automatic simulated handoffs.</p>
              </>
            )}
            <div className="progress-section">
              <h3>
                Pipeline progress <span>v1</span>
              </h3>
              {[
                "planner",
                ...(p.agents.some((a) => a.id === "designer" && a.enabled) ? ["designer"] : []),
                "coder",
                "tester",
                "reviewer",
              ].map((stage, i, arr) => {
                const index = arr.indexOf(p.phase === "blocked" ? "tester" : p.phase);
                const done =
                  p.phase === "done" || (p.approved && (stage === "planner" || i < index));
                return (
                  <div className="progress-stage" key={stage}>
                    <span
                      className={
                        done
                          ? "stage-circle stage-done"
                          : p.phase === stage
                            ? "stage-circle stage-active"
                            : "stage-circle"
                      }
                    >
                      {done ? <Check size={11} /> : i + 1}
                    </span>
                    <span>{stage}</span>
                    <small>{done ? "complete" : p.phase === stage ? "simulated" : "queued"}</small>
                  </div>
                );
              })}
              <p className="checkpoint mono">{p.checkpoint}</p>
            </div>
            <div className="workspace-artifacts">
              <h3>
                Project artifacts <span>{artifacts.length}</span>
              </h3>
              {artifacts.map((a) => (
                <button key={a.name} onClick={() => setPreview(a)}>
                  <FileText size={15} />
                  <span>{a.name}</span>
                  <ArrowUpRight size={13} />
                </button>
              ))}
              <Button size="sm" variant="ghost" asChild>
                <Link
                  to="/workspace/$projectId/$threadId"
                  params={{ projectId, threadId }}
                  search={{ view: "git" }}
                >
                  <GitBranch />
                  Review diff & push <ChevronRight />
                </Link>
              </Button>
            </div>
          </aside>
        </div>
        {(historyOpen || gitOpen) && (
          <div className="drawer-backdrop">
            <aside
              className="history-drawer"
              aria-label={historyOpen ? "Work History" : "GitHub review"}
            >
              <div className="drawer-title">
                <div>
                  <p className="eyebrow">{p.name} / DEMO</p>
                  <h2>{historyOpen ? "Work History" : "GitHub review"}</h2>
                </div>
                <Button variant="ghost" size="icon" aria-label="Close panel" asChild>
                  <Link to="/workspace/$projectId/$threadId" params={{ projectId, threadId }}>
                    <X />
                  </Link>
                </Button>
              </div>
              {historyOpen ? (
                <>
                  <nav className="drawer-tabs">
                    <Link
                      className={!artifactTab ? "active-tab" : ""}
                      to="/workspace/$projectId/$threadId"
                      params={{ projectId, threadId }}
                      search={{ view: "history", tab: "log" }}
                    >
                      <History size={15} />
                      Work Log
                    </Link>
                    <Link
                      className={artifactTab ? "active-tab" : ""}
                      to="/workspace/$projectId/$threadId"
                      params={{ projectId, threadId }}
                      search={{ view: "history", tab: "artifacts" }}
                    >
                      <FileText size={15} />
                      Artifacts <span>{artifacts.length}</span>
                    </Link>
                  </nav>
                  {artifactTab ? (
                    <div className="artifact-list">
                      {artifacts.map((a) => (
                        <div className="artifact-card" key={a.name}>
                          <FileText size={23} />
                          <div>
                            <strong>{a.name}</strong>
                            <p>
                              {p.agents.find((v) => v.id === a.author)?.name} · Markdown · v
                              {a.version}
                            </p>
                            <small>Origin: {a.thread} · sample evidence</small>
                            <div className="button-row">
                              <Button variant="outline" size="sm" onClick={() => setPreview(a)}>
                                Preview
                              </Button>
                              <Button variant="ghost" size="sm" onClick={() => download(a)}>
                                <Download />
                                Download
                              </Button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="worklog-list">
                      <p className="muted">
                        Every checkpoint and handoff in this project. These entries describe
                        simulated work.
                      </p>
                      {p.messages
                        .filter((m) => m.author !== "user")
                        .map((m) => (
                          <details key={m.id} className="log-entry">
                            <summary>
                              <span className="log-dot" />
                              <span>
                                <strong>
                                  {m.kind === "event"
                                    ? "Pipeline"
                                    : p.agents.find((a) => a.id === m.author)?.name}
                                </strong>
                                <p>{m.text.split("\n")[0]}</p>
                              </span>
                              <time>{m.time}</time>
                            </summary>
                            <div className="log-detail">
                              <p>{m.text}</p>
                              <span className="tag">{m.thread} / simulated</span>
                              <Link
                                to="/workspace/$projectId/$threadId"
                                params={{ projectId, threadId: m.thread }}
                              >
                                Open conversation <ArrowUpRight size={12} />
                              </Link>
                              {m.text.includes("evidence") && (
                                <button
                                  className="text-link"
                                  onClick={() =>
                                    setPreview(
                                      artifacts.find((a) => a.name === "test-report.md") ?? spec,
                                    )
                                  }
                                >
                                  View evidence
                                </button>
                              )}
                            </div>
                          </details>
                        ))}
                    </div>
                  )}
                </>
              ) : (
                <>
                  <div className="git-destination">
                    <GitBranch size={17} />
                    <div>
                      <strong>{p.repo}</strong>
                      <p className="mono">main → hustl/catalog</p>
                      <small>Candidate demo-c{p.attempt} · spec v1 · not a real SHA</small>
                    </div>
                    <span className="tag">SIMULATED</span>
                  </div>
                  <div className="diff-heading">
                    <strong>2 files changed</strong>
                    <span className="mint">+24</span>
                    <span className="warning-text">−2</span>
                  </div>
                  <div className="diff-file">
                    <p>src/catalog.tsx</p>
                    <pre>
                      <span className="diff-removed">- const visible = services;</span>
                      {"\n"}
                      <span className="diff-added">+ const query = search.toLowerCase();</span>
                      {"\n"}
                      <span className="diff-added">
                        + const visible = services.filter(service =&gt;
                      </span>
                      {"\n"}
                      <span className="diff-added">
                        + service.name.toLowerCase().includes(query));
                      </span>
                      {"\n"}
                      <span className="diff-added">
                        + return &lt;ServiceList services={"{visible}"} showOwner /&gt;;
                      </span>
                    </pre>
                  </div>
                  <div className="diff-file">
                    <p>src/catalog.test.ts</p>
                    <pre className="diff-added">
                      + checks case-insensitive filtering{"\n"}+ checks owner visibility{"\n"}+
                      checks empty-search results
                    </pre>
                  </div>
                  <p className="fineprint">
                    Illustrative diff only. No target repository files or Git commands were touched.
                  </p>
                  <div className="approval-panel">
                    <h3>
                      <ShieldCheck size={17} />
                      Manual approval
                    </h3>
                    <p className="muted">
                      Review accepted, all five plan decisions fixed, then approve this specific
                      candidate.
                    </p>
                    <Toggle
                      label={`Approve simulated commit demo-c${p.attempt}`}
                      checked={commitApproval}
                      onChange={setCommitApproval}
                      disabled={p.committed}
                    />
                    <Button
                      disabled={!canCommit(p) || !commitApproval}
                      onClick={() => {
                        edit((v) => commit(v, commitApproval));
                        setCommitApproval(false);
                      }}
                    >
                      <GitCommitHorizontal />
                      {p.committed ? "Commit recorded · demo" : "Create simulated commit"}
                    </Button>
                    {p.phase !== "done" && (
                      <p className="fineprint">
                        Waiting for passing test evidence and reviewer acceptance.
                      </p>
                    )}
                    {count < 5 && (
                      <p className="warning">
                        Fix the deferred name and design decisions before committing.
                      </p>
                    )}
                    <Toggle
                      label="Allow push requests"
                      checked={p.permissions.push}
                      onChange={(push) =>
                        edit((v) => ({ ...v, permissions: { ...v.permissions, push } }))
                      }
                    />
                    <Toggle
                      label={`Approve simulated push to ${p.repo}`}
                      checked={pushApproval}
                      onChange={setPushApproval}
                      disabled={p.pushed}
                    />
                    <Button
                      variant="outline"
                      disabled={
                        !p.committed ||
                        !store.connected ||
                        !p.permissions.push ||
                        !pushApproval ||
                        p.pushed
                      }
                      onClick={() => {
                        edit((v) => push(v, pushApproval, store.connected));
                        setPushApproval(false);
                      }}
                    >
                      <ArrowUpRight />
                      {p.pushed ? "Push recorded · demo" : "Simulate commit & push"}
                    </Button>
                    {!store.connected && (
                      <Link className="text-link" to="/connect">
                        Connect sample GitHub to enable simulated push
                      </Link>
                    )}
                    {p.pushed && (
                      <p role="status" className="success-note">
                        <Check size={16} />
                        Simulated push complete. Nothing was sent to GitHub.
                      </p>
                    )}
                  </div>
                </>
              )}
            </aside>
          </div>
        )}
        <Dialog
          open={preview !== null}
          onOpenChange={(open) => {
            if (!open) setPreview(null);
          }}
        >
          <DialogContent className="artifact-dialog">
            <DialogTitle>{preview?.name}</DialogTitle>
            <DialogDescription>
              Local demo artifact · v{preview?.version} · no real execution evidence
            </DialogDescription>
            <pre className="artifact-preview">{preview?.content}</pre>
            <Button
              onClick={() => {
                if (preview) download(preview);
              }}
            >
              <Download />
              Download {preview?.name}
            </Button>
          </DialogContent>
        </Dialog>
      </Gate>
    </Shell>
  );
}
