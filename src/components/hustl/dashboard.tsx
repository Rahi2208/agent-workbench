import {
  Activity,
  ArrowDown,
  ArrowDownToLine,
  AtSign,
  BookOpen,
  Box,
  Check,
  ChevronDown,
  Circle,
  Code2,
  FileText,
  FlaskConical,
  GitPullRequest,
  Menu,
  Pause,
  Play,
  RotateCcw,
  Send,
  SquareTerminal,
} from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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
  { id: "plan", label: "Initial Plan", icon: BookOpen },
  { id: "log", label: "Work Log", icon: Activity },
  { id: "artifacts", label: "Artifacts", icon: Box },
] as const;

type View = (typeof views)[number]["id"];
type Artifact = (typeof artifacts)[number];

const team = ["planner", "coder", "tester", "reviewer"] as const;
function Avatar({ id, small = false }: { id: AgentId; small?: boolean }) {
  const agent = agents[id];
  const Icon = {
    pilot: SquareTerminal,
    planner: BookOpen,
    coder: Code2,
    tester: FlaskConical,
    reviewer: GitPullRequest,
    user: SquareTerminal,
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

function ChatMessage({ item }: { item: Message }) {
  const agent = agents[item.agent];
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
  const [view, setView] = useState<View>("plan");
  const [menuOpen, setMenuOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState(initialMessages);
  const [log, setLog] = useState<LogEntry[]>(initialLog);
  const [fixed, setFixed] = useState<PlanId[]>(["scope", "stack"]);
  const [selected, setSelected] = useState<PlanId>("architecture");
  const [stage, setStage] = useState(0);
  const [running, setRunning] = useState(false);
  const [preview, setPreview] = useState<Artifact | null>(null);
  const chatEnd = useRef<HTMLDivElement>(null);
  const composer = useRef<HTMLTextAreaElement>(null);
  const scrollToLatest = useRef(false);
  const [showLatest, setShowLatest] = useState(false);

  const requiredReady = planItems.filter((item) => item.required && fixed.includes(item.id)).length;
  const done = stage === pipelineSteps.length - 1;
  const availableArtifacts = artifacts.filter((artifact) => artifact.stage <= stage);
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
    if (scrollToLatest.current) {
      chatEnd.current?.scrollIntoView({ block: "nearest" });
      scrollToLatest.current = false;
    }
  }, [messages]);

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
            title: step,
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

  function showView(next: View) {
    setPreview(null);
    setView(next);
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
      `${item.label} dikunci.${ready ? " Semua keputusan wajib sudah siap. Klik Run demo di Initial Plan buat mulai." : ""}`,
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
        `U06 · ${pipelineSteps[stage] ?? "Plan"} · ${status}. Initial Plan: ${requiredReady}/3 keputusan wajib dikunci.`,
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
    if (requiredReady < 3) return;
    setMenuOpen(false);
    setRunning(true);
  }

  function insertText(text: string) {
    setDraft((value) => (value ? `${value.trimEnd()} ${text}` : text));
    composer.current?.focus();
  }

  return (
    <Dialog
      open={menuOpen}
      onOpenChange={(open) => {
        setMenuOpen(open);
        if (!open) setPreview(null);
      }}
    >
      <div className="hs-app">
        <header className="hs-topbar">
          <div className="hs-header-inner">
            <div className="hs-brand">
              <span className="hs-brand-icon">
                <SquareTerminal size={20} />
              </span>
              <strong>
                hustl<span>.</span>
              </strong>
            </div>
            <div className="hs-header-title">
              <h1>Dev Team</h1>
              <span>Demo workspace</span>
            </div>
            <DialogTrigger asChild>
              <button
                type="button"
                className="hs-icon-button hs-menu-trigger"
                aria-label="Workspace menu"
              >
                <Menu size={21} />
              </button>
            </DialogTrigger>
          </div>
        </header>

        <main className="hs-main">
          <div
            className="hs-content"
            onScroll={({ currentTarget }) => {
              const { scrollHeight, scrollTop, clientHeight } = currentTarget;
              setShowLatest(scrollHeight - scrollTop - clientHeight > 120);
            }}
          >
            <div className="hs-chat" role="log" aria-label="Project messages">
              <div className="hs-date">
                <span>Today</span>
              </div>
              {messages.map((item) => (
                <ChatMessage item={item} key={item.id} />
              ))}
              <div ref={chatEnd} />
            </div>
          </div>
          <div className="hs-composer-wrap">
            {showLatest && (
              <button
                type="button"
                className="hs-latest"
                onClick={() =>
                  chatEnd.current?.scrollIntoView({ block: "nearest", behavior: "smooth" })
                }
              >
                <ArrowDown size={14} /> Latest messages
              </button>
            )}
            <form className="hs-composer" onSubmit={send}>
              <label className="sr-only" htmlFor="hustl-message">
                Message Dev Team
              </label>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button type="button" className="hs-compose-tool" aria-label="Mention an agent">
                    <AtSign size={17} />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="hs-popover">
                  {team.map((id) => (
                    <DropdownMenuItem
                      key={id}
                      onSelect={() => requestAnimationFrame(() => insertText(`@${id} `))}
                    >
                      {agents[id].name} <span className="hs-menu-detail">{agents[id].role}</span>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
              <textarea
                id="hustl-message"
                ref={composer}
                rows={1}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={composerKey}
                placeholder="Message Dev Team…"
              />
              <button
                className="hs-send"
                aria-label="Send message"
                type="submit"
                disabled={!draft.trim()}
              >
                <Send size={17} />
              </button>
            </form>
          </div>
        </main>
      </div>

      <DialogContent className="hs-dialog">
        <DialogHeader className="hs-dialog-header">
          <DialogTitle>Workspace</DialogTitle>
          <DialogDescription className="sr-only">
            Initial plan, work log, and artifacts for Dev Team.
          </DialogDescription>
        </DialogHeader>
        <nav className="hs-dialog-nav" aria-label="Workspace views">
          {views.map(({ id, label, icon: Icon }) => (
            <button
              type="button"
              key={id}
              aria-current={view === id ? "page" : undefined}
              onClick={() => showView(id)}
            >
              <Icon size={15} /> {label}
            </button>
          ))}
        </nav>
        <div className="hs-dialog-body">
          {view === "plan" && (
            <section className="hs-pane" aria-label="Initial Plan">
              <div className="hs-pane-heading">
                <strong>{requiredReady}/3 required decisions fixed</strong>
                <span>{status}</span>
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
                    <span className="hs-list-icon">
                      {locked ? <Check size={16} /> : <Circle size={14} />}
                    </span>
                    <span>
                      <strong>{item.label}</strong>
                      <small>{item.detail}</small>
                    </span>
                    <span className="hs-list-status">
                      {locked ? "Fixed" : item.required ? "Required" : "Optional"}
                    </span>
                  </button>
                );
              })}
              <div className="hs-pane-actions">
                <button
                  type="button"
                  className="hs-action hs-action-secondary"
                  disabled={fixed.includes(selected)}
                  onClick={() => fixDecision(selected)}
                >
                  <Check size={16} /> Fix {selectedItem.label}
                </button>
                <button
                  type="button"
                  className="hs-action"
                  disabled={requiredReady < 3}
                  onClick={runDemo}
                >
                  {running ? (
                    <Pause size={15} />
                  ) : done ? (
                    <RotateCcw size={15} />
                  ) : (
                    <Play size={15} />
                  )}
                  {running
                    ? "Pause demo"
                    : done
                      ? "Replay demo"
                      : stage > 0
                        ? "Resume demo"
                        : "Run demo"}
                </button>
              </div>
            </section>
          )}
          {view === "log" && (
            <section className="hs-pane" aria-label="Work Log">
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
                </details>
              ))}
            </section>
          )}
          {view === "artifacts" && (
            <section className="hs-pane" aria-label="Artifacts">
              {preview ? (
                <>
                  <button type="button" className="hs-back" onClick={() => setPreview(null)}>
                    ← All artifacts
                  </button>
                  <div className="hs-pane-heading">
                    <strong>{preview.name}</strong>
                    <span>{preview.version}</span>
                  </div>
                  <p className="hs-artifact-description">{preview.description}</p>
                  <pre className="hs-preview">{preview.content}</pre>
                  <button
                    type="button"
                    className="hs-action"
                    onClick={() => downloadArtifact(preview)}
                  >
                    <ArrowDownToLine size={16} /> Download file
                  </button>
                </>
              ) : (
                availableArtifacts.map((artifact) => (
                  <div className="hs-list-card" key={artifact.id}>
                    <button
                      className="hs-file-open"
                      type="button"
                      onClick={() => setPreview(artifact)}
                    >
                      <span className="hs-list-icon">
                        <FileText size={17} />
                      </span>
                      <span>
                        <strong>{artifact.name}</strong>
                        <small>
                          {artifact.kind} · {artifact.version} · {agents[artifact.owner].name}
                        </small>
                      </span>
                    </button>
                    <button
                      className="hs-icon-button"
                      type="button"
                      aria-label={`Download ${artifact.name}`}
                      onClick={() => downloadArtifact(artifact)}
                    >
                      <ArrowDownToLine size={17} />
                    </button>
                  </div>
                ))
              )}
            </section>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
