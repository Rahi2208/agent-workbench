import { z } from "zod";

export const agentSchema = z.object({
  id: z.string(),
  name: z.string(),
  role: z.string(),
  model: z.string(),
  enabled: z.boolean(),
});
export const decisionSchema = z.object({
  id: z.enum(["idea", "name", "design", "stack", "architecture"]),
  title: z.string(),
  value: z.string(),
  locked: z.boolean(),
  required: z.boolean(),
});
export const messageSchema = z.object({
  id: z.string(),
  author: z.string(),
  text: z.string(),
  thread: z.string(),
  time: z.string(),
  kind: z.enum(["message", "event"]),
});
export const artifactSchema = z.object({
  name: z.string(),
  author: z.string(),
  content: z.string(),
  version: z.number(),
  thread: z.string(),
});
export const integrationSchema = z.object({
  id: z.string(),
  name: z.string(),
  enabled: z.boolean(),
  access: z.enum(["read", "ask"]),
});
export const projectSchema = z.object({
  id: z.string(),
  name: z.string(),
  repo: z.string(),
  description: z.string(),
  ready: z.boolean(),
  agents: z.array(agentSchema),
  decisions: z.array(decisionSchema),
  integrations: z.array(integrationSchema),
  os: z.enum(["macOS", "Windows", "Linux"]),
  folder: z.string(),
  runner: z.enum(["offline", "connected"]),
  permissions: z.object({ files: z.boolean(), tests: z.boolean(), push: z.boolean() }),
  phase: z.enum(["planning", "designer", "coder", "tester", "reviewer", "blocked", "done"]),
  paused: z.boolean(),
  approved: z.boolean(),
  attempt: z.number(),
  simulateFailure: z.boolean(),
  checkpoint: z.string(),
  messages: z.array(messageSchema),
  artifacts: z.array(artifactSchema),
  threads: z.array(z.object({ id: z.string(), title: z.string() })),
  committed: z.boolean(),
  pushed: z.boolean(),
});
export const storeSchema = z.object({
  version: z.literal(1),
  signedIn: z.boolean(),
  connected: z.boolean(),
  identity: z.string(),
  selectedRepo: z.string(),
  projects: z.array(projectSchema),
});
export type Project = z.infer<typeof projectSchema>;
export type Agent = z.infer<typeof agentSchema>;
export type Decision = z.infer<typeof decisionSchema>;
export type Store = z.infer<typeof storeSchema>;
export type Artifact = z.infer<typeof artifactSchema>;
export const STORAGE_KEY = "hustl.demo.v1";
export const repos = ["rahi/system-atlas", "rahi/hustl-workbench", "rahi/design-system"];
export const defaultAgents: Agent[] = [
  { id: "planner", name: "LeBron", role: "planner", model: "reasoning-pro", enabled: true },
  { id: "designer", name: "Hatsune Mei", role: "designer", model: "creative-pro", enabled: true },
  { id: "coder", name: "Mr. Robot", role: "coder", model: "code-pro", enabled: true },
  { id: "tester", name: "Senku", role: "tester", model: "reasoning-fast", enabled: true },
  { id: "reviewer", name: "Gus Fring", role: "reviewer", model: "reasoning-pro", enabled: true },
];
export function createProject(id: string, name: string, repo = "Local repository"): Project {
  return {
    id,
    name,
    repo,
    description: "A shared workspace for your next software project.",
    ready: false,
    agents: defaultAgents.map((a) => ({ ...a })),
    decisions: [
      {
        id: "idea",
        title: "Idea & scope",
        value:
          "Build a service catalog with searchable services, owners and health status. Acceptance: search filters services and each service shows its owner.",
        required: true,
        locked: false,
      },
      { id: "name", title: "Project name", value: name, required: false, locked: false },
      {
        id: "design",
        title: "Design direction",
        value:
          "Compact dark dashboard, clear hierarchy, accessible controls. Optional: no bespoke design required.",
        required: false,
        locked: false,
      },
      {
        id: "stack",
        title: "Technology stack",
        value: "React + TypeScript, Go runner REST/SSE, SQLite + filesystem, VPS Go Agent API.",
        required: true,
        locked: false,
      },
      {
        id: "architecture",
        title: "Architecture",
        value:
          "Local React dashboard → Go local runner (REST/SSE; SQLite + filesystem source of truth) → VPS Go Agent API for isolated sessions and model calls. Local Git/testing belongs to the later runner.",
        required: true,
        locked: false,
      },
    ],
    integrations: [
      { id: "filesystem", name: "Filesystem", enabled: true, access: "ask" },
      { id: "github", name: "GitHub", enabled: false, access: "read" },
    ],
    os: "macOS",
    folder: `~/Projects/${name.toLowerCase().replace(/\s+/g, "-")}`,
    runner: "offline",
    permissions: { files: true, tests: true, push: false },
    phase: "planning",
    paused: false,
    approved: false,
    attempt: 1,
    simulateFailure: false,
    checkpoint: "No checkpoint yet",
    committed: false,
    pushed: false,
    messages: [
      {
        id: `${id}-welcome`,
        author: "planner",
        text: `Welcome to ${name}. Let's agree on the initial plan. You can discuss the five decisions in any order, then use /fix to lock each one. Everything here is a local simulation.`,
        thread: "group",
        time: "09:41",
        kind: "message",
      },
    ],
    artifacts: [],
    threads: [{ id: "unit-01", title: "Service catalog foundation" }],
  };
}
export function initialStore(): Store {
  return {
    version: 1,
    signedIn: false,
    connected: false,
    identity: "Rahi Rahmani",
    selectedRepo: repos[0] ?? "",
    projects: [createProject("atlas", "System Atlas", repos[0])],
  };
}
export function parseStore(raw: string | null): Store {
  if (!raw) return initialStore();
  try {
    const parsed = storeSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : initialStore();
  } catch {
    return initialStore();
  }
}
export function canStart(p: Project): boolean {
  return (
    p.ready &&
    p.runner === "connected" &&
    p.permissions.files &&
    p.permissions.tests &&
    p.decisions.filter((d) => d.required).every((d) => d.locked) &&
    p.agents.filter((a) => a.id !== "designer").every((a) => a.enabled && a.model.trim().length > 0)
  );
}
export function lockDecision(p: Project, id: string): Project {
  return {
    ...p,
    decisions: p.decisions.map((d) =>
      d.id === id && d.value.trim() && (!p.approved || !d.required) ? { ...d, locked: true } : d,
    ),
  };
}
export function approvePlan(p: Project): Project {
  if (!canStart(p) || p.approved) return p;
  const next = {
    ...p,
    approved: true,
    phase: (p.agents.some((a) => a.id === "designer" && a.enabled)
      ? "designer"
      : "coder") as Project["phase"],
    checkpoint: "CP-01 · plan v1 fixed",
  };
  return addEvent(next, "Plan v1 approved. Automatic handoff queued; no real processes started.");
}
let sequence = 0;
function messageId() {
  sequence += 1;
  return `${Date.now()}-${sequence}`;
}
export function addMessage(
  p: Project,
  author: string,
  text: string,
  thread = "group",
  kind: "message" | "event" = "message",
): Project {
  return {
    ...p,
    messages: [
      ...p.messages,
      {
        id: messageId(),
        author,
        text,
        thread,
        kind,
        time: new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }),
      },
    ],
  };
}
export function addEvent(p: Project, text: string) {
  return addMessage(p, "system", text, "group", "event");
}
export function specContent(p: Project) {
  return `# ${p.name} — spec v1\n\nDEMO ARTIFACT — generated from your locally saved plan.\n\n${p.decisions.map((d) => `## ${d.title}\n${d.value}\nStatus: ${d.locked ? "fixed" : "draft"}`).join("\n\n")}\n\n## Acceptance\nSearch filters services. Every service shows an owner.\n\nNo backend, model, or GitHub calls were performed.`;
}
function artifact(p: Project, name: string, author: string, content: string): Project {
  return {
    ...p,
    artifacts: [
      ...p.artifacts.filter((a) => a.name !== name),
      { name, author, content, version: p.attempt, thread: "unit-01" },
    ],
  };
}
export function advance(p: Project): Project {
  if (
    !p.approved ||
    p.paused ||
    p.runner !== "connected" ||
    !p.permissions.files ||
    !p.permissions.tests
  )
    return p;
  let next = p;
  if (p.phase === "designer") {
    next = addMessage(
      p,
      "designer",
      "Design handoff ready: compact service rows, readable health states and keyboard-accessible search. Passing the fixed spec to Mr. Robot.",
      "unit-01",
    );
    next = { ...next, phase: "coder", checkpoint: "CP-02 · design handoff saved" };
  } else if (p.phase === "coder") {
    next = addMessage(
      p,
      "coder",
      `Candidate demo-c${p.attempt} submitted against spec v1. Service catalog and search implemented in the simulated diff. Senku and Gus can inspect the same candidate.`,
      "unit-01",
    );
    next = artifact(
      next,
      "impl.md",
      "coder",
      `# Implementation notes\n\nDEMO ONLY · candidate demo-c${p.attempt} · spec v1\n\nFiles: src/catalog.tsx, src/catalog.test.ts\nChange: service list, owner display, case-insensitive search.\n${p.attempt > 1 ? "Revision: normalize query before matching; regression scenario recorded." : "First candidate ready for simulated checks."}\n\nNo files were actually changed in a target repository.`,
    );
    next = { ...next, phase: "tester", checkpoint: `CP-03 · demo-c${p.attempt} saved` };
  } else if (p.phase === "tester") {
    const failed = p.simulateFailure && p.attempt === 1;
    next = addMessage(
      p,
      "tester",
      failed
        ? "Simulated check failed: uppercase search does not match a service. Blocker attached to demo-c1; one coder revision queued."
        : `Simulated checks passed: search filtering, owner visibility, empty search. Evidence is for demo-c${p.attempt} / spec v1, not an executed test suite.`,
      "unit-01",
    );
    next = artifact(
      next,
      "test-report.md",
      "tester",
      `# Test report\n\nSIMULATED — no test command executed.\nCandidate: demo-c${p.attempt}\nSpec: v1\nSuggested runner command: go test ./... and project frontend tests\n\n- Owner visibility: PASS (simulated)\n- Empty search: PASS (simulated)\n- Case-insensitive filtering: ${failed ? "FAIL (simulated)" : "PASS (simulated)"}\n\n${failed ? "Blocker: normalize search case. Retry opens one revision." : "Required demo scenarios satisfied."}`,
    );
    next = {
      ...next,
      phase: failed ? "blocked" : "reviewer",
      checkpoint: failed ? "CP-04 · failed evidence saved" : "CP-04 · test evidence saved",
    };
  } else if (p.phase === "reviewer") {
    next = addMessage(
      p,
      "reviewer",
      `Review accepted for demo-c${p.attempt} / spec v1. Diff and simulated evidence agree; no open blockers. Commit and push still require your explicit approval.`,
      "unit-01",
    );
    next = artifact(
      next,
      "review-evidence.md",
      "reviewer",
      `# Review evidence\n\nSIMULATED VERDICT: accepted\nCandidate: demo-c${p.attempt}\nSpec: v1\nEvidence: impl.md, test-report.md\nScope: service catalog foundation\nBlockers: 0\n\nNo real code review or Git command executed.`,
    );
    next = { ...next, phase: "done", checkpoint: "CP-05 · review accepted" };
  } else return p;
  next = artifact(next, "spec.md", "planner", specContent(next));
  next = addEvent(next, next.checkpoint);
  return next;
}
export function retry(p: Project): Project {
  return p.phase === "blocked"
    ? addEvent(
        {
          ...p,
          phase: "coder",
          attempt: p.attempt + 1,
          paused: false,
          committed: false,
          pushed: false,
        },
        `Revision ${p.attempt + 1} queued from ${p.checkpoint}. Previous evidence retained in the chat.`,
      )
    : p;
}
export function canCommit(p: Project) {
  return p.phase === "done" && p.decisions.every((d) => d.locked) && !p.committed;
}
export function commit(p: Project, approved: boolean): Project {
  return approved && canCommit(p)
    ? addEvent(
        { ...p, committed: true },
        `Simulated commit approved for demo-c${p.attempt}. No local Git write.`,
      )
    : p;
}
export function push(p: Project, approved: boolean, connected: boolean): Project {
  return approved && connected && p.committed && p.permissions.push && !p.pushed
    ? addEvent(
        { ...p, pushed: true },
        `Simulated push approved: ${p.repo} → hustl/catalog. No external write.`,
      )
    : p;
}
