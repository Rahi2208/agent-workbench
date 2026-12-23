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
  FileText,
  Menu,
  Copy,
  PanelLeft,
  PanelRight,
  Reply,
  X,
  Pause,
  Play,
  RotateCcw,
  Send,
  Settings,
} from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
  type KeyboardEvent,
} from "react";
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
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import {
  agents,
  artifacts,
  initialLog,
  initialMessages,
  pipelineSteps,
  planItems,
  stageMessages,
  team,
  type AgentId,
  type Attachment,
  type Message,
  type LogEntry,
  type PlanId,
} from "./demo";
import { Avatar, ChatMessage, TechnicalText } from "./chat-message";
import { LocalProgress } from "./local-progress";
import { SetupDemo } from "./setup-demo";
import {
  ContextDrawer,
  WorkspaceSidebar,
  type Channel,
  type ContextView,
} from "./workspace-panels";

const views = [
  { id: "plan", label: "Initial Plan", icon: BookOpen },
  { id: "log", label: "Work Log", icon: Activity },
  { id: "artifacts", label: "Artifacts", icon: Box },
  { id: "setup", label: "Setup demo", icon: Settings },
  { id: "progress", label: "Local progress", icon: Activity },
] as const;

type View = (typeof views)[number]["id"];
type Artifact = (typeof artifacts)[number];
const localProgressEnabled =
  import.meta.env.DEV && import.meta.env["VITE_HUSTL_LOCAL_PROGRESS"] === "1";

const desktopQuery = "(min-width: 1180px)";
function watchDesktop(callback: () => void) {
  const media = window.matchMedia(desktopQuery);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

const activeStages: { agents: AgentId[]; text: string }[] = [
  { agents: ["coder"], text: "Mr. Robot sedang menyiapkan kandidat…" },
  {
    agents: ["tester", "reviewer"],
    text: `${agents.tester.name} dan ${agents.reviewer.name} sedang memverifikasi kandidat…`,
  },
  { agents: ["pilot"], text: "Hustl Pilot sedang menggabungkan temuan…" },
  { agents: ["coder", "tester", "reviewer"], text: "Tim sedang memeriksa kandidat revisi…" },
];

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
  const wide = useSyncExternalStore(
    watchDesktop,
    () => window.matchMedia(desktopQuery).matches,
    () => false,
  );
  const [navVisible, setNavVisible] = useState<boolean | null>(null);
  const [contextVisible, setContextVisible] = useState<boolean | null>(null);
  const [contextView, setContextView] = useState<ContextView>("repo");
  const [channel, setChannel] = useState<Channel>("general");
  const [pinned, setPinned] = useState<string[]>([]);
  const [reply, setReply] = useState<Message | null>(null);
  const [notice, setNotice] = useState("");
  const [contractApproved, setContractApproved] = useState(false);
  const [runNumber, setRunNumber] = useState(1);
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

  const navOpen = navVisible ?? wide;
  const contextOpen = contextVisible ?? wide;
  const activity = running ? activeStages[stage] : undefined;
  const visibleMessages =
    channel === "handoffs"
      ? messages.filter(
          (item) => item.channel === "handoffs" || item.attachment || item.id.startsWith("stage-"),
        )
      : messages;
  const pins = messages.filter((item) => pinned.includes(item.id));
  const sessions = [
    { id: "pilot-start", label: "Initial planning" },
    ...messages
      .filter((item) => /^stage-\d+-1-0$/.test(item.id))
      .map((item) => ({
        id: item.id,
        label: `U06 · Run ${item.id.split("-")[1]}`,
      })),
  ];
  const requiredReady = planItems.filter((item) => item.required && fixed.includes(item.id)).length;
  const done = stage === pipelineSteps.length - 1;
  const availableArtifacts = artifacts.filter(
    (artifact) => runNumber > 1 || artifact.stage <= stage,
  );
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
          id: `stage-${runNumber}-${next}-${index}`,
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
      stage === 0 ? 1300 : 2100,
    );
    return () => window.clearTimeout(timer);
  }, [done, running, stage, runNumber]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 2200);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    function dismissDrawers(event: globalThis.KeyboardEvent) {
      if (event.key !== "Escape" || wide || menuOpen) return;
      setNavVisible(false);
      setContextVisible(false);
    }
    window.addEventListener("keydown", dismissDrawers);
    return () => window.removeEventListener("keydown", dismissDrawers);
  }, [menuOpen, wide]);

  function selectChannel(next: Channel) {
    setChannel(next);
    setShowLatest(false);
    if (!wide) setNavVisible(false);
  }

  function jumpTo(id: string) {
    selectChannel("general");
    if (!wide) setContextVisible(false);
    requestAnimationFrame(() => {
      const message = document.getElementById(`message-${id}`);
      message?.focus({ preventScroll: true });
      message?.scrollIntoView({ block: "center", behavior: "smooth" });
    });
  }

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setNotice("Copied to clipboard");
    } catch {
      setNotice("Couldn’t copy to the clipboard");
    }
  }

  function togglePin(id: string) {
    const wasPinned = pinned.includes(id);
    setPinned((items) => (wasPinned ? items.filter((item) => item !== id) : [...items, id]));
    setNotice(wasPinned ? "Removed from context" : "Pinned to context");
    if (!wasPinned && wide) setContextVisible(true);
  }

  function openAttachment(attachment: Attachment) {
    showView(attachment.kind === "plan" ? "plan" : "artifacts");
    if (attachment.kind === "plan") setSelected(attachment.id);
    else setPreview(availableArtifacts.find((artifact) => artifact.id === attachment.id) ?? null);
    setMenuOpen(true);
  }

  function approveContract() {
    setContractApproved(true);
    const record = publish("pilot", "Rahi menyetujui handoff-spec.md v0.1 untuk demo.");
    setLog((items) => [
      ...items,
      { ...record, title: "Handoff contract approved", details: record.text },
    ]);
    setNotice("Handoff contract approved");
  }

  function showView(next: View) {
    setPreview(null);
    setView(next);
  }

  function publish(agent: AgentId, text: string, quoted?: Message) {
    const time = timestamp();
    const item: Message = {
      id: crypto.randomUUID(),
      agent,
      text,
      time,
      ...(channel === "handoffs" ? { channel } : {}),
      ...(quoted ? { reply: { id: quoted.id, agent: quoted.agent, text: quoted.text } } : {}),
    };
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
    publish("user", text, reply ?? undefined);
    setReply(null);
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
      setRunNumber((number) => number + 1);
    }
    if (requiredReady < 3) return;
    setMenuOpen(false);
    setChannel("general");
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
      <div
        className="hs-app"
        data-nav={navVisible === null ? "auto" : navVisible ? "open" : "closed"}
        data-context={contextVisible === null ? "auto" : contextVisible ? "open" : "closed"}
      >
        <header className="hs-topbar">
          <div className="hs-header-inner">
            <div className="hs-header-left">
              <button
                type="button"
                className="hs-icon-button"
                aria-label="Toggle workspace sidebar"
                aria-expanded={navOpen}
                aria-controls="workspace-sidebar"
                onClick={() => {
                  setNavVisible(!navOpen);
                  if (!wide) setContextVisible(false);
                }}
              >
                <PanelLeft size={19} />
              </button>
              <div className="hs-brand">
                <span className="hs-brand-icon">
                  <img src="/hustl-mark.svg" alt="" width={30} height={30} />
                </span>
                <strong>
                  hustl<span>.</span>
                </strong>
              </div>
            </div>
            <div className="hs-header-title">
              <div>
                <h1>Dev Team</h1>
                <span>#{channel}</span>
              </div>
              <TooltipProvider delayDuration={200}>
                <ul className="hs-header-agents" aria-label="Agents in this workspace">
                  {([...team, "designer"] as const).map((id) => {
                    const agent = agents[id];
                    const active = activity?.agents.includes(id) ?? false;
                    const label = `${agent.name} · ${agent.role}`;
                    return (
                      <li key={id}>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <span tabIndex={0} className="hs-agent-profile">
                              <span className="sr-only">
                                {label}
                                {active ? ", active" : ""}
                              </span>
                              <Avatar id={id} small active={active} />
                            </span>
                          </TooltipTrigger>
                          <TooltipContent side="bottom">
                            <strong>{label}</strong>
                            {"model" in agent && <div>{agent.model}</div>}
                          </TooltipContent>
                        </Tooltip>
                      </li>
                    );
                  })}
                </ul>
              </TooltipProvider>
            </div>
            <div className="hs-header-right">
              <span className="hs-demo-label">Local demo</span>
              <button
                type="button"
                className="hs-icon-button"
                aria-label="Toggle context drawer"
                aria-expanded={contextOpen}
                aria-controls="workspace-context"
                onClick={() => {
                  setContextVisible(!contextOpen);
                  if (!wide) setNavVisible(false);
                }}
              >
                <PanelRight size={19} />
              </button>
              <DialogTrigger asChild>
                <button
                  type="button"
                  className="hs-icon-button hs-menu-trigger"
                  aria-label="Workspace menu"
                >
                  <Menu size={20} />
                </button>
              </DialogTrigger>
            </div>
          </div>
        </header>
        <div className="hs-workspace">
          <WorkspaceSidebar
            channel={channel}
            sessions={sessions}
            onChannel={selectChannel}
            onJump={jumpTo}
            onClose={() => setNavVisible(false)}
          />
          <main className="hs-main">
            <div
              className="hs-content"
              onScroll={({ currentTarget }) => {
                const { scrollHeight, scrollTop, clientHeight } = currentTarget;
                setShowLatest(scrollHeight - scrollTop - clientHeight > 120);
              }}
            >
              <div className="hs-chat hs-rail" role="log" aria-label="Project messages">
                <div className="hs-date">
                  <span>Today</span>
                </div>
                {visibleMessages.map((item) => (
                  <ChatMessage
                    item={item}
                    key={item.id}
                    active={activity?.agents.includes(item.agent) ?? false}
                    pinned={pinned.includes(item.id)}
                    approved={
                      item.attachment?.kind === "plan"
                        ? fixed.includes(item.attachment.id)
                        : item.attachment?.id === "spec" && contractApproved
                    }
                    onCopy={copy}
                    onPin={togglePin}
                    onOpen={openAttachment}
                    onJump={jumpTo}
                    onReply={(message) => {
                      setReply(message);
                      composer.current?.focus();
                    }}
                  />
                ))}
                <div ref={chatEnd} />
              </div>
            </div>
            <div className="hs-composer-wrap hs-rail">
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
              <div className="hs-activity" role="status">
                {activity && (
                  <>
                    <span className="hs-activity-dot" />
                    {activity.text}
                  </>
                )}
              </div>
              <form className="hs-composer" onSubmit={send}>
                {reply && (
                  <div className="hs-reply-draft">
                    <Reply size={15} />
                    <div>
                      <strong>Replying to {agents[reply.agent].name}</strong>
                      <span>{reply.text}</span>
                    </div>
                    <button
                      type="button"
                      className="hs-icon-button"
                      aria-label="Cancel reply"
                      onClick={() => setReply(null)}
                    >
                      <X size={16} />
                    </button>
                  </div>
                )}
                <label className="sr-only" htmlFor="hustl-message">
                  Message Dev Team
                </label>
                <textarea
                  id="hustl-message"
                  ref={composer}
                  rows={1}
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  onKeyDown={composerKey}
                  placeholder="Message Dev Team…"
                />
                <div className="hs-composer-controls">
                  <div className="hs-shortcuts">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button
                          type="button"
                          className="hs-compose-tool"
                          aria-label="Mention an agent"
                        >
                          <AtSign size={15} /> <span>Mention</span>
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
                        <button
                          type="button"
                          className="hs-compose-tool"
                          aria-label="Quick commands"
                        >
                          <kbd>/</kbd> <span>Commands</span>
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="start" className="hs-popover">
                        <DropdownMenuItem
                          onSelect={() => requestAnimationFrame(() => insertText("/status"))}
                        >
                          /status <span className="hs-menu-detail">Pipeline status</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onSelect={() => requestAnimationFrame(() => insertText("/fix"))}
                        >
                          /fix <span className="hs-menu-detail">Fix selected decision</span>
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                  <div className="hs-send-controls">
                    <span>
                      <kbd>Enter</kbd> to send
                    </span>
                    <button
                      className="hs-send"
                      aria-label="Send message"
                      type="submit"
                      disabled={!draft.trim()}
                    >
                      <Send size={16} />
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </main>
          <ContextDrawer
            view={contextView}
            status={status}
            stage={stage}
            files={availableArtifacts}
            approved={contractApproved}
            pins={pins}
            onView={setContextView}
            onOpen={openAttachment}
            onJump={jumpTo}
            onClose={() => setContextVisible(false)}
          />
          {!wide && (navOpen || contextOpen) && (
            <button
              type="button"
              className="hs-drawer-backdrop"
              aria-label="Dismiss side panels"
              onClick={() => {
                setNavVisible(false);
                setContextVisible(false);
              }}
            />
          )}
        </div>
        <div role="status" className={notice && !menuOpen ? "hs-notice" : "sr-only"}>
          {menuOpen ? "" : notice}
        </div>
      </div>

      <DialogContent className="hs-dialog">
        <DialogHeader className="hs-dialog-header">
          <DialogTitle>Workspace</DialogTitle>
          <DialogDescription className="sr-only">
            Initial plan, work log, artifacts, and project setup demo for Dev Team.
            {localProgressEnabled && " View local runner progress from the same menu."}
          </DialogDescription>
        </DialogHeader>
        <nav className="hs-dialog-nav" aria-label="Workspace views">
          {views
            .filter(({ id }) => id !== "progress" || localProgressEnabled)
            .map(({ id, label, icon: Icon }) => (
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
          <div
            role="status"
            className={notice && menuOpen ? "hs-notice hs-overlay-notice" : "sr-only"}
          >
            {menuOpen ? notice : ""}
          </div>
          {menuOpen && localProgressEnabled && view === "progress" && <LocalProgress />}
          {view === "setup" && <SetupDemo />}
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
                  <Check size={16} /> Approve {selectedItem.label}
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
                  <p>
                    <TechnicalText text={entry.details} />
                  </p>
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
                  <div className="hs-pane-actions">
                    <button
                      type="button"
                      className="hs-action hs-action-secondary"
                      onClick={() => copy(preview.content)}
                    >
                      <Copy size={15} /> Copy contents
                    </button>
                    <button
                      type="button"
                      className="hs-action hs-action-secondary"
                      onClick={() => downloadArtifact(preview)}
                    >
                      <ArrowDownToLine size={16} /> Download file
                    </button>
                    {preview.id === "spec" && (
                      <button
                        type="button"
                        className="hs-action"
                        disabled={contractApproved}
                        onClick={approveContract}
                      >
                        <Check size={16} /> {contractApproved ? "Approved" : "Approve contract"}
                      </button>
                    )}
                  </div>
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
