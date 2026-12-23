import { ChevronRight, FileText, Send, Slash, UserRound } from "lucide-react";
import { Fragment, useId, useRef, useState, type FormEvent } from "react";
import { z } from "zod";
import { previewArtifactClick, type Artifact } from "./artifact-preview";
import { ChatCommands, type ChatCommand } from "./chat-commands";
import { roleLabels } from "./job-recovery";
import { LeadAvatar, type LeadProfile } from "./studio-lead-profile";
import { fileOrigin, historyFileSchema, historyFileURL, unitHistoryURL } from "./work-history";

const chatTimeSchema = z.number().int().positive().max(8_640_000_000_000_000).optional();
const clockFormat = new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit" });
const dayFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "long" });

export const specChangeSchema = z.object({
  id: z.string(),
  unit_id: z.string(),
  body: z.string(),
  base_version: z.number().int(),
  applied_version: z.number().int().optional(),
  drafted_at: chatTimeSchema,
});

type SpecChange = z.infer<typeof specChangeSchema>;
type UnitOption = { id: string; title: string };

const activityJobSchema = z.object({
  job_id: z.string(),
  unit_id: z.string(),
  role: z.enum(["coder", "tester", "reviewer"]),
  occurred_at: chatTimeSchema,
});

const handoffLabels = {
  candidate: "candidate submitted",
  passed: "tests passed",
  failed: "tests failed",
  approved: "review approved",
  blocked: "review blocked",
  ambiguous: "criteria need clarification",
  execution_error: "execution failed",
};

const handoffAttachmentSchema = z.object({
  candidate_id: z.string(),
  commit_sha: z.string(),
  spec_version: z.number().int(),
  files: z.array(historyFileSchema),
});

export const activitySchema = z.discriminatedUnion("kind", [
  activityJobSchema.extend({
    kind: z.literal("handoff"),
    outcome: z.enum(Object.keys(handoffLabels) as (keyof typeof handoffLabels)[]),
    attachment: handoffAttachmentSchema.optional(),
  }),
  activityJobSchema.extend({
    kind: z.literal("checkpoint"),
    outcome: z.enum(["test_running", "handoff"]),
  }),
]);

type WorkflowActivity = z.infer<typeof activitySchema>;

export function activityText({ kind, outcome }: WorkflowActivity) {
  if (kind === "handoff") return handoffLabels[outcome];
  return outcome === "handoff" ? "checkpoint saved before handoff" : "test checkpoint saved";
}

export function activityAnchor({ job_id, kind }: WorkflowActivity) {
  return `hustl-activity-${encodeURIComponent(job_id)}-${kind}`;
}

export function proposalAnchor(id: string) {
  return `hustl-proposal-${encodeURIComponent(id)}`;
}

export function SpecChangeChat({
  projectID,
  version,
  changes,
  activity,
  units,
  studio = false,
  readOnly = false,
  onAgentProfile,
  lead,
  hasInitialPlan = false,
  onCommand,
  onPreview,
}: {
  projectID: string;
  version: number;
  changes: SpecChange[];
  activity: z.infer<typeof activitySchema>[];
  units: UnitOption[];
  studio?: boolean;
  readOnly?: boolean;
  onAgentProfile?: ((role: WorkflowActivity["role"]) => void) | undefined;
  lead?: LeadProfile | undefined;
  hasInitialPlan?: boolean;
  onCommand?: ((target: ChatCommand) => void) | undefined;
  onPreview?: ((artifact: Artifact) => void) | undefined;
}) {
  const [scope, setScope] = useState("");
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [commandMode, setCommandMode] = useState<"toolbar" | "slash" | null>(null);
  const commandMenuID = useId();
  const proposalInput = useRef<HTMLTextAreaElement>(null);
  const url = `/api/projects/${encodeURIComponent(projectID)}/spec-changes`;

  async function propose(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (readOnly || !scope || !body.trim() || sending || commandMode === "slash") return;
    setCommandMode(null);
    setSending(true);
    setError("");
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Hustl-Local": "1" },
        body: JSON.stringify({
          unit_id: scope === "all" ? "" : scope.slice("unit:".length),
          base_version: version,
          body,
        }),
      });
      if (!response.ok)
        throw new Error(await requestError(response, "Could not save the proposal."));
      setBody("");
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not save the proposal.");
    } finally {
      setSending(false);
    }
  }

  const unitTitles = new Map(units.map(({ id, title }) => [id, title]));
  const timeline = studio
    ? [
        ...[...activity].reverse().map((event) => ({ time: event.occurred_at, event })),
        ...[...changes].reverse().map((change) => ({ time: change.drafted_at, change })),
      ].sort((a, b) => (a.time ?? 0) - (b.time ?? 0))
    : [];

  function proposal(change: SpecChange) {
    return (
      <SpecChangeCard
        key={change.id}
        url={url}
        change={change}
        stale={change.base_version !== version}
        studio={studio}
        readOnly={readOnly}
        scope={
          change.unit_id
            ? (unitTitles.get(change.unit_id) ?? change.unit_id)
            : "All units · impact unknown"
        }
      />
    );
  }

  return (
    <section className={studio ? "hs-studio-chat" : "hs-context-card"} aria-label="Progress chat">
      {!studio && <h3>Progress chat</h3>}
      <div className="hs-chat-feed">
        {studio ? (
          timeline.length ? (
            <div role="log" aria-label="Workflow activity">
              {timeline.map((entry, index) => {
                const previous = timeline[index - 1]?.time;
                const time = entry.time;
                const showDay =
                  time &&
                  (!previous ||
                    new Date(time).toDateString() !== new Date(previous).toDateString());
                const key =
                  "event" in entry ? activityAnchor(entry.event) : proposalAnchor(entry.change.id);
                return (
                  <Fragment key={key}>
                    {index === 0 && !time && (
                      <p className="hs-chat-day">Earlier messages · time unavailable</p>
                    )}
                    {showDay ? <p className="hs-chat-day">{dayFormat.format(time)}</p> : null}
                    {"event" in entry ? (
                      <ChatActivity
                        event={entry.event}
                        title={unitTitles.get(entry.event.unit_id) ?? entry.event.unit_id}
                        projectID={projectID}
                        onAgentProfile={onAgentProfile}
                        onPreview={onPreview}
                      />
                    ) : (
                      proposal(entry.change)
                    )}
                  </Fragment>
                );
              })}
            </div>
          ) : (
            <p>No team updates yet.</p>
          )
        ) : (
          <>
            {activity.length > 0 && (
              <div role="log" aria-label="Workflow activity">
                {activity.map((event) => {
                  const { job_id, unit_id, role, kind } = event;
                  return (
                    <p key={`${job_id}:${kind}`}>
                      {unitTitles.get(unit_id) ?? unit_id} · {roleLabels[role]} ·{" "}
                      {activityText(event)}
                    </p>
                  );
                })}
              </div>
            )}
            <div role="log" aria-label="Spec change proposals">
              {changes.map(proposal)}
            </div>
          </>
        )}
      </div>
      {!readOnly && (
        <form className={studio ? "hs-chat-composer" : undefined} onSubmit={propose}>
          <div className={studio ? "hs-chat-composer-top" : undefined}>
            <label className="hs-local-project">
              Affected units
              <select
                value={scope}
                onChange={(event) => setScope(event.target.value)}
                disabled={sending}
                required
              >
                <option value="">Select impact</option>
                {units.map((unit) => (
                  <option key={unit.id} value={`unit:${unit.id}`}>
                    {unit.title}
                  </option>
                ))}
                <option value="all">Impact unknown · hold all units on confirmation</option>
              </select>
            </label>
            {lead && (
              <div className="hs-chat-composer-lead">
                <LeadAvatar avatar={lead.avatar} size={32} />
                <span>{lead.name}</span>
              </div>
            )}
          </div>
          <div
            className={studio ? "hs-chat-editor" : undefined}
            onBlur={(event) => {
              if (commandMode && !event.currentTarget.contains(event.relatedTarget)) {
                setCommandMode(null);
              }
            }}
            onKeyDown={(event) => {
              if (!commandMode || event.key !== "Escape") return;
              event.preventDefault();
              setCommandMode(null);
              proposalInput.current?.focus();
            }}
          >
            {commandMode && onCommand && (
              <ChatCommands
                id={commandMenuID}
                hasInitialPlan={hasInitialPlan}
                onSelect={(target) => {
                  if (commandMode === "slash" && body === "/") setBody("");
                  setCommandMode(null);
                  onCommand(target);
                }}
              />
            )}
            <label className="hs-local-project">
              <span className={studio ? "sr-only" : undefined}>Proposed spec change</span>
              <textarea
                ref={proposalInput}
                value={body}
                onChange={(event) => {
                  const next = event.target.value;
                  setBody(next);
                  if (onCommand && !body && next === "/") setCommandMode("slash");
                }}
                placeholder={studio ? "Propose a spec change…" : undefined}
                rows={studio ? 2 : undefined}
                maxLength={2000}
                disabled={sending}
                required
              />
            </label>
            {onCommand && (
              <button
                type="button"
                className="hs-chat-command-trigger"
                title="Chat commands"
                aria-label="Chat commands"
                aria-expanded={Boolean(commandMode)}
                aria-controls={commandMode ? commandMenuID : undefined}
                disabled={sending}
                onClick={() => setCommandMode((mode) => (mode ? null : "toolbar"))}
              >
                <Slash size={19} aria-hidden="true" />
              </button>
            )}
            <button
              className="hs-action"
              aria-label={sending ? "Sending proposal" : "Post proposal"}
              disabled={!scope || !body.trim() || sending || commandMode === "slash"}
            >
              {studio ? (
                <Send size={21} aria-hidden="true" />
              ) : sending ? (
                "Sending…"
              ) : (
                "Post proposal"
              )}
            </button>
          </div>
          {error && <p role="alert">{error}</p>}
        </form>
      )}
    </section>
  );
}

function ChatTime({ time }: { time?: number | undefined }) {
  if (time === undefined) return null;
  const stamp = new Date(time);
  return (
    <time dateTime={stamp.toISOString()} title={stamp.toLocaleString()}>
      {clockFormat.format(stamp)}
    </time>
  );
}

function ChatActivity({
  event,
  title,
  projectID,
  onAgentProfile,
  onPreview,
}: {
  event: WorkflowActivity;
  title: string;
  projectID: string;
  onAgentProfile?: ((role: WorkflowActivity["role"]) => void) | undefined;
  onPreview?: ((artifact: Artifact) => void) | undefined;
}) {
  const { role } = event;
  const portrait = <img src={`/team-v6/${role}.svg`} width={56} height={56} alt="" />;
  return (
    <article id={activityAnchor(event)} tabIndex={-1} className="hs-chat-message">
      {onAgentProfile ? (
        <button
          type="button"
          className="hs-chat-agent"
          aria-label={`Open ${roleLabels[role]} profile from message`}
          onClick={() => onAgentProfile(role)}
        >
          {portrait}
        </button>
      ) : (
        portrait
      )}
      <div>
        <div className="hs-chat-meta">
          <h3>{roleLabels[role]}</h3>
          <ChatTime time={event.occurred_at} />
        </div>
        <div className="hs-chat-bubble">
          <p>
            {title} · {activityText(event)}
          </p>
          {event.kind === "handoff" && event.attachment && event.attachment.files.length > 0 && (
            <ChatAttachments
              attachment={event.attachment}
              historyURL={unitHistoryURL(projectID, event.unit_id)}
              unitTitle={title}
              onPreview={onPreview}
            />
          )}
        </div>
      </div>
    </article>
  );
}

function ChatAttachments({
  attachment,
  historyURL,
  unitTitle,
  onPreview,
}: {
  attachment: z.infer<typeof handoffAttachmentSchema>;
  historyURL: string;
  unitTitle: string;
  onPreview?: ((artifact: Artifact) => void) | undefined;
}) {
  return (
    <ul className="hs-chat-attachments" aria-label="Handoff attachments">
      {attachment.files.map((file) => {
        const url = historyFileURL(historyURL, attachment.candidate_id, file.job_id, file.name);
        return (
          <li key={JSON.stringify([file.job_id, file.name])}>
            <a
              className="hs-chat-attachment"
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={
                onPreview
                  ? (event) =>
                      previewArtifactClick(event, () =>
                        onPreview({
                          url,
                          name: file.name,
                          unitTitle,
                          commitSHA: attachment.commit_sha,
                          specVersion: attachment.spec_version,
                          origin: fileOrigin(file),
                        }),
                      )
                  : undefined
              }
            >
              <span className="hs-evidence-icon">
                <FileText size={18} aria-hidden="true" />
              </span>
              <span>
                <strong>{file.name}</strong>
                <small>
                  {file.kind === "test_log" ? "Test log" : "Artifact"} ·{" "}
                  <code title={attachment.commit_sha}>{attachment.commit_sha.slice(0, 12)}</code>
                </small>
              </span>
              <ChevronRight size={16} aria-hidden="true" />
            </a>
          </li>
        );
      })}
    </ul>
  );
}

function SpecChangeCard({
  url,
  change,
  stale,
  scope,
  studio,
  readOnly,
}: {
  url: string;
  change: SpecChange;
  stale: boolean;
  scope: string;
  studio: boolean;
  readOnly: boolean;
}) {
  const [confirming, setConfirming] = useState(false);
  const [saving, setSaving] = useState(false);
  const [applied, setApplied] = useState<number>();
  const [error, setError] = useState("");
  const appliedVersion = change.applied_version ?? applied;

  async function apply() {
    if (readOnly || saving || stale || appliedVersion) return;
    setSaving(true);
    setError("");
    try {
      const response = await fetch(`${url}/${encodeURIComponent(change.id)}/apply`, {
        method: "POST",
        headers: { "X-Hustl-Local": "1" },
      });
      if (!response.ok)
        throw new Error(await requestError(response, "Could not apply the proposal."));
      const result = z.object({ spec_version: z.number().int() }).parse(await response.json());
      setApplied(result.spec_version);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not apply the proposal.");
    } finally {
      setSaving(false);
    }
  }

  const contents = (
    <>
      <h4>Spec change proposal</h4>
      <p className="hs-plan-decision">{change.body}</p>
      <p>{scope}</p>
      {appliedVersion ? (
        <p>Applied through spec v{appliedVersion}.</p>
      ) : stale ? (
        <p>Spec v{change.base_version} is out of date. Post a new proposal.</p>
      ) : readOnly ? null : confirming ? (
        <>
          <p>Applying will hold the affected units until the runner can queue fresh work.</p>
          <div className="hs-pane-actions">
            <button
              type="button"
              className="hs-action hs-action-secondary"
              disabled={saving}
              onClick={() => setConfirming(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="hs-action"
              disabled={saving}
              onClick={() => void apply()}
            >
              {saving ? "Applying…" : "Confirm change"}
            </button>
          </div>
        </>
      ) : (
        <button type="button" className="hs-action" onClick={() => setConfirming(true)}>
          Apply change
        </button>
      )}
      {error && <p role="alert">{error}</p>}
    </>
  );
  if (!studio) return <article className="hs-context-card">{contents}</article>;
  return (
    <article id={proposalAnchor(change.id)} tabIndex={-1} className="hs-chat-message hs-chat-own">
      <span className="hs-chat-lead-avatar" aria-hidden="true">
        <UserRound size={24} />
      </span>
      <div>
        <div className="hs-chat-meta">
          <h3>Lead</h3>
          <ChatTime time={change.drafted_at} />
        </div>
        <div className="hs-chat-bubble">{contents}</div>
      </div>
    </article>
  );
}

async function requestError(response: Response, fallback: string) {
  return response.status === 400 || response.status === 409
    ? (await response.text()).trim()
    : fallback;
}
