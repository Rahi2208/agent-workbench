import {
  ArrowUpRight,
  BookOpen,
  Check,
  Clock3,
  FileText,
  FolderGit2,
  GitBranch,
  Hash,
  Pin,
  SquareTerminal,
  X,
} from "lucide-react";
import { agents, type Attachment, type Message, type artifacts } from "./demo";

export type Channel = "general" | "handoffs";
export type ContextView = "repo" | "files" | "handoff";
type Artifact = (typeof artifacts)[number];

export function WorkspaceSidebar({
  channel,
  sessions,
  onChannel,
  onJump,
  onClose,
}: {
  channel: Channel;
  sessions: { id: string; label: string }[];
  onChannel: (channel: Channel) => void;
  onJump: (id: string) => void;
  onClose: () => void;
}) {
  return (
    <aside className="hs-sidebar" id="workspace-sidebar" aria-label="Workspace navigation">
      <div className="hs-panel-heading">
        <h2>Workspace</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Collapse workspace sidebar"
          className="hs-icon-button"
        >
          <X size={15} />
        </button>
      </div>
      <button type="button" className="hs-workspace-card" onClick={() => onChannel("general")}>
        <span className="hs-workspace-icon">
          <SquareTerminal size={17} />
        </span>
        <span>
          <strong>Dev Team</strong>
          <small>agent-workbench</small>
        </span>
      </button>
      <nav className="hs-side-group" aria-label="Channels">
        <h3>Channels</h3>
        {(["general", "handoffs"] as const).map((id) => (
          <button
            type="button"
            className="hs-side-link"
            key={id}
            aria-current={channel === id ? "page" : undefined}
            onClick={() => onChannel(id)}
          >
            <Hash size={15} /> {id}
          </button>
        ))}
      </nav>
      <nav className="hs-side-group" aria-label="Session history">
        <h3>Session history</h3>
        {[...sessions].reverse().map((session) => (
          <button
            type="button"
            className="hs-side-link"
            key={session.id}
            onClick={() => onJump(session.id)}
          >
            <Clock3 size={14} /> {session.label}
          </button>
        ))}
      </nav>
    </aside>
  );
}

export function ContextDrawer({
  view,
  status,
  stage,
  files,
  approved,
  pins,
  onView,
  onOpen,
  onJump,
  onClose,
}: {
  view: ContextView;
  status: string;
  stage: number;
  files: Artifact[];
  approved: boolean;
  pins: Message[];
  onView: (view: ContextView) => void;
  onOpen: (attachment: Attachment) => void;
  onJump: (id: string) => void;
  onClose: () => void;
}) {
  const candidate = stage === 4 ? "b52d60a" : stage >= 1 ? "a13f09c" : "Pending";

  return (
    <aside id="workspace-context" className="hs-context" aria-label="Workspace context">
      <div className="hs-panel-heading">
        <h2>Context</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close context drawer"
          className="hs-icon-button"
        >
          <X size={15} />
        </button>
      </div>
      <nav className="hs-context-nav" aria-label="Context views">
        {(
          [
            ["repo", "Repo"],
            ["files", "Files"],
            ["handoff", "Handoff"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            aria-current={id === view ? "page" : undefined}
            onClick={() => onView(id)}
          >
            {label}
          </button>
        ))}
      </nav>
      {view === "repo" && (
        <section aria-label="Demo repository status" className="hs-context-section">
          <div className="hs-context-card">
            <h3>
              <FolderGit2 size={16} /> agent-workbench
            </h3>
            <dl>
              <div>
                <dt>Branch</dt>
                <dd>
                  <GitBranch size={13} /> <code>demo/u06</code>
                </dd>
              </div>
              <div>
                <dt>Candidate</dt>
                <dd>
                  <code>{candidate}</code>
                </dd>
              </div>
              <div>
                <dt>Spec</dt>
                <dd>
                  <code>v0.1</code>
                </dd>
              </div>
              <div>
                <dt>Status</dt>
                <dd>{status}</dd>
              </div>
            </dl>
          </div>
          <span className="hs-context-note">Demo repository</span>
        </section>
      )}
      {view === "files" && (
        <section aria-label="Available artifacts" className="hs-context-section">
          {files.map((artifact) => (
            <button
              className="hs-context-link"
              type="button"
              key={artifact.id}
              onClick={() => onOpen({ kind: "artifact", id: artifact.id })}
            >
              <FileText size={16} />
              <span>
                <strong>{artifact.name}</strong>
                <small>
                  {artifact.kind} · {artifact.version}
                </small>
              </span>
              <ArrowUpRight size={14} />
            </button>
          ))}
        </section>
      )}
      {view === "handoff" && (
        <section aria-label="Handoff contract" className="hs-context-section">
          <button
            className="hs-context-link"
            type="button"
            onClick={() => onOpen({ kind: "artifact", id: "spec" })}
          >
            <BookOpen size={16} />
            <span>
              <strong>Handoff contract</strong>
              <small>{approved ? "Approved · v0.1" : "Draft · v0.1"}</small>
            </span>
            {approved ? <Check size={14} /> : <ArrowUpRight size={14} />}
          </button>
          <ol className="hs-handoff-steps">
            <li>Coder sets the candidate</li>
            <li>Test and review run in parallel</li>
            <li>Open one revision for matching blockers</li>
            <li>Mark Done after checks pass</li>
          </ol>
        </section>
      )}
      <section className="hs-context-section hs-pinned" aria-label="Pinned messages">
        <h3>
          <Pin size={14} /> Pinned messages <span>{pins.length}</span>
        </h3>
        {pins.length === 0 && <p>Pin a chat message to keep it here.</p>}
        {pins.map((item) => (
          <button
            type="button"
            className="hs-context-link"
            key={item.id}
            onClick={() => onJump(item.id)}
          >
            <span>
              <strong>{agents[item.agent].name}</strong>
              <small>{item.text}</small>
            </span>
            <ArrowUpRight size={14} />
          </button>
        ))}
      </section>
    </aside>
  );
}
