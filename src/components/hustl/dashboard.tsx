import {
  Activity,
  ArrowDown,
  ArrowDownToLine,
  ArrowRight,
  ArrowUpRight,
  AtSign,
  BookOpen,
  Box,
  Check,
  ChevronDown,
  ChevronRight,
  Circle,
  Code2,
  FileText,
  FlaskConical,
  GitBranch,
  GitPullRequest,
  Hash,
  Menu,
  MessageSquare,
  PanelRight,
  Pause,
  Play,
  RotateCcw,
  Send,
  SquareTerminal,
  Users,
} from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  agents,
  artifacts,
  initialLog,
  initialMessages,
  pipelineSteps,
  planItems,
  stageMessages,
  type AgentId,
  type LogEntry,
  type Message,
  type PlanId,
} from "./demo";

const views = [
  { id: "chat", label: "Project Chat", icon: MessageSquare },
  { id: "plan", label: "Initial Plan", icon: BookOpen },
  { id: "log", label: "Work Log", icon: Activity },
  { id: "artifacts", label: "Artifacts", icon: Box },
] as const;

type View = (typeof views)[number]["id"];
type Artifact = (typeof artifacts)[number];

const team = ["planner", "coder", "tester", "reviewer"] as const;
const stepIcons = {
  plan: BookOpen,
  code: Code2,
  test: FlaskConical,
  revision: RotateCcw,
  done: Check,
};

function Avatar({ id, small = false }: { id: AgentId; small?: boolean }) {
  const agent = agents[id];
  const Icon = {
    pilot: SquareTerminal,
    planner: BookOpen,
    coder: Code2,
    tester: FlaskConical,
    reviewer: GitPullRequest,
    user: Users,
  }[id];
  return (
    <span
      className={`hs-avatar hs-${agent.color}${small ? " hs-avatar-small" : ""}`}
      aria-hidden="true"
    >
      {id === "user" ? "R" : <Icon size={small ? 14 : 17} strokeWidth={1.8} />}
    </span>
  );
}

function Model({ id }: { id: AgentId }) {
  const agent = agents[id];
  const providerLabel =
    agent.provider && { openai: "OpenAI", anthropic: "Claude", gemini: "Gemini" }[agent.provider];
  return (
    <span className="hs-model">
      {agent.provider && (
        <span className={`hs-provider hs-provider-${agent.provider}`}>
          <img src={`/providers/${agent.provider}.svg`} alt={providerLabel || ""} />
        </span>
      )}
      {agent.provider ? `${agent.role.toLowerCase()}_${agent.model}` : agent.role}
    </span>
  );
}

function ChatMessage({
  item,
  onEvidence,
}: {
  item: Message;
  onEvidence: (evidence: NonNullable<Message["evidence"]>) => void;
}) {
  const agent = agents[item.agent];
  const evidence = item.evidence;
  return (
    <article className={`hs-message${item.agent === "user" ? " hs-message-own" : ""}`}>
      <Avatar id={item.agent} />
      <div className="hs-message-body">
        <div className="hs-message-meta">
          <strong>{agent.name}</strong>
          <Model id={item.agent} />
          <time>{item.time}</time>
        </div>
        <div className="hs-bubble">{item.text}</div>
        {evidence && (
          <button className="hs-evidence" type="button" onClick={() => onEvidence(evidence)}>
            <span className="hs-evidence-icon">
              {evidence.kind === "plan" ? (
                <BookOpen size={17} />
              ) : evidence.kind === "log" ? (
                <Activity size={17} />
              ) : (
                <FileText size={17} />
              )}
            </span>
            <span>
              <strong>{evidence.label}</strong>
              <small>{evidence.details}</small>
            </span>
            <ArrowUpRight size={15} />
          </button>
        )}
      </div>
    </article>
  );
}

function timestamp() {
  return new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" }).format(
    new Date(),
  );
}

function downloadArtifact(artifact: Artifact) {
  const url = URL.createObjectURL(
    new Blob([artifact.content], { type: "text/plain;charset=utf-8" }),
  );
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = artifact.name;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
}

export function HustlDashboard() {
  const [view, setView] = useState<View>("chat");
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState(initialMessages);
  const [log, setLog] = useState<LogEntry[]>(initialLog);
  const [fixed, setFixed] = useState<PlanId[]>(["scope", "stack"]);
  const [selected, setSelected] = useState<PlanId>("architecture");
  const [stage, setStage] = useState(0);
  const [running, setRunning] = useState(false);
  const [preview, setPreview] = useState<Artifact | null>(null);
  const [profile, setProfile] = useState<AgentId | null>(null);
  const [contextOpen, setContextOpen] = useState(false);
  const chatEnd = useRef<HTMLDivElement>(null);
  const composer = useRef<HTMLTextAreaElement>(null);
  const scrollToLatest = useRef(false);
  const scrollPanel = useRef<HTMLDivElement>(null);
  const [showLatest, setShowLatest] = useState(false);

  const requiredReady = planItems.filter((item) => item.required && fixed.includes(item.id)).length;
  const done = stage === pipelineSteps.length - 1;
  const availableArtifacts = artifacts.filter((artifact) => artifact.stage <= stage);
  const activeView = views.find((item) => item.id === view)!;
  const selectedItem = planItems.find((item) => item.id === selected)!;
  const status = done
    ? "Done"
    : running
      ? "Running"
      : stage > 0
        ? "Paused"
        : requiredReady === 3
          ? "Ready"
          : "Awaiting decision";

  useEffect(() => {
    if (view === "chat" && scrollToLatest.current) {
      chatEnd.current?.scrollIntoView({ block: "nearest" });
      scrollToLatest.current = false;
    }
  }, [messages, view]);

  useEffect(() => {
    if (!running || done) return;
    const timer = window.setTimeout(
      () => {
        const next = stage + 1;
        const step = pipelineSteps[next];
        if (!step) return;
        const time = timestamp();
        const updates = (stageMessages[next] ?? []).map((message, index) => ({
          ...message,
          id: `stage-${next}-${index}`,
          time,
        }));
        scrollToLatest.current = true;
        setMessages((items) => [...items, ...updates]);
        setLog((items) => [
          ...items,
          ...updates.map((message) => ({
            id: message.id,
            time,
            agent: message.agent,
            title: step.label,
            details: message.text,
          })),
        ]);
        setStage(next);
        if (next === pipelineSteps.length - 1) setRunning(false);
      },
      stage === 0 ? 360 : 1800,
    );
    return () => window.clearTimeout(timer);
  }, [done, running, stage]);

  function navigate(next: View) {
    if (next !== view) {
      scrollPanel.current?.scrollTo(0, 0);
      setShowLatest(false);
    }
    setView(next);
    setContextOpen(false);
  }

  function publish(agent: AgentId, text: string) {
    const time = timestamp();
    const item = { id: crypto.randomUUID(), agent, text, time };
    scrollToLatest.current = true;
    setMessages((items) => [...items, item]);
    return item;
  }

  function fixDecision(id: PlanId) {
    const item = planItems.find((entry) => entry.id === id)!;
    if (fixed.includes(id)) {
      publish("planner", `${item.label} sudah dikunci.`);
      return;
    }
    const updated = [...fixed, id];
    setFixed(updated);
    const next =
      planItems.find((entry) => entry.required && !updated.includes(entry.id)) ??
      planItems.find((entry) => !updated.includes(entry.id));
    if (next) setSelected(next.id);
    const ready = planItems.every((entry) => !entry.required || updated.includes(entry.id));
    const record = publish(
      "planner",
      `${item.label} dikunci.${ready ? " Semua keputusan wajib sudah siap. Simulasi bisa dijalankan lewat Run demo." : ""}`,
    );
    setLog((items) => [
      ...items,
      { ...record, title: `${item.label} dikunci`, details: item.detail },
    ]);
  }

  function send(event?: FormEvent) {
    event?.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setDraft("");
    publish("user", text);
    if (/^\/fix(?:\s|$)/i.test(text)) {
      const argument = text.slice(4).trim().toLowerCase();
      const match = argument
        ? planItems.find((item) => [item.id, item.label.toLowerCase()].includes(argument))
        : selectedItem;
      if (match) fixDecision(match.id);
      else publish("planner", "Pilih keputusan di Initial Plan, atau ketik /fix architecture.");
      return;
    }
    if (text.toLowerCase() === "/status") {
      publish(
        "pilot",
        `U06 · ${pipelineSteps[stage]?.label ?? "Plan"} · ${status}. Initial Plan: ${requiredReady}/3 keputusan wajib dikunci.`,
      );
      return;
    }
    const handles = [...text.toLowerCase().matchAll(/@([a-z]+)/g)].map((match) => match[1]);
    const mention = team.find((agent) => handles.includes(agent));
    publish(
      mention ?? "planner",
      "Pesan lo masuk ke grup demo. Coba /status buat cek pipeline atau buka Initial Plan buat lanjut.",
    );
  }

  function composerKey(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      send();
    }
  }

  function runDemo() {
    if (running) {
      setRunning(false);
      return;
    }
    if (done) {
      setStage(0);
      setMessages((items) => items.filter((item) => !item.id.startsWith("stage-")));
      setLog((items) => items.filter((item) => !item.id.startsWith("stage-")));
    }
    if (requiredReady < 3) {
      navigate("plan");
      return;
    }
    navigate("chat");
    setContextOpen(false);
    setRunning(true);
  }

  function openEvidence(evidence: NonNullable<Message["evidence"]>) {
    if (evidence.kind === "plan") {
      const item = planItems.find((entry) => entry.id === evidence.target);
      if (item) setSelected(item.id);
      navigate("plan");
    } else if (evidence.kind === "artifact") {
      setPreview(availableArtifacts.find((artifact) => artifact.id === evidence.target) ?? null);
    } else {
      navigate("log");
    }
  }

  function insertText(text: string) {
    setDraft((value) => (value ? `${value.trimEnd()} ${text}` : text));
    composer.current?.focus();
  }

  const context = (
    <>
      <section className="hs-context-section">
        <div className="hs-section-heading">
          <h2>
            <GitBranch size={15} /> Pipeline
          </h2>
          <code>U06</code>
        </div>
        <ol className="hs-pipeline" aria-label="Pipeline stages">
          {pipelineSteps.map((step, index) => {
            const Icon = stepIcons[step.icon];
            return (
              <li
                key={step.label}
                data-state={index < stage || done ? "done" : index === stage ? "active" : "waiting"}
                aria-current={index === stage ? "step" : undefined}
              >
                <span className="hs-step-icon">
                  {index < stage || done ? <Check size={15} /> : <Icon size={15} />}
                </span>
                <div>
                  <strong>{step.label}</strong>
                  <small>
                    {index === 0 ? `${requiredReady}/3 keputusan wajib dikunci` : step.detail}
                  </small>
                </div>
              </li>
            );
          })}
        </ol>
        <button className="hs-run" type="button" onClick={runDemo}>
          {running ? <Pause size={15} /> : done ? <RotateCcw size={15} /> : <Play size={15} />}
          {running ? "Pause demo" : done ? "Replay demo" : stage > 0 ? "Resume demo" : "Run demo"}
        </button>
      </section>
      <section className="hs-context-section hs-team">
        <div className="hs-section-heading">
          <h2>
            <Users size={15} /> Agent Team
          </h2>
          <code>{team.length}</code>
        </div>
        {team.map((id) => (
          <button
            className="hs-agent"
            key={id}
            type="button"
            onClick={() => {
              setContextOpen(false);
              setProfile(id);
            }}
          >
            <Avatar id={id} small />
            <span>
              <strong>{agents[id].name}</strong>
              <Model id={id} />
            </span>
            <ChevronRight size={14} />
          </button>
        ))}
      </section>
    </>
  );

  return (
    <div className="hs-app">
      <aside className="hs-sidebar" aria-label="Project navigation">
        <div className="hs-brand">
          <span className="hs-brand-icon">
            <SquareTerminal size={21} />
          </span>
          <strong>
            hustl<span>.</span>
          </strong>
        </div>
        <div className="hs-sidebar-body">
          <div className="hs-nav-label">WORKSPACE</div>
          <div className="hs-workspace">
            <span className="hs-workspace-icon">
              <Hash size={17} />
            </span>
            <div>
              <strong>Kitchen Sink</strong>
              <small>agent-workbench</small>
            </div>
          </div>
          <nav aria-label="Workspace views">
            <div className="hs-nav-label">WORKBENCH</div>
            {views.map(({ id, label, icon: Icon }) => (
              <button
                type="button"
                key={id}
                className="hs-nav-button"
                aria-current={view === id ? "page" : undefined}
                onClick={() => navigate(id)}
              >
                <Icon size={17} /> {label}
                {id === "artifacts" && <span>{availableArtifacts.length}</span>}
              </button>
            ))}
          </nav>
        </div>
        <div className="hs-sidebar-footer">
          <Avatar id="user" small />
          <div>
            <strong>Rahi</strong>
            <small>Project lead</small>
          </div>
          <span className="hs-dot" />
        </div>
      </aside>

      <div className="hs-shell">
        <header className="hs-topbar">
          <div className="hs-breadcrumb">
            <SquareTerminal size={17} />
            <span>Kitchen Sink</span>
            <ChevronRight size={14} />
            <strong>{activeView.label}</strong>
          </div>
          <div className="hs-top-actions">
            <span className="hs-runtime">
              <span className="hs-dot" /> Demo mode
            </span>
            <button
              className="hs-icon-button hs-mobile-context"
              type="button"
              aria-label="Pipeline and agents"
              aria-expanded={contextOpen}
              onClick={() => setContextOpen(!contextOpen)}
            >
              <PanelRight size={19} />
            </button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="hs-icon-button" type="button" aria-label="Workspace menu">
                  <Menu size={20} />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="hs-popover">
                {views.map(({ id, label, icon: Icon }) => (
                  <DropdownMenuItem key={id} onSelect={() => navigate(id)}>
                    <Icon size={16} /> {label}
                  </DropdownMenuItem>
                ))}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onSelect={() =>
                    window.open(
                      "https://github.com/Rahi2208/agent-workbench",
                      "_blank",
                      "noopener,noreferrer",
                    )
                  }
                >
                  <GitBranch size={16} /> GitHub repo
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <div className="hs-layout">
          <main className="hs-main">
            <header className="hs-page-heading">
              <div className="hs-view-heading">
                <span className="hs-view-icon">
                  <activeView.icon size={24} strokeWidth={1.6} />
                </span>
                <div>
                  <h1>{view === "chat" ? "Dev Team" : activeView.label}</h1>
                  <p>
                    {view === "chat"
                      ? "Project chat · 6 participants"
                      : view === "plan"
                        ? "Five decisions for the Dev Team workflow"
                        : view === "log"
                          ? "Decisions, handoffs, and recorded results"
                          : "Files produced in this workspace"}
                  </p>
                </div>
              </div>
              {view === "chat" && (
                <button
                  type="button"
                  className="hs-status"
                  onClick={() => navigate(stage === 0 ? "plan" : "log")}
                >
                  <span
                    className={`hs-dot${status === "Awaiting decision" ? " hs-dot-amber" : ""}`}
                  />
                  {status}
                  <ChevronDown size={14} />
                </button>
              )}
            </header>
            <div
              className={`hs-content hs-content-${view}`}
              ref={scrollPanel}
              onScroll={(event) => {
                if (view !== "chat") return;
                const { scrollHeight, scrollTop, clientHeight } = event.currentTarget;
                setShowLatest(scrollHeight - scrollTop - clientHeight > 120);
              }}
            >
              {view === "chat" && (
                <div className="hs-chat" role="log" aria-label="Project messages">
                  <div className="hs-date">
                    <span>Today</span>
                  </div>
                  {messages.map((item) => (
                    <ChatMessage item={item} onEvidence={openEvidence} key={item.id} />
                  ))}
                  <div ref={chatEnd} />
                </div>
              )}
              {view === "plan" && (
                <div className="hs-pane">
                  <div className="hs-plan-summary">
                    <strong>{requiredReady}/3 required decisions fixed</strong>
                    <span>{fixed.length}/5 total</span>
                  </div>
                  {planItems.map((item) => {
                    const locked = fixed.includes(item.id);
                    return (
                      <button
                        type="button"
                        key={item.id}
                        className="hs-list-card hs-plan-card"
                        aria-pressed={selected === item.id}
                        onClick={() => setSelected(item.id)}
                      >
                        <span className={`hs-list-icon${locked ? " hs-mint" : ""}`}>
                          {locked ? <Check size={18} /> : <Circle size={16} />}
                        </span>
                        <span>
                          <strong>{item.label}</strong>
                          <small>{item.detail}</small>
                        </span>
                        <code>{locked ? "Fixed" : item.required ? "Required" : "Can wait"}</code>
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    className="hs-action"
                    disabled={fixed.includes(selected)}
                    onClick={() => fixDecision(selected)}
                  >
                    <Check size={17} /> Fix {selectedItem.label}
                  </button>
                </div>
              )}
              {view === "log" && (
                <div className="hs-pane">
                  <div className="hs-plan-summary">
                    <strong>Activity timeline</strong>
                    <span>{log.length} events</span>
                  </div>
                  {[...log].reverse().map((entry) => (
                    <details className="hs-list-card hs-log-entry" key={entry.id}>
                      <summary>
                        <Avatar id={entry.agent} small />
                        <span>
                          <strong>{entry.title}</strong>
                          <small>{agents[entry.agent].name}</small>
                        </span>
                        <time>{entry.time}</time>
                        <ChevronDown size={16} />
                      </summary>
                      <p>{entry.details}</p>
                      {availableArtifacts.find(
                        (artifact) =>
                          artifact.id ===
                          (entry.id === "stage-2-1"
                            ? "tests"
                            : entry.id === "stage-4-2"
                              ? "review"
                              : entry.id),
                      ) && (
                        <button
                          type="button"
                          className="hs-text-button"
                          onClick={() => navigate("artifacts")}
                        >
                          View evidence <ArrowRight size={14} />
                        </button>
                      )}
                    </details>
                  ))}
                </div>
              )}
              {view === "artifacts" && (
                <div className="hs-pane">
                  <div className="hs-plan-summary">
                    <strong>Project files</strong>
                    <span>{availableArtifacts.length} files</span>
                  </div>
                  {availableArtifacts.map((artifact) => (
                    <div className="hs-list-card hs-artifact" key={artifact.id}>
                      <button
                        className="hs-file-open"
                        type="button"
                        onClick={() => setPreview(artifact)}
                      >
                        <span className="hs-list-icon">
                          <FileText size={19} />
                        </span>
                        <span>
                          <strong>{artifact.name}</strong>
                          <small>
                            {artifact.kind} · {artifact.version} · {agents[artifact.owner].name} ·{" "}
                            {artifact.time} · U06
                          </small>
                        </span>
                      </button>
                      <button
                        className="hs-icon-button"
                        type="button"
                        aria-label={`Download ${artifact.name}`}
                        onClick={() => downloadArtifact(artifact)}
                      >
                        <ArrowDownToLine size={18} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            {view === "chat" && (
              <div className="hs-composer-wrap">
                {showLatest && (
                  <button
                    className="hs-latest"
                    type="button"
                    onClick={() =>
                      chatEnd.current?.scrollIntoView({ block: "nearest", behavior: "smooth" })
                    }
                  >
                    <ArrowDown size={15} /> Latest messages
                  </button>
                )}
                <form className="hs-composer" onSubmit={send}>
                  <label className="sr-only" htmlFor="hustl-message">
                    Message Dev Team
                  </label>
                  <div className="hs-compose-input">
                    <span aria-hidden="true">❯</span>
                    <textarea
                      id="hustl-message"
                      ref={composer}
                      rows={2}
                      value={draft}
                      onChange={(event) => setDraft(event.target.value)}
                      onKeyDown={composerKey}
                      placeholder="Message Dev Team…"
                    />
                  </div>
                  <div className="hs-compose-tools">
                    <div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button
                            className="hs-compose-tool"
                            type="button"
                            aria-label="Mention an agent"
                          >
                            <AtSign size={17} />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="start" className="hs-popover">
                          {team.map((id) => (
                            <DropdownMenuItem
                              key={id}
                              onSelect={() => requestAnimationFrame(() => insertText(`@${id} `))}
                            >
                              {agents[id].name}{" "}
                              <span className="hs-menu-detail">{agents[id].role}</span>
                            </DropdownMenuItem>
                          ))}
                        </DropdownMenuContent>
                      </DropdownMenu>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button className="hs-compose-tool" type="button">
                            <SquareTerminal size={16} /> Commands
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="start" className="hs-popover">
                          <DropdownMenuItem
                            onSelect={() => requestAnimationFrame(() => insertText("/status"))}
                          >
                            /status <span className="hs-menu-detail">Check pipeline</span>
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onSelect={() => requestAnimationFrame(() => insertText("/fix"))}
                          >
                            /fix <span className="hs-menu-detail">Lock selected decision</span>
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                    <button
                      className="hs-send"
                      aria-label="Send message"
                      type="submit"
                      disabled={!draft.trim()}
                    >
                      <Send size={17} />
                    </button>
                  </div>
                </form>
                <div className="hs-compose-hints">
                  <span>
                    <span className="hs-dot" /> Local demo
                  </span>
                  <span>
                    <kbd>Enter</kbd> to send <span className="hs-hint-divider">·</span>{" "}
                    <kbd>Shift + Enter</kbd> new line
                  </span>
                </div>
              </div>
            )}
          </main>
          <aside className="hs-context" aria-label="Pipeline and agent team">
            {context}
          </aside>
        </div>
      </div>

      <Dialog open={contextOpen} onOpenChange={setContextOpen}>
        <DialogContent className="hs-dialog hs-mobile-panel">
          <DialogHeader className="sr-only">
            <DialogTitle>Pipeline and agents</DialogTitle>
            <DialogDescription>Pipeline progress and Dev Team profiles.</DialogDescription>
          </DialogHeader>
          {context}
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!preview}
        onOpenChange={(open) => {
          if (!open) setPreview(null);
        }}
      >
        {preview && (
          <DialogContent className="hs-dialog">
            <DialogHeader>
              <DialogTitle>{preview.name}</DialogTitle>
              <DialogDescription>{preview.description}</DialogDescription>
            </DialogHeader>
            <pre className="hs-preview">{preview.content}</pre>
            <button type="button" className="hs-action" onClick={() => downloadArtifact(preview)}>
              <ArrowDownToLine size={17} /> Download file
            </button>
          </DialogContent>
        )}
      </Dialog>

      <Dialog
        open={!!profile}
        onOpenChange={(open) => {
          if (!open) setProfile(null);
        }}
      >
        {profile && (
          <DialogContent className="hs-dialog">
            <DialogHeader>
              <DialogTitle>{agents[profile].name}</DialogTitle>
              <DialogDescription>{agents[profile].role} · Dev Team</DialogDescription>
            </DialogHeader>
            <div className="hs-profile">
              <Avatar id={profile} />
              <Model id={profile} />
            </div>
            <button
              type="button"
              className="hs-action"
              onClick={() => {
                navigate("chat");
                setProfile(null);
                setDraft(`@${profile} `);
                requestAnimationFrame(() => composer.current?.focus());
              }}
            >
              <AtSign size={17} /> Mention in chat
            </button>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
