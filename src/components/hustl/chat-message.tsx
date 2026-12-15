import {
  BookOpen,
  ChevronRight,
  Code2,
  Copy,
  Ellipsis,
  FileText,
  FlaskConical,
  GitPullRequest,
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
      className={`hs-avatar hs-${agents[id].color}${small ? " hs-avatar-small" : ""}`}
      aria-hidden="true"
    >
      {id === "user" ? "R" : <Icon size={small ? 14 : 17} strokeWidth={1.8} />}
      {active && <span className="hs-active-dot" />}
    </span>
  );
}

function Model({ id }: { id: AgentId }) {
  const agent = agents[id];
  const labels = { openai: "OpenAI", anthropic: "Claude", gemini: "Gemini" };
  return (
    <span className={`hs-model hs-${agent.color}`}>
      {agent.provider && (
        <img src={`/providers/${agent.provider}.svg`} alt={labels[agent.provider]} />
      )}
      {agent.provider ? `${agent.role.toLowerCase()}_${agent.model}` : agent.role}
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
          <Model id={item.agent} />
          <time>{item.time}</time>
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
        {attachment && (plan || artifact) && (
          <button type="button" className="hs-attachment" onClick={() => onOpen(attachment)}>
            <span className="hs-list-icon">
              {plan ? <BookOpen size={16} /> : <FileText size={16} />}
            </span>
            <span>
              <strong>{plan?.label ?? artifact?.name}</strong>
              <small>
                {plan ? "Initial Plan" : `${artifact?.kind} · ${artifact?.version}`} ·{" "}
                {approved ? "Approved" : plan ? "Needs decision" : "Preview"}
              </small>
            </span>
            <ChevronRight size={16} />
          </button>
        )}
      </div>
    </article>
  );
}
