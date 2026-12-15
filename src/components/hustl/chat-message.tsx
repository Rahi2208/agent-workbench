import {
  BookOpen,
  Check,
  ChevronRight,
  Copy,
  Ellipsis,
  FileText,
  Pin,
  Reply,
  SquareTerminal,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { agents, artifacts, planItems, type AgentId, type Attachment, type Message } from "./demo";

export function Avatar({
  id,
  small = false,
  active = false,
}: {
  id: AgentId;
  small?: boolean;
  active?: boolean;
}) {
  const agent = agents[id];
  const portrait = "portrait" in agent ? agent.portrait : null;

  return (
    <span
      className={`hs-avatar${portrait ? " hs-avatar-portrait" : ""}${small ? " hs-avatar-small" : ""}`}
      aria-hidden="true"
    >
      {portrait ? (
        <img
          src={`/avatars/${portrait}.webp`}
          alt=""
          width={small ? 24 : 40}
          height={small ? 24 : 40}
        />
      ) : id === "user" ? (
        "R"
      ) : (
        <SquareTerminal size={small ? 15 : 19} strokeWidth={1.8} />
      )}
      {active && <span className="hs-active-dot" />}
    </span>
  );
}

export function TechnicalText({ text }: { text: string }) {
  const pieces = text.split(
    /(Initial Plan|Architecture|SHA kandidat|\bSHA\b|\bspec\b|\bU\d{2}\b|\b[a-f\d]{7}\b|\b[\w-]+\.(?:md|txt)\b|\/(?:fix|status)\b)/gi,
  );
  return (
    <>
      {pieces.map((piece, index) => (index % 2 === 1 ? <code key={index}>{piece}</code> : piece))}
    </>
  );
}

export function ChatMessage({
  item,
  active,
  pinned,
  approved,
  onCopy,
  onReply,
  onPin,
  onOpen,
  onJump,
}: {
  item: Message;
  active: boolean;
  pinned: boolean;
  approved: boolean;
  onCopy: (text: string) => void;
  onReply: (message: Message) => void;
  onPin: (id: string) => void;
  onOpen: (attachment: Attachment) => void;
  onJump: (id: string) => void;
}) {
  const agent = agents[item.agent];
  const attachment = item.attachment;
  const plan =
    attachment?.kind === "plan" ? planItems.find((entry) => entry.id === attachment.id) : undefined;
  const artifact =
    attachment?.kind === "artifact"
      ? artifacts.find((entry) => entry.id === attachment.id)
      : undefined;
  const quoted = item.reply;

  return (
    <article
      id={`message-${item.id}`}
      tabIndex={-1}
      className={`hs-message${item.agent === "user" ? " hs-message-own" : ""}`}
    >
      <div className="hs-message-avatar">
        <Avatar id={item.agent} active={active} />
      </div>
      <div className="hs-message-body">
        <div className="hs-message-meta">
          <strong>{agent.name}</strong>
          <span className="hs-role">
            <span aria-hidden="true">·</span> {agent.role}
          </span>
          <time>{item.time}</time>
          {item.testResult && (
            <span
              className="hs-status"
              data-tone={item.testResult === "passed" ? "success" : "error"}
            >
              {item.testResult === "passed" ? "Tes lulus" : "Tes gagal"}
            </span>
          )}
          {pinned && <Pin size={13} aria-label="Pinned to context" />}
        </div>
        <div className="hs-bubble">
          {quoted && (
            <button type="button" className="hs-quoted" onClick={() => onJump(quoted.id)}>
              <strong>{agents[quoted.agent].name}</strong>
              <span>{quoted.text}</span>
            </button>
          )}
          <TechnicalText text={item.text} />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="hs-message-actions"
                aria-label={`Message actions for ${agent.name}`}
              >
                <Ellipsis size={16} />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align={item.agent === "user" ? "end" : "start"}
              className="hs-popover"
            >
              <DropdownMenuItem onSelect={() => onCopy(item.text)}>
                <Copy size={15} /> Copy message
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => requestAnimationFrame(() => onReply(item))}>
                <Reply size={15} /> Reply
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => onPin(item.id)}>
                <Pin size={15} /> {pinned ? "Unpin from context" : "Pin to Context"}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        {attachment && plan && (
          <button
            type="button"
            className="hs-attachment hs-decision"
            onClick={() => onOpen(attachment)}
          >
            <span className="hs-list-icon">
              {approved ? <Check size={17} /> : <BookOpen size={17} />}
            </span>
            <span className="hs-decision-info">
              <strong>{plan.label}</strong>
              <span className="hs-status" data-tone={approved ? "success" : "warning"}>
                {approved ? "Disetujui" : "Butuh keputusan"}
              </span>
            </span>
            <span className="hs-decision-action">
              Review <ChevronRight size={14} />
            </span>
          </button>
        )}
        {attachment && artifact && (
          <button type="button" className="hs-attachment" onClick={() => onOpen(attachment)}>
            <span className="hs-list-icon">
              <FileText size={16} />
            </span>
            <span>
              <strong>{artifact.name}</strong>
              <small>
                {artifact.kind} · {artifact.version} · {approved ? "Approved" : "Preview"}
              </small>
            </span>
            <ChevronRight size={16} />
          </button>
        )}
      </div>
    </article>
  );
}
